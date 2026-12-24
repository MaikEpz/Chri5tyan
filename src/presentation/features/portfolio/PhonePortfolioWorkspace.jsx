import chrisLogoUrl from "../../../assets/branding/chris-logo.svg";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getMotion } from "../../motion.js";
import { AsyncImage, AsyncVideo } from "../../components/ui/AsyncImage.jsx";
import { PortfolioProjectDialog } from "../../components/catalog/PortfolioProjectDialog.jsx";
import { LocationDetailDialog } from "../../components/catalog/LocationDetailDialog.jsx";
import { CastingDetailDialog } from "../../components/catalog/CastingDetailDialog.jsx";

const ALL_CATEGORIES = "Todo";
const CATEGORY_BY_TYPE = Object.freeze({ reel: "Reel", spot: "Comercial", cinema: "Cine" });
const PHOTO_MOTION_VARIANTS = 5;
const PROJECT_SWIPE_MIN_DISTANCE = 56;
const PROJECT_SWIPE_AXIS_RATIO = 1.2;
const PROJECT_SWIPE_MAX_DURATION_MS = 900;

function photoMotionVariant(projectId, index) {
  const seed = String(projectId ?? index);
  let hash = index + 1;
  for (let position = 0; position < seed.length; position += 1) hash = ((hash * 31) + seed.charCodeAt(position)) >>> 0;
  return (hash % PHOTO_MOTION_VARIANTS) + 1;
}

function normalizePortfolioProject(item) {
  const legacyFeatured = item.featuredMedia || item.media;
  const inferredFeatured = legacyFeatured && !legacyFeatured.contentType
    ? { ...legacyFeatured, contentType: item.type === "VIDEO" ? "video/mp4" : "image/jpeg" }
    : legacyFeatured;
  const inferredCover = item.cover && !item.cover.contentType ? { ...item.cover, contentType: "image/jpeg" } : item.cover;
  const fallbackMedia = [
    inferredFeatured,
    inferredCover,
    ...(item.images || []),
  ].filter(Boolean);
  const mediaItems = item.mediaItems?.length
    ? item.mediaItems
    : fallbackMedia.filter((media, index, list) => media.url && list.findIndex((candidate) => candidate.url === media.url) === index);
  const featured = mediaItems[0];
  const poster = mediaItems.find((media) => media.contentType?.startsWith("image/"));
  return {
    ...item,
    category: CATEGORY_BY_TYPE[item.type] || item.category || item.categoryName,
    portfolioType: featured?.contentType?.startsWith("video/") ? "VIDEO" : "PHOTO",
    mediaItems,
    videoUrl: featured?.contentType?.startsWith("video/") ? featured.url : null,
    posterUrl: poster?.url || featured?.url,
  };
}

export function PhonePortfolioWorkspace({ catalogService, interactive = true, requestedProjectSlug = null, routeSource = "internal", onBack, onReady, onProjectChange = () => {} }) {
  const feedRef = useRef(null);
  const videoRefs = useRef(new Map());
  const mountedInactiveRef = useRef(!interactive);
  const readyNotifiedRef = useRef(false);
  const [extendedFeedReady, setExtendedFeedReady] = useState(interactive);
  const [activeId, setActiveId] = useState(null);
  const [failedVideoIds, setFailedVideoIds] = useState(() => new Set());
  const [isMuted, setIsMuted] = useState(true);
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);
  const [dynamicProjects, setDynamicProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedProjectMediaId, setSelectedProjectMediaId] = useState(null);
  const [relatedDetail, setRelatedDetail] = useState(null);
  const [relationLoadingId, setRelationLoadingId] = useState(null);
  const [relationError, setRelationError] = useState("");
  const [directProjectStatus, setDirectProjectStatus] = useState("");
  const relationRequestRef = useRef(null);
  const allProjects = dynamicProjects;
  const categories = useMemo(() => [...new Set(allProjects.map((item) => item.category).filter(Boolean))], [allProjects]);
  const projects = activeCategory === ALL_CATEGORIES ? allProjects : allProjects.filter((item) => item.category === activeCategory);
  const renderedProjects = extendedFeedReady ? projects : projects.slice(0, 1);
  const projectKey = renderedProjects.map((item) => item.id).join("|");
  const notifyReady = useCallback(() => { if (!readyNotifiedRef.current) { readyNotifiedRef.current = true; onReady?.(); } }, [onReady]);

  useEffect(() => () => relationRequestRef.current?.abort(), []);

  useEffect(() => {
    if (routeSource !== "external") return undefined;
    relationRequestRef.current?.abort();
    setRelatedDetail(null);
    setRelationError("");
    if (!requestedProjectSlug) {
      setSelectedProject(null);
      setSelectedProjectMediaId(null);
      setDirectProjectStatus("");
      return undefined;
    }

    const controller = new AbortController();
    setDirectProjectStatus("Abriendo proyecto…");
    const request = catalogService?.getPortfolioBySlug
      ? catalogService.getPortfolioBySlug(requestedProjectSlug, controller.signal)
      : Promise.reject(Object.assign(new Error("Este proyecto no está disponible."), { status: 404 }));
    void request.then((record) => {
      if (controller.signal.aborted) return;
      const project = normalizePortfolioProject(record);
      setDynamicProjects((current) => current.some((item) => item.id === project.id) ? current : [project, ...current]);
      setActiveCategory(ALL_CATEGORIES);
      setActiveId(project.id);
      setSelectedProjectMediaId(null);
      setSelectedProject(project);
      setDirectProjectStatus("");
    }).catch((error) => {
      if (error?.name === "AbortError") return;
      setSelectedProject(null);
      setDirectProjectStatus("Este proyecto no está disponible.");
    });
    return () => controller.abort();
  }, [catalogService, requestedProjectSlug, routeSource]);

  const openRelatedDetail = useCallback(async (kind, reference) => {
    relationRequestRef.current?.abort();
    const controller = new AbortController();
    relationRequestRef.current = controller;
    setRelationError("");
    setRelationLoadingId(reference.id);
    try {
      const loader = kind === "location" ? catalogService?.getLocation : catalogService?.getCasting;
      const record = loader ? await loader.call(catalogService, reference.id, controller.signal) : reference;
      if (!controller.signal.aborted) setRelatedDetail({ kind, record });
    } catch (error) {
      if (error?.name !== "AbortError") setRelationError(error?.message || "No se pudieron cargar los detalles.");
    } finally {
      if (!controller.signal.aborted) setRelationLoadingId(null);
    }
  }, [catalogService]);

  useEffect(() => {
    if (!interactive || extendedFeedReady) return undefined;
    let idleId = null;
    const timeout = window.setTimeout(() => {
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(() => setExtendedFeedReady(true), { timeout: 650 });
      else setExtendedFeedReady(true);
    }, 650);
    return () => { window.clearTimeout(timeout); if (idleId !== null) window.cancelIdleCallback?.(idleId); };
  }, [extendedFeedReady, interactive]);

  useEffect(() => {
    if (!interactive || !catalogService?.listPortfolio) return undefined;
    let controller;
    const load = () => {
      controller = new AbortController();
      void catalogService.listPortfolio({ page: 0, size: 100, sort: "displayOrder,asc" }, controller.signal).then((page) => {
        const records = page.records.map(normalizePortfolioProject);
        setDynamicProjects(records);
        setActiveCategory((current) => current && records.some((item) => item.category === current)
          ? current
          : ALL_CATEGORIES);
        setActiveId((current) => current && records.some((item) => item.id === current)
          ? current
          : records[0]?.id ?? null);
        if (!records.length) notifyReady();
      }).catch((error) => { if (error?.name !== "AbortError") { setDynamicProjects([]); notifyReady(); } });
    };
    const timeout = mountedInactiveRef.current ? window.setTimeout(load, 700) : null;
    if (timeout === null) load();
    return () => { if (timeout !== null) window.clearTimeout(timeout); controller?.abort(); };
  }, [catalogService, interactive, notifyReady]);

  useEffect(() => {
    if (!categories.length || activeCategory === ALL_CATEGORIES || categories.includes(activeCategory)) return;
    setActiveCategory(ALL_CATEGORIES);
    setActiveId(allProjects[0]?.id ?? null);
  }, [activeCategory, allProjects, categories]);

  const registerVideo = useCallback((id, video) => { if (video) videoRefs.current.set(id, video); else videoRefs.current.delete(id); }, []);
  const pauseAllVideos = useCallback(() => videoRefs.current.forEach((video) => video.pause()), []);
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed || typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible?.intersectionRatio >= 0.6) setActiveId(visible.target.dataset.referenceId);
    }, { root: feed, threshold: [0.6, 0.75, 0.9] });
    feed.querySelectorAll("[data-reference-id]").forEach((slide) => observer.observe(slide));
    return () => observer.disconnect();
  }, [projectKey]);

  useEffect(() => {
    videoRefs.current.forEach((video, id) => {
      video.muted = isMuted;
      if (!interactive || id !== activeId || failedVideoIds.has(id) || selectedProject || document.visibilityState === "hidden") video.pause();
      else video.play().catch(() => {});
    });
  }, [activeId, failedVideoIds, interactive, isMuted, selectedProject]);

  const activeProject = allProjects.find((item) => item.id === activeId);
  const activeHasVideo = Boolean(activeProject?.videoUrl && !failedVideoIds.has(activeId));
  const changeCategory = (category) => {
    pauseAllVideos();
    setActiveCategory(category);
    setActiveId(allProjects.find((item) => category === ALL_CATEGORIES || item.category === category)?.id ?? null);
    feedRef.current?.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  return <div className="phone-portfolio-workspace">
    <header className="phone-feed-controls">
      <button className="phone-feed-back" type="button" onClick={() => { pauseAllVideos(); onBack(); }}><span>Volver</span></button>
      <button className="phone-feed-brand" type="button" aria-label="Chri5tyan, ir a la pantalla inicial" onClick={() => { pauseAllVideos(); onBack(); }}><img src={chrisLogoUrl} alt="" aria-hidden="true" /></button>
      <div className="phone-feed-actions">
      {categories.length > 0 && <PortfolioCategorySelect categories={[ALL_CATEGORIES, ...categories]} value={activeCategory} onChange={changeCategory} />}
      {activeHasVideo && <button className="phone-feed-audio" type="button" aria-label={isMuted ? "Activar sonido" : "Silenciar video"} aria-pressed={!isMuted} onClick={() => setIsMuted((value) => !value)}><span aria-hidden="true">{isMuted ? "Sonido" : "Silenciar"}</span></button>}
      </div>
    </header>
    {directProjectStatus && <p className="phone-portfolio-route-status" role={directProjectStatus === "Abriendo proyecto…" ? "status" : "alert"}>{directProjectStatus}</p>}
    <main ref={feedRef} className="phone-video-feed" aria-label={activeCategory === ALL_CATEGORIES ? "Portafolio" : `Portafolio · ${activeCategory}`}>
      {renderedProjects.map((project, index) => <PortfolioFeedSlide key={project.id} active={project.id === activeId} index={index} project={project} onMediaReady={notifyReady} registerVideo={registerVideo} onVideoError={(id) => setFailedVideoIds((current) => new Set(current).add(id))} onOpen={() => { pauseAllVideos(); setSelectedProjectMediaId(null); setRelationError(""); setDirectProjectStatus(""); setSelectedProject(project); if (project.publicSlug) onProjectChange(project.publicSlug); }} />)}
      {!renderedProjects.length && <p className="phone-portfolio-empty">No hay proyectos publicados.</p>}
    </main>
    {renderedProjects.length > 1 && <nav className="portfolio-index" aria-label="Lista de proyectos">
      {renderedProjects.map((project) => <button key={project.id} type="button" data-active={project.id === activeId} onClick={() => {
        const slide = [...feedRef.current.querySelectorAll("[data-reference-id]")].find((node) => node.dataset.referenceId === project.id);
        slide?.scrollIntoView?.({ behavior: getMotion() === "full" ? "smooth" : "auto" });
      }}>{project.title}</button>)}
    </nav>}
    {selectedProject && !relatedDetail && <PortfolioProjectDialog
      project={selectedProject}
      initialSelectedMediaId={selectedProjectMediaId}
      onSelectedMediaChange={setSelectedProjectMediaId}
      relationError={relationError}
      relationLoadingId={relationLoadingId}
      onOpenLocation={(location) => openRelatedDetail("location", location)}
      onOpenCasting={(casting) => openRelatedDetail("casting", casting)}
      onClose={() => { relationRequestRef.current?.abort(); setRelationError(""); setSelectedProject(null); setSelectedProjectMediaId(null); onProjectChange(null); }}
    />}
    {relatedDetail?.kind === "location" && <LocationDetailDialog catalogService={catalogService} record={relatedDetail.record} backLabel="Volver al proyecto" onClose={() => setRelatedDetail(null)} />}
    {relatedDetail?.kind === "casting" && <CastingDetailDialog catalogService={catalogService} record={relatedDetail.record} backLabel="Volver al proyecto" onClose={() => setRelatedDetail(null)} />}
  </div>;
}

function PortfolioCategorySelect({ categories, onChange, value }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef(new Map());

  useEffect(() => {
    if (!open) return undefined;
    const closeFromOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeFromOutside);
    return () => document.removeEventListener("pointerdown", closeFromOutside);
  }, [open]);

  const focusOption = (category) => window.requestAnimationFrame(() => optionRefs.current.get(category)?.focus());
  const openAt = (category) => {
    setOpen(true);
    focusOption(category);
  };
  const choose = (category) => {
    onChange(category);
    setOpen(false);
    triggerRef.current?.focus();
  };
  const moveOptionFocus = (current, step) => {
    const index = categories.indexOf(current);
    focusOption(categories[(index + step + categories.length) % categories.length]);
  };

  return <div ref={rootRef} className={`phone-feed-category-select ${open ? "is-open" : ""}`}>
    <button
      ref={triggerRef}
      type="button"
      className="phone-feed-category-trigger"
      role="combobox"
      aria-label="Categoría del portafolio"
      aria-controls="portfolio-category-options"
      aria-expanded={open}
      aria-haspopup="listbox"
      onClick={() => setOpen((current) => !current)}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
          event.preventDefault();
          openAt(value);
        }
      }}
    >
      <span className="phone-feed-category-copy"><small>Categoría</small><strong>{value}</strong></span>
      <span className="phone-feed-category-chevron" aria-hidden="true" />
    </button>
    {open && <div id="portfolio-category-options" className="phone-feed-category-options" role="listbox" aria-label="Categorías disponibles">
      {categories.map((category) => <button
        key={category}
        ref={(node) => { if (node) optionRefs.current.set(category, node); else optionRefs.current.delete(category); }}
        type="button"
        role="option"
        aria-selected={category === value}
        className={category === value ? "is-selected" : ""}
        onClick={() => choose(category)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            moveOptionFocus(category, event.key === "ArrowDown" ? 1 : -1);
          } else if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            focusOption(event.key === "Home" ? categories[0] : categories.at(-1));
          } else if (event.key === "Escape") {
            event.preventDefault();
            setOpen(false);
            triggerRef.current?.focus();
          }
        }}
      ><span>{category}</span><span className="phone-feed-category-check" aria-hidden="true">✓</span></button>)}
    </div>}
  </div>;
}

function PortfolioFeedSlide({ active, index, onMediaReady, onVideoError, onOpen, project, registerVideo }) {
  const swipeRef = useRef(null);
  const [orientation, setOrientation] = useState("");
  const readOrientation = (width, height) => { if (width && height) setOrientation(width >= height ? "landscape" : "portrait"); };
  const featured = project.mediaItems?.[0];
  const legacyVideoUrl = project.videoUrl;
  const featuredIsVideo = featured
    ? featured.contentType?.startsWith("video/")
    : project.portfolioType === "VIDEO" && Boolean(legacyVideoUrl);
  const videoUrl = featuredIsVideo ? featured?.url || legacyVideoUrl : null;
  const imageUrl = featuredIsVideo ? null : featured?.url || project.posterUrl;
  const photoMotion = imageUrl ? `is-animated-photo photo-motion-${photoMotionVariant(project.id, index)}${active ? " is-motion-active" : ""}` : "";
  const beginSwipe = (event) => {
    if (event.pointerType !== "touch" || event.button > 0 || event.target.closest?.("button, a, input, select, textarea")) return;
    swipeRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, startedAt: Date.now() };
  };
  const finishSwipe = (event) => {
    const gesture = swipeRef.current;
    swipeRef.current = null;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - gesture.x;
    const deltaY = event.clientY - gesture.y;
    const horizontal = Math.abs(deltaX) >= Math.abs(deltaY) * PROJECT_SWIPE_AXIS_RATIO;
    if (deltaX <= -PROJECT_SWIPE_MIN_DISTANCE && horizontal
      && Date.now() - gesture.startedAt <= PROJECT_SWIPE_MAX_DURATION_MS) onOpen();
  };
  return <article className="phone-video-slide" data-orientation={orientation || undefined} data-reference-id={project.id} aria-label={`${project.title}, ${project.category}`} onPointerDown={beginSwipe} onPointerUp={finishSwipe} onPointerCancel={() => { swipeRef.current = null; }}>
    {imageUrl && <AsyncImage wrapperClassName="phone-video-poster-frame" className={`phone-video-poster phone-feed-media-contain ${photoMotion}`} src={imageUrl} alt="" decoding="async" loading={index === 0 ? "eager" : "lazy"} onReady={(image) => { readOrientation(image.naturalWidth, image.naturalHeight); if (active) onMediaReady(); }} />}
    {videoUrl && (active
      ? <AsyncVideo wrapperClassName="phone-video-poster-frame" mediaRef={(video) => registerVideo(project.id, video)} className="phone-feed-video phone-feed-media-contain" src={videoUrl} muted playsInline loop preload="auto" errorMessage="No se pudo cargar este video" onReady={(video) => { readOrientation(video.videoWidth, video.videoHeight); onMediaReady(); }} onError={() => { onVideoError(project.id); onMediaReady(); }} />
      : <span className="async-image-frame phone-video-poster-frame" data-image-state="loading" aria-busy="true"><span className="async-image-skeleton" aria-hidden="true" /></span>)}
    <div className="phone-video-shade" aria-hidden="true" />
    <div className="phone-video-copy"><h1>{project.title}</h1><span>{project.category}</span>{project.description && <p>{project.description}</p>}<button type="button" className="phone-project-open" onClick={onOpen}>Ver proyecto</button></div>
  </article>;
}
