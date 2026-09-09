import { LocationProductionSummary } from "./LocationProductionSummary.jsx";
import { locationRatesSummary } from "../../../domain/catalog/locationRates.js";
import { useCallback, useState } from "react";
import { useCatalogPage, CatalogLoadState } from "./useCatalogPage.jsx";
import { Button } from "../ui/Button.jsx";
import { Notice } from "../ui/Notice.jsx";
import { AsyncImage } from "../ui/AsyncImage.jsx";
import { LoadingSkeletons } from "../ui/LoadingSkeletons.jsx";

const STATUS = {
  PENDING: ["En revisión", "border-amber-300/25 bg-amber-300/10 text-amber-100"],
  APPROVED: ["Publicado", "border-emerald-300/25 bg-emerald-300/10 text-emerald-100"],
  REJECTED: ["Requiere cambios", "border-red-300/25 bg-red-300/10 text-red-100"],
};

function PlusIcon() {
  return <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>;
}

export function OwnedRecordsView({ title, description, createLabel, emptyMessage, request, onCreate, onEdit, message }) {
  const [revision, setRevision] = useState(0);
  const load = useCallback((page, signal) => request(page, signal), [request, revision]);
  const catalog = useCatalogPage(load, { debounceMs: 0 });
  return (
    <section className="grid gap-5" aria-label={title}>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="grid gap-2">
          <h2 className="m-0 text-2xl font-semibold text-white">{title}</h2>
          <p className="m-0 max-w-2xl text-sm text-chris-muted">{description}</p>
        </div>
        <Button size="compact" onClick={onCreate}><PlusIcon />{createLabel}</Button>
      </header>
      {message && <Notice role="status" tone="success">{message}</Notice>}
      {catalog.error && <div className="grid justify-items-start gap-3">
        <Notice role="alert" tone="danger">{catalog.error}</Notice>
        <Button variant="secondary" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button>
      </div>}
      {catalog.loading ? <LoadingSkeletons label={`Cargando ${title.toLowerCase()}`} variant="catalog" /> : (
        <>
          {!catalog.error && !catalog.records.length && (
            <div className="grid justify-items-start gap-4 rounded-chris-card border border-dashed border-white/15 bg-white/2 p-8">
              <h3 className="m-0 text-lg text-white">{emptyMessage}</h3>
              <p className="m-0 text-sm text-chris-muted">Tus registros aparecerán aquí, incluso mientras estén pendientes de aprobación.</p>
              <Button variant="secondary" onClick={onCreate}>Crear el primero</Button>
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {catalog.records.map((record) => {
              const name = record.artisticName || record.name || record.fullName;
              const photo = record.headshot?.url || record.media?.[0]?.url;
              const [status, tone] = STATUS[record.status] || [record.status || "Sin estado", "text-white/70"];
              const categories = record.kind === "location"
                ? (record.category ? [record.category] : record.categories?.slice(0, 1) || [])
                : record.artisticProfiles || [];
              return (
                <article key={record.id} className="flex min-w-0 flex-col overflow-hidden rounded-chris-card border border-white/10 bg-white/3" aria-label={name}>
                  <div className="relative aspect-[16/10] overflow-hidden bg-white/4">
                    {photo ? <AsyncImage alt={name} src={photo} className="h-full w-full object-cover" wrapperClassName="h-full w-full" loading="lazy" /> : <div className="grid h-full place-items-center text-4xl text-white/25" aria-label="Sin foto">{name?.slice(0, 1)}</div>}
                    <span className={`absolute bottom-3 left-3 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-xl ${tone}`}>{status}</span>
                  </div>
                  <div className="flex flex-1 flex-col gap-3 p-5">
                    <h3 className="m-0 break-words text-lg font-semibold text-white">{name}</h3>
                    {record.cityName && <p className="m-0 text-sm text-chris-muted">{[record.cityName, record.provinceName].filter(Boolean).join(" · ")}</p>}
                    <div className="flex flex-wrap gap-2">{categories.map((item) => <span className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-white/65" key={item.id}>{item.name}</span>)}</div>
                    {record.kind === "location" && <LocationProductionSummary record={record} />}
                    {record.kind === "location" && <p className="m-0 text-sm text-white">{locationRatesSummary(record)}</p>}
                    {record.status === "REJECTED" && record.rejectionReason && <Notice tone="danger"><strong>Motivo: </strong>{record.rejectionReason}</Notice>}
                    <Button className="mt-auto w-full" variant="secondary" onClick={() => onEdit(record)} aria-label={`Editar ${name}`}>Editar</Button>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
      <CatalogLoadState {...catalog} error="" onLoadMore={catalog.loadMore} />
    </section>
  );
}
