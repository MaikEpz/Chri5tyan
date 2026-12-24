// Preferencia de animaciones. Por defecto respeta al sistema; la persona puede cambiarla en la web.
const STORAGE_KEY = "chris-motion";
const EVENT = "chris-motion-change";

function systemMotion() {
  return globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? "reduced" : "full";
}

export function getMotion() {
  try {
    const stored = globalThis.localStorage?.getItem(STORAGE_KEY);
    if (stored === "full" || stored === "reduced") return stored;
  } catch { /* almacenamiento bloqueado */ }
  return systemMotion();
}

export function applyMotion(motion = getMotion()) {
  if (globalThis.document) document.documentElement.dataset.motion = motion;
  return motion;
}

export function setMotion(motion) {
  try { globalThis.localStorage?.setItem(STORAGE_KEY, motion); } catch { /* almacenamiento bloqueado */ }
  applyMotion(motion);
  globalThis.dispatchEvent?.(new Event(EVENT));
}

export function subscribeMotion(listener) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function supportsMorph() {
  return typeof WebGLRenderingContext !== "undefined";
}
