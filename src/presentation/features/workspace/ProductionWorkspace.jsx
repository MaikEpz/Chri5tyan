import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import chrisLogoUrl from "../../../assets/branding/chris-logo.svg";
import castingCover from "../../../assets/quotes/studio/studio-horizontal-base.webp";
import equipmentCover from "../../../assets/quotes/cinema-production.webp";
import quotesCover from "../../../assets/quotes/studio/studio-vertical-base.webp";
import { HeroContext } from "../../components/hero/HeroContext.js";
import { SectionHero } from "../../components/hero/SectionHero.jsx";
import { getMotion, supportsMorph } from "../../motion.js";
import { lazyNamed } from "../../lazyNamed.js";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { QuotesView } from "../quotes/QuotesView.jsx";
import { WorkspaceAccountMenu } from "./WorkspaceAccountMenu.jsx";
import { WorkspaceClosing } from "./WorkspaceClosing.jsx";

const AdminView = lazyNamed(() => import("../admin/AdminView.jsx"), "AdminView");
const AuthDialog = lazyNamed(() => import("../auth/AuthDialog.jsx"), "AuthDialog");
const CastingView = lazyNamed(() => import("../casting/CastingView.jsx"), "CastingView");
const EquipmentView = lazyNamed(() => import("../equipment/EquipmentView.jsx"), "EquipmentView");
const LocationsView = lazyNamed(() => import("../locations/LocationsView.jsx"), "LocationsView");

const WORKSPACE_SECTIONS = Object.freeze([
  { id: "quotes", label: "Cotizaciones" },
  { id: "casting", label: "Casting" },
  { id: "locations", label: "Locaciones" },
  { id: "equipment", label: "Equipos" },
]);

const SECTION_COVERS = Object.freeze({
  quotes: quotesCover,
  casting: castingCover,
  locations: castingCover,
  equipment: equipmentCover,
});
const COVER_MS = 1100;
const REVEAL_MS = 1200;
const COVER_EASING = "cubic-bezier(0.76, 0, 0.24, 1)";

const ADMIN_SECTION = Object.freeze({ id: "admin", label: "Administrar" });

function authenticationCancelled() {
  return Object.assign(new Error("Acceso cancelado."), { code: "AUTH_CANCELLED" });
}

export function ProductionWorkspace({
  authSessionService,
  catalogService,
  exportProductionQuoteUseCase,
  quoteWhatsappNumber,
  interactive = true,
  requestedSection = null,
  routeSource = "internal",
  onBack,
  onSectionChange = () => {},
  onReady,
  onOpenPortfolio,
}) {
  const workspaceRef = useRef(null);
  const mountedInactiveRef = useRef(!interactive);
  const explicitPublicSectionRef = useRef(
    routeSource === "external" && WORKSPACE_SECTIONS.some((section) => section.id === requestedSection),
  );
  const [activeSection, setActiveSection] = useState(
    () => WORKSPACE_SECTIONS.some((section) => section.id === requestedSection)
      ? requestedSection
      : WORKSPACE_SECTIONS[0].id,
  );
  const [session, setSession] = useState(() => authSessionService.getSession());
  const [authOpen, setAuthOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const [hero, setHero] = useState(null);
  const [stage, setStage] = useState(null);
  const [overHero, setOverHero] = useState(true);
  const [collectionCovers, setCollectionCovers] = useState({});
  const heroMediaRef = useRef(null);
  const stageTimerRef = useRef(null);
  const pendingAction = useRef(null);
  const isAdmin = session?.user?.role === "ADMIN";
  const availableSections = isAdmin
    ? [...WORKSPACE_SECTIONS, ADMIN_SECTION]
    : WORKSPACE_SECTIONS;

  useEffect(() => authSessionService.subscribe(setSession), [authSessionService]);
  useEffect(() => {
    if (!interactive) return undefined;
    if (!mountedInactiveRef.current) {
      void authSessionService.restore();
      return undefined;
    }

    const restoreTimeout = window.setTimeout(() => {
      void authSessionService.restore();
    }, 700);
    return () => window.clearTimeout(restoreTimeout);
  }, [authSessionService, interactive]);
  useEffect(() => {
    if (!onReady) return undefined;
    let firstFrame = 0;
    let secondFrame = 0;
    const settleTimeout = window.setTimeout(() => {
      firstFrame = window.requestAnimationFrame(() => {
        secondFrame = window.requestAnimationFrame(onReady);
      });
    }, 220);
    return () => {
      window.clearTimeout(settleTimeout);
      if (firstFrame) window.cancelAnimationFrame(firstFrame);
      if (secondFrame) window.cancelAnimationFrame(secondFrame);
    };
  }, [onReady]);
  useEffect(() => {
    if (isAdmin && !explicitPublicSectionRef.current) setActiveSection("admin");
    else setActiveSection((current) => (current === "admin" ? "quotes" : current));
  }, [isAdmin]);
  useEffect(() => {
    if (routeSource !== "external" || !WORKSPACE_SECTIONS.some((section) => section.id === requestedSection)) return;
    explicitPublicSectionRef.current = true;
    setActiveSection(requestedSection);
    const scroller = workspaceRef.current?.closest(".monitor-app");
    if (scroller) scroller.scrollTop = 0;
  }, [requestedSection, routeSource]);
  useEffect(() => {
    if (!interactive) return undefined;
    const workspace = workspaceRef.current;
    const scrollContainer = workspace?.closest(".monitor-app");
    const mobileQuery = window.matchMedia?.("(max-width: 900px)");
    if (!scrollContainer || !mobileQuery) return undefined;

    let hidden = false;
    let directionAnchor = scrollContainer.scrollTop;
    const showHeader = () => {
      hidden = false;
      setHeaderHidden(false);
    };
    const handleScroll = () => {
      if (!mobileQuery.matches) {
        directionAnchor = scrollContainer.scrollTop;
        showHeader();
        return;
      }

      const current = Math.max(0, scrollContainer.scrollTop);
      if (current <= 12) {
        directionAnchor = current;
        showHeader();
        return;
      }

      if (hidden) {
        directionAnchor = Math.max(directionAnchor, current);
        if (current <= directionAnchor - 12) {
          hidden = false;
          directionAnchor = current;
          setHeaderHidden(false);
        }
        return;
      }

      directionAnchor = Math.min(directionAnchor, current);
      if (current >= 80 && current >= directionAnchor + 24) {
        hidden = true;
        directionAnchor = current;
        setHeaderHidden(true);
      }
    };
    const handleViewportChange = () => {
      directionAnchor = scrollContainer.scrollTop;
      if (!mobileQuery.matches) showHeader();
    };

    scrollContainer.addEventListener("scroll", handleScroll, { passive: true });
    mobileQuery.addEventListener?.("change", handleViewportChange);
    return () => {
      scrollContainer.removeEventListener("scroll", handleScroll);
      mobileQuery.removeEventListener?.("change", handleViewportChange);
    };
  }, [interactive]);

  useEffect(() => {
    if (authOpen) setHeaderHidden(false);
  }, [authOpen]);

  // La portada de cada pagina sale del contenido publicado; si no hay, queda la imagen propia.
  useEffect(() => {
    if (!interactive || !catalogService?.listPortfolio || !supportsMorph()) return undefined;
    const controller = new AbortController();
    void catalogService.listPortfolio({ page: 0, size: 12, sort: "displayOrder,asc" }, controller.signal)
      .then(({ records }) => {
        const images = records.flatMap((record) => record.mediaItems || record.images || [])
          .filter((media) => media?.url && (!media.contentType || media.contentType.startsWith("image/")))
          .map((media) => media.url);
        setCollectionCovers({ quotes: images[0], closing: images.at(-1) });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [catalogService, interactive]);

  useEffect(() => {
    const scroller = workspaceRef.current?.closest(".monitor-app");
    if (!scroller) return undefined;
    const update = () => {
      const intro = workspaceRef.current?.querySelector(".view-intro-compact");
      const limit = (intro?.offsetHeight || (heroMediaRef.current?.clientHeight || 0) * 0.72) - 50;
      setOverHero(scroller.scrollTop < limit);
    };
    update();
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, [activeSection]);

  // Rueda con inercia, solo con animaciones activas y puntero fino.
  useEffect(() => {
    const wrapper = workspaceRef.current?.closest(".monitor-app");
    if (!interactive || !wrapper || getMotion() !== "full" || !window.matchMedia?.("(pointer: fine)").matches) return undefined;
    let lenis = null;
    let frame = 0;
    let active = true;
    void import("lenis").then(({ default: Lenis }) => {
      if (!active) return;
      lenis = new Lenis({ wrapper, content: workspaceRef.current, lerp: 0.075, wheelMultiplier: 0.9, prevent: (node) => node.scrollHeight > node.clientHeight + 4 && node !== wrapper && /auto|scroll/.test(getComputedStyle(node).overflowY) });
      const tick = (time) => { lenis.raf(time); frame = window.requestAnimationFrame(tick); };
      frame = window.requestAnimationFrame(tick);
    });
    return () => { active = false; window.cancelAnimationFrame(frame); lenis?.destroy(); };
  }, [interactive]);

  useEffect(() => () => window.clearTimeout(stageTimerRef.current), []);

  const activateSection = useCallback((id) => {
    explicitPublicSectionRef.current = id !== "admin";
    setHero(null);
    setActiveSection(id);
    if (id !== "admin") onSectionChange(id);
  }, [onSectionChange]);

  const goToSection = (id) => {
    if (id === activeSection || stage) return;
    const media = heroMediaRef.current;
    const scroller = workspaceRef.current?.closest(".monitor-app");
    if (!supportsMorph() || !media?.animate || !scroller || id === "admin") {
      activateSection(id);
      return;
    }
    // La imagen crece hasta cubrirlo todo, se disuelve en la siguiente y vuelve a su sitio.
    const quick = getMotion() !== "full";
    const coverMs = quick ? 350 : COVER_MS;
    const revealMs = quick ? 350 : REVEAL_MS;
    const resting = getComputedStyle(media).clipPath;
    const visible = scroller.scrollTop < media.clientHeight * 0.7;
    setStage({ next: id });
    media.style.top = `${scroller.scrollTop}px`;
    media.animate(
      [{ clipPath: visible && resting !== "none" ? resting : "inset(100% 0 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
      { duration: coverMs, easing: COVER_EASING, fill: "forwards" },
    );
    stageTimerRef.current = window.setTimeout(() => {
      scroller.scrollTop = 0;
      media.style.top = "";
      activateSection(id);
      stageTimerRef.current = window.setTimeout(() => {
        setStage(null);
        media.getAnimations().forEach((animation) => animation.cancel());
        media.animate([{ clipPath: "inset(0 0 0 0)" }, { clipPath: resting }], { duration: revealMs, easing: COVER_EASING });
      }, quick ? 60 : 420);
    }, coverMs + 40);
  };

  const runProtected = useCallback((action) => {
    if (session?.user) return Promise.resolve().then(action);
    setAuthOpen(true);
    return new Promise((resolve, reject) => {
      pendingAction.current = { action, resolve, reject };
    });
  }, [session]);

  const closeAuth = () => {
    pendingAction.current?.reject(authenticationCancelled());
    pendingAction.current = null;
    setAuthOpen(false);
  };

  const handleAuthenticated = async (authenticatedSession) => {
    setSession(authenticatedSession);
    setAuthOpen(false);
    const pending = pendingAction.current;
    pendingAction.current = null;
    if (!pending) return;
    try {
      pending.resolve(await pending.action());
    } catch (error) {
      pending.reject(error);
    }
  };

  const hasHero = activeSection !== "admin";
  const coverFor = (id) => collectionCovers[id] || SECTION_COVERS[id];

  return (
    <HeroContext.Provider value={setHero}>
    <div
      ref={workspaceRef}
      className={`production-workspace${headerHidden ? " is-header-hidden" : ""}${hasHero ? " has-hero" : ""}${hasHero && overHero ? " is-over-hero" : ""}${stage ? " is-changing" : ""}`}
      data-section={activeSection}
    >
      <header className="workspace-header" inert={headerHidden || undefined}>
        <button className="workspace-back" type="button" onClick={onBack}>
          <span className="workspace-back-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="m14.5 6.5-5.5 5.5 5.5 5.5" />
            </svg>
          </span>
          <span className="workspace-back-label">Volver</span>
        </button>
        <button className="workspace-brand" type="button" aria-label="Chri5tyan, ir a la pantalla inicial" onClick={onBack}>
          <img src={chrisLogoUrl} alt="" aria-hidden="true" />
        </button>
        <nav className="workspace-navigation" aria-label="Navegación principal">
          <div className="workspace-section-links">
            {availableSections.map((section) => (
              <button
                key={section.id}
                type="button"
                data-active={activeSection === section.id}
                onClick={() => goToSection(section.id)}
              >
                {section.label}
              </button>
            ))}
          </div>
          <WorkspaceAccountMenu
            user={session?.user ?? null}
            navigationKey={activeSection}
            onLogin={() => setAuthOpen(true)}
            onLogout={async () => {
              await authSessionService.logout();
              setActiveSection("quotes");
              onSectionChange("quotes");
            }}
            privacyService={catalogService}
          />
        </nav>
      </header>
      {hasHero && <SectionHero ref={heroMediaRef} cover={coverFor(stage?.next || activeSection)} hero={hero} paused={Boolean(stage)} />}
      <main className="workspace-main">
        <Suspense fallback={<WorkspaceSectionFallback />}>
          {activeSection === "quotes" && (
            <QuotesView
              catalogService={catalogService}
              exportProductionQuoteUseCase={exportProductionQuoteUseCase}
              quoteWhatsappNumber={quoteWhatsappNumber}
              onOpenPortfolio={onOpenPortfolio}
            />
          )}
          {activeSection === "casting" && (
            <CastingView
              catalogService={catalogService}
              runProtected={runProtected}
              user={session?.user ?? null}
            />
          )}
          {activeSection === "locations" && (
            <LocationsView
              catalogService={catalogService}
              runProtected={runProtected}
              user={session?.user ?? null}
            />
          )}
          {activeSection === "equipment" && (
            <EquipmentView catalogService={catalogService} runProtected={runProtected} />
          )}
          {activeSection === "admin" && isAdmin && (
            <AdminView
              catalogService={catalogService}
              user={session?.user ?? null}
              runProtected={runProtected}
              CastingEditor={CastingView}
              LocationEditor={LocationsView}
            />
          )}
        </Suspense>
      </main>
      <WorkspaceClosing image={collectionCovers.closing} onOpenPortfolio={onOpenPortfolio} whatsappNumber={quoteWhatsappNumber} />
      {authOpen && (
        <Suspense fallback={null}>
          <AuthDialog
            authSessionService={authSessionService}
            open
            onAuthenticated={handleAuthenticated}
            onClose={closeAuth}
          />
        </Suspense>
      )}
    </div>
    </HeroContext.Provider>
  );
}

function WorkspaceSectionFallback() {
  return (
    <div className="workspace-view">
      <LoadingSkeletons count={3} label="Cargando sección" variant="catalog" />
    </div>
  );
}
