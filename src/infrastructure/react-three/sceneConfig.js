import * as THREE from "three";
import { SKETCH_MODE } from "./sketchMode.js";

export const CAMERA = SKETCH_MODE
  ? {
    fov: 40,
    position: new THREE.Vector3(4.4, 9.5, -2.5),
    target: new THREE.Vector3(-10.1, 7.05, -4.0),
  }
  : {
    fov: 58,
    position: new THREE.Vector3(-0.04805, 9.3375, -0.8571),
    target: new THREE.Vector3(-10.1, 6.25, -3.5),
  };

// Camara con la que se hizo la fotografia (escena3d/08_foto.py --web): mas abierta que la de la web.
export const PHOTO_CAMERA = {
  fov: 54,
  aspect: 16 / 9,
  position: new THREE.Vector3(4.4, 9.5, -2.5),
  target: new THREE.Vector3(-10.1, 7.05, -4.0),
};

// En vertical se usa otra fotografia, mas alta (--vertical), y la camara gira para incluir el celular.
export const PORTRAIT_PHOTO_CAMERA = { ...PHOTO_CAMERA, fov: 68, aspect: 4 / 5 };
export const PORTRAIT_VIEW = { fov: 58, yaw: THREE.MathUtils.degToRad(-6) };

export const SCROLL_LOOK = {
  smoothing: 6,
  maxLeftYawOffset: THREE.MathUtils.degToRad(5),
  maxRightYawOffset: THREE.MathUtils.degToRad(5),
  maxUpPitchOffset: THREE.MathUtils.degToRad(5),
  maxDownPitchOffset: THREE.MathUtils.degToRad(5),
};

export const SCREEN_CONTENT_OFFSET_X = 0;

export const EMISSIVE_LIGHT_MATERIALS = new Map([
  ["m_lamp", { color: "#ffd27a", intensity: 13, distance: 7.4, glowScale: 0.35 }],
]);

export const SCREEN_VIEWS = [
  {
    id: "home",
    label: "Inicio",
    accent: "#ffffff",
    eyebrow: "Chri5tyan",
    title: "Panel creativo",
    copy: "Una experiencia web compacta dentro del monitor.",
    stat: "Live",
  },
  {
    id: "stats",
    label: "Datos",
    accent: "#d9d9d9",
    eyebrow: "Analytics",
    title: "Actividad",
    copy: "Estado, progreso y senales visuales del espacio.",
    stat: "92%",
  },
  {
    id: "alert",
    label: "Alerta",
    accent: "#b8b8b8",
    eyebrow: "Sistema",
    title: "Revision",
    copy: "Acciones rapidas para controlar la escena.",
    stat: "3",
  },
];
