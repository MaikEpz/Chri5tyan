import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AdminIcon } from "../../components/admin/AdminIcon.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { CheckboxField } from "../../components/ui/CheckboxField.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { Notice } from "../../components/ui/Notice.jsx";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { requestErrorMessage } from "../../components/forms/requestErrorMessage.js";

const CATALOG_GROUPS = Object.freeze([
  {
    id: "casting",
    label: "Casting",
    items: Object.freeze([
      { type: "GENDER", label: "Género", key: "genders", icon: "gender", source: "casting", canCreate: false, canDelete: false },
      { type: "SKIN_TONE", label: "Tonos de piel", key: "skinTones", icon: "skin", source: "casting" },
      { type: "CULTURE", label: "Culturas", key: "cultures", icon: "culture", source: "casting" },
      { type: "SHIRT_SIZE", label: "Tallas", key: "shirtSizes", icon: "shirt", source: "casting" },
      { type: "HAIR_COLOR", label: "Cabello", key: "hairColors", icon: "hair", source: "casting" },
      { type: "EYE_COLOR", label: "Ojos", key: "eyeColors", icon: "eye", source: "casting" },
      { type: "ARTISTIC_PROFILE", label: "Perfiles artísticos", key: "artisticProfiles", icon: "artistic", source: "casting" },
      { type: "LANGUAGE", label: "Idiomas", key: "languages", icon: "language", source: "casting" },
      { type: "EXPERIENCE_LEVEL", label: "Experiencia", key: "experienceLevels", icon: "experience", source: "casting" },
    ]),
  },
  {
    id: "content",
    label: "Contenido",
    items: Object.freeze([
      { type: "LOCATION_CATEGORY", label: "Locaciones", key: "locationCategories", icon: "location", source: "managed" },
      { type: "EQUIPMENT_CATEGORY", label: "Equipos", key: "equipmentCategories", icon: "equipment", source: "managed" },
      { type: "PORTFOLIO_CATEGORY", label: "Portafolio", key: "portfolioCategories", icon: "portfolio", source: "managed" },
    ]),
  },
]);

const EMPTY_CATALOGS = Object.freeze({
  casting: { genders: [], skinTones: [], cultures: [], shirtSizes: [], hairColors: [], eyeColors: [], artisticProfiles: [], languages: [], experienceLevels: [] },
  managed: { locationCategories: [], equipmentCategories: [], portfolioCategories: [] },
});
const inputClass = "admin-catalog-input min-h-11 rounded-xl border border-white/15 bg-chris-surface px-3 text-white outline-none focus:border-white/40 focus-visible:ring-2 focus-visible:ring-white/20";

export function AdminCatalogsView({ catalogService, initialType = "GENDER", visibleGroupIds = ["casting", "content"], title = "Centro de catálogos" }) {
  const groups = useMemo(() => CATALOG_GROUPS.filter((group) => visibleGroupIds.includes(group.id)), [visibleGroupIds]);
  const availableItems = useMemo(() => groups.flatMap((group) => group.items), [groups]);
  const safeInitialType = availableItems.some((item) => item.type === initialType) ? initialType : availableItems[0]?.type;
  const [type, setType] = useState(safeInitialType);
  const selected = availableItems.find((item) => item.type === type) || availableItems[0];
  const selectedSource = selected?.source;
  const [catalogs, setCatalogs] = useState(EMPTY_CATALOGS);
  const loadedSourcesRef = useRef(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [draft, setDraft] = useState({ name: "", displayOrder: 0, active: true });
  const [pickerOpen, setPickerOpen] = useState(false);
  const pickerRef = useRef(null);
  const requestIdRef = useRef(0);

  const loadSource = useCallback(async (source, signal) => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError("");
    try {
      const next = source === "casting"
        ? await catalogService.getCastingCatalogsAdmin(signal)
        : await catalogService.getManagedCatalogsAdmin(signal);
      if (signal?.aborted) return;
      setCatalogs((current) => ({ ...current, [source]: { ...EMPTY_CATALOGS[source], ...next } }));
      loadedSourcesRef.current.add(source);
    } catch (loadError) {
      if (loadError?.name !== "AbortError") setError(requestErrorMessage(loadError, "No se pudieron cargar los catálogos."));
    } finally {
      if (requestId === requestIdRef.current) setLoading(false);
    }
  }, [catalogService]);

  useEffect(() => {
    if (!selectedSource || loadedSourcesRef.current.has(selectedSource)) { setLoading(false); return undefined; }
    const controller = new AbortController();
    void loadSource(selectedSource, controller.signal);
    return () => controller.abort();
  }, [loadSource, selectedSource]);

  useEffect(() => {
    if (!pickerOpen) return undefined;
    const onPointerDown = (event) => { if (!pickerRef.current?.contains(event.target)) setPickerOpen(false); };
    const onKeyDown = (event) => { if (event.key === "Escape") setPickerOpen(false); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => { document.removeEventListener("pointerdown", onPointerDown); document.removeEventListener("keydown", onKeyDown); };
  }, [pickerOpen]);

  const refresh = async () => {
    await loadSource(selected.source);
  };

  const mutate = async (operation, success) => {
    setError(""); setMessage("");
    try { await operation(); setMessage(success); await refresh(); return true; }
    catch (mutationError) { setError(requestErrorMessage(mutationError, "No se pudo guardar el catálogo.")); return false; }
  };

  const createOption = (payload) => selected.source === "casting"
    ? catalogService.createCastingCatalogOption(selected.type, payload)
    : catalogService.createManagedCatalogOption(selected.type, payload);
  const updateOption = (option, payload) => selected.source === "casting"
    ? catalogService.updateCastingCatalogOption(selected.type, option.id, payload)
    : catalogService.updateManagedCatalogOption(selected.type, option.id, payload);
  const deleteOption = (option) => selected.source === "casting"
    ? catalogService.deleteCastingCatalogOption(selected.type, option.id)
    : catalogService.deleteManagedCatalogOption(selected.type, option.id);
  const options = selected ? catalogs[selected.source][selected.key] || [] : [];

  const changeType = (nextType) => { setType(nextType); setError(""); setMessage(""); setPickerOpen(false); };

  return (
    <div className="workspace-view admin-catalogs-view">
      <ViewIntro eyebrow="Administración" title={title} copy="Administra desde un solo lugar las opciones disponibles en formularios, filtros y contenido." />
      <div className="admin-catalog-center">
        <CatalogPicker groups={groups} selected={selected} open={pickerOpen} setOpen={setPickerOpen} onChange={changeType} pickerRef={pickerRef} />
        <section className="admin-catalog-editor" aria-labelledby="admin-catalog-editor-title" aria-busy={loading ? "true" : "false"}>
          <header className="admin-catalog-editor-heading">
            <span className="admin-navigation-icon"><AdminIcon name={selected.icon} /></span>
            <div><small>{selected.source === "casting" ? "Casting" : "Contenido"}</small><h2 id="admin-catalog-editor-title">{selected.label}</h2><p>{loading ? "Cargando opciones…" : `${options.length} ${options.length === 1 ? "opción" : "opciones"}`}</p></div>
          </header>
          {error && <Notice className="my-4" role="alert" tone="danger">{error}</Notice>}
          {message && <Notice className="my-4" tone="success">{message}</Notice>}
          {selected.canCreate === false ? (
            <Notice className="my-5">Género conserva Masculino, Femenino y Prefiero no contestar. Puedes renombrar, ordenar o desactivar estas opciones, pero no crear ni eliminar.</Notice>
          ) : (
            <form className="admin-catalog-create" onSubmit={(event) => {
              event.preventDefault();
              let payload;
              try { payload = validateOption(draft); } catch (validationError) { setError(validationError.message); return; }
              void mutate(() => createOption(payload), "Opción creada.").then((saved) => { if (saved) setDraft({ name: "", displayOrder: 0, active: true }); });
            }}>
              <span className="admin-catalog-create-icon"><AdminIcon name="plus" /></span>
              <label><span>Nombre</span><input aria-label="Nombre de la opción" className={inputClass} maxLength="80" placeholder="Nueva opción" value={draft.name} onChange={(event) => setDraft((current) => ({ ...current, name: event.target.value }))} /></label>
              <label><span>Orden</span><input aria-label="Orden" className={inputClass} min="0" type="number" value={draft.displayOrder} onChange={(event) => setDraft((current) => ({ ...current, displayOrder: event.target.value }))} /></label>
              <Button type="submit"><AdminIcon name="plus" />Crear</Button>
            </form>
          )}
          {loading ? <LoadingSkeletons className="admin-catalog-loading" count={4} label="Cargando catálogos administrativos" variant="row" /> : options.length ? (
            <div className="admin-catalog-options-grid">
              {options.map((option) => <CatalogOptionCard key={option.id} option={option} canDelete={selected.canDelete !== false} onSave={(changes) => {
                let payload;
                try { payload = validateOption({ name: changes.name ?? option.name, displayOrder: changes.displayOrder ?? option.displayOrder, active: changes.active ?? option.active }); }
                catch (validationError) { setError(validationError.message); return Promise.resolve(false); }
                return mutate(() => updateOption(option, payload), "Opción actualizada.");
              }} onDelete={() => mutate(() => deleteOption(option), "Opción desactivada.")} />)}
            </div>
          ) : <EmptyState className="admin-catalog-empty" icon="＋" message="Todavía no hay opciones en este catálogo." />}
        </section>
      </div>
    </div>
  );
}

function CatalogPicker({ groups, selected, open, setOpen, onChange, pickerRef }) {
  return (
    <aside className="admin-catalog-picker" aria-label="Tipos de catálogo">
      <div className="admin-catalog-picker-mobile" ref={pickerRef}>
        <button type="button" aria-expanded={open} onClick={() => setOpen((current) => !current)}><span className="admin-navigation-icon"><AdminIcon name={selected.icon} /></span><span><small>Editar catálogo</small><strong>{selected.label}</strong></span><AdminIcon name="chevron" /></button>
        {open && <div className="admin-catalog-picker-popover"><CatalogPickerGroups groups={groups} selected={selected} onChange={onChange} headingLevel="h3" /></div>}
      </div>
      <div className="admin-catalog-picker-desktop" role="tablist" aria-label="Tipo de catálogo"><CatalogPickerGroups groups={groups} selected={selected} onChange={onChange} headingLevel="h2" /></div>
    </aside>
  );
}

function CatalogPickerGroups({ groups, selected, onChange, headingLevel: Heading }) {
  return groups.map((group) => <section key={group.id}><Heading>{group.label}</Heading>{group.items.map((item) => <button key={item.type} type="button" role="tab" aria-selected={selected.type === item.type} data-active={selected.type === item.type ? "true" : undefined} onClick={() => onChange(item.type)}><AdminIcon name={item.icon} /><span>{item.label}</span></button>)}</section>);
}

function CatalogOptionCard({ option, canDelete, onSave, onDelete }) {
  const [name, setName] = useState(option.name);
  const [displayOrder, setDisplayOrder] = useState(option.displayOrder);
  useEffect(() => { setName(option.name); setDisplayOrder(option.displayOrder); }, [option.displayOrder, option.name]);
  return (
    <article className="admin-catalog-option-card">
      <div className="admin-catalog-option-fields">
        <label><span>Nombre</span><input aria-label={`Nombre de ${option.name}`} maxLength="80" className={inputClass} value={name} onChange={(event) => setName(event.target.value)} /></label>
        <label><span>Posición</span><input aria-label={`Orden de ${option.name}`} className={inputClass} min="0" type="number" value={displayOrder} onChange={(event) => setDisplayOrder(event.target.value)} /></label>
      </div>
      <div className="admin-catalog-option-actions">
        <CheckboxField className="gap-2 text-white/65" checked={option.active} onChange={(event) => onSave({ name, displayOrder, active: event.target.checked })}>Activa</CheckboxField>
        <div><Button size="compact" variant="secondary" onClick={() => onSave({ name, displayOrder, active: option.active })}><AdminIcon name="save" />Guardar</Button>{canDelete && option.active && <Button size="compact" variant="ghost" onClick={onDelete}><AdminIcon name="disable" />Desactivar</Button>}</div>
      </div>
    </article>
  );
}

function validateOption(option) {
  const name = option.name.trim();
  const displayOrder = Number(option.displayOrder);
  if (!name || name.length > 80) throw new Error("Nombre: escribe entre 1 y 80 caracteres.");
  if (!Number.isInteger(displayOrder) || displayOrder < 0 || displayOrder > 2147483647) throw new Error("Orden: indica un entero entre 0 y 2147483647.");
  return { ...option, name, displayOrder };
}
