import { useMemo } from "react";
import { getCatalogImage } from "./catalogImages.js";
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
    <dl className={`m-0 grid gap-1.5 ${entries.length === 1 ? "grid-cols-1" : entries.length === 2 ? "grid-cols-2" : "grid-cols-3"}`} aria-label="Tarifas del talento" role="group">
      {entries.map(({ key, label, value, negotiable }) => (
        <div className="grid min-w-0 gap-0.5 rounded-lg bg-white/[0.045] px-2 py-1.5" key={key}>
          <dt className="truncate text-[0.52rem] tracking-wide text-white/38 uppercase" title={label}>{label}</dt>
          <dd className="m-0 truncate text-xs font-semibold text-white" title={`${label}: ${priceFormatter.format(value)}${negotiable ? ", negociable" : ""}`}>
            {priceFormatter.format(value)}{negotiable && <span className="ml-0.5 text-[0.62rem] text-white/45" aria-label="negociable">*</span>}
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
    <dl className={`m-0 grid gap-1.5 ${entries.length === 1 ? "grid-cols-1" : entries.length === 2 ? "grid-cols-2" : "grid-cols-3"}`} aria-label="Tarifas de la locación" role="group">
      {entries.map(({ key, label, value, negotiable }) => (
        <div className="grid min-w-0 gap-0.5 rounded-lg bg-white/[0.055] px-2 py-1.5" key={key}>
          <dt className="truncate text-[0.52rem] tracking-wide text-white/45 uppercase">{label}</dt>
          <dd className="m-0 truncate text-xs font-semibold text-white" title={`${label}: ${priceFormatter.format(value)}${negotiable ? ", negociable" : ""}`}>
            {priceFormatter.format(value)}{negotiable && <span className="ml-0.5 text-[0.62rem] text-white/50" aria-label="negociable">*</span>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function CatalogCard({ record, onViewDetails, scrollActive = false, cardKey }) {
  const images = useMemo(() => {
    if (record.images?.length) {
      if (record.isSample && record.images.length === 1) {
        const itemUrl = record.images[0].url || record.images[0];
        return Array(5).fill(null).map((_, index) => ({ id: `${record.id}-${index}`, url: itemUrl }));
      }
      return record.images;
    }
    const fallback = record.imageUrl || getCatalogImage(record.imageId);
    return fallback ? Array(5).fill(null).map((_, index) => ({ id: `${record.id || "sample"}-${index}`, url: fallback })) : [];
  }, [record]);
  const compactDetails = record.cardDetails ?? record.details?.slice(0, 2) ?? [];
  const summary = record.summary || (record.cardDetails == null ? record.details?.[2] : "");
  if (record.kind === "casting") {
    const fallback = record.imageUrl || getCatalogImage(record.imageId);
    const cover = record.coverImageUrl || record.additionalPhotos?.[0]?.url || record.fullBodyPhoto?.url || fallback;
    const avatar = record.avatarImageUrl || record.headshot?.url || fallback;
    const profile = record.artisticProfiles?.map((item) => item.name).filter(Boolean).join(" · ") || record.specialty;
    const height = Number.isFinite(Number(record.heightCm)) ? `${(Number(record.heightCm) / 100).toFixed(2)} m` : "—";
    const displayName = record.artisticName && record.fullName && record.artisticName.trim().toLocaleLowerCase() !== record.fullName.trim().toLocaleLowerCase()
      ? `${record.fullName} (${record.artisticName})`
      : record.fullName || record.artisticName || record.name;
    return (
      <article
        className={`casting-bento-card group relative min-h-72 min-w-0 overflow-hidden rounded-chris-card bg-white/3${scrollActive ? " is-scroll-active" : ""}`}
        data-bento-card-key={cardKey}
      >
        <div className="casting-bento-image absolute inset-0 bg-white/5">
          {cover ? <AsyncImage wrapperClassName="h-full w-full" className="h-full w-full object-cover" src={cover} alt={`Portada de ${record.name}`} loading="lazy" decoding="async" /> : <div className="grid h-full place-items-center text-3xl font-semibold text-white/20">{record.initials}</div>}
        </div>
        <div className="casting-bento-shade absolute inset-0" aria-hidden="true" />
        {record.isSample && <small className="absolute top-3 right-3 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[0.62rem] text-white/70 backdrop-blur-md">Ejemplo</small>}
        <div className="casting-bento-content absolute inset-x-0 bottom-0 z-10 grid min-w-0 gap-2 p-3.5 sm:p-4">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            <div className="size-12 overflow-hidden rounded-full bg-neutral-800 ring-[3px] ring-white/14" aria-label={`Foto de perfil de ${record.name}`}>
              {avatar ? <AsyncImage wrapperClassName="h-full w-full" className="h-full w-full object-cover" src={avatar} alt="" loading="lazy" decoding="async" /> : <div className="grid h-full place-items-center text-xs font-bold text-white">{record.initials}</div>}
            </div>
            <div className="min-w-0"><h2 className="m-0 truncate text-base font-semibold text-white" title={displayName}>{displayName}</h2><span className="block truncate text-[0.65rem] text-white/65" title={profile}>{profile}</span></div>
          </div>
          <ul className="m-0 flex list-none gap-1.5 p-0">
            <li className="rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{record.age ? `${record.age} años` : "Edad no indicada"}</li>
            <li className="rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{height}</li>
          </ul>
          <div className="casting-bento-reveal grid gap-1.5">
            <p className="m-0 flex min-w-0 items-center justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-[0.65rem] text-white/75 backdrop-blur-sm"><span className="shrink-0 text-[0.52rem] tracking-wide text-white/45 uppercase">Disponible</span><span className="truncate text-right" title={record.availability}>{record.availability || "Por consultar"}</span></p>
            <CastingRates rates={record.rates} fallback={record.budget} />
          </div>
          {onViewDetails && <Button className="w-full !min-h-9" size="compact" variant="secondary" onClick={() => onViewDetails(record)}>Ver detalles</Button>}
        </div>
      </article>
    );
  }
  if (record.kind === "location") {
    const fallback = record.imageUrl || getCatalogImage(record.imageId);
    const firstImage = record.images?.[0];
    const cover = (typeof firstImage === "string" ? firstImage : firstImage?.url) || fallback;
    const place = [record.cityName, record.provinceName].filter(Boolean).join(", ") || record.specialty || "Locación audiovisual";
    const category = record.category?.name || record.categoryName;
    const capacity = Number(record.productionFeatures?.maxPeople);
    return (
      <article
        className={`casting-bento-card location-bento-card group relative min-h-72 min-w-0 overflow-hidden rounded-chris-card bg-white/3${scrollActive ? " is-scroll-active" : ""}`}
        data-bento-card-key={cardKey}
      >
        <div className="casting-bento-image absolute inset-0 bg-white/5">
          {cover ? <AsyncImage wrapperClassName="h-full w-full" className="h-full w-full object-cover" src={cover} alt={`Vista principal de ${record.name}`} loading="lazy" decoding="async" /> : <div className="grid h-full place-items-center text-3xl font-semibold text-white/20">{record.initials}</div>}
        </div>
        <div className="casting-bento-shade absolute inset-0" aria-hidden="true" />
        {record.isSample && <small className="absolute top-3 right-3 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[0.62rem] text-white/70 backdrop-blur-md">Ejemplo</small>}
        <div className="casting-bento-content absolute inset-x-0 bottom-0 z-10 grid min-w-0 gap-2 p-3.5 sm:p-4">
          <div className="min-w-0">
            <span className="block truncate text-[0.65rem] text-white/65" title={place}>{place}</span>
            <h2 className="m-0 truncate text-lg font-semibold text-white" title={record.name}>{record.name}</h2>
          </div>
          {(category || Number.isFinite(capacity)) && <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {category && <li className="max-w-full truncate rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{category}</li>}
            {Number.isFinite(capacity) && <li className="rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">Hasta {capacity} personas</li>}
          </ul>}
          <div className="casting-bento-reveal grid gap-1.5">
            {record.summary && <p className="m-0 line-clamp-2 text-[0.68rem] leading-relaxed text-white/70" title={record.summary}>{record.summary}</p>}
            <p className="m-0 flex min-w-0 items-center justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-1.5 text-[0.65rem] text-white/75 backdrop-blur-sm"><span className="shrink-0 text-[0.52rem] tracking-wide text-white/45 uppercase">Disponible</span><span className="truncate text-right" title={record.availability}>{record.availability || "Por consultar"}</span></p>
            <LocationRates record={record} />
          </div>
          {onViewDetails && <Button className="w-full !min-h-9" size="compact" variant="secondary" onClick={() => onViewDetails(record)}>Ver detalles</Button>}
        </div>
      </article>
    );
  }
  if (record.kind === "equipment") {
    const fallback = record.imageUrl || getCatalogImage(record.imageId);
    const firstImage = record.images?.[0];
    const cover = (typeof firstImage === "string" ? firstImage : firstImage?.url) || fallback;
    const specifications = record.summary || record.details?.join(" · ");
    return (
      <article
        className={`casting-bento-card equipment-bento-card group relative min-h-72 min-w-0 overflow-hidden rounded-chris-card bg-white/3${scrollActive ? " is-scroll-active" : ""}`}
        data-bento-card-key={cardKey}
      >
        <div className="casting-bento-image absolute inset-0 bg-white/5">
          {cover ? <AsyncImage wrapperClassName="h-full w-full" className="h-full w-full object-cover" src={cover} alt={`Vista principal de ${record.name}`} loading="lazy" decoding="async" /> : <div className="grid h-full place-items-center text-3xl font-semibold text-white/20">{record.initials}</div>}
        </div>
        <div className="casting-bento-shade absolute inset-0" aria-hidden="true" />
        {record.isSample && <small className="absolute top-3 right-3 z-10 rounded-full bg-black/55 px-2.5 py-1 text-[0.62rem] text-white/70 backdrop-blur-md">Ejemplo</small>}
        <div className="casting-bento-content absolute inset-x-0 bottom-0 z-10 grid min-w-0 gap-2 p-3.5 sm:p-4">
          <div className="min-w-0">
            <span className="block truncate text-[0.65rem] text-white/65" title={record.specialty}>{record.specialty || "Equipo audiovisual"}</span>
            <h2 className="m-0 truncate text-lg font-semibold text-white" title={record.name}>{record.name}</h2>
          </div>
          <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
            {record.code && <li className="max-w-full truncate rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">Código {record.code}</li>}
            {record.fulfillment?.studioPickupAvailable && <li className="max-w-full truncate rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">Retiro en estudio</li>}
            {record.fulfillment?.deliveryAvailable && <li className="max-w-full truncate rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">Envío +{priceFormatter.format(record.fulfillment.deliveryFee)}</li>}
            <li className="max-w-full truncate rounded-full bg-black/38 px-2.5 py-1 text-[0.65rem] text-white/80 backdrop-blur-sm">{record.availability || "Por consultar"}</li>
          </ul>
          <div className="casting-bento-reveal grid gap-2">
            {specifications && <p className="m-0 line-clamp-3 text-[0.68rem] leading-relaxed text-white/70" title={specifications}>{specifications}</p>}
            <div className="flex items-end justify-between gap-3 rounded-lg bg-black/25 px-2.5 py-2 backdrop-blur-sm">
              <span className="text-[0.52rem] tracking-wide text-white/45 uppercase">Tarifa diaria</span>
              <strong className="text-sm text-white">{Number.isFinite(record.dailyRate) ? priceFormatter.format(record.dailyRate) : record.budget || "Por consultar"}</strong>
            </div>
          </div>
          {onViewDetails && <Button className="w-full !min-h-9" size="compact" variant="secondary" onClick={() => onViewDetails(record)}>Ver detalles</Button>}
        </div>
      </article>
    );
  }
  return (
    <article className="group grid min-w-0 overflow-hidden rounded-chris-card bg-white/3 p-3 transition-colors duration-300 hover:bg-white/6">
      <ImageCarousel images={images} alt={`${record.name}, ${record.specialty}`} />
      {record.reel?.url && <AsyncVideo wrapperClassName="mt-3 aspect-video" className="h-full w-full rounded-xl bg-black object-contain" src={record.reel.url} controls preload="metadata" aria-label={`Reel de ${record.name}`} />}
      <div className="mt-3 grid grid-cols-[auto_1fr_auto] items-center gap-3"><div className="grid size-10 place-items-center rounded-full bg-white/7 text-xs font-bold text-white" aria-hidden="true">{record.initials}</div><div className="min-w-0"><span className="block truncate text-[0.68rem] text-white/45" title={record.specialty}>{record.specialty}</span><h2 className="m-0 truncate text-base font-semibold text-white" title={record.name}>{record.name}</h2></div>{record.isSample && <small className="rounded-full bg-white/7 px-2 py-1 text-[0.62rem] text-white/45">Ejemplo</small>}</div>
      {summary && <p className="mt-3 mb-0 line-clamp-2 text-xs leading-relaxed text-white/48" title={summary}>{summary}</p>}
      {compactDetails.length > 0 && <ul className="my-3 flex min-w-0 list-none flex-wrap gap-1.5 p-0">{compactDetails.map((detail) => <li className="max-w-full truncate rounded-full bg-white/6 px-2.5 py-1.5 text-[0.68rem] text-white/55" title={detail} key={detail}>{detail}</li>)}</ul>}
      <div className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 pt-3"><p className="m-0 grid min-w-0 gap-1 text-xs text-white/65"><span className="text-[0.62rem] tracking-wide text-white/35 uppercase">Disponibilidad</span><span className="line-clamp-2" title={record.availability}>{record.availability}</span></p><strong className="line-clamp-2 max-w-36 text-right text-xs leading-relaxed text-white" title={record.budget}>{record.budget}</strong></div>
      {onViewDetails && <Button className="mt-3 w-full" size="compact" variant="secondary" onClick={() => onViewDetails(record)}>Ver detalles</Button>}
    </article>
  );
}
