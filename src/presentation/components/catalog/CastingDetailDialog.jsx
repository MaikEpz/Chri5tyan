import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "../ui/Dialog.jsx";
import { Button } from "../ui/Button.jsx";
import { AsyncVideo } from "../ui/AsyncImage.jsx";
import { ImageCarousel } from "./ImageCarousel.jsx";
import { PortfolioProjectsSection } from "./PortfolioProjectsSection.jsx";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const RATE_LABELS = Object.freeze({ hourly: "Por hora", halfDay: "Media jornada", daily: "Jornada completa" });

function names(items = []) {
  return items.map((item) => item?.name || item).filter(Boolean);
}

function Detail({ label, value }) {
  if (value == null || value === "") return null;
  return <div className="grid gap-1 rounded-xl bg-white/[0.045] p-3"><dt className="text-[0.65rem] tracking-wide text-white/35 uppercase">{label}</dt><dd className="m-0 text-sm text-white/85">{value}</dd></div>;
}

function TagList({ items }) {
  if (!items.length) return <p className="m-0 text-sm text-white/35">Información no especificada.</p>;
  return <ul className="m-0 flex list-none flex-wrap gap-2 p-0">{items.map((item) => <li key={item} className="rounded-full bg-white/[0.065] px-3 py-1.5 text-xs text-white/70">{item}</li>)}</ul>;
}

export function CastingDetailDialog({ record, onClose, preview = false, catalogService, backLabel = "" }) {
  const dialog = useRef(null);
  const displayName = record.name || record.artisticName || record.fullName || "Perfil de casting";
  const mediaGroups = useMemo(() => {
    const groups = [];
    const profilePhotos = [record.headshot, record.fullBodyPhoto, record.profilePhoto].filter(Boolean);
    const additionalPhotos = (record.additionalPhotos || []).filter(Boolean);
    const fallbackPhotos = record.images?.length
      ? record.images
      : record.media?.length
        ? record.media
        : [record.imageUrl].filter(Boolean);

    if (profilePhotos.length) groups.push({ id: "profile", label: "Fotos de perfil", type: "images", items: profilePhotos });
    if (additionalPhotos.length) groups.push({ id: "additional", label: "Adicionales", type: "images", items: additionalPhotos });
    if (!profilePhotos.length && !additionalPhotos.length && fallbackPhotos.length) groups.push({ id: "photos", label: "Fotos", type: "images", items: fallbackPhotos });
    if (record.reel?.url) groups.push({ id: "video", label: "Video", type: "video", item: record.reel });
    return groups;
  }, [record]);
  const [activeMediaId, setActiveMediaId] = useState(() => mediaGroups[0]?.id || null);
  const activeMedia = mediaGroups.find((group) => group.id === activeMediaId) || mediaGroups[0];
  const rates = Object.entries(record.rates || {}).filter(([, rate]) => rate?.value != null);
  const titleId = `casting-detail-${record.id || "profile"}`;

  useEffect(() => {
    if (!mediaGroups.some((group) => group.id === activeMediaId)) setActiveMediaId(mediaGroups[0]?.id || null);
  }, [activeMediaId, mediaGroups]);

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

  return <Dialog ref={dialog} tabIndex={-1} onKeyDown={handleKeyDown} labelledBy={titleId} className="max-w-6xl overflow-x-hidden p-0">
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/8 bg-chris-panel/95 px-4 py-3 backdrop-blur-xl sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">{preview ? "Vista previa privada" : "Perfil de casting"}</span>
        {preview && record.status && <span className="rounded-full bg-white/8 px-2.5 py-1 text-[0.65rem] font-semibold text-white/65">{record.status === "PENDING" ? "Pendiente" : record.status === "REJECTED" ? "Rechazado" : "Aprobado"}</span>}
      </div>
      {backLabel
        ? <Button size="compact" variant="ghost" aria-label={backLabel} onClick={onClose}><span aria-hidden="true">←</span> {backLabel}</Button>
        : <Button size="icon" variant="ghost" aria-label="Cerrar detalles" onClick={onClose}>×</Button>}
    </header>
    <div className="grid gap-7 p-4 sm:p-6 lg:grid-cols-[minmax(17rem,0.82fr)_minmax(0,1.18fr)] lg:gap-9">
      <div className="grid content-start gap-4">
        {mediaGroups.length > 1 && (
          <div className={`grid gap-1 rounded-xl bg-white/5 p-1 ${mediaGroups.length === 2 ? "grid-cols-2" : "grid-cols-3"}`} role="tablist" aria-label="Contenido audiovisual del perfil">
            {mediaGroups.map((group) => (
              <button
                key={group.id}
                id={`${titleId}-media-${group.id}`}
                type="button"
                role="tab"
                aria-selected={activeMedia?.id === group.id}
                aria-controls={`${titleId}-media-panel`}
                className={`min-h-10 min-w-0 rounded-lg px-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${activeMedia?.id === group.id ? "bg-white text-black" : "text-white/55 hover:bg-white/7 hover:text-white"}`}
                onClick={() => setActiveMediaId(group.id)}
              >
                <span className="block truncate">{group.label}</span>
              </button>
            ))}
          </div>
        )}
        <div id={`${titleId}-media-panel`} role="tabpanel" aria-labelledby={mediaGroups.length > 1 && activeMedia ? `${titleId}-media-${activeMedia.id}` : undefined}>
          {activeMedia?.type === "images" ? (
            <ImageCarousel key={activeMedia.id} className="!m-0 !aspect-[4/5] !w-full rounded-2xl" images={activeMedia.items} alt={`${displayName}, ${activeMedia.label.toLocaleLowerCase("es")}`} />
          ) : activeMedia?.type === "video" ? (
            <AsyncVideo key={activeMedia.item.url} wrapperClassName="aspect-[4/5] overflow-hidden rounded-2xl bg-black" className="h-full w-full bg-black object-contain" src={activeMedia.item.url} controls preload="metadata" aria-label={`Reel de ${displayName}`} />
          ) : (
            <div className="grid aspect-[4/5] place-items-center rounded-2xl bg-white/5 text-4xl font-semibold text-white/30">{record.initials}</div>
          )}
        </div>
      </div>

      <div className="grid content-start gap-7">
        <section className="grid gap-4">
          <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/55">{record.specialty || "Talento audiovisual"}</span>{record.isSample && <span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/45">Ejemplo</span>}</div>
          <div><h2 id={titleId} className="m-0 text-3xl leading-tight font-semibold sm:text-4xl">{displayName}</h2>{record.artisticName && record.fullName && record.artisticName !== record.fullName && <p className="mt-1 mb-0 text-sm text-white/40">{record.fullName}</p>}</div>
          <TagList items={names(record.artisticProfiles)} />
        </section>

        <section className="grid gap-3"><h3 className="m-0 text-sm font-semibold text-white/75">Perfil</h3><dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Detail label="Edad" value={record.age != null ? `${record.age} años` : record.details?.[0]} />
          <Detail label="Estatura" value={record.heightCm != null ? `${(record.heightCm / 100).toFixed(2)} m` : record.details?.[1]} />
          <Detail label="Experiencia" value={record.experienceLevel?.name || record.details?.[2]} />
          <Detail label="Género" value={record.gender?.name} />
          <Detail label="Tono de piel" value={record.skinTone?.name} />
          <Detail label="Cultura" value={record.culture?.name} />
        </dl></section>

        {record.aboutMe && <section className="grid gap-2"><h3 className="m-0 text-sm font-semibold text-white/75">Sobre mí</h3><p className="m-0 whitespace-pre-line text-sm leading-7 text-white/58">{record.aboutMe}</p></section>}

        <section className="grid gap-3"><h3 className="m-0 text-sm font-semibold text-white/75">Características</h3><dl className="m-0 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Detail label="Cabello" value={record.hairColor?.name} /><Detail label="Ojos" value={record.eyeColor?.name} />
          <Detail label="Camiseta" value={record.shirtSize?.name} /><Detail label="Pantalón" value={record.pantsSize} /><Detail label="Calzado" value={record.shoeSize} />
        </dl></section>

        <section className="grid gap-3"><h3 className="m-0 text-sm font-semibold text-white/75">Idiomas</h3><TagList items={names(record.languages)} /></section>

        <section className="grid gap-3 sm:grid-cols-2">
          <div className="grid content-start gap-2 rounded-2xl bg-white/[0.035] p-4"><span className="text-[0.65rem] tracking-wide text-white/35 uppercase">Disponibilidad</span><strong className="text-sm font-medium text-white/80">{record.availability || "Por confirmar"}</strong></div>
          <div className="grid content-start gap-2 rounded-2xl bg-white/[0.035] p-4"><span className="text-[0.65rem] tracking-wide text-white/35 uppercase">Tarifas referenciales</span>{rates.length ? <div className="grid gap-2">{rates.map(([unit, rate]) => <div key={unit} className="flex justify-between gap-3 text-sm"><span className="text-white/50">{RATE_LABELS[unit]}</span><strong>{usd.format(rate.value)}{rate.negotiable ? "*" : ""}</strong></div>)}</div> : <strong className="text-sm font-medium text-white/80">{record.budget || "Por confirmar"}</strong>}{rates.some(([, rate]) => rate.negotiable) && <small className="text-white/35">* Tarifa negociable</small>}</div>
        </section>

        {record.socialLinks?.length > 0 && <section className="grid gap-3"><h3 className="m-0 text-sm font-semibold text-white/75">Presencia profesional</h3><div className="flex flex-wrap gap-2">{record.socialLinks.map((link) => <a key={`${link.platform}-${link.url}`} href={link.url} target="_blank" rel="noopener noreferrer" className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs text-white/70 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white">{link.platform || "Perfil externo"} ↗</a>)}</div></section>}
        <PortfolioProjectsSection catalogService={catalogService} castingProfileId={record.id} />
      </div>
    </div>
  </Dialog>;
}
