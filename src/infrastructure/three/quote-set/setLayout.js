// Plano del estudio, en metros. El actor principal esta en el origen y la camara mira hacia -z.

/** Orden real en que se arma un esquema de luces. */
export const LIGHT_PLAN = Object.freeze([
  { role: "Principal", position: [-1.95, 2.02, 0.95], aim: [0, 1.25, 0], color: [1, 0.83, 0.64], power: 10.5 },
  { role: "Relleno", position: [2.0, 1.85, 1.05], aim: [0, 1.15, 0], color: [0.8, 0.88, 1], power: 3.4 },
  { role: "Contraluz", position: [1.75, 2.3, -1.45], aim: [0, 1.35, 0], color: [1, 0.93, 0.84], power: 9 },
  { role: "Fondo", position: [-2.35, 0.8, -1.7], aim: [-0.5, 1.7, -3.4], color: [1, 0.68, 0.42], power: 4.5 },
  { role: "Segundo contraluz", position: [-1.6, 2.35, -1.6], aim: [0, 1.35, 0], color: [0.72, 0.84, 1], power: 6 },
  { role: "Fondo derecho", position: [2.75, 0.8, -1.8], aim: [0.9, 1.7, -3.4], color: [0.74, 0.84, 1], power: 3.4 },
]);

// alto: metros de la figura; flip: mirando al lado contrario.
export const PROP_PLAN = Object.freeze({
  camera: [
    { asset: "cinema-camera-monitor", position: [-1.32, 0, 2.55], height: 1.4 },
    { asset: "cinema-camera-monitor", position: [1.36, 0, 2.5], height: 1.36, flip: true },
    { asset: "cinema-camera-monitor", position: [-0.7, -0.12, 2.95], height: 1.12 },
    { asset: "cinema-camera-monitor", position: [0.76, -0.12, 2.95], height: 1.12, flip: true },
  ],
  casting: [
    { asset: "casting-person-1", position: [0, 0, 0], height: 1.78 },
    { asset: "casting-person-2", position: [0.74, 0, -0.3], height: 1.68 },
    { asset: "casting-person-3", position: [-0.78, 0, -0.35], height: 1.8 },
    { asset: "casting-person-4", position: [1.4, 0, -0.62], height: 1.7 },
  ],
  makeup: [{ asset: "makeup-artist", position: [0.98, 0, 0.62], height: 1.66, flip: true }],
  sound: [{ asset: "sound-operator", position: [-1.2, 0, 0.35], height: 2.32 }],
  gaffer: [{ asset: "gaffer-assistant", position: [2.0, 0, -0.55], height: 1.76, flip: true }],
  photo: [
    { asset: "photo-equipment", position: [0.72, 0, 2.05], height: 0.52 },
    { asset: "photo-equipment", position: [-0.62, 0, 2.2], height: 0.46, flip: true },
    { asset: "photo-equipment", position: [2.55, 0, 1.6], height: 0.6 },
  ],
  smoke: [{ asset: "smoke-machine", position: [-0.5, 0, 1.35], height: 0.4 }],
  drone: [{ asset: "drone-flying", position: [0.75, 2.2, -0.5], height: 0.4, hover: true }],
  teleprompter: [{ asset: "teleprompter-script", position: [0.02, -0.1, 2.75], height: 0.86 }],
});

export const MAX_LIGHTS = LIGHT_PLAN.length;
export const MAX_ACTORS = PROP_PLAN.casting.length;
