import { LocationProductionDialog } from "./LocationProductionDialog.jsx";
import { LocationProductionSummary } from "../../components/catalog/LocationProductionSummary.jsx";
import { LocationRatesDialog } from "./LocationRatesDialog.jsx";
import { locationRatesSummary } from "../../../domain/catalog/locationRates.js";
import { formatLocationAvailability } from "../../../domain/catalog/locationAvailability.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { classNames } from "../../components/ui/classNames.js";
import { CollapsibleFilters } from "../../components/ui/CollapsibleFilters.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { EmptyState } from "../../components/ui/EmptyState.jsx";
import { FilterPills } from "../../components/ui/FilterPills.jsx";
import { Notice } from "../../components/ui/Notice.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { ImageCarousel } from "../../components/catalog/ImageCarousel.jsx";
import { AsyncImage, AsyncVideo } from "../../components/ui/AsyncImage.jsx";
import { CatalogLoadState, useCatalogPage } from "../../components/catalog/useCatalogPage.jsx";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { Tabs } from "../../components/layout/Tabs.jsx";
import { requestErrorMessage } from "../../components/forms/requestErrorMessage.js";
import { ViewIntro } from "../../components/layout/ViewIntro.jsx";
import { useCenteredBentoCard } from "../../components/catalog/CatalogGrid.jsx";
import { CastingDetailDialog } from "../../components/catalog/CastingDetailDialog.jsx";
import { LocationDetailDialog } from "../../components/catalog/LocationDetailDialog.jsx";
import { AdminIcon } from "../../components/admin/AdminIcon.jsx";

const RESOURCE_TABS = Object.freeze([
  ["casting", "Casting"],
  ["location", "Locaciones"],
]);

const STATUS_FILTERS = Object.freeze([
  ["PENDING", "Pendientes"],
  ["APPROVED", "Aprobados"],
  ["REJECTED", "Rechazados"],
  ["", "Todos"],
]);

const STATUS_LABELS = Object.freeze({
  PENDING: "Pendiente",
  APPROVED: "Aprobado",
  REJECTED: "Rechazado",
});

const STATUS_STYLES = Object.freeze({
  PENDING: "border-amber-300/20 bg-amber-300/8 text-amber-100",
  APPROVED: "border-lime-300/20 bg-lime-300/8 text-lime-100",
  REJECTED: "border-red-300/20 bg-red-300/8 text-red-100",
});

const dateFormatter = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "medium",
  timeStyle: "short",
});

const moneyFormatter = new Intl.NumberFormat("es-EC", {
  style: "currency",
  currency: "USD",
});

function formatDate(value) {
  if (!value) return "Fecha no disponible";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Fecha no disponible" : dateFormatter.format(date);
}

function formatMoney(value) {
  return moneyFormatter.format(Number(value || 0));
}

function formatRate(rate, unit) {
  if (!rate) return null;
  return `${formatMoney(rate.value)} / ${unit}${rate.negotiable ? " · Negociable" : ""}`;
}

function recordTitle(record) {
  return record.kind === "casting" ? (record.artisticName || record.fullName) : record.name;
}

function getRecordCover(record) {
  if (record.kind === "casting") {
    const firstMedia = record.media?.[0];
    const mediaUrl = typeof firstMedia === "string" ? firstMedia : firstMedia?.url;
    return (
      record.coverImageUrl ||
      record.headshot?.url ||
      mediaUrl ||
      record.additionalPhotos?.[0]?.url ||
      record.fullBodyPhoto?.url ||
      record.imageUrl
    );
  }
  const firstMedia = record.media?.[0] || record.images?.[0];
  return (
    (typeof firstMedia === "string" ? firstMedia : firstMedia?.url) ||
    record.imageUrl
  );
}

function getRecordAvatar(record) {
  if (record.kind === "casting") {
    const firstMedia = record.media?.[0];
    const mediaUrl = typeof firstMedia === "string" ? firstMedia : firstMedia?.url;
    return (
      record.avatarImageUrl ||
      record.headshot?.url ||
      mediaUrl ||
      record.imageUrl
    );
  }
  return null;
}

function getRecordInitials(record) {
  if (record.initials) return record.initials;
  const name = recordTitle(record);
  if (!name) return "CH";
  return name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
}

function recordFacts(record) {
  if (record.kind === "casting") {
    return [
      ["Nombre completo", record.fullName],
      ["Nombre artístico", record.artisticName],
      ["Correo de contacto", record.contactEmail],
      ["Redes sociales", record.socialLinks?.map((link) => `${link.platform}: ${link.url}`).join(" · ")],
      ["Edad", `${record.age} años`],
      ["Género", record.gender?.name],
      ["Altura", `${record.heightCm} cm`],
      ["Talla de camiseta", record.shirtSize?.name],
      ["Talla de pantalón", record.pantsSize],
      ["Talla de zapatos", record.shoeSize],
      ["Color de cabello", record.hairColor?.name],
      ["Color de ojos", record.eyeColor?.name],
      ["Tono de piel", record.skinTone?.name],
      ["Cultura", record.culture?.name],
      ["Perfiles artísticos", record.artisticProfiles?.map((item) => item.name).join(", ")],
      ["Idiomas", record.languages?.map((item) => item.name).join(", ")],
      ["Nivel de experiencia", record.experienceLevel?.name],
      ["Sobre mí", record.aboutMe],
      ["Disponibilidad", record.availability],
      ["Tarifa por hora", formatRate(record.rates?.hourly, "hora")],
      ["Tarifa por media jornada", formatRate(record.rates?.halfDay, "media jornada")],
      ["Tarifa por jornada completa", formatRate(record.rates?.daily, "jornada completa")],
    ];
  }

  return [
    ["Dirección", record.address],
    ["Tipo de locación", record.category?.name || record.categories?.[0]?.name || "Sin clasificar"],
    ["Provincia", record.provinceName || record.provinceId || "—"],
    ["Ciudad", record.cityName || record.city],
    ["Descripción", record.description],
    ["Disponibilidad", formatLocationAvailability(record.availability)],
    ["Tarifas referenciales", locationRatesSummary(record)],
  ];
}

function ModerationCard({
  record,
  onApprove,
  onReject,
  onEditRates,
  onEditProduction,
  onInspect,
  onEdit,
  scrollActive = false,
  cardKey,
}) {
  const title = recordTitle(record);
  const cover = getRecordCover(record);
  const avatar = getRecordAvatar(record);
  const initials = getRecordInitials(record);

  return (
    <article
      className={classNames(
        "admin-moderation-card casting-bento-card group relative min-h-72 min-w-0 overflow-hidden rounded-chris-card bg-white/3",
        record.kind === "location" && "location-bento-card",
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
            alt={`Vista de ${title}`}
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
        <span className="rounded-full bg-black/60 backdrop-blur-md px-2.5 py-1 text-[0.62rem] text-white/70 font-medium">
          {formatDate(record.createdAt)}
        </span>
        <strong
          className={classNames(
            "pointer-events-auto rounded-full border backdrop-blur-md px-2.5 py-1 text-[0.68rem] font-semibold",
            STATUS_STYLES[record.status] || "border-white/10 text-white/60",
          )}
        >
          {STATUS_LABELS[record.status] || record.status}
        </strong>
      </div>

      {/* Main bottom content */}
      <div className="casting-bento-content absolute inset-x-0 bottom-0 z-10 grid min-w-0 gap-2 p-3.5 sm:p-4">
        {record.kind === "casting" ? (
          <>
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
              <div className="size-11 overflow-hidden rounded-full bg-neutral-800 ring-2 ring-white/20 shrink-0" aria-label={`Foto de perfil de ${title}`}>
                {avatar ? (
                  <AsyncImage wrapperClassName="h-full w-full" className="h-full w-full object-cover" src={avatar} alt="" loading="lazy" decoding="async" />
                ) : (
                  <div className="grid h-full place-items-center text-xs font-bold text-white">{initials}</div>
                )}
              </div>
              <div className="min-w-0">
                <h2 className="m-0 truncate text-base font-semibold text-white" title={title}>{title}</h2>
                <span className="block truncate text-[0.65rem] text-white/65">
                  {record.artisticProfiles?.map((item) => item.name).filter(Boolean).join(" · ") || record.specialty || "Talento casting"}
                </span>
              </div>
            </div>
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {record.age && <li className="rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{record.age} años</li>}
              {record.heightCm && <li className="rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{(Number(record.heightCm) / 100).toFixed(2)} m</li>}
              {record.gender?.name && <li className="rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{record.gender.name}</li>}
            </ul>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <span className="block truncate text-[0.65rem] text-white/65">
                {[record.cityName, record.provinceName].filter(Boolean).join(", ") || record.city || "Locación"}
              </span>
              <h2 className="m-0 truncate text-lg font-semibold text-white" title={title}>{title}</h2>
            </div>
            <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {(record.category?.name || record.categories?.[0]?.name) && (
                <li className="max-w-full truncate rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">
                  {record.category?.name || record.categories?.[0]?.name}
                </li>
              )}
              {record.productionFeatures?.maxPeople && (
                <li className="rounded-full bg-black/40 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">
                  Hasta {record.productionFeatures.maxPeople} personas
                </li>
              )}
            </ul>
          </>
        )}

        {/* Bento reveal on hover/touch */}
        <div className="casting-bento-reveal grid gap-2">
          {record.kind === "casting" ? (
            <>
              {record.availability && (
                <p className="m-0 flex min-w-0 items-center justify-between gap-2 rounded-lg bg-black/35 px-2.5 py-1.5 text-[0.65rem] text-white/75 backdrop-blur-sm">
                  <span className="shrink-0 text-[0.52rem] tracking-wide text-white/45 uppercase">Disponible</span>
                  <span className="truncate text-right" title={record.availability}>{record.availability}</span>
                </p>
              )}
              {(record.rates?.hourly?.value != null || record.rates?.halfDay?.value != null || record.rates?.daily?.value != null) && (
                <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg bg-black/35 px-2.5 py-1.5 backdrop-blur-sm text-xs text-white/80">
                  <span className="text-[0.52rem] tracking-wide text-white/45 uppercase">Tarifas</span>
                  <div className="flex items-center gap-2 font-medium text-[0.68rem]">
                    {record.rates.hourly?.value != null && <span>${record.rates.hourly.value}<span className="text-white/45 text-[0.55rem]">/h</span></span>}
                    {record.rates.halfDay?.value != null && <span>${record.rates.halfDay.value}<span className="text-white/45 text-[0.55rem]">/media</span></span>}
                    {record.rates.daily?.value != null && <span>${record.rates.daily.value}<span className="text-white/45 text-[0.55rem]">/día</span></span>}
                  </div>
                </div>
              )}
            </>
          ) : (
            <>
              {record.availability && (
                <p className="m-0 flex min-w-0 items-center justify-between gap-2 rounded-lg bg-black/35 px-2.5 py-1.5 text-[0.65rem] text-white/75 backdrop-blur-sm">
                  <span className="shrink-0 text-[0.52rem] tracking-wide text-white/45 uppercase">Disponible</span>
                  <span className="truncate text-right" title={formatLocationAvailability(record.availability)}>{formatLocationAvailability(record.availability)}</span>
                </p>
              )}
              {locationRatesSummary(record) && (
                <div className="flex items-center justify-between gap-2 rounded-lg bg-black/35 px-2.5 py-1.5 backdrop-blur-sm text-xs text-white/80">
                  <span className="text-[0.52rem] tracking-wide text-white/45 uppercase">Tarifas</span>
                  <span className="truncate text-right text-[0.68rem] font-medium" title={locationRatesSummary(record)}>{locationRatesSummary(record)}</span>
                </div>
              )}
            </>
          )}

          {record.status === "REJECTED" && record.rejectionReason && (
            <p className="m-0 line-clamp-2 rounded-lg bg-red-500/15 border border-red-500/20 px-2.5 py-1 text-[0.65rem] text-red-200" title={record.rejectionReason}>
              <strong>Rechazo:</strong> {record.rejectionReason}
            </p>
          )}

          <div className="mt-1 flex flex-wrap items-center justify-end gap-1.5">
            <Button size="compact" variant="secondary" onClick={() => onInspect(record)}>
              Ver ficha
            </Button>
            <Button size="compact" variant="secondary" onClick={() => onEdit(record)}>
              Editar ficha
            </Button>
            {record.status !== "REJECTED" && (
              <Button size="compact" variant="danger" onClick={() => onReject(record)}>
                Rechazar
              </Button>
            )}
            {record.status !== "APPROVED" && (
              <Button size="compact" onClick={() => onApprove(record)}>
                Aprobar
              </Button>
            )}
            {record.kind === "location" && (
              <>
                <button type="button" className="sr-only" onClick={() => onEditProduction(record)}>
                  Editar producción
                </button>
                <button type="button" className="sr-only" onClick={() => onEditRates(record)}>
                  Editar tarifas
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

function ModerationDialog({ decision, busy, error, reason, onReasonChange, onCancel, onConfirm }) {
  const dialogRef = useRef(null);
  const isRejecting = decision?.type === "reject";
  const title = decision ? recordTitle(decision.record) : "";

  useEffect(() => {
    if (!decision) return undefined;
    dialogRef.current?.focus();
    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !busy) onCancel();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [busy, decision, onCancel]);

  if (!decision) return null;

  return (
    <Dialog ref={dialogRef} className="max-w-xl p-6" labelledBy="moderation-dialog-title" tabIndex="-1">
        <Button className="absolute top-4 right-4" disabled={busy} size="icon" variant="ghost" aria-label="Cerrar confirmación" onClick={onCancel}><AdminIcon name="close" /></Button>
        <span className="text-xs font-bold tracking-[0.16em] text-chris-accent uppercase">{isRejecting ? "Rechazar registro" : "Aprobar registro"}</span>
        <h2 className="my-2 pr-12 text-2xl font-semibold" id="moderation-dialog-title">{title}</h2>
        {isRejecting ? (
          <TextField
            className="mt-5"
            label="Motivo del rechazo"
            hint={`${reason.length}/500`}
            multiline
            aria-label="Motivo del rechazo"
            autoFocus
            maxLength="500"
            required
            value={reason}
            onChange={(event) => onReasonChange(event.target.value)}
            placeholder="Explica qué debe corregirse antes de volver a enviarlo."
          />
        ) : (
          <p className="text-chris-muted">El registro quedará visible inmediatamente en el catálogo público.</p>
        )}
        {error && <Notice className="mt-4" role="alert" tone="danger">{error}</Notice>}
        <div className="mt-5 flex flex-wrap justify-end gap-3 pt-2">
          <Button disabled={busy} variant="secondary" onClick={onCancel}>Cancelar</Button>
          <Button
            variant={isRejecting ? "danger" : "primary"}
            disabled={busy || (isRejecting && !reason.trim())}
            onClick={onConfirm}
          >
            {busy ? "Guardando…" : isRejecting ? "Confirmar rechazo" : "Confirmar aprobación"}
          </Button>
        </div>
    </Dialog>
  );
}

export function AdminModerationView({
  catalogService,
  user = null,
  runProtected = null,
  CastingEditor = null,
  LocationEditor = null,
  initialResource = "casting",
  hideResourceTabs = false,
}) {
  const [editingRecord, setEditingRecord] = useState(null);
  const [editingProduction, setEditingProduction] = useState(null);
  const [editingRates, setEditingRates] = useState(null);
  const [inspectingRecord, setInspectingRecord] = useState(null);
  const [bentoPattern] = useState(() => Math.floor(Math.random() * 5) + 1);
  const [resource, setResource] = useState(initialResource);
  const [status, setStatus] = useState("PENDING");
  const [query, setQuery] = useState("");
  const [revision, setRevision] = useState(0);
  const [decision, setDecision] = useState(null);
  const [reason, setReason] = useState("");
  const [moderating, setModerating] = useState(false);
  const [moderationError, setModerationError] = useState("");
  const [feedback, setFeedback] = useState("");
  const [localDecisions, setLocalDecisions] = useState(() => new Map());

  const request = useCallback(
    (page, signal) => {
      const parameters = {
        q: query.trim() || undefined,
        status: status || undefined,
        page,
        size: 20,
        sort: "createdAt,desc",
      };
      return resource === "casting"
        ? catalogService.listCastingModeration(parameters, signal)
        : catalogService.listLocationsModeration(parameters, signal);
    },
    [catalogService, query, resource, revision, status],
  );
  const catalog = useCatalogPage(request);

  const openDecision = (type, record) => {
    setDecision({ type, record });
    setReason("");
    setModerationError("");
    setFeedback("");
  };

  const closeDecision = useCallback(() => {
    if (moderating) return;
    setDecision(null);
    setReason("");
    setModerationError("");
  }, [moderating]);

  const confirmDecision = async () => {
    if (!decision || moderating) return;
    const rejecting = decision.type === "reject";
    const trimmedReason = reason.trim();
    if (rejecting && !trimmedReason) {
      setModerationError("Debes ingresar un motivo para el rechazo.");
      return;
    }

    setModerating(true);
    setModerationError("");
    const payload = {
      status: rejecting ? "REJECTED" : "APPROVED",
      reason: rejecting ? trimmedReason : null,
    };

    try {
      if (decision.record.kind === "casting") {
        await catalogService.moderateCasting(decision.record.id, payload);
      } else {
        await catalogService.moderateLocation(decision.record.id, payload);
      }
      setFeedback(`${recordTitle(decision.record)} fue ${rejecting ? "rechazado" : "aprobado"}.`);
      setLocalDecisions((current) => new Map(current).set(decision.record.id, payload));
      setDecision(null);
      setReason("");
      setRevision((value) => value + 1);
    } catch (submitError) {
      setModerationError(requestErrorMessage(submitError, "No se pudo actualizar el registro."));
    } finally {
      setModerating(false);
    }
  };

  const visibleRecords = catalog.records
    .map((record) => {
      const localDecision = localDecisions.get(record.id);
      return localDecision
        ? {
          ...record,
          status: localDecision.status,
          rejectionReason: localDecision.reason,
        }
        : record;
    })
    .filter((record) => (
      record.kind === resource && (!status || record.status === status)
    ));

  const bentoLayout = visibleRecords.length === 1 ? "is-single" : visibleRecords.length === 2 ? "is-pair" : visibleRecords.length === 3 ? "is-trio" : `is-pattern-${bentoPattern}`;
  const recordKeys = visibleRecords.map((record) => String(record.id));
  const { gridRef, centeredKey } = useCenteredBentoCard(true, recordKeys);

  if (editingRecord) {
    if (editingRecord.kind === "casting") {
      if (!CastingEditor) return null;
      return (
        <div className="workspace-view">
          <CastingEditor
            catalogService={catalogService}
            user={user || { role: "ADMIN" }}
            runProtected={runProtected || ((fn) => Promise.resolve().then(fn))}
            initialProfile={editingRecord}
            onCloseEdit={() => {
              setEditingRecord(null);
              setRevision((v) => v + 1);
            }}
          />
        </div>
      );
    }
    if (!LocationEditor) return null;
    return (
      <div className="workspace-view">
        <LocationEditor
          catalogService={catalogService}
          user={user || { role: "ADMIN" }}
          runProtected={runProtected || ((fn) => Promise.resolve().then(fn))}
          initialRecord={editingRecord}
          onCloseEdit={() => {
            setEditingRecord(null);
            setRevision((v) => v + 1);
          }}
        />
      </div>
    );
  }

  return (
    <div className="workspace-view">
      <ViewIntro
        eyebrow="Administración"
        title="Moderación de registros"
        copy="Revisa la información enviada antes de publicarla en el catálogo."
      />
      {!hideResourceTabs && (
        <Tabs
          label="Tipo de registro"
          value={resource}
          onChange={(value) => {
            setResource(value);
            setFeedback("");
          }}
          items={RESOURCE_TABS}
        />
      )}

      <CollapsibleFilters
        activeCount={Number(Boolean(query.trim())) + Number(Boolean(status))}
        className="my-6"
        contentClassName="grid gap-4 p-4 lg:grid-cols-[minmax(16rem,1fr)_auto] lg:items-end"
        label="Filtros de moderación"
      >
        <TextField label="Buscar registros" type="search" placeholder={resource === "casting" ? "Nombre del actor" : "Nombre o ciudad"} value={query} onChange={(event) => setQuery(event.target.value)} />
        <FilterPills label="Estado" items={STATUS_FILTERS} value={status} onChange={(value) => { setStatus(value); setFeedback(""); }} />
      </CollapsibleFilters>

      {feedback && <Notice className="my-4" tone="success">{feedback}</Notice>}
      {catalog.error && <CatalogLoadState {...catalog} hasMore={false} onLoadMore={catalog.loadMore} />}

      {!catalog.loading && visibleRecords.length === 0 && !catalog.error && (
        <EmptyState icon="✓" message="No hay registros para este filtro." />
      )}

      {catalog.loading ? (
        <LoadingSkeletons label="Cargando registros de moderación" variant="moderation" />
      ) : (
        <div
          ref={gridRef}
          className={`admin-moderation-grid casting-bento-grid is-${resource} ${bentoLayout} p-4`}
          aria-busy={catalog.loadingMore || undefined}
        >
          {visibleRecords.map((record) => {
            const recordKey = String(record.id);
            return (
              <ModerationCard
                key={record.id}
                record={record}
                cardKey={recordKey}
                scrollActive={centeredKey === recordKey}
                onInspect={setInspectingRecord}
                onEdit={setEditingRecord}
                onEditProduction={setEditingProduction}
                onEditRates={setEditingRates}
                onApprove={(selected) => openDecision("approve", selected)}
                onReject={(selected) => openDecision("reject", selected)}
              />
            );
          })}
          {catalog.loadingMore && <LoadingSkeletons className="is-inline" count={3} label="Cargando más registros" variant="moderation" />}
        </div>
      )}
      {!catalog.error && <CatalogLoadState {...catalog} onLoadMore={catalog.loadMore} />}

      {editingProduction && <LocationProductionDialog key={editingProduction.id} record={editingProduction} catalogService={catalogService} onClose={() => setEditingProduction(null)} onSaved={() => { setEditingProduction(null); setRevision((value) => value + 1); setFeedback("Características y restricciones actualizadas."); }} />}
      {editingRates && <LocationRatesDialog key={editingRates.id} record={editingRates} catalogService={catalogService} onClose={() => setEditingRates(null)} onSaved={() => { setEditingRates(null); setRevision((value) => value + 1); setFeedback("Tarifas referenciales actualizadas."); }} />}
      {inspectingRecord && inspectingRecord.kind === "casting" && (
        <CastingDetailDialog
          record={{
            ...inspectingRecord,
            headshot: inspectingRecord.headshot || (inspectingRecord.media?.[0] ? { url: inspectingRecord.media[0].url || inspectingRecord.media[0] } : null),
            additionalPhotos: inspectingRecord.additionalPhotos?.length ? inspectingRecord.additionalPhotos : (inspectingRecord.media?.slice(1).map((m, i) => ({ id: m.id || `m-${i}`, url: m.url || m })) || []),
            images: inspectingRecord.images?.length ? inspectingRecord.images : (inspectingRecord.media || []),
          }}
          catalogService={catalogService}
          onClose={() => setInspectingRecord(null)}
        />
      )}
      {inspectingRecord && inspectingRecord.kind === "location" && (
        <LocationDetailDialog
          record={{
            ...inspectingRecord,
            images: inspectingRecord.images?.length ? inspectingRecord.images : (inspectingRecord.media || []),
          }}
          catalogService={catalogService}
          onClose={() => setInspectingRecord(null)}
        />
      )}
      <ModerationDialog
        decision={decision}
        busy={moderating}
        error={moderationError}
        reason={reason}
        onReasonChange={setReason}
        onCancel={closeDecision}
        onConfirm={confirmDecision}
      />
    </div>
  );
}
