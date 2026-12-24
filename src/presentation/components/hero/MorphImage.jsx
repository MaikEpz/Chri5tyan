import { useEffect, useRef, useState } from "react";
import { getMotion, supportsMorph } from "../../motion.js";
import { createMorphRenderer } from "./morphRenderer.js";

const FRAME_MS = 1000 / 40;
const ease = (value) => (value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2);

/** Imagen a sangre que se disuelve en la siguiente cada vez que cambia `src`. */
export function MorphImage({ className = "", duration = 1700, shade = 1, src }) {
  const canvasRef = useRef(null);
  const stateRef = useRef({ mix: 1, start: 0, queue: null, renderer: null });
  const settingsRef = useRef({ duration, shade });
  const [plainImage, setPlainImage] = useState(!supportsMorph());
  settingsRef.current = { duration, shade };

  useEffect(() => {
    if (plainImage) return undefined;
    const state = stateRef.current;
    const canvas = canvasRef.current;
    // Un canvas nuevo por montaje: StrictMode vuelve a montar y el contexto anterior ya se libero.
    const surface = document.createElement("canvas");
    canvas.replaceChildren(surface);
    try { state.renderer = createMorphRenderer(surface); } catch { state.renderer = null; }
    if (!state.renderer) { setPlainImage(true); return undefined; }
    if (state.current) { state.renderer.push(state.current); state.mix = 1; }

    let frame = 0;
    let last = 0;
    let visible = true;
    const loop = (now) => {
      frame = window.requestAnimationFrame(loop);
      if (!visible || document.hidden || now - last < FRAME_MS) return;
      const moving = getMotion() === "full";
      if (state.mix >= 1 && state.queue) {
        state.renderer.push(state.queue);
        state.current = state.queue;
        state.queue = null;
        state.mix = 0;
        state.start = now;
      } else if (state.mix >= 1 && !moving && state.settled) return;
      last = now;
      if (state.mix < 1) state.mix = Math.min(1, (now - state.start) / settingsRef.current.duration);
      state.settled = state.mix >= 1;
      state.renderer.draw({ time: now / 1000, mix: ease(state.mix), warp: moving ? 1 : 0, shade: settingsRef.current.shade });
    };
    frame = window.requestAnimationFrame(loop);
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(canvas);
    const resize = new ResizeObserver(() => { state.settled = false; });
    resize.observe(canvas);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      state.renderer?.dispose();
      state.renderer = null;
    };
  }, [plainImage]);

  useEffect(() => {
    if (!src || plainImage) return undefined;
    let active = true;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => { if (active) stateRef.current.queue = image; };
    image.onerror = () => { if (active) setPlainImage(true); };
    image.src = src;
    return () => { active = false; };
  }, [plainImage, src]);

  return (
    <div className={`morph-image ${className}`} aria-hidden="true">
      {plainImage
        ? src && <img key={src} className="morph-image-plain" src={src} alt="" style={{ filter: `brightness(${shade})` }} />
        : <div ref={canvasRef} className="morph-image-canvas" />}
    </div>
  );
}
