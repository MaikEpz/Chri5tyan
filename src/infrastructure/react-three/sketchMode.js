// Modelo nuevo de la escena, todavia en boceto. Se activa de dos formas:
// - En desarrollo: http://localhost:5173/?boceto
// - Al compilar con VITE_SCENE_MODEL=boceto (vista previa de GitHub Pages).
// Sin ninguna de las dos, la web usa Chris.glb.
export const SKETCH_MODE = import.meta.env?.VITE_SCENE_MODEL === "boceto"
  || Boolean(
    import.meta.env?.DEV
    && new URLSearchParams(globalThis.location?.search ?? "").has("boceto"),
  );
