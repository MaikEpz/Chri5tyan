import { useCallback, useEffect, useState } from "react";
import { AdminDialog } from "../../components/admin/AdminDialog.jsx";
import { AdminTextInput } from "../../components/admin/AdminTextInput.jsx";
import { AdminToolbar } from "../../components/admin/AdminToolbar.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { AdminCatalogCard } from "../../components/ui/AdminCatalogCard.jsx";
import { CheckboxField } from "../../components/ui/CheckboxField.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Notice } from "../../components/ui/Notice.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { ImageCarousel } from "../../components/catalog/ImageCarousel.jsx";
import { CatalogLoadState, useCatalogPage } from "../../components/catalog/useCatalogPage.jsx";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { AsyncImage } from "../../components/ui/AsyncImage.jsx";
import { ImageField } from "../../components/forms/ImageField.jsx";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { SelectField } from "../../components/ui/SelectField.jsx";
import { classNames } from "../../components/ui/classNames.js";
import { useCenteredBentoCard } from "../../components/catalog/CatalogGrid.jsx";
import { EquipmentDetailDialog } from "../../components/catalog/EquipmentDetailDialog.jsx";

function AdminEquipmentBentoCard({
  record,
  onInspect,
  onEdit,
  onRemove,
  scrollActive = false,
  cardKey,
}) {
  const cover = record.images?.[0]?.url || (typeof record.images?.[0] === "string" ? record.images[0] : null) || record.imageUrl;
  const initials = record.name ? record.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() : "EQ";
  const eyebrow = [record.categoryName, record.code].filter(Boolean).join(" · ");

  return (
    <article
      className={classNames(
        "admin-equipment-bento-card casting-bento-card equipment-bento-card group relative min-h-72 min-w-0 overflow-hidden rounded-chris-card bg-white/3",
        scrollActive && "is-scroll-active",
      )}
      data-bento-card-key={cardKey}
    >
      <div className="casting-bento-image absolute inset-0 bg-white/5">
        {cover ? (
          <AsyncImage
            wrapperClassName="h-full w-full"
            className="h-full w-full object-cover"
            src={cover}
            alt={`Vista de ${record.name}`}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <div className="grid h-full place-items-center text-4xl font-bold text-white/20">{initials}</div>
        )}
      </div>
      <div className="casting-bento-shade absolute inset-0" aria-hidden="true" />

      {/* Top badges */}
      <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between pointer-events-none">
        {eyebrow ? (
          <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[0.62rem] text-white/75 font-medium">
            {eyebrow}
          </span>
        ) : <span />}
        <strong
          className={classNames(
            "pointer-events-auto rounded-full border backdrop-blur-md px-2.5 py-1 text-[0.68rem] font-semibold",
            record.active
              ? "border-lime-300/30 bg-lime-300/10 text-lime-200"
              : "border-white/20 bg-white/10 text-white/60",
          )}
        >
          {record.active ? "Visible" : "Oculto"}
        </strong>
      </div>

      {/* Main bottom content */}
      <div className="casting-bento-content absolute inset-x-0 bottom-0 z-10 grid min-w-0 gap-2 p-3.5 sm:p-4">
        <div className="min-w-0">
          <span className="block truncate text-[0.65rem] text-white/65" title={record.categoryName || "Equipo audiovisual"}>
            {record.categoryName || "Equipo audiovisual"}
          </span>
          <h2 className="m-0 truncate text-lg font-semibold text-white" title={record.name}>
            {record.name}
          </h2>
        </div>

        <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
          <li className="max-w-full truncate rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">
            {record.availabilityNotes || availabilityLabel(record.availabilityStatus)}
          </li>
          <li className="max-w-full truncate rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">
            {fulfillmentLabel(record.fulfillment)}
          </li>
        </ul>

        {/* Bento reveal on hover/touch */}
        <div className="casting-bento-reveal grid gap-2">
          {record.specifications && (
            <p className="m-0 line-clamp-2 text-[0.68rem] leading-relaxed text-white/70" title={record.specifications}>
              {record.specifications}
            </p>
          )}

          <div className="flex items-end justify-between gap-3 rounded-lg bg-black/35 px-2.5 py-1.5 backdrop-blur-sm">
            <span className="text-[0.52rem] tracking-wide text-white/45 uppercase">Tarifa diaria</span>
            <strong className="text-sm font-semibold text-white">
              ${Number(record.dailyRate || 0).toFixed(2)}
            </strong>
          </div>

          <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
            <Button size="compact" variant="secondary" onClick={() => onInspect(record)}>
              Ver ficha
            </Button>
            <Button size="compact" variant="secondary" onClick={() => onEdit(record)}>
              Editar ficha
            </Button>
            <Button size="compact" variant="danger" onClick={() => onRemove(record)}>
              Eliminar
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}

const EMPTY_EQUIPMENT = Object.freeze({
  name: "",
  code: "",
  categoryId: "",
  specifications: "",
  availabilityStatus: "AVAILABLE",
  availabilityNotes: "",
  dailyRate: "",
  studioPickupAvailable: true,
  deliveryAvailable: false,
  deliveryFee: "",
  active: true,
});

export function AdminEquipmentView({ catalogService }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const [bentoPattern] = useState(() => Math.floor(Math.random() * 5) + 1);
  const [revision, setRevision] = useState(0);
  const [inspectingRecord, setInspectingRecord] = useState(null);
  const [editing, setEditing] = useState(null);
  const [formValues, setFormValues] = useState(EMPTY_EQUIPMENT);
  const [retainedImages, setRetainedImages] = useState([]);
  const [newImages, setNewImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve(catalogService.getManagedCatalogsAdmin?.(controller.signal)
      ?? { equipmentCategories: [] })
      .then((catalogs) => setCategories(catalogs.equipmentCategories || []))
      .catch((error) => setFeedback(error?.message || "No se pudieron cargar las categorías."));
    return () => controller.abort();
  }, [catalogService, revision]);

  const request = useCallback(
    (page, signal) => catalogService.listEquipmentAdmin({
      q: query.trim() || undefined,
      active: active === "" ? undefined : active,
      page,
      size: 20,
      sort: "createdAt,desc",
    }, signal),
    [active, catalogService, query, revision],
  );
  const catalog = useCatalogPage(request, { preserveOnError: true });

  const openCreate = () => {
    setEditing({ isNew: true });
    setFormValues(EMPTY_EQUIPMENT);
    setRetainedImages([]);
    setNewImages([]);
    setFormError("");
  };

  const openEdit = (record) => {
    setEditing(record);
    setFormValues({
      name: record.name,
      code: record.code || "",
      categoryId: record.categoryId,
      specifications: record.specifications,
      availabilityStatus: record.availabilityStatus,
      availabilityNotes: record.availabilityNotes || "",
      dailyRate: String(record.dailyRate),
      studioPickupAvailable: record.fulfillment?.studioPickupAvailable ?? true,
      deliveryAvailable: record.fulfillment?.deliveryAvailable ?? false,
      deliveryFee: record.fulfillment?.deliveryFee == null ? "" : String(record.fulfillment.deliveryFee),
      active: record.active,
    });
    setRetainedImages(record.images || []);
    setNewImages([]);
    setFormError("");
  };

  const setValue = (field, value) => {
    setFormValues((current) => ({ ...current, [field]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    const totalImages = editing?.isNew
      ? newImages.length
      : retainedImages.length + newImages.length;

    if (totalImages < 1) {
      setFormError(editing?.isNew
        ? "Debe subir al menos 1 foto y máximo 5 fotos"
        : "Debe mantener al menos 1 foto y máximo 5 fotos");
      return;
    }
    if (totalImages > 5) {
      setFormError("Se permiten máximo 5 fotos");
      return;
    }
    if (!formValues.studioPickupAvailable && !formValues.deliveryAvailable) {
      setFormError("Debe habilitar retiro en estudio, envío o ambas modalidades.");
      return;
    }
    if (formValues.deliveryAvailable && !(Number(formValues.deliveryFee) > 0)) {
      setFormError("Ingresa un recargo de envío mayor que cero.");
      return;
    }

    const { studioPickupAvailable, deliveryAvailable, deliveryFee, ...equipmentValues } = formValues;
    const payload = {
      ...equipmentValues,
      code: formValues.code.trim().toUpperCase() || null,
      dailyRate: Number(formValues.dailyRate),
      fulfillment: {
        studioPickupAvailable,
        deliveryAvailable,
        deliveryFee: deliveryAvailable ? Number(deliveryFee) : null,
      },
      retainedImageIds: editing?.isNew
        ? undefined
        : retainedImages.map((image) => image.id),
    };
    setBusy(true);
    setFormError("");
    try {
      if (editing.isNew) await catalogService.createEquipment(payload, newImages);
      else await catalogService.updateEquipment(editing.id, payload, newImages);
      setFeedback(`Equipo ${editing.isNew ? "creado" : "actualizado"} correctamente.`);
      setEditing(null);
      setRevision((value) => value + 1);
    } catch (error) {
      setFormError(error?.message || "No se pudo guardar el equipo.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (record) => {
    if (!window.confirm(`¿Eliminar ${record.name}? Esta acción lo ocultará del catálogo.`)) return;
    setFeedback("");
    try {
      await catalogService.deleteEquipment(record.id);
      setFeedback(`${record.name} fue eliminado.`);
      setRevision((value) => value + 1);
    } catch (error) {
      setFeedback(error?.message || "No se pudo eliminar el equipo.");
    }
  };

  const recordKeys = catalog.records.map((record) => String(record.id));
  const { gridRef, centeredKey } = useCenteredBentoCard(true, recordKeys);
  const bentoLayout = catalog.records.length === 1 ? "is-single" : catalog.records.length === 2 ? "is-pair" : catalog.records.length === 3 ? "is-trio" : `is-pattern-${bentoPattern}`;

  return (
    <div className="workspace-view">
      <ViewIntro
        eyebrow="Administración"
        title="Gestión de equipos"
        copy="Crea, actualiza y retira equipos del catálogo público."
      />
      <AdminToolbar
        query={query}
        active={active}
        onQueryChange={setQuery}
        onActiveChange={setActive}
        onCreate={openCreate}
        createLabel="Nuevo equipo"
      />
      {feedback && <Notice className="my-4" tone="success">{feedback}</Notice>}
      {catalog.error && <CatalogLoadState {...catalog} hasMore={false} onLoadMore={catalog.loadMore} />}
      {!catalog.loading && !catalog.error && catalog.records.length === 0 && (
        <EmptyState message="No hay equipos para este filtro." />
      )}
      {catalog.loading ? (
        <LoadingSkeletons label="Cargando equipos administrativos" variant="admin" />
      ) : (
        <div
          ref={gridRef}
          className={`admin-grid casting-bento-grid is-equipment ${bentoLayout} p-4`}
          aria-busy={catalog.loadingMore || undefined}
        >
          {catalog.records.map((record) => {
            const recordKey = String(record.id);
            return (
              <AdminEquipmentBentoCard
                key={record.id}
                record={record}
                cardKey={recordKey}
                scrollActive={centeredKey === recordKey}
                onInspect={setInspectingRecord}
                onEdit={openEdit}
                onRemove={remove}
              />
            );
          })}
          {catalog.loadingMore && <LoadingSkeletons className="is-inline" count={3} label="Cargando más equipos" variant="admin" />}
        </div>
      )}
      {!catalog.error && <CatalogLoadState {...catalog} onLoadMore={catalog.loadMore} />}
      {editing && (
        <AdminDialog title={editing.isNew ? "Nuevo equipo" : `Editar ${editing.name}`} onClose={() => setEditing(null)} closeDisabled={busy}>
          <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={submit}>
            <AdminTextInput label="Nombre" value={formValues.name} onChange={(value) => setValue("name", value)} maxLength="140" />
            <TextField label="Código del equipo (opcional)" value={formValues.code} maxLength="50" pattern="[A-Za-z0-9][A-Za-z0-9._/-]*" placeholder="CAM-001" autoCapitalize="characters" onChange={(event) => setValue("code", event.target.value.toUpperCase())} />
            <SelectField label="Categoría" required value={formValues.categoryId} onChange={(event) => setValue("categoryId", event.target.value)}><option value="">Selecciona una categoría</option>{categories.filter((option) => option.active || option.id === formValues.categoryId).map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</SelectField>
            <SelectField label="Estado de disponibilidad" required value={formValues.availabilityStatus} onChange={(event) => setValue("availabilityStatus", event.target.value)}><option value="AVAILABLE">Disponible</option><option value="LIMITED">Disponibilidad limitada</option><option value="UNAVAILABLE">No disponible</option></SelectField>
            <AdminTextInput label="Notas de disponibilidad" value={formValues.availabilityNotes} onChange={(value) => setValue("availabilityNotes", value)} maxLength="160" />
            <AdminTextInput label="Tarifa diaria" type="number" min="0" step="0.01" value={formValues.dailyRate} onChange={(value) => setValue("dailyRate", value)} />
            <TextField className="md:col-span-2" label="Especificaciones" multiline required maxLength="4000" value={formValues.specifications} onChange={(event) => setValue("specifications", event.target.value)} />
            <fieldset className="grid gap-3 rounded-xl border border-white/10 p-4 md:col-span-2">
              <legend className="px-2 text-sm font-semibold text-white/80">Entrega del equipo</legend>
              <CheckboxField checked={formValues.studioPickupAvailable} onChange={(event) => setValue("studioPickupAvailable", event.target.checked)}>Retiro en el estudio</CheckboxField>
              <CheckboxField checked={formValues.deliveryAvailable} onChange={(event) => setValue("deliveryAvailable", event.target.checked)}>Envío disponible</CheckboxField>
              {formValues.deliveryAvailable && <TextField label="Recargo por envío" type="number" required min="0.01" step="0.01" value={formValues.deliveryFee} onChange={(event) => setValue("deliveryFee", event.target.value)} />}
              <p className="m-0 text-xs leading-5 text-white/45">Puedes habilitar una o ambas opciones. El recargo solo se suma cuando el cliente elige envío.</p>
            </fieldset>
            <CheckboxField checked={formValues.active} onChange={(event) => setValue("active", event.target.checked)}>Visible en el catálogo</CheckboxField>
            {retainedImages.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-3 md:col-span-2" aria-label="Imágenes actuales">
                {retainedImages.map((image) => (
                  <figure className="relative m-0 overflow-hidden rounded-xl bg-black/20" key={image.id}>
                    <AsyncImage wrapperClassName="aspect-4/3" className="h-full w-full object-cover" src={image.url} alt="Imagen actual del equipo" loading="lazy" decoding="async" />
                    <Button className="absolute top-2 right-2" size="icon" variant="danger" aria-label="Eliminar imagen actual" onClick={() => setRetainedImages((items) => items.filter((item) => item.id !== image.id))}>×</Button>
                  </figure>
                ))}
              </div>
            )}
            <div className="md:col-span-2">
              <ImageField
                label="Nuevas imágenes"
                hint={`${retainedImages.length + newImages.length}/5 seleccionadas (mínimo 1)`}
                files={newImages}
                onFilesChange={setNewImages}
                maxFiles={Math.max(0, 5 - retainedImages.length)}
              />
            </div>
            {formError && <Notice className="md:col-span-2" role="alert" tone="danger">{formError}</Notice>}
            <div className="flex flex-wrap justify-end gap-3 pt-2 md:col-span-2">
              <Button disabled={busy} variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button type="submit" disabled={busy}>{busy ? "Optimizando fotos y guardando…" : "Guardar equipo"}</Button>
            </div>
          </form>
        </AdminDialog>
      )}
      {inspectingRecord && (
        <EquipmentDetailDialog
          record={inspectingRecord}
          onClose={() => setInspectingRecord(null)}
        />
      )}
    </div>
  );
}

function availabilityLabel(status) {
  return { AVAILABLE: "Disponible", LIMITED: "Disponibilidad limitada", UNAVAILABLE: "No disponible" }[status] || status;
}

function fulfillmentLabel(fulfillment) {
  const methods = [];
  if (fulfillment?.studioPickupAvailable ?? true) methods.push("Retiro en estudio");
  if (fulfillment?.deliveryAvailable) methods.push(`Envío +$${Number(fulfillment.deliveryFee).toFixed(2)}`);
  return methods.join(" / ") || "Entrega por definir";
}
