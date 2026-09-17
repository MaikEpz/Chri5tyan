export function resolveInitialLoadComplete(current, { active, experienceReady }) {
  return Boolean(current || (!active && experienceReady));
}

export const SCENE_LOADING_WEIGHT = 75;
export const CONTENT_LOADING_LIMIT = 96;
export const INITIAL_LOAD_PROGRESS = 8;

export function resolveGlobalLoadProgress(current, {
  active,
  assetProgress,
  experienceReady,
  sceneReady,
  elapsedMs = 0,
  contentElapsedMs = 0,
}) {
  if (!active && experienceReady) return Math.min(100, current + 8);

  const assetTarget = sceneReady
    ? SCENE_LOADING_WEIGHT
    : Math.min(SCENE_LOADING_WEIGHT, Math.max(0, assetProgress) * (SCENE_LOADING_WEIGHT / 100));
  const estimatedTarget = sceneReady
    ? Math.min(CONTENT_LOADING_LIMIT, SCENE_LOADING_WEIGHT + contentElapsedMs / 160)
    : Math.min(SCENE_LOADING_WEIGHT - 7, INITIAL_LOAD_PROGRESS + elapsedMs / 180);
  const target = Math.max(assetTarget, estimatedTarget);

  return Math.max(current, Math.min(target, current + 2));
}
