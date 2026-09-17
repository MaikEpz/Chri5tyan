import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import chrisLogoUrl from "../../assets/branding/chris-logo.svg";
import {
  shouldShowFullscreenButton,
  shouldShowFullscreenSuggestion,
} from "../fullscreenUi.js";
import { useFullscreenMode } from "../hooks/useFullscreenMode.js";
import { useMonitorExperience } from "../hooks/useMonitorExperience.js";
import { usePublicExperienceRoute } from "../hooks/usePublicExperienceRoute.js";
import { HOME_EXPERIENCE_ROUTE, publicExperienceRouteKey } from "../../application/navigation/publicExperienceRoute.js";
import { FullscreenMonitor } from "./monitor/FullscreenMonitor.jsx";
import { preloadMonitorExperience } from "./monitor/monitorExperiencePreload.js";

export function ViewerPage({
  authSessionService,
  catalogService,
  exportProductionQuoteUseCase,
  quoteWhatsappNumber,
  modelAsset,
  preloadMonitorExperienceFn = preloadMonitorExperience,
  ViewportComponent,
}) {
  const fullscreen = useFullscreenMode();
  const monitor = useMonitorExperience();
  const publicNavigation = usePublicExperienceRoute();
  const publicRoute = publicNavigation.route;
  const publicRouteKey = publicExperienceRouteKey(publicRoute);
  const pendingPortfolioRef = useRef(false);
  const pendingRouteSourceRef = useRef(null);
  const processedRouteRef = useRef(null);
  const [portfolioTransition, setPortfolioTransition] = useState(false);
  const [portfolioRequestKey, setPortfolioRequestKey] = useState(0);
  const [screenRequest, setScreenRequest] = useState({ key: 0, source: null });
  const [routeReturnRequestKey, setRouteReturnRequestKey] = useState(0);
  const [worldReady, setWorldReady] = useState(false);
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [bootstrapProgress, setBootstrapProgress] = useState(1);
  const [monitorExperienceReady, setMonitorExperienceReady] = useState(false);
  const [suggestionDismissed, setSuggestionDismissed] = useState(false);
  const [fallbackNoticeDismissed, setFallbackNoticeDismissed] = useState(false);
  const [isMobile, setIsMobile] = useState(() => (
    window.matchMedia("(pointer: coarse), (max-width: 768px)").matches
  ));
  const handleWorldReady = useCallback(() => setWorldReady(true), []);
  const handleInitialLoadComplete = useCallback(() => setInitialLoadComplete(true), []);

  useEffect(() => {
    let active = true;
    preloadMonitorExperienceFn()
      .catch(() => undefined)
      .finally(() => {
        if (active) setMonitorExperienceReady(true);
      });
    return () => { active = false; };
  }, [preloadMonitorExperienceFn]);

  useEffect(() => {
    const mobileQuery = window.matchMedia("(pointer: coarse), (max-width: 768px)");
    const handleMobileChange = () => setIsMobile(mobileQuery.matches);

    handleMobileChange();
    mobileQuery.addEventListener("change", handleMobileChange);
    return () => mobileQuery.removeEventListener("change", handleMobileChange);
  }, []);

  useEffect(() => {
    if (fullscreen.isFullscreen) {
      setSuggestionDismissed(true);
    }
  }, [fullscreen.isFullscreen]);

  useEffect(() => {
    if (!fullscreen.isFallbackFullscreen) setFallbackNoticeDismissed(false);
  }, [fullscreen.isFallbackFullscreen]);

  const dismissFullscreenSuggestion = useCallback(() => {
    setSuggestionDismissed(true);
  }, []);

  const acceptFullscreenSuggestion = useCallback(() => {
    setSuggestionDismissed(true);
    void fullscreen.toggle();
  }, [fullscreen.toggle]);

  const handleMonitorOpen = useCallback((source) => {
    pendingPortfolioRef.current = false;
    pendingRouteSourceRef.current = null;
    setPortfolioTransition(false);
    monitor.openMonitor(source);
    if (publicRoute.kind === "home") {
      publicNavigation.navigate(source === "phone"
        ? { kind: "portfolio", projectSlug: null }
        : { kind: "desktop", section: "quotes" });
    }
  }, [monitor.openMonitor, publicNavigation.navigate, publicRoute.kind]);

  const handlePortfolioRequest = useCallback(() => {
    pendingPortfolioRef.current = true;
    pendingRouteSourceRef.current = "phone";
    setPortfolioTransition(true);
    publicNavigation.navigate({ kind: "portfolio", projectSlug: null });
  }, [publicNavigation.navigate]);

  const handleCameraReturnComplete = useCallback(() => {
    const requestedSource = pendingRouteSourceRef.current;
    if (!pendingPortfolioRef.current && !requestedSource) return;
    const isPortfolioRequest = pendingPortfolioRef.current;
    pendingPortfolioRef.current = false;
    pendingRouteSourceRef.current = null;
    if (isPortfolioRequest) {
      setPortfolioRequestKey((key) => key + 1);
    } else if (requestedSource) {
      setScreenRequest((current) => ({ key: current.key + 1, source: requestedSource }));
    }
  }, []);

  const handleMonitorClose = useCallback(() => {
    monitor.requestClose();
  }, [monitor.requestClose]);

  const experienceReady = worldReady && monitorExperienceReady;
  useEffect(() => {
    if (!experienceReady || processedRouteRef.current === publicRouteKey) return;
    const previousRouteKey = processedRouteRef.current;
    processedRouteRef.current = publicRouteKey;
    if (publicRoute.kind === "home") {
      // La ruta inicial puede terminar de procesarse en el mismo ciclo en que
      // comienza una transición PC -> iPhone. No borremos esa intención ya
      // confirmada: la cámara debe terminar primero su retorno al mundo.
      if (!portfolioTransition) {
        pendingPortfolioRef.current = false;
        pendingRouteSourceRef.current = null;
      }
      if (previousRouteKey && previousRouteKey !== "#/" && monitor.open && !monitor.closing) {
        setRouteReturnRequestKey((key) => key + 1);
      }
      return;
    }

    const requestedSource = publicRoute.kind === "portfolio" ? "phone" : "desktop";
    if (monitor.open) {
      if (monitor.source === requestedSource) return;
      pendingRouteSourceRef.current = requestedSource;
      setPortfolioTransition(true);
      setRouteReturnRequestKey((key) => key + 1);
      return;
    }
    if (!monitor.closing && !portfolioTransition) {
      setScreenRequest((current) => ({ key: current.key + 1, source: requestedSource }));
    }
  }, [experienceReady, monitor.closing, monitor.open, monitor.source, portfolioTransition, publicRoute, publicRouteKey]);
  const deviceGuidesVisible = initialLoadComplete && experienceReady && !monitor.open && !portfolioTransition;

  const showFullscreenSuggestion = shouldShowFullscreenSuggestion({
    isFullscreen: fullscreen.isFullscreen,
    isMobile,
    monitorOpen: monitor.open || portfolioTransition,
    suggestionDismissed,
    worldReady: initialLoadComplete && experienceReady && publicRoute.kind === "home",
  });
  const showFullscreenButton = shouldShowFullscreenButton({ monitorOpen: monitor.open || portfolioTransition })
    && !showFullscreenSuggestion;
  return (
    <main className="viewer-shell">
      <Suspense fallback={<ViewerLoadingState modelName={modelAsset.name} progress={bootstrapProgress} setProgress={setBootstrapProgress} />}>
        <ViewportComponent
          modelAsset={modelAsset}
          initialLoadProgress={bootstrapProgress}
          experienceReady={experienceReady}
          worldReady={worldReady}
          immersiveOverlayVisible={monitor.open && monitor.ready}
          activeMonitorView={monitor.activeView}
          cameraResetKey={monitor.cameraResetKey}
          portfolioRequestKey={portfolioRequestKey}
          screenRequestKey={screenRequest.key}
          screenRequestSource={screenRequest.source}
          onCameraReturnComplete={handleCameraReturnComplete}
          onInitialLoadComplete={handleInitialLoadComplete}
          monitorContentVisible={monitor.contentVisible}
          onboardingMounted={experienceReady}
          onboardingVisible={deviceGuidesVisible}
          onActiveMonitorViewChange={monitor.setActiveView}
          onMonitorClose={handleMonitorClose}
          onMonitorOpen={handleMonitorOpen}
          onMonitorReady={monitor.markReady}
          onWorldReady={handleWorldReady}
        />
      </Suspense>
      <FullscreenMonitor
        authSessionService={authSessionService}
        catalogService={catalogService}
        exportProductionQuoteUseCase={exportProductionQuoteUseCase}
        quoteWhatsappNumber={quoteWhatsappNumber}
        isClosing={monitor.closing}
        isVisible={monitor.open && monitor.ready}
        origin={monitor.origin}
        source={monitor.source}
        routeReturnRequestKey={routeReturnRequestKey}
        workspaceSection={publicRoute.kind === "desktop" ? publicRoute.section : null}
        workspaceRouteSource={publicNavigation.source}
        portfolioProjectSlug={publicRoute.kind === "portfolio" ? publicRoute.projectSlug : null}
        onClose={handleMonitorClose}
        onRequestPortfolio={handlePortfolioRequest}
        onRouteBack={() => publicNavigation.navigate(HOME_EXPERIENCE_ROUTE)}
        onWorkspaceSectionChange={(section) => publicNavigation.navigate({ kind: "desktop", section })}
        onPortfolioProjectChange={(projectSlug) => publicNavigation.navigate({ kind: "portfolio", projectSlug })}
        onEnterComplete={monitor.showContent}
        onExitComplete={monitor.finishClose}
      />
      {fullscreen.isFallbackFullscreen && !fallbackNoticeDismissed && (
        <FullscreenFallbackNotice onDismiss={() => setFallbackNoticeDismissed(true)} />
      )}
      {showFullscreenSuggestion && (
        <FullscreenSuggestion
          onAccept={acceptFullscreenSuggestion}
          onDismiss={dismissFullscreenSuggestion}
        />
      )}
      {showFullscreenButton && (
        <FullscreenButton
          isFullscreen={fullscreen.isFullscreen}
          onToggle={fullscreen.toggle}
        />
      )}
    </main>
  );
}

function FullscreenFallbackNotice({ onDismiss }) {
  return (
    <section className="fullscreen-fallback-notice" role="status">
      <div>
        <strong>Modo inmersivo activado</strong>
        <span>Este navegador no permite ocultar completamente sus barras.</span>
      </div>
      <button type="button" onClick={onDismiss}>Entendido</button>
    </section>
  );
}

function ViewerLoadingState({ modelName, progress, setProgress }) {
  useEffect(() => {
    const timer = window.setInterval(() => setProgress((current) => Math.min(8, current + 1)), 180);
    return () => window.clearInterval(timer);
  }, [setProgress]);
  return (
    <section className="logo-loader" aria-label={`Cargando visor 3D del modelo ${modelName}`} role="status">
      <div className="logo-loader-mark" aria-hidden="true">
        <img className="logo-loader-image" src={chrisLogoUrl} alt="" />
      </div>
      <div className="logo-loader-progress" role="progressbar" aria-label="Carga del visor" aria-live="off" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress} aria-valuetext={`${progress} por ciento, avance estimado`}>
        <span className="logo-loader-track"><span className="logo-loader-bar" style={{ width: `${progress}%` }} /></span>
        <span className="logo-loader-progress-copy"><span className="logo-loader-label">Cargando</span><strong aria-hidden="true">{progress}%</strong></span>
      </div>
    </section>
  );
}

function FullscreenSuggestion({ onAccept, onDismiss }) {
  return (
    <section
      className="fullscreen-suggestion"
      role="dialog"
      aria-modal="true"
      aria-labelledby="fullscreen-suggestion-title"
      aria-describedby="fullscreen-suggestion-description"
    >
      <div className="fullscreen-suggestion-content">
        <h1 id="fullscreen-suggestion-title">¿Pantalla completa?</h1>
        <p id="fullscreen-suggestion-description">
          Usa todo el espacio disponible.
        </p>
        <div className="fullscreen-suggestion-actions">
          <button type="button" className="fullscreen-suggestion-primary" onClick={onAccept}>
            Activar
          </button>
          <button type="button" className="fullscreen-suggestion-secondary" onClick={onDismiss}>
            Ahora no
          </button>
        </div>
      </div>
    </section>
  );
}

function FullscreenButton({ isFullscreen, onToggle }) {
  return (
    <button
      className="fullscreen-toggle"
      type="button"
      aria-label={isFullscreen ? "Salir de pantalla completa" : "Abrir en pantalla completa"}
      aria-pressed={isFullscreen}
      onClick={onToggle}
    >
      <span aria-hidden="true">{isFullscreen ? "×" : "⛶"}</span>
    </button>
  );
}
