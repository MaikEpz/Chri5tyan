import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { AdaptiveDpr, PerformanceMonitor, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import chrisLogoUrl from "../../assets/branding/chris-logo.svg";
import { getDevicePerformanceProfile } from "../browser/devicePerformance.js";
import { ViewerScene } from "./ViewerScene.jsx";
import { DynamicExposure } from "./effects/DynamicExposure.jsx";
import {
  INITIAL_LOAD_PROGRESS,
  resolveGlobalLoadProgress,
  resolveInitialLoadComplete,
} from "./initialLoading.js";
import { CAMERA } from "./sceneConfig.js";

const CANVAS_CAMERA = Object.freeze({
  fov: CAMERA.fov,
  near: 0.1,
  far: 1000,
  position: CAMERA.position.toArray(),
});

const FULL_QUALITY_GL = Object.freeze({
  antialias: true,
  alpha: false,
  powerPreference: "high-performance",
});

const LOW_POWER_GL = Object.freeze({
  antialias: false,
  alpha: false,
  powerPreference: "high-performance",
});

function LogoLoader({ experienceReady, initialLoadProgress, onInitialLoadComplete, sceneReady }) {
  const { active, progress } = useProgress();
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [globalProgress, setGlobalProgress] = useState(initialLoadProgress);
  const startedAt = useRef(performance.now());
  const contentStartedAt = useRef(null);
  const readyToClose = resolveInitialLoadComplete(false, { active, experienceReady });

  useEffect(() => {
    if (sceneReady && contentStartedAt.current === null) contentStartedAt.current = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      setGlobalProgress((current) => current >= 100 ? current : resolveGlobalLoadProgress(current, {
        active,
        assetProgress: progress,
        experienceReady,
        sceneReady,
        elapsedMs: now - startedAt.current,
        contentElapsedMs: contentStartedAt.current === null ? 0 : now - contentStartedAt.current,
      }));
    }, 100);
    return () => window.clearInterval(timer);
  }, [active, experienceReady, progress, sceneReady]);

  useEffect(() => {
    if (!readyToClose || globalProgress < 100 || initialLoadComplete) return undefined;
    const completionDelay = window.setTimeout(() => {
      setInitialLoadComplete((current) => resolveInitialLoadComplete(current, { active, experienceReady }));
      onInitialLoadComplete?.();
    }, 400);
    return () => window.clearTimeout(completionDelay);
  }, [active, experienceReady, globalProgress, initialLoadComplete, onInitialLoadComplete, readyToClose]);

  if (initialLoadComplete) {
    return null;
  }

  const displayedProgress = Math.round(globalProgress);
  const displayComplete = readyToClose && globalProgress >= 100;

  return (
    <div
      className="logo-loader"
      role="status"
      aria-label={displayComplete ? "Carga completa" : "Cargando visor 3D"}
    >
      <div className="logo-loader-mark" aria-hidden="true">
        <img className="logo-loader-image" src={chrisLogoUrl} alt="" />
      </div>
      <div className="logo-loader-progress" role="progressbar" aria-label="Carga del visor" aria-live="off" aria-valuemin={0} aria-valuemax={100} aria-valuenow={displayedProgress} aria-valuetext={`${displayedProgress} por ciento, avance estimado`}>
        <span className="logo-loader-track"><span className="logo-loader-bar" style={{ width: `${globalProgress}%` }} /></span>
        <span className="logo-loader-progress-copy"><span className="logo-loader-label">{displayComplete ? "Listo" : "Cargando"}</span><strong aria-hidden="true">{displayedProgress}%</strong></span>
      </div>
    </div>
  );
}

export function ReactThreeViewport({
  modelAsset,
  initialLoadProgress = INITIAL_LOAD_PROGRESS,
  experienceReady = false,
  worldReady = false,
  immersiveOverlayVisible = false,
  activeMonitorView,
  cameraResetKey,
  portfolioRequestKey,
  screenRequestKey,
  screenRequestSource,
  onCameraReturnComplete,
  onInitialLoadComplete,
  monitorContentVisible,
  onboardingMounted,
  onboardingVisible,
  onActiveMonitorViewChange,
  onMonitorClose,
  onMonitorOpen,
  onMonitorReady,
  onWorldReady,
}) {
  const performance = useMemo(() => getDevicePerformanceProfile(), []);
  const dpr = useMemo(
    () => (performance.lowPowerMode ? [0.6, 1] : [1, performance.maximumPixelRatio]),
    [performance.lowPowerMode, performance.maximumPixelRatio],
  );

  return (
    <section className="viewer-stage" aria-label={`Visor 3D del modelo ${modelAsset.name}`}>
      <Canvas
        className="viewer-canvas"
        frameloop={immersiveOverlayVisible ? "demand" : "always"}
        camera={CANVAS_CAMERA}
        dpr={dpr}
        gl={performance.lowPowerMode ? LOW_POWER_GL : FULL_QUALITY_GL}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.AgXToneMapping;
          gl.toneMappingExposure = 0.85;
        }}
        shadows={performance.lowPowerMode ? false : "percentage"}
      >
        <color attach="background" args={["#050607"]} />
        <DynamicExposure />
        <PerformanceMonitor>
          {!performance.unrestrictedMobile && <AdaptiveDpr />}
          <Suspense fallback={null}>
            <ViewerScene
              activeMonitorView={activeMonitorView}
              cameraResetKey={cameraResetKey}
              portfolioRequestKey={portfolioRequestKey}
              screenRequestKey={screenRequestKey}
              screenRequestSource={screenRequestSource}
              onCameraReturnComplete={onCameraReturnComplete}
              lowPowerMode={performance.lowPowerMode}
              modelAsset={modelAsset}
              monitorContentVisible={monitorContentVisible}
              onboardingMounted={onboardingMounted}
              onboardingVisible={onboardingVisible}
              onActiveMonitorViewChange={onActiveMonitorViewChange}
              onMonitorClose={onMonitorClose}
              onMonitorOpen={onMonitorOpen}
              onMonitorReady={onMonitorReady}
              onWorldReady={onWorldReady}
            />
          </Suspense>
        </PerformanceMonitor>
      </Canvas>
      <LogoLoader experienceReady={experienceReady} initialLoadProgress={initialLoadProgress} onInitialLoadComplete={onInitialLoadComplete} sceneReady={worldReady} />
    </section>
  );
}
