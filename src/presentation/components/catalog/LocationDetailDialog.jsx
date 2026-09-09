import { useEffect, useMemo, useRef } from "react";
import { Dialog } from "../ui/Dialog.jsx";
import { Button } from "../ui/Button.jsx";
import { ImageCarousel } from "./ImageCarousel.jsx";
import { LocationProductionSummary } from "./LocationProductionSummary.jsx";
import { getCatalogImage } from "./catalogImages.js";
import { googleMapsUrl } from "../../../domain/catalog/locationMap.js";
import { PortfolioProjectsSection } from "./PortfolioProjectsSection.jsx";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const RATE_LABELS = Object.freeze({ workday: "Jornada", daily: "Día", halfDay: "Media jornada" });

function Detail({ label, value }) {
  if (value == null || value === "") return null;
  return <div className="grid gap-1 rounded-xl bg-white/[0.045] p-3"><dt className="text-[0.65rem] tracking-wide text-white/35 uppercase">{label}</dt><dd className="m-0 text-sm text-white/85">{value}</dd></div>;
}

export function LocationDetailDialog({ record, onClose, catalogService, backLabel = "" }) {
  const dialog = useRef(null);
  const titleId = `location-detail-${record.id || "space"}`;
  const images = useMemo(() => record.images?.length ? record.images : [record.imageUrl || getCatalogImage(record.imageId)].filter(Boolean), [record]);
  const rates = Object.entries(record.rates || {}).filter(([, rate]) => rate?.value != null);
  const legacyHourlyRate = !rates.length && record.hourlyBudget != null
    ? { value: record.hourlyBudget, negotiable: record.hourlyBudgetNegotiable }
    : null;
  const hasProductionDetails = [record.productionFeatures, record.restrictions]
    .some((section) => section && Object.values(section).some((value) => value != null));
  const mapsUrl = googleMapsUrl(record.mapLocation);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === "Escape") onClose();
    if (event.key !== "Tab") return;
    const controls = [...dialog.current.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')];
    if (!controls.length) return;
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  const place = [record.cityName, record.provinceName].filter(Boolean).join(", ") || record.specialty;
  const category = record.category?.name || record.categoryName;
  return <Dialog ref={dialog} tabIndex={-1} onKeyDown={handleKeyDown} labelledBy={titleId} className="max-w-6xl overflow-x-hidden p-0">
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/8 bg-chris-panel/95 px-4 py-3 backdrop-blur-xl sm:px-6">
      <span className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">Ficha de locación</span>
      {backLabel
        ? <Button size="compact" variant="ghost" aria-label={backLabel} onClick={onClose}><span aria-hidden="true">←</span> {backLabel}</Button>
        : <Button size="icon" variant="ghost" aria-label="Cerrar detalles" onClick={onClose}>×</Button>}
    </header>
    <div className="grid gap-7 p-4 sm:p-6 lg:grid-cols-[minmax(20rem,1.05fr)_minmax(0,0.95fr)] lg:gap-9">
      <div className="grid content-start gap-4">
        {images.length ? <ImageCarousel className="!m-0 !aspect-[4/3] !w-full rounded-2xl" images={images} alt={`Galería de ${record.name}`} /> : <div className="grid aspect-[4/3] place-items-center rounded-2xl bg-white/5 text-4xl font-semibold text-white/30">{record.initials}</div>}
      </div>
      <div className="grid content-start gap-6">
        <section className="grid gap-3">
          <div className="flex flex-wrap gap-2">{category && <span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/60">{category}</span>}{record.isSample && <span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/45">Ejemplo</span>}</div>
          <div><h2 id={titleId} className="m-0 text-3xl leading-tight font-semibold sm:text-4xl">{record.name}</h2>{place && <p className="mt-1 mb-0 text-sm text-white/45">{place}</p>}</div>
          {record.summary && <p className="m-0 whitespace-pre-line text-sm leading-7 text-white/58">{record.summary}</p>}
        </section>

        <dl className="m-0 grid grid-cols-2 gap-2">
          <Detail label="Disponibilidad" value={record.availability || "Por confirmar"} />
          <Detail label="Dirección" value={record.address} />
          <Detail label="Capacidad" value={record.productionFeatures?.maxPeople != null ? `Hasta ${record.productionFeatures.maxPeople} personas` : null} />
          <Detail label="Área" value={record.productionFeatures?.areaSqm != null ? `${record.productionFeatures.areaSqm} m²` : null} />
        </dl>
        {mapsUrl && (
          <a className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-white/6 px-4 text-sm font-semibold text-white no-underline transition-colors hover:bg-white/10" href={mapsUrl} target="_blank" rel="noreferrer">
            Abrir ubicación en Google Maps
          </a>
        )}

        <section className="grid gap-3 rounded-2xl bg-white/[0.035] p-4">
          <h3 className="m-0 text-sm font-semibold text-white/75">Tarifas referenciales</h3>
          {rates.length > 0 ? <div className="grid gap-2">{rates.map(([unit, rate]) => <div key={unit} className="flex justify-between gap-3 text-sm"><span className="text-white/50">{RATE_LABELS[unit] || unit}</span><strong>{usd.format(rate.value)}{rate.negotiable ? "*" : ""}</strong></div>)}</div>
            : legacyHourlyRate ? <div className="flex justify-between gap-3 text-sm"><span className="text-white/50">Por hora</span><strong>{usd.format(legacyHourlyRate.value)}{legacyHourlyRate.negotiable ? "*" : ""}</strong></div>
              : <span className="text-sm text-white/45">Por confirmar</span>}
          {(rates.some(([, rate]) => rate.negotiable) || legacyHourlyRate?.negotiable) && <small className="text-white/35">* Tarifa negociable</small>}
        </section>

        {hasProductionDetails && <LocationProductionSummary record={record} defaultOpen />}
        <PortfolioProjectsSection catalogService={catalogService} locationId={record.id} />
      </div>
    </div>
  </Dialog>;
}
