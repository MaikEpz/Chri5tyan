import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { getResponsiveCameraView } from "./cameraView.js";
import { ScrollLookControls } from "./controls/ScrollLookControls.jsx";
import { AmbientDust } from "./effects/AmbientDust.jsx";
import { WindowGodRays } from "./effects/WindowGodRays.jsx";
import { SceneLighting } from "./lights/SceneLighting.jsx";
import { LoadedModel } from "./model/LoadedModel.jsx";
import { MonitorScreen } from "./monitor/MonitorScreen.jsx";
import { SKETCH_MODE } from "./sketchMode.js";
const DESKTOP_SCREEN = "desktop";
const PHONE_SCREEN = "phone";
const DESKTOP_ACTIONS = [
  "Elige tu formato",
  "Arma tu set",
  "Añade equipos",
  "Selecciona talento",
  "Calcula tu presupuesto",
];

export function ViewerScene({
  activeMonitorView = 0,
  cameraResetKey = 0,
  portfolioRequestKey = 0,
  screenRequestKey = 0,
  screenRequestSource = null,
  onCameraReturnComplete,
  lowPowerMode = false,
  modelAsset,
  monitorContentVisible = false,
  onboardingMounted = false,
  onboardingVisible = false,
  onActiveMonitorViewChange = () => {},
  onMonitorClose = () => {},
  onMonitorOpen = () => {},
  onMonitorReady = () => {},
  onWorldReady = () => {},
}) {
  const { height, width } = useThree((state) => state.size);
  const cameraView = useMemo(
    () => getResponsiveCameraView(width, height),
    [height, width],
  );
  const [modelReady, setModelReady] = useState(false);
  const [screenAnchor, setScreenAnchor] = useState(null);
  const [phoneScreenAnchor, setPhoneScreenAnchor] = useState(null);
  const [focusedScreen, setFocusedScreen] = useState(null);
  const [phoneUnlocking, setPhoneUnlocking] = useState(false);
  const [phoneContentShown, setPhoneContentShown] = useState(false);
  const [hasModelLights, setHasModelLights] = useState(false);
  const [viewResetKey, setViewResetKey] = useState(0);
  const [desktopActionIndex, setDesktopActionIndex] = useState(0);
  const phoneUnlockTimeoutRef = useRef(null);
  const monitorOpenFrameRef = useRef(null);
  const lastCameraResetKeyRef = useRef(cameraResetKey);
  const lastPortfolioRequestKeyRef = useRef(portfolioRequestKey);
  const lastScreenRequestKeyRef = useRef(screenRequestKey);
  const handleModelReady = useCallback(() => {
    setModelReady(true);
    onWorldReady();
  }, [onWorldReady]);
  const handleScreenOpen = useCallback((screen) => {
    setFocusedScreen(screen);
    window.cancelAnimationFrame(monitorOpenFrameRef.current);
    monitorOpenFrameRef.current = window.requestAnimationFrame(() => {
      monitorOpenFrameRef.current = null;
      onMonitorOpen(screen);
    });
  }, [onMonitorOpen]);

  useEffect(() => {
    if (portfolioRequestKey === lastPortfolioRequestKeyRef.current || !phoneScreenAnchor) return;
    lastPortfolioRequestKeyRef.current = portfolioRequestKey;
    handleScreenOpen(PHONE_SCREEN);
  }, [handleScreenOpen, phoneScreenAnchor, portfolioRequestKey]);
  useEffect(() => {
    if (screenRequestKey === lastScreenRequestKeyRef.current || !screenRequestSource) return;
    const anchor = screenRequestSource === PHONE_SCREEN ? phoneScreenAnchor : screenAnchor;
    if (!anchor) return;
    lastScreenRequestKeyRef.current = screenRequestKey;
    handleScreenOpen(screenRequestSource);
  }, [handleScreenOpen, phoneScreenAnchor, screenAnchor, screenRequestKey, screenRequestSource]);
  const handleScreenFocus = useCallback((screen) => setFocusedScreen(screen), []);
  const handleReturnToNormal = useCallback(() => {
    window.cancelAnimationFrame(monitorOpenFrameRef.current);
    monitorOpenFrameRef.current = null;
    window.clearTimeout(phoneUnlockTimeoutRef.current);
    phoneUnlockTimeoutRef.current = null;
    setPhoneUnlocking(false);
    setFocusedScreen(null);
    onMonitorClose();
    setViewResetKey((currentKey) => currentKey + 1);
  }, [onMonitorClose]);
  const handleFocusComplete = useCallback((origin) => {
    window.clearTimeout(phoneUnlockTimeoutRef.current);
    phoneUnlockTimeoutRef.current = null;

    if (focusedScreen !== PHONE_SCREEN) {
      onMonitorReady(origin);
      return;
    }

    setPhoneUnlocking(true);
    phoneUnlockTimeoutRef.current = window.setTimeout(() => {
      setPhoneUnlocking(false);
      phoneUnlockTimeoutRef.current = null;
      onMonitorReady(origin);
    }, 720);
  }, [focusedScreen, onMonitorReady]);

  useEffect(() => {
    if (cameraResetKey === lastCameraResetKeyRef.current) return;
    lastCameraResetKeyRef.current = cameraResetKey;
    window.clearTimeout(phoneUnlockTimeoutRef.current);
    phoneUnlockTimeoutRef.current = null;
    setPhoneUnlocking(false);
    setFocusedScreen(null);
    setViewResetKey((currentKey) => currentKey + 1);
  }, [cameraResetKey]);

  useEffect(() => {
    if (focusedScreen !== PHONE_SCREEN) {
      setPhoneContentShown(false);
      return;
    }
    if (monitorContentVisible) setPhoneContentShown(true);
  }, [focusedScreen, monitorContentVisible]);

  // La apertura pendiente no se cancela aqui: React puede repetir los efectos al terminar de
  // cargar el modelo y un enlace directo quedaria con la camara en la pantalla sin abrirla.
  useEffect(() => () => window.clearTimeout(phoneUnlockTimeoutRef.current), []);

  useEffect(() => {
    const actionInterval = window.setInterval(() => {
      setDesktopActionIndex(
        (currentIndex) => (currentIndex + 1) % DESKTOP_ACTIONS.length,
      );
    }, 2600);

    return () => window.clearInterval(actionInterval);
  }, []);

  const activeAnchor = focusedScreen === PHONE_SCREEN ? phoneScreenAnchor : screenAnchor;
  const desktopAction = DESKTOP_ACTIONS[desktopActionIndex];

  return (
    <>
      {!SKETCH_MODE && <SceneLighting useFallback={!hasModelLights} />}
      {!SKETCH_MODE && !lowPowerMode && <AmbientDust />}
      <LoadedModel
        lowPowerMode={lowPowerMode}
        source={modelAsset.source}
        onReady={handleModelReady}
        onScreenAnchor={setScreenAnchor}
        onPhoneScreenAnchor={setPhoneScreenAnchor}
        onPhoneScreenActivate={() => handleScreenOpen(PHONE_SCREEN)}
        onExportedLightsChange={setHasModelLights}
      />
      {/* Changing render paths during the camera move causes a first-use frame stall. */}
      {!lowPowerMode && !SKETCH_MODE && <WindowGodRays enabled={modelReady} />}
      <MonitorScreen
        activeView={activeMonitorView}
        anchor={screenAnchor}
        guideLabel={desktopAction}
        guideMounted={onboardingMounted}
        guidePrimary
        guideVisible={onboardingVisible}
        idleCta="Explorar"
        isOpen={monitorContentVisible && focusedScreen === DESKTOP_SCREEN}
        isFocused={focusedScreen === DESKTOP_SCREEN}
        onActiveViewChange={onActiveMonitorViewChange}
        onClose={handleReturnToNormal}
        onFocusMonitor={() => handleScreenFocus(DESKTOP_SCREEN)}
        onLogoOpen={() => handleScreenOpen(DESKTOP_SCREEN)}
      />
      <MonitorScreen
        activeView={activeMonitorView}
        anchor={phoneScreenAnchor}
        cornerRadius={0.055}
        contentScaleY={0.95}
        glowColor="#ffffff"
        guideLabel="Ver portafolio"
        guideMounted={onboardingMounted}
        guideOffsetXScale={0.88}
        guideVisible={onboardingVisible}
        idleBackground="#000000"
        idleCta=""
        idleHitAreaEnabled={false}
        idleVisualsVisible={!phoneContentShown}
        idleTextColor="#ffffff"
        isOpen={monitorContentVisible && focusedScreen === PHONE_SCREEN}
        isFocused={focusedScreen === PHONE_SCREEN}
        logoColor="#ffffff"
        screenDepthTest={false}
        showUnlockBar
        unlocking={phoneUnlocking}
        onActiveViewChange={onActiveMonitorViewChange}
        onClose={handleReturnToNormal}
        onFocusMonitor={() => handleScreenFocus(PHONE_SCREEN)}
        onLogoOpen={() => handleScreenOpen(PHONE_SCREEN)}
      />
      <ScrollLookControls
        cameraFov={cameraView.fov}
        cameraPosition={cameraView.position}
        cameraTarget={cameraView.target}
        enabled={modelReady}
        focusAnchor={focusedScreen ? activeAnchor : null}
        onFocusComplete={handleFocusComplete}
        onReturnComplete={onCameraReturnComplete}
        resetKey={viewResetKey}
      />
    </>
  );
}
