import verticalStudioUrl from "../../../assets/quotes/studio/studio-vertical-base.webp";
import cinemaCameraUrl from "../../../assets/quotes/studio/cinema-camera-monitor.webp";
import softboxLightUrl from "../../../assets/quotes/studio/softbox-light.webp";
import movimientoPosterUrl from "../../../assets/examples/portfolio/movimiento.jpg";
import movimientoVideoUrl from "../../../assets/examples/portfolio/videos/movimiento.mp4";

const IMAGE_URLS = Object.freeze([
  verticalStudioUrl,
  cinemaCameraUrl,
  softboxLightUrl,
  movimientoPosterUrl,
]);

const VIDEO_URLS = Object.freeze([
  movimientoVideoUrl,
]);

let productionWorkspacePromise;
let phonePortfolioWorkspacePromise;
const retainedVideoElements = new Map();

function cacheImport(readPromise, writePromise, importer) {
  if (readPromise()) return readPromise();

  const promise = importer().catch((error) => {
    writePromise(undefined);
    throw error;
  });
  writePromise(promise);
  return promise;
}

export function loadProductionWorkspaceModule() {
  return cacheImport(
    () => productionWorkspacePromise,
    (promise) => { productionWorkspacePromise = promise; },
    () => import("../../features/workspace/ProductionWorkspace.jsx"),
  );
}

export function loadPhonePortfolioWorkspaceModule() {
  return cacheImport(
    () => phonePortfolioWorkspacePromise,
    (promise) => { phonePortfolioWorkspacePromise = promise; },
    () => import("../../features/portfolio/PhonePortfolioWorkspace.jsx"),
  );
}

function warmImage(url) {
  if (typeof Image === "undefined") return Promise.resolve();

  return new Promise((resolve) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = async () => {
      try {
        await image.decode?.();
      } catch {
        // A loaded image remains usable even when explicit decoding is unavailable.
      }
      resolve();
    };
    image.onerror = resolve;
    image.src = url;
  });
}

function warmVideo(url, { retain = false } = {}) {
  if (typeof document === "undefined") return Promise.resolve();

  return new Promise((resolve) => {
    const video = document.createElement("video");
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener("loadeddata", finish);
      video.removeEventListener("error", finish);
      if (retain && video.readyState >= 2) retainedVideoElements.set(url, video);
      resolve();
    };

    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    video.addEventListener("loadeddata", finish, { once: true });
    video.addEventListener("error", finish, { once: true });
    video.src = url;
    video.load();

    if (video.readyState >= 2) finish();
  });
}

async function runWithConcurrency(items, concurrency, task) {
  let cursor = 0;
  const worker = async () => {
    while (cursor < items.length) {
      const item = items[cursor];
      cursor += 1;
      await task(item);
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, worker),
  );
}

export function createMonitorExperiencePreloader({
  imageUrls = [],
  videoUrls = [],
  loadModules = [],
  prepareImage = warmImage,
  prepareVideo = warmVideo,
  imageConcurrency = 3,
  setTimer = setTimeout,
  clearTimer = clearTimeout,
} = {}) {
  let preloadPromise;

  return function preload({ timeoutMs = 15_000 } = {}) {
    if (preloadPromise) return preloadPromise;

    preloadPromise = new Promise((resolve) => {
      let completed = false;
      const finish = (result) => {
        if (completed) return;
        completed = true;
        clearTimer(timeoutId);
        resolve(result);
      };
      const timeoutId = setTimer(() => finish({ timedOut: true }), timeoutMs);

      const modules = Promise.allSettled(loadModules.map((loadModule) => loadModule()));
      const images = runWithConcurrency(
        imageUrls,
        imageConcurrency,
        (url) => Promise.resolve(prepareImage(url)).catch(() => undefined),
      );
      const videos = videoUrls.reduce(
        (sequence, url, index) => sequence.then(
          () => Promise.resolve(prepareVideo(url, { retain: index === 0 })).catch(() => undefined),
        ),
        Promise.resolve(),
      );

      Promise.all([modules, images, videos])
        .then(() => finish({ timedOut: false }))
        .catch(() => finish({ timedOut: false }));
    });

    return preloadPromise;
  };
}

export const preloadMonitorExperience = createMonitorExperiencePreloader({
  imageUrls: IMAGE_URLS,
  videoUrls: VIDEO_URLS,
  loadModules: [loadProductionWorkspaceModule, loadPhonePortfolioWorkspaceModule],
});
