export function resolveInitialLoadComplete(current, { active, experienceReady }) {
  return Boolean(current || (!active && experienceReady));
}

export const SCENE_LOADING_WEIGHT = 75;
export const CONTENT_LOADING_LIMIT = 96;

export function resolveGlobalLoadProgress(current, { active, assetProgress, experienceReady, sceneReady }) {
  if (!active && experienceReady) return 100;

  const phaseProgress = sceneReady
    ? SCENE_LOADING_WEIGHT
    : Math.min(SCENE_LOADING_WEIGHT, Math.max(0, assetProgress) * (SCENE_LOADING_WEIGHT / 100));

  return Math.max(current, phaseProgress);
}
