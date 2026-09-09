import { Suspense, useEffect, useMemo, useState } from "react";
import { AdaptiveDpr, PerformanceMonitor, useProgress } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import chrisLogoUrl from "../../assets/branding/chris-logo.svg";
import { getDevicePerformanceProfile } from "../browser/devicePerformance.js";
import { ViewerScene } from "./ViewerScene.jsx";
import { DynamicExposure } from "./effects/DynamicExposure.jsx";
import {
  CONTENT_LOADING_LIMIT,
  SCENE_LOADING_WEIGHT,
  resolveGlobalLoadProgress,
  resolveInitialLoadComplete,
} from "./initialLoading.js";
import { CAMERA } from "./sceneConfig.js";

const CANVAS_CAMERA = Object.freeze({
  fov: 58,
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

function LogoLoader({ experienceReady, sceneReady }) {
  const { active, progress } = useProgress();
  const [initialLoadComplete, setInitialLoadComplete] = useState(false);
  const [globalProgress, setGlobalProgress] = useState(0);
  const readyToClose = resolveInitialLoadComplete(false, { active, experienceReady });

  useEffect(() => {
    setGlobalProgress((current) => resolveGlobalLoadProgress(current, {
      active,
      assetProgress: progress,
      experienceReady,
      sceneReady,
    }));
  }, [active, experienceReady, progress, sceneReady]);

  useEffect(() => {
    if (!sceneReady || experienceReady) return undefined;
    const contentProgress = window.setInterval(() => {
      setGlobalProgress((current) => Math.min(
        CONTENT_LOADING_LIMIT,
        Math.max(SCENE_LOADING_WEIGHT, current) + 1,
      ));
    }, 120);
    return () => window.clearInterval(contentProgress);
  }, [experienceReady, sceneReady]);

  useEffect(() => {
    if (!readyToClose || initialLoadComplete) return undefined;
    const completionDelay = window.setTimeout(() => {
      setInitialLoadComplete((current) => resolveInitialLoadComplete(current, { active, experienceReady }));
    }, 180);
    return () => window.clearTimeout(completionDelay);
  }, [active, experienceReady, initialLoadComplete, readyToClose]);

  if (initialLoadComplete) {
    return null;
  }

  const preparingContents = sceneReady && !experienceReady;

  return (
    <div
      className="logo-loader"
      role="status"
      aria-label={readyToClose ? "Carga completa" : preparingContents ? "Preparando contenidos" : "Cargando modelo 3D"}
    >
      <div
        className="logo-loader-mark"
        style={{ "--logo-load-progress": `${globalProgress}%` }}
        aria-hidden="true"
      >
        <img className="logo-loader-base" src={chrisLogoUrl} alt="" />
        <img className="logo-loader-fill" src={chrisLogoUrl} alt="" />
      </div>
      <span className="logo-loader-label">
        {readyToClose ? "Listo" : preparingContents ? "Preparando contenido" : "Cargando escena"}
      </span>
    </div>
  );
}

export function ReactThreeViewport({
  modelAsset,
  experienceReady = false,
  worldReady = false,
  immersiveOverlayVisible = false,
  activeMonitorView,
  cameraResetKey,
  portfolioRequestKey,
  screenRequestKey,
  screenRequestSource,
  onCameraReturnComplete,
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
      <LogoLoader experienceReady={experienceReady} sceneReady={worldReady} />
    </section>
  );
}
