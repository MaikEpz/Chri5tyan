import { useMemo, useState } from "react";
import { Dialog } from "../ui/Dialog.jsx";
import { Button } from "../ui/Button.jsx";
import { AsyncImage, AsyncVideo } from "../ui/AsyncImage.jsx";

export function PortfolioProjectDialog({ project, onClose, onOpenCasting, onOpenLocation, relationError = "", relationLoadingId = null, initialSelectedMediaId, onSelectedMediaChange }) {
  const media = useMemo(() => project.mediaItems || [], [project]);
  const [selectedId, setSelectedId] = useState(initialSelectedMediaId || media[0]?.id);
  const [fullscreen, setFullscreen] = useState(false);
  const selected = media.find((item) => item.id === selectedId) || media[0];
  const selectedIndex = Math.max(0, media.findIndex((item) => item.id === selected?.id));
  const isVideo = selected?.contentType?.startsWith("video/");
  const titleId = `portfolio-project-${project.id}`;
  const move = (direction) => {
    const nextIndex = (selectedIndex + direction + media.length) % media.length;
    setSelectedId(media[nextIndex]?.id);
    onSelectedMediaChange?.(media[nextIndex]?.id);
  };

  return <Dialog labelledBy={titleId} className="portfolio-project-dialog" onKeyDown={(event) => {
    if (event.key !== "Escape") return;
    if (fullscreen) {
      event.stopPropagation();
      setFullscreen(false);
    } else onClose();
  }}>
    <header className="portfolio-project-header"><div><span>{project.category}</span><h2 id={titleId}>{project.title}</h2></div><Button size="icon" variant="ghost" aria-label="Cerrar proyecto" onClick={onClose}>×</Button></header>
    <div className="portfolio-project-body">
      <div className="portfolio-project-media">
        <div className={`portfolio-project-stage ${fullscreen ? "is-fullscreen" : ""}`}>{selected && (isVideo
          ? <AsyncVideo key={selected.id} wrapperClassName="portfolio-project-async-media" src={selected.url} controls controlsList="nofullscreen" playsInline autoPlay preload="metadata" aria-label={`Video de ${project.title}`} errorMessage="No se pudo cargar este video" onClick={(event) => {
            const video = event.currentTarget;
            if (video.paused || video.ended) video.play().catch(() => {});
            else video.pause();
          }} />
          : <AsyncImage key={selected.id} wrapperClassName="portfolio-project-async-media" className="is-animated-photo" src={selected.url} alt={`${project.title} · fotografía seleccionada`} errorMessage="No se pudo cargar esta imagen" />)}
          <button type="button" className="portfolio-project-fullscreen" aria-label={fullscreen ? "Salir de pantalla completa" : "Ver en pantalla completa"} aria-pressed={fullscreen} onClick={() => setFullscreen((current) => !current)}>
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d={fullscreen ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"} /></svg>
          </button>
          {media.length > 1 && <>
            <button type="button" className="portfolio-project-nav is-previous" aria-label="Contenido anterior" onClick={() => move(-1)}><span aria-hidden="true">‹</span></button>
            <button type="button" className="portfolio-project-nav is-next" aria-label="Contenido siguiente" onClick={() => move(1)}><span aria-hidden="true">›</span></button>
          </>}
        </div>
      </div>
      <aside className="portfolio-project-copy">
        {project.client && <span>Cliente · {project.client}</span>}
        <p>{project.description}</p>
        {project.location && <section className="portfolio-project-relation"><small>Locación</small>{onOpenLocation
          ? <button type="button" className="portfolio-project-relation-link" disabled={Boolean(relationLoadingId)} onClick={() => onOpenLocation(project.location)}><span><strong>{project.location.name}</strong>{project.location.cityName && <small>{project.location.cityName}</small>}</span><span aria-hidden="true">›</span></button>
          : <><strong>{project.location.name}</strong>{project.location.cityName && <span>{project.location.cityName}</span>}</>}</section>}
        {project.castingProfiles?.length > 0 && <section className="portfolio-project-relation"><small>Reparto</small><div>{project.castingProfiles.map((profile) => onOpenCasting
          ? <button type="button" className="portfolio-project-person portfolio-project-person-link" disabled={Boolean(relationLoadingId)} key={profile.id} onClick={() => onOpenCasting(profile)}>{relationLoadingId === profile.id ? "Cargando…" : profile.name}<span aria-hidden="true">›</span></button>
          : <span className="portfolio-project-person" key={profile.id}>{profile.name}</span>)}</div></section>}
        {relationLoadingId === project.location?.id && <small className="portfolio-project-relation-status">Cargando locación…</small>}
        {relationError && <p className="portfolio-project-relation-error" role="alert">{relationError}</p>}
        <strong>{media.length} {media.length === 1 ? "archivo" : "archivos"}</strong>
      </aside>
      {media.length > 1 && <div className="portfolio-project-thumbnails" aria-label="Contenido del proyecto">{media.map((item, index) => <button type="button" key={item.id} className={item.id === selected?.id ? "is-active" : ""} aria-label={`Ver ${item.contentType?.startsWith("video/") ? "video" : "imagen"} ${index + 1}`} aria-pressed={item.id === selected?.id} onClick={() => { setSelectedId(item.id); onSelectedMediaChange?.(item.id); }}>{item.contentType?.startsWith("video/") ? <video src={item.url} muted preload="metadata" /> : <img src={item.url} alt="" />}<span>{item.contentType?.startsWith("video/") ? "▶" : String(index + 1).padStart(2, "0")}</span></button>)}</div>}
    </div>
  </Dialog>;
}
