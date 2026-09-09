import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminDialog } from "../../components/admin/AdminDialog.jsx";
import { AdminTextInput } from "../../components/admin/AdminTextInput.jsx";
import { AdminToolbar } from "../../components/admin/AdminToolbar.jsx";
import { AdminCatalogCard } from "../../components/ui/AdminCatalogCard.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { CheckboxField } from "../../components/ui/CheckboxField.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { Notice } from "../../components/ui/Notice.jsx";
import { SelectField } from "../../components/ui/SelectField.jsx";
import { CatalogLoadState, useCatalogPage } from "../../components/catalog/useCatalogPage.jsx";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { AsyncImage, AsyncVideo } from "../../components/ui/AsyncImage.jsx";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { IMAGE_UPLOAD_HINT, validateImageFile } from "../../../domain/media/imageUploadPolicy.js";
import { requestErrorMessage } from "../../components/forms/requestErrorMessage.js";

const EMPTY_ITEM = Object.freeze({ title: "", categoryId: "", client: "", description: "", active: true, locationId: "", castingProfileIds: [] });
const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
const MODERATION_LABELS = Object.freeze({ PENDING: "Pendiente", REJECTED: "Rechazado" });

function moderationSuffix(status) {
  return MODERATION_LABELS[status] ? ` · ${MODERATION_LABELS[status]}` : "";
}

export function AdminPortfolioView({ catalogService }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [values, setValues] = useState(EMPTY_ITEM);
  const [mediaEntries, setMediaEntries] = useState([]);
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [categories, setCategories] = useState([]);
  const [locations, setLocations] = useState([]);
  const [castingProfiles, setCastingProfiles] = useState([]);
  const [ordering, setOrdering] = useState(null);
  const [orderingBusy, setOrderingBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      Promise.resolve(catalogService.getManagedCatalogsAdmin?.(controller.signal) ?? { portfolioCategories: [] }),
      Promise.resolve(catalogService.listPortfolioLocations?.(controller.signal) ?? []),
      Promise.resolve(catalogService.listPortfolioCastings?.(controller.signal) ?? []),
    ]).then(([catalogs, availableLocations, availableCastings]) => {
        setCategories(catalogs.portfolioCategories || []);
        setLocations(availableLocations);
        setCastingProfiles(availableCastings);
      })
      .catch((error) => setFeedback(error?.message || "No se pudieron cargar las categorías."));
    return () => controller.abort();
  }, [catalogService, revision]);

  useEffect(() => {
    if (!categoryId) { setOrdering(null); return undefined; }
    const controller = new AbortController();
    setOrderingBusy(true);
    void catalogService.listPortfolioAdmin({ categoryId, page: 0, size: 500, sort: "displayOrder,asc" }, controller.signal)
      .then((page) => setOrdering({ categoryId, records: page.records || [], dirty: false }))
      .catch((error) => { if (error?.name !== "AbortError") setFeedback(error?.message || "No se pudo cargar el orden de la categoría."); })
      .finally(() => { if (!controller.signal.aborted) setOrderingBusy(false); });
    return () => controller.abort();
  }, [catalogService, categoryId, revision]);

  const request = useCallback((page, signal) => catalogService.listPortfolioAdmin({ q: query.trim() || undefined, categoryId: categoryId || undefined, active: active === "" ? undefined : active, page, size: 20, sort: "displayOrder,asc" }, signal), [active, catalogService, categoryId, query, revision]);
  const catalog = useCatalogPage(request, { preserveOnError: true });
  const setValue = (field, value) => setValues((current) => ({ ...current, [field]: value }));
  const openCreate = () => { setEditing({ isNew: true, mediaItems: [] }); setValues(EMPTY_ITEM); setMediaEntries([]); setFormError(""); };
  const openEdit = (record) => {
    setEditing(record);
    setValues({ title: record.title, categoryId: record.categoryId, client: record.client || "", description: record.description || "", active: record.active, locationId: record.location?.id || "", castingProfileIds: (record.castingProfiles || []).map((item) => item.id) });
    setMediaEntries((record.mediaItems || []).map((media) => ({ key: `existing:${media.id}`, kind: "existing", media })));
    setFormError("");
  };

  const submit = async (event) => {
    event.preventDefault();
    if (mediaEntries.length < 1) { setFormError("Añade al menos una imagen o un video."); return; }
    const retainedMediaIds = mediaEntries.filter((entry) => entry.kind === "existing").map((entry) => entry.media.id);
    const newEntries = mediaEntries.filter((entry) => entry.kind === "new");
    const uploadIndexes = new Map(newEntries.map((entry, index) => [entry.key, index]));
    const payload = { ...values, displayOrder: editing.isNew ? 0 : editing.displayOrder ?? 0, locationId: values.locationId || null, retainedMediaIds,
      mediaOrder: editing.isNew ? null : mediaEntries.map((entry) => entry.kind === "existing" ? { mediaId: entry.media.id, uploadIndex: null } : { mediaId: null, uploadIndex: uploadIndexes.get(entry.key) }) };
    setBusy(true); setFormError("");
    try {
      const newFiles = newEntries.map((entry) => entry.file);
      if (editing.isNew) await catalogService.createPortfolioItem(payload, newFiles);
      else await catalogService.updatePortfolioItem(editing.id, payload, newFiles);
      setFeedback(`Proyecto ${editing.isNew ? "creado" : "actualizado"} correctamente.`);
      setEditing(null); setRevision((value) => value + 1);
    } catch (error) {
      setFormError(requestErrorMessage(error, "No se pudo guardar el proyecto.", { title: "Título", categoryId: "Categoría", description: "Descripción", retainedMediaIds: "Archivos conservados", mediaOrder: "Orden multimedia", locationId: "Locación", castingProfileIds: "Reparto" }));
    } finally { setBusy(false); }
  };

  const saveOrdering = async () => {
    setOrderingBusy(true); setFeedback("");
    try {
      await catalogService.reorderPortfolioItems({ categoryId: ordering.categoryId, itemIds: ordering.records.map((record) => record.id) });
      setOrdering((current) => ({ ...current, records: current.records.map((record, index) => ({ ...record, displayOrder: index })), dirty: false }));
      setFeedback("Orden de la categoría guardado correctamente."); setRevision((value) => value + 1);
    } catch (error) { setFeedback(requestErrorMessage(error, "No se pudo guardar el orden.", { itemIds: "Proyectos", categoryId: "Categoría" })); }
    finally { setOrderingBusy(false); }
  };

  const remove = async (record) => {
    if (!window.confirm(`¿Eliminar “${record.title}”?`)) return;
    setFeedback("");
    try { await catalogService.deletePortfolioItem(record.id); setFeedback(`${record.title} fue eliminado del portafolio.`); setRevision((value) => value + 1); }
    catch (error) { setFeedback(error?.message || "No se pudo eliminar el proyecto."); }
  };

  const orderingMode = Boolean(categoryId && !query.trim() && active === "");
  const orderingReady = orderingMode && ordering?.categoryId === categoryId;

  return <div className="workspace-view">
    <ViewIntro eyebrow="Administración" title="Gestión de portafolio" copy="Agrupa fotografías y videos por proyecto y categoría." />
    <AdminToolbar query={query} active={active} additionalActiveCount={categoryId ? 1 : 0} onQueryChange={setQuery} onActiveChange={setActive} onCreate={openCreate} createLabel="Nuevo proyecto">
      <SelectField label="Categoría" value={categoryId} onChange={(event) => setCategoryId(event.target.value)}><option value="">Todas</option>{categories.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</SelectField>
    </AdminToolbar>
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-3">
      <small className="text-white/50">{!categoryId ? "Selecciona una categoría para organizar directamente el orden público de sus proyectos." : orderingMode ? "Arrastra las tarjetas: el primer proyecto será el primero que verá el público en esta categoría." : "Limpia la búsqueda y el filtro de estado para editar el orden completo de esta categoría."}</small>
      {orderingMode && <Button disabled={orderingBusy || !orderingReady || !ordering.dirty} onClick={saveOrdering}>{orderingBusy ? "Guardando…" : "Guardar cambios de orden"}</Button>}
    </div>
    {feedback && <Notice className="my-4" tone="success">{feedback}</Notice>}
    {orderingMode ? <>
      {orderingBusy && !orderingReady ? <LoadingSkeletons label="Cargando orden de proyectos" variant="admin" /> : orderingReady && ordering.records.length === 0 ? <EmptyState message="No hay proyectos en esta categoría." /> : orderingReady && <SortablePortfolioGrid records={ordering.records} onChange={(records) => setOrdering((current) => ({ ...current, records, dirty: true }))} onEdit={openEdit} onRemove={remove} />}
    </> : <>
      {catalog.error && <CatalogLoadState {...catalog} hasMore={false} onLoadMore={catalog.loadMore} />}
      {!catalog.loading && !catalog.error && catalog.records.length === 0 && <EmptyState message="No hay proyectos para este filtro." />}
      {catalog.loading ? <LoadingSkeletons label="Cargando portafolio administrativo" variant="admin" /> : <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3" aria-busy={catalog.loadingMore || undefined}>
        {catalog.records.map((record) => <AdminCatalogCard key={record.id} active={record.active} eyebrow={record.categoryName} title={record.title} description={record.description} meta={`${record.mediaItems?.length || 0} archivos`} actions={<><Button size="compact" variant="secondary" onClick={() => openEdit(record)}>Editar</Button><Button size="compact" variant="danger" onClick={() => remove(record)}>Eliminar</Button></>}><PortfolioMedia record={record} /></AdminCatalogCard>)}
        {catalog.loadingMore && <LoadingSkeletons className="is-inline" count={3} label="Cargando más proyectos" variant="admin" />}
      </div>}
      {!catalog.error && <CatalogLoadState {...catalog} onLoadMore={catalog.loadMore} />}
    </>}
    {editing && <AdminDialog title={editing.isNew ? "Nuevo proyecto" : `Editar ${editing.title}`} onClose={() => setEditing(null)} closeDisabled={busy}>
      <form className="grid grid-cols-1 gap-4 md:grid-cols-2" onSubmit={submit}>
        <AdminTextInput label="Título" maxLength="140" value={values.title} onChange={(value) => setValue("title", value)} />
        <SelectField label="Categoría" required value={values.categoryId} onChange={(event) => setValue("categoryId", event.target.value)}><option value="">Selecciona una categoría</option>{categories.filter((option) => option.active || option.id === values.categoryId).map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</SelectField>
        <AdminTextInput label="Cliente o marca (opcional)" maxLength="120" value={values.client} onChange={(value) => setValue("client", value)} />
        <SelectField label="Locación del proyecto (opcional)" value={values.locationId} onChange={(event) => setValue("locationId", event.target.value)}><option value="">Sin locación asociada</option>{locations.map((location) => <option key={location.id} value={location.id}>{location.name}{location.cityName ? ` · ${location.cityName}` : ""}{moderationSuffix(location.status)}</option>)}</SelectField>
        <label className="grid gap-2 text-xs text-white/60 md:col-span-2"><span>Descripción</span><textarea className="min-h-32 rounded-xl border border-white/15 bg-chris-surface px-3.5 py-3 text-sm text-white outline-none focus:border-white/40" required maxLength="3000" value={values.description} onChange={(event) => setValue("description", event.target.value)} /></label>
        <fieldset className="grid gap-3 rounded-xl border border-white/10 bg-white/[0.025] p-4 md:col-span-2">
          <legend className="px-1 text-xs text-white/60">Actores y actrices participantes (opcional)</legend>
          {castingProfiles.length ? <div className="grid gap-3 sm:grid-cols-2">{castingProfiles.map((profile) => <CheckboxField key={profile.id} checked={values.castingProfileIds.includes(profile.id)} onChange={(event) => setValue("castingProfileIds", event.target.checked ? [...values.castingProfileIds, profile.id] : values.castingProfileIds.filter((id) => id !== profile.id))}>{profile.artisticName || profile.fullName}{moderationSuffix(profile.status)}</CheckboxField>)}</div> : <small className="text-xs text-white/35">No existen perfiles de casting disponibles.</small>}
          <small className="text-xs text-white/35">Los registros pendientes o rechazados solo aparecerán públicamente después de ser aprobados.</small>
        </fieldset>
        <CheckboxField checked={values.active} onChange={(event) => setValue("active", event.target.checked)}>Visible en el portafolio</CheckboxField>
        <MultiMediaField entries={mediaEntries} onChange={setMediaEntries} />
        {formError && <Notice className="md:col-span-2" role="alert" tone="danger">{formError}</Notice>}
        <div className="flex flex-wrap justify-end gap-3 pt-2 md:col-span-2"><Button disabled={busy} variant="secondary" onClick={() => setEditing(null)}>Cancelar</Button><Button type="submit" disabled={busy}>{busy ? "Preparando archivos y guardando…" : "Guardar proyecto"}</Button></div>
      </form>
    </AdminDialog>}
  </div>;
}

function PortfolioMedia({ record }) {
  const media = record.featuredMedia || record.mediaItems?.[0] || record.media;
  if (!media) return null;
  return media.contentType?.startsWith("video/") ? <AsyncVideo wrapperClassName="aspect-video" className="h-full w-full bg-black object-cover" src={media.url} poster={record.cover?.url} controls preload="metadata" aria-label={`Video ${record.title}`} /> : <AsyncImage wrapperClassName="aspect-video" className="h-full w-full bg-black object-cover" src={media.url} alt={record.title} loading="lazy" decoding="async" />;
}

function MultiMediaField({ entries, onChange }) {
  const [selectionError, setSelectionError] = useState("");
  const [draggedKey, setDraggedKey] = useState(null);
  const total = entries.length;
  const videos = entries.filter((entry) => mediaOf(entry).contentType?.startsWith("video/")).length;
  const selectFiles = (event) => {
    setSelectionError(""); const selected = [...(event.target.files || [])];
    try {
      selected.forEach((file) => { if (file.type.startsWith("image/")) validateImageFile(file); else if (!VIDEO_TYPES.includes(file.type)) throw new Error("Selecciona imágenes o videos MP4, WebM o MOV."); else if (file.size > 40 * 1024 * 1024) throw new Error("Cada video debe pesar como máximo 40 MB."); });
      if (entries.length + selected.length > 20) throw new Error("Se permiten máximo 20 archivos por proyecto.");
      if (videos + selected.filter((file) => VIDEO_TYPES.includes(file.type)).length > 5) throw new Error("Se permiten máximo 5 videos por proyecto.");
      onChange([...entries, ...selected.map((file) => ({ key: newMediaKey(), kind: "new", file }))]);
    } catch (error) { setSelectionError(error.message); }
    event.target.value = "";
  };
  return <section className="grid gap-3 md:col-span-2">
    <label className="grid gap-2 text-xs text-white/60"><span>Fotografías y videos</span><input className="min-h-12 w-full rounded-xl border border-white/15 bg-chris-surface px-3.5 py-3 text-sm text-white file:mr-3 file:rounded-lg file:border-0 file:bg-white file:px-3 file:py-1.5 file:font-semibold file:text-black" type="file" multiple accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" onChange={selectFiles} /></label>
    <small className="text-xs text-chris-subtle">{IMAGE_UPLOAD_HINT} Máximo 20 archivos en total y 5 videos de hasta 40 MB.</small><span className="text-xs text-white/45">{total}/20 archivos · {videos}/5 videos</span>
    {selectionError && <small role="alert" className="text-xs text-chris-danger">{selectionError}</small>}
    <small className="text-xs text-white/55">Arrastra para ordenar. El archivo marcado como “Portada” será el primero que se muestre.</small>
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{entries.map((entry, index) => <SortableMediaPreview key={entry.key} entry={entry} index={index} total={entries.length} draggedKey={draggedKey} onDragStart={setDraggedKey} onDrop={(targetKey) => { onChange(moveByKey(entries, draggedKey, targetKey)); setDraggedKey(null); }} onMove={(direction) => onChange(moveAt(entries, index, index + direction))} onRemove={() => onChange(entries.filter((item) => item.key !== entry.key))} />)}</div>
  </section>;
}

function SortableMediaPreview({ entry, index, total, draggedKey, onDragStart, onDrop, onMove, onRemove }) {
  const fileUrl = useMemo(() => entry.kind === "new" ? URL.createObjectURL(entry.file) : null, [entry]);
  useEffect(() => () => { if (fileUrl) URL.revokeObjectURL(fileUrl); }, [fileUrl]);
  const media = entry.kind === "new" ? { url: fileUrl, contentType: entry.file.type } : entry.media;
  const label = entry.kind === "new" ? entry.file.name : "Archivo actual";
  return <div draggable className={`rounded-xl border ${draggedKey === entry.key ? "border-white/60 opacity-60" : "border-white/10"}`} onDragStart={() => onDragStart(entry.key)} onDragEnd={() => onDragStart(null)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onDrop(entry.key); }}>
    <MediaPreview media={media} label={label} featured={index === 0} onRemove={onRemove} />
    <div className="flex items-center justify-between gap-1 px-2 pb-2"><span className="cursor-grab text-xs text-white/45" aria-hidden="true">⠿ Arrastrar</span><div className="flex gap-1"><Button size="icon" variant="ghost" disabled={index === 0} aria-label={`Subir ${label} ${index + 1}`} onClick={() => onMove(-1)}>↑</Button><Button size="icon" variant="ghost" disabled={index === total - 1} aria-label={`Bajar ${label} ${index + 1}`} onClick={() => onMove(1)}>↓</Button></div></div>
  </div>;
}

function MediaPreview({ media, label, featured, onRemove }) {
  const video = media.contentType?.startsWith("video/");
  return <figure className="relative m-0 overflow-hidden rounded-t-xl bg-black">{video ? <video className="aspect-video h-full w-full object-cover" src={media.url} muted controls preload="metadata" /> : <img className="aspect-video h-full w-full object-cover" src={media.url} alt="" />}{featured && <span className="absolute top-2 left-2 rounded-full bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-black">Portada</span>}<figcaption className="truncate px-2 py-1.5 text-xs text-white/55">{label}</figcaption><Button className="absolute top-2 right-2" size="icon" variant="danger" aria-label={`Eliminar ${label}`} onClick={onRemove}>×</Button></figure>;
}

function mediaOf(entry) { return entry.kind === "new" ? { contentType: entry.file.type } : entry.media; }
function newMediaKey() { return `new:${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`}`; }
function moveAt(items, from, to) {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next;
}
function moveByKey(items, sourceKey, targetKey) {
  if (!sourceKey || sourceKey === targetKey) return items;
  return moveAt(items, items.findIndex((item) => item.key === sourceKey), items.findIndex((item) => item.key === targetKey));
}
function SortablePortfolioGrid({ records, onChange, onEdit, onRemove }) {
  const [draggedId, setDraggedId] = useState(null);
  return <ol className="m-0 grid list-none grid-cols-1 gap-4 p-0 md:grid-cols-2 xl:grid-cols-3" aria-label="Orden público de los proyectos">{records.map((record, index) => <li key={record.id} draggable className={`grid gap-2 rounded-2xl border p-2 transition ${draggedId === record.id ? "border-white/60 opacity-60" : "border-white/10"}`} onDragStart={(event) => { if (event.target.closest?.("button")) { event.preventDefault(); return; } setDraggedId(record.id); }} onDragEnd={() => setDraggedId(null)} onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); onChange(moveById(records, draggedId, record.id)); setDraggedId(null); }}>
    <div className="flex items-center justify-between gap-2 px-1"><span className="cursor-grab text-xs font-semibold text-white/55"><span aria-hidden="true">⠿</span> Posición {index + 1}</span><div className="flex gap-1"><Button size="icon" variant="ghost" disabled={index === 0} aria-label={`Subir ${record.title}`} onClick={() => onChange(moveAt(records, index, index - 1))}>↑</Button><Button size="icon" variant="ghost" disabled={index === records.length - 1} aria-label={`Bajar ${record.title}`} onClick={() => onChange(moveAt(records, index, index + 1))}>↓</Button></div></div>
    <AdminCatalogCard active={record.active} eyebrow={record.categoryName} title={record.title} description={record.description} meta={`${record.mediaItems?.length || 0} archivos · ${record.active ? "Visible" : "Oculto"}`} actions={<><Button size="compact" variant="secondary" onClick={() => onEdit(record)}>Editar</Button><Button size="compact" variant="danger" onClick={() => onRemove(record)}>Eliminar</Button></>}><PortfolioMedia record={record} /></AdminCatalogCard>
  </li>)}</ol>;
}
function moveById(items, sourceId, targetId) {
  if (!sourceId || sourceId === targetId) return items;
  return moveAt(items, items.findIndex((item) => item.id === sourceId), items.findIndex((item) => item.id === targetId));
}
