import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import chrisLogoWhiteUrl from "../../../assets/branding/chris-logo.svg";
import {
  loadPhonePortfolioWorkspaceModule,
  loadProductionWorkspaceModule,
} from "./monitorExperiencePreload.js";

const ProductionWorkspace = lazy(() => (
  loadProductionWorkspaceModule()
    .then((module) => ({ default: module.ProductionWorkspace }))
));
const PhonePortfolioWorkspace = lazy(() => (
  loadPhonePortfolioWorkspaceModule()
    .then((module) => ({ default: module.PhonePortfolioWorkspace }))
));
const IMMERSIVE_EXIT_DURATION_MS = 900;
const PHONE_EXIT_DURATION_MS = 1080;
const EXIT_COMPLETION_GRACE_MS = 80;
const WORKSPACE_READY_TIMEOUT_MS = 4500;

export function FullscreenMonitor({
  authSessionService,
  catalogService,
  exportProductionQuoteUseCase,
  quoteWhatsappNumber,
  isClosing = false,
  isVisible = false,
  origin = null,
  source = "desktop",
  routeReturnRequestKey = 0,
  workspaceSection = null,
  workspaceRouteSource = "internal",
  portfolioProjectSlug = null,
  onClose = () => {},
  onRequestPortfolio,
  onRouteBack = () => {},
  onWorkspaceSectionChange = () => {},
  onPortfolioProjectChange = () => {},
  onEnterComplete = () => {},
  onExitComplete = () => {},
}) {
  const [logoHiding, setLogoHiding] = useState(false);
  const [logoReturning, setLogoReturning] = useState(false);
  const [workspaceMounted, setWorkspaceMounted] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const entryCompletedRef = useRef(false);
  const logoReturnCompletedRef = useRef(false);
  const lastRouteReturnRequestRef = useRef(routeReturnRequestKey);

  useEffect(() => {
    if (!isVisible) {
      setLogoHiding(false);
      setLogoReturning(false);
      setWorkspaceMounted(false);
      setWorkspaceReady(false);
      entryCompletedRef.current = false;
      logoReturnCompletedRef.current = false;
    }
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible || !routeReturnRequestKey || routeReturnRequestKey === lastRouteReturnRequestRef.current) return;
    lastRouteReturnRequestRef.current = routeReturnRequestKey;
    setLogoReturning(true);
  }, [isVisible, routeReturnRequestKey]);

  const completeLogoReturn = useCallback(() => {
    if (!logoReturning || logoReturnCompletedRef.current) return;
    logoReturnCompletedRef.current = true;
    onClose();
  }, [logoReturning, onClose]);

  useEffect(() => {
    if (!logoReturning) return undefined;
    const fallback = window.setTimeout(completeLogoReturn, 550 + EXIT_COMPLETION_GRACE_MS);
    return () => window.clearTimeout(fallback);
  }, [completeLogoReturn, logoReturning]);

  useEffect(() => {
    if (!isClosing) return undefined;

    const completionTimeout = window.setTimeout(
      onExitComplete,
      (source === "phone" ? PHONE_EXIT_DURATION_MS : IMMERSIVE_EXIT_DURATION_MS)
        + EXIT_COMPLETION_GRACE_MS,
    );
    return () => window.clearTimeout(completionTimeout);
  }, [isClosing, onExitComplete, source]);

  const revealWorkspace = useCallback(() => {
    setWorkspaceReady(true);
  }, []);

  const completeEntry = useCallback(() => {
    if (entryCompletedRef.current) return;
    entryCompletedRef.current = true;
    setWorkspaceMounted(true);
    onEnterComplete();
  }, [onEnterComplete]);

  useEffect(() => {
    if (!isVisible || entryCompletedRef.current) return undefined;
    const entryFallback = window.setTimeout(completeEntry, IMMERSIVE_EXIT_DURATION_MS + 120);
    return () => window.clearTimeout(entryFallback);
  }, [completeEntry, isVisible]);

  useEffect(() => {
    if (!workspaceMounted || workspaceReady) return undefined;
    const readyTimeout = window.setTimeout(revealWorkspace, WORKSPACE_READY_TIMEOUT_MS);
    return () => window.clearTimeout(readyTimeout);
  }, [revealWorkspace, workspaceMounted, workspaceReady]);

  useEffect(() => {
    if (!workspaceReady || logoReturning) return undefined;
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setLogoHiding(true));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      if (secondFrame) window.cancelAnimationFrame(secondFrame);
    };
  }, [logoReturning, workspaceReady]);

  if (!isVisible) return null;

  const logoStateClass = logoReturning
    ? " is-showing"
    : logoHiding
      ? " is-hiding"
      : "";
  const contentStateClass = logoHiding && !logoReturning
    ? " is-visible"
    : " is-leaving";
  const ActiveWorkspace = source === "phone"
    ? PhonePortfolioWorkspace
    : ProductionWorkspace;
  const viewportWidth = Math.max(1, window.innerWidth);
  const viewportHeight = Math.max(1, window.innerHeight);
  const originWidth = origin?.width ?? viewportWidth;
  const originHeight = origin?.height ?? viewportHeight;
  const workspaceInteractive = logoHiding && !logoReturning;

  return (
    <section
      className={`monitor-immersive-shell${source === "phone" ? " is-phone-source" : ""}${isClosing ? " is-closing" : ""}${logoReturning ? " is-logo-returning" : ""}${logoHiding && !logoReturning ? " is-content-visible" : ""}`}
      aria-label="Pantalla interactiva de Chri5tyan"
      onAnimationEnd={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.animationName === "monitor-immersive-enter") {
          completeEntry();
        }
        if (
          event.animationName === "monitor-immersive-exit"
          || event.animationName === "phone-immersive-exit"
        ) {
          onExitComplete();
        }
      }}
      style={{
        "--monitor-origin-height": `${origin?.height ?? window.innerHeight}px`,
        "--monitor-origin-left": `${origin?.left ?? 0}px`,
        "--monitor-origin-top": `${origin?.top ?? 0}px`,
        "--monitor-origin-width": `${origin?.width ?? window.innerWidth}px`,
        "--monitor-origin-scale-x": Math.max(0.001, originWidth / viewportWidth),
        "--monitor-origin-scale-y": Math.max(0.001, originHeight / viewportHeight),
      }}
    >
      <div className={`monitor-app${contentStateClass}`}>
        {workspaceMounted && (
          <Suspense fallback={<MonitorWorkspaceFallback />}>
            <ActiveWorkspace
              authSessionService={authSessionService}
              catalogService={catalogService}
              exportProductionQuoteUseCase={exportProductionQuoteUseCase}
              quoteWhatsappNumber={quoteWhatsappNumber}
              interactive={workspaceInteractive}
              requestedSection={workspaceSection}
              routeSource={workspaceRouteSource}
              requestedProjectSlug={portfolioProjectSlug}
              onBack={() => {
                onRouteBack();
                setLogoReturning(true);
              }}
              onSectionChange={onWorkspaceSectionChange}
              onProjectChange={onPortfolioProjectChange}
              onOpenPortfolio={onRequestPortfolio ? () => {
                if (logoReturning || isClosing) return;
                onRequestPortfolio();
                setLogoReturning(true);
              } : undefined}
              onReady={revealWorkspace}
            />
          </Suspense>
        )}
      </div>
      <div
        className={`monitor-logo-layer${logoStateClass}`}
        onAnimationEnd={(event) => {
          if (
            event.target === event.currentTarget
            && event.animationName === "monitor-logo-return"
          ) {
            completeLogoReturn();
          }
        }}
      >
        <div className="monitor-logo-lockup">
          <img src={chrisLogoWhiteUrl} alt="" aria-hidden="true" />
          {source === "desktop" && !logoReturning && <span>Bienvenido</span>}
        </div>
      </div>
    </section>
  );
}

function MonitorWorkspaceFallback() {
  return (
    <div className="monitor-workspace-fallback" role="status" aria-label="Preparando contenido">
      <span />
    </div>
  );
}
