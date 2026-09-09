import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PRODUCTION_REFERENCES } from "../../../domain/production/productionReferences.js";
import { getPortfolioImage } from "./portfolioImages.js";
import { getPortfolioVideo } from "./portfolioVideos.js";
import { AsyncImage, AsyncVideo } from "../../components/ui/AsyncImage.jsx";
import { PortfolioProjectDialog } from "../../components/catalog/PortfolioProjectDialog.jsx";
import { LocationDetailDialog } from "../../components/catalog/LocationDetailDialog.jsx";
import { CastingDetailDialog } from "../../components/catalog/CastingDetailDialog.jsx";

const SAMPLE_CATEGORIES = Object.freeze({ reel: "Reel", spot: "Comercial", cinema: "Cine" });
const DEFAULT_CATEGORY = SAMPLE_CATEGORIES[PRODUCTION_REFERENCES[0]?.type]
  || PRODUCTION_REFERENCES[0]?.category
  || "";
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
  const localVideo = getPortfolioVideo(item.id);
  const localImage = getPortfolioImage(item.imageId);
  const fallbacks = [
    inferredFeatured,
    inferredCover,
    ...(item.images || []),
    localVideo && { id: `${item.id}-video`, url: localVideo, contentType: "video/mp4" },
    localImage && { id: `${item.id}-image`, url: localImage, contentType: "image/jpeg" },
  ].filter(Boolean);
  const mediaItems = item.mediaItems?.length
    ? item.mediaItems
    : fallbacks.filter((media, index, list) => media.url && list.findIndex((candidate) => candidate.url === media.url) === index);
  const featured = mediaItems[0];
  const poster = mediaItems.find((media) => media.contentType?.startsWith("image/"));
  return {
    ...item,
    category: SAMPLE_CATEGORIES[item.type] || item.category || item.categoryName,
    portfolioType: featured?.contentType?.startsWith("video/") ? "VIDEO" : "PHOTO",
    mediaItems,
    videoUrl: featured?.contentType?.startsWith("video/") ? featured.url : null,
    posterUrl: poster?.url || featured?.url,
  };
}

const sampleProject = (reference) => normalizePortfolioProject(reference);

export function PhonePortfolioWorkspace({ catalogService, interactive = true, requestedProjectSlug = null, routeSource = "internal", onBack, onReady, onProjectChange = () => {} }) {
  const feedRef = useRef(null);
  const videoRefs = useRef(new Map());
  const mountedInactiveRef = useRef(!interactive);
  const readyNotifiedRef = useRef(false);
  const [extendedFeedReady, setExtendedFeedReady] = useState(interactive);
  const [activeId, setActiveId] = useState(PRODUCTION_REFERENCES[0]?.id ?? null);
  const [failedVideoIds, setFailedVideoIds] = useState(() => new Set());
  const [isMuted, setIsMuted] = useState(true);
  const [activeCategory, setActiveCategory] = useState(DEFAULT_CATEGORY);
  const [dynamicProjects, setDynamicProjects] = useState([]);
  const [selectedProject, setSelectedProject] = useState(null);
  const [selectedProjectMediaId, setSelectedProjectMediaId] = useState(null);
  const [relatedDetail, setRelatedDetail] = useState(null);
  const [relationLoadingId, setRelationLoadingId] = useState(null);
  const [relationError, setRelationError] = useState("");
  const [directProjectStatus, setDirectProjectStatus] = useState("");
  const relationRequestRef = useRef(null);
  const allProjects = useMemo(() => {
    const projects = [...dynamicProjects, ...PRODUCTION_REFERENCES.map(sampleProject)];
    return projects.filter((project, index) => projects.findIndex((candidate) => candidate.id === project.id) === index);
  }, [dynamicProjects]);
  const categories = useMemo(() => [...new Set(allProjects.map((item) => item.category).filter(Boolean))], [allProjects]);
  const projects = allProjects.filter((item) => item.category === activeCategory);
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

    const localProject = PRODUCTION_REFERENCES.find((item) => item.publicSlug === requestedProjectSlug);
    const controller = new AbortController();
    setDirectProjectStatus("Abriendo proyecto…");
    const request = catalogService?.getPortfolioBySlug
      ? catalogService.getPortfolioBySlug(requestedProjectSlug, controller.signal)
      : localProject
        ? Promise.resolve(localProject)
        : Promise.reject(Object.assign(new Error("Este proyecto no está disponible."), { status: 404 }));
    void request.then((record) => {
      if (controller.signal.aborted) return;
      const project = normalizePortfolioProject(record);
      setDynamicProjects((current) => current.some((item) => item.id === project.id) ? current : [project, ...current]);
      setActiveCategory(project.category);
      setActiveId(project.id);
      setSelectedProjectMediaId(null);
      setSelectedProject(project);
      setDirectProjectStatus("");
    }).catch((error) => {
      if (error?.name === "AbortError") return;
      if (localProject) {
        const project = normalizePortfolioProject(localProject);
        setActiveCategory(project.category);
        setActiveId(project.id);
        setSelectedProjectMediaId(null);
        setSelectedProject(project);
        setDirectProjectStatus("");
        return;
      }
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
        setDynamicProjects(page.records.map(normalizePortfolioProject));
      }).catch((error) => { if (error?.name !== "AbortError") setDynamicProjects([]); });
    };
    const timeout = mountedInactiveRef.current ? window.setTimeout(load, 700) : null;
    if (timeout === null) load();
    return () => { if (timeout !== null) window.clearTimeout(timeout); controller?.abort(); };
  }, [catalogService, interactive]);

  useEffect(() => {
    if (!categories.length || categories.includes(activeCategory)) return;
    setActiveCategory(categories[0]);
    setActiveId(allProjects.find((item) => item.category === categories[0])?.id ?? null);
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
    setActiveId(allProjects.find((item) => item.category === category)?.id ?? null);
    feedRef.current?.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  return <div className="phone-portfolio-workspace">
    <header className="phone-feed-controls">
      <button className="phone-feed-back" type="button" onClick={() => { pauseAllVideos(); onBack(); }}><span aria-hidden="true">←</span><span>Volver</span></button>
      {categories.length > 0 && <PortfolioCategorySelect categories={categories} value={activeCategory} onChange={changeCategory} />}
      {activeHasVideo && <button className="phone-feed-audio" type="button" aria-label={isMuted ? "Activar sonido" : "Silenciar video"} aria-pressed={!isMuted} onClick={() => setIsMuted((value) => !value)}><span aria-hidden="true">{isMuted ? "🔇" : "🔊"}</span></button>}
    </header>
    {directProjectStatus && <p className="phone-portfolio-route-status" role={directProjectStatus === "Abriendo proyecto…" ? "status" : "alert"}>{directProjectStatus}</p>}
    <main ref={feedRef} className="phone-video-feed" aria-label={`Portafolio · ${activeCategory}`}>
      {renderedProjects.map((project, index) => <PortfolioFeedSlide key={project.id} active={project.id === activeId} index={index} project={project} onMediaReady={notifyReady} registerVideo={registerVideo} videoFailed={failedVideoIds.has(project.id)} onVideoError={(id) => setFailedVideoIds((current) => new Set(current).add(id))} onOpen={() => { pauseAllVideos(); setSelectedProjectMediaId(null); setRelationError(""); setDirectProjectStatus(""); setSelectedProject(project); if (project.publicSlug) onProjectChange(project.publicSlug); }} total={projects.length} />)}
      {!renderedProjects.length && <p className="phone-portfolio-empty">No hay proyectos publicados en esta categoría.</p>}
    </main>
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

function PortfolioFeedSlide({ active, index, onMediaReady, onVideoError, onOpen, project, registerVideo, videoFailed, total }) {
  const swipeRef = useRef(null);
  const featured = project.mediaItems?.[0];
  const legacyVideoUrl = project.videoUrl ?? getPortfolioVideo(project.id);
  const featuredIsVideo = featured
    ? featured.contentType?.startsWith("video/")
    : project.portfolioType === "VIDEO" && Boolean(legacyVideoUrl);
  const videoUrl = featuredIsVideo ? featured?.url || legacyVideoUrl : null;
  const imageUrl = featuredIsVideo ? null : featured?.url || project.posterUrl || getPortfolioImage(project.imageId);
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
  return <article className="phone-video-slide" data-reference-id={project.id} aria-label={`${project.title}, ${project.category}`} onPointerDown={beginSwipe} onPointerUp={finishSwipe} onPointerCancel={() => { swipeRef.current = null; }}>
    {imageUrl && <AsyncImage wrapperClassName="phone-video-poster-frame" className={`phone-video-poster phone-feed-media-contain ${photoMotion}`} src={imageUrl} alt="" decoding="async" loading={index === 0 ? "eager" : "lazy"} onReady={active ? onMediaReady : undefined} />}
    {videoUrl && (active
      ? <AsyncVideo wrapperClassName="phone-video-poster-frame" mediaRef={(video) => registerVideo(project.id, video)} className="phone-feed-video phone-feed-media-contain" src={videoUrl} muted playsInline loop preload="auto" errorMessage="No se pudo cargar este video" onReady={onMediaReady} onError={() => { onVideoError(project.id); onMediaReady(); }} />
      : <span className="async-image-frame phone-video-poster-frame" data-image-state="loading" aria-busy="true"><span className="async-image-skeleton" aria-hidden="true" /></span>)}
    <div className="phone-video-shade" aria-hidden="true" />
    <div className="phone-video-copy"><span>{project.category}</span><h1>{project.title}</h1>{project.description && <p>{project.description}</p>}<button type="button" className="phone-project-open" onClick={onOpen}>Ver proyecto</button></div>
    <span className="phone-video-position" aria-hidden="true">{String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}</span>
  </article>;
}
