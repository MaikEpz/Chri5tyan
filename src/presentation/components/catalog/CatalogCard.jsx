import { useMemo } from "react";
import { ImageCarousel } from "./ImageCarousel.jsx";
import { AsyncImage, AsyncVideo } from "../ui/AsyncImage.jsx";
import { Button } from "../ui/Button.jsx";

const CASTING_RATE_LABELS = {
  hourly: "Hora",
  halfDay: "Media jornada",
  daily: "Jornada",
};

const priceFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

function CastingRates({ rates, fallback }) {
  const entries = Object.entries(CASTING_RATE_LABELS).flatMap(([key, label]) => {
    const rate = rates?.[key];
    return rate?.value != null ? [{ key, label, ...rate }] : [];
  });
  if (!entries.length) return fallback ? <strong className="text-sm font-semibold text-white">{fallback}</strong> : <span className="text-xs text-white/35">Por consultar</span>;
  return (
    <dl className="editorial-rates" aria-label="Tarifas del talento" role="group">
      {entries.map(({ key, label, value, negotiable }) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd title={`${label}: ${priceFormatter.format(value)}${negotiable ? ", negociable" : ""}`}>
            {priceFormatter.format(value)}{negotiable && <span aria-label="negociable">*</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const LOCATION_RATE_LABELS = {
  workday: "Jornada",
  daily: "Día",
  halfDay: "Media jornada",
};

function LocationRates({ record }) {
  const entries = Object.entries(LOCATION_RATE_LABELS).flatMap(([key, label]) => {
    const rate = record.rates?.[key];
    return rate?.value != null ? [{ key, label, ...rate }] : [];
  });
  if (!entries.length && record.hourlyBudget != null) {
    entries.push({ key: "legacy-hourly", label: "Hora", value: record.hourlyBudget, negotiable: record.hourlyBudgetNegotiable });
  }
  if (!entries.length) return <span className="text-xs text-white/45">Tarifa por consultar</span>;
  return (
    <dl className="editorial-rates" aria-label="Tarifas de la locación" role="group">
      {entries.map(({ key, label, value, negotiable }) => (
        <div key={key}>
          <dt>{label}</dt>
          <dd title={`${label}: ${priceFormatter.format(value)}${negotiable ? ", negociable" : ""}`}>
            {priceFormatter.format(value)}{negotiable && <span aria-label="negociable">*</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function editorialContent(record) {
  const firstImage = record.images?.[0];
  const firstUrl = (typeof firstImage === "string" ? firstImage : firstImage?.url) || record.imageUrl;
  if (record.kind === "casting") {
    const profile = record.artisticProfiles?.map((item) => item.name).filter(Boolean).join(" · ") || record.specialty;
    const hasHeight = Number.isFinite(Number(record.heightCm));
    const differentNames = record.artisticName && record.fullName
      && record.artisticName.trim().toLocaleLowerCase() !== record.fullName.trim().toLocaleLowerCase();
    return {
      cover: record.coverImageUrl || record.additionalPhotos?.[0]?.url || record.fullBodyPhoto?.url || record.headshot?.url || record.imageUrl,
      alt: `Portada de ${record.name}`,
      title: differentNames ? `${record.fullName} (${record.artisticName})` : record.fullName || record.artisticName || record.name,
      kicker: profile,
      facts: [record.age ? `${record.age} años` : "Edad no indicada", hasHeight ? `${(Number(record.heightCm) / 100).toFixed(2)} m` : null],
      availability: record.availability || "Por consultar",
      price: <CastingRates rates={record.rates} fallback={record.budget} />,
    };
  }
  if (record.kind === "location") {
    const capacity = Number(record.productionFeatures?.maxPeople);
    return {
      cover: firstUrl,
      alt: `Vista principal de ${record.name}`,
      title: record.name,
      kicker: [record.cityName, record.provinceName].filter(Boolean).join(", ") || record.specialty || "Locación audiovisual",
      facts: [record.category?.name || record.categoryName, Number.isFinite(capacity) ? `Hasta ${capacity} personas` : null],
      summary: record.summary,
      availability: record.availability || "Por consultar",
      price: <LocationRates record={record} />,
    };
  }
  return {
    cover: firstUrl,
    alt: `Vista principal de ${record.name}`,
    title: record.name,
    kicker: record.specialty || "Equipo audiovisual",
    facts: [
      record.code ? `Código ${record.code}` : null,
      record.fulfillment?.studioPickupAvailable ? "Retiro en estudio" : null,
      record.fulfillment?.deliveryAvailable ? `Envío +${priceFormatter.format(record.fulfillment.deliveryFee)}` : null,
    ],
    summary: record.summary || record.details?.join(" · "),
    availability: record.availability || "Por consultar",
    price: (
      <dl className="editorial-rates" aria-label="Tarifa del equipo" role="group">
        <div><dt>Tarifa diaria</dt><dd>{Number.isFinite(record.dailyRate) ? priceFormatter.format(record.dailyRate) : record.budget || "Por consultar"}</dd></div>
      </dl>
    ),
  };
}

function EditorialCard({ record, onViewDetails, scrollActive, cardKey }) {
  const { alt, availability, cover, facts, kicker, price, summary, title } = editorialContent(record);
  return (
    <article className={`casting-bento-card editorial-card ${record.kind}-bento-card${scrollActive ? " is-scroll-active" : ""}`} data-bento-card-key={cardKey}>
      <div className="editorial-card-media">
        {cover
          ? <AsyncImage wrapperClassName="h-full w-full" className="h-full w-full object-cover" src={cover} alt={alt} loading="lazy" decoding="async" />
          : <div className="editorial-card-initials">{record.initials}</div>}
      </div>
      <div className="editorial-card-copy">
        <div className="editorial-card-heading">
          <h2 title={title}>{title}</h2>
          <span>{kicker}</span>
        </div>
        <ul>
          {facts.filter(Boolean).map((fact) => <li key={fact}>{fact}</li>)}
          <li title={availability}>{availability}</li>
        </ul>
        {price}
        {summary && <p title={summary}>{summary}</p>}
        {onViewDetails && <button type="button" className="editorial-card-open" onClick={() => onViewDetails(record)}>Ver detalles</button>}
      </div>
    </article>
  );
}

export function CatalogCard({ record, onViewDetails, scrollActive = false, cardKey }) {
  const images = useMemo(() => {
    if (record.images?.length) {
      return record.images;
    }
    return record.imageUrl ? [{ id: `${record.id || "catalog"}-cover`, url: record.imageUrl }] : [];
  }, [record]);
  const compactDetails = record.cardDetails ?? record.details?.slice(0, 2) ?? [];
  const summary = record.summary || (record.cardDetails == null ? record.details?.[2] : "");
  if (record.kind === "casting" || record.kind === "location" || record.kind === "equipment") {
    return <EditorialCard record={record} onViewDetails={onViewDetails} scrollActive={scrollActive} cardKey={cardKey} />;
  }
  return (
    <article className="group grid min-w-0 overflow-hidden rounded-chris-card bg-white/3 p-3 transition-colors duration-300 hover:bg-white/6">
      <ImageCarousel images={images} alt={`${record.name}, ${record.specialty}`} />
      {record.reel?.url && <AsyncVideo wrapperClassName="mt-3 aspect-video" className="h-full w-full rounded-xl bg-black object-contain" src={record.reel.url} controls preload="metadata" aria-label={`Reel de ${record.name}`} />}
      <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3"><div className="grid size-10 place-items-center rounded-full bg-white/7 text-xs font-bold text-white" aria-hidden="true">{record.initials}</div><div className="min-w-0"><span className="block truncate text-[0.68rem] text-white/45" title={record.specialty}>{record.specialty}</span><h2 className="m-0 truncate text-base font-semibold text-white" title={record.name}>{record.name}</h2></div></div>
      {summary && <p className="mt-3 mb-0 line-clamp-2 text-xs leading-relaxed text-white/48" title={summary}>{summary}</p>}
      {compactDetails.length > 0 && <ul className="my-3 flex min-w-0 list-none flex-wrap gap-1.5 p-0">{compactDetails.map((detail) => <li className="max-w-full truncate rounded-full bg-white/6 px-2.5 py-1.5 text-[0.68rem] text-white/55" title={detail} key={detail}>{detail}</li>)}</ul>}
      <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 pt-3"><p className="m-0 grid min-w-0 gap-1 text-xs text-white/65"><span className="text-[0.62rem] tracking-wide text-white/35 uppercase">Disponibilidad</span><span className="line-clamp-2" title={record.availability}>{record.availability}</span></p><strong className="line-clamp-2 max-w-36 text-right text-xs leading-relaxed text-white" title={record.budget}>{record.budget}</strong></div>
      {onViewDetails && <Button className="mt-3 w-full" size="compact" variant="secondary" onClick={() => onViewDetails(record)}>Ver detalles</Button>}
    </article>
  );
}
