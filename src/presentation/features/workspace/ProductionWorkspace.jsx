import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import chrisLogoUrl from "../../../assets/branding/chris-logo.svg";
import { lazyNamed } from "../../lazyNamed.js";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { QuotesView } from "../quotes/QuotesView.jsx";
import { WorkspaceAccountMenu } from "./WorkspaceAccountMenu.jsx";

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

  return (
    <div
      ref={workspaceRef}
      className={`production-workspace${headerHidden ? " is-header-hidden" : ""}`}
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
        <span className="workspace-brand" aria-label="Chri5tyan">
          <img src={chrisLogoUrl} alt="" aria-hidden="true" />
        </span>
        <nav className="workspace-navigation" aria-label="Navegación principal">
          <div className="workspace-section-links">
            {availableSections.map((section) => (
              <button
                key={section.id}
                type="button"
                data-active={activeSection === section.id}
                onClick={() => {
                  explicitPublicSectionRef.current = section.id !== "admin";
                  setActiveSection(section.id);
                  if (section.id !== "admin") onSectionChange(section.id);
                }}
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
      <footer className="workspace-legal-footer" aria-label="Información legal">
        <span>Chri5tyan</span>
        <nav aria-label="Documentos legales">
          <a href="./terminos/" target="_blank" rel="noopener noreferrer" title="Abrir términos y condiciones en otra pestaña">Términos y condiciones</a>
          <a href="./privacidad/" target="_blank" rel="noopener noreferrer" title="Abrir privacidad en otra pestaña">Privacidad</a>
        </nav>
      </footer>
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
  );
}

function WorkspaceSectionFallback() {
  return (
    <div className="workspace-view">
      <LoadingSkeletons count={3} label="Cargando sección" variant="catalog" />
    </div>
  );
}
