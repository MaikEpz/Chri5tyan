import { CAMERA, PORTRAIT_VIEW } from "./sceneConfig.js";
import { SKETCH_MODE } from "./sketchMode.js";

export const MOBILE_PORTRAIT_MAX_WIDTH = 767;
export const MOBILE_PORTRAIT_DISTANCE_SCALE = 1.45;
export const MOBILE_PORTRAIT_TARGET_RIGHT_OFFSET = 1.1;
export const MOBILE_PORTRAIT_YAW_OFFSET = Math.PI / 180;

export function getResponsiveCameraView(width, height) {
  const target = CAMERA.target.toArray();
  const basePosition = CAMERA.position.toArray();
  const isMobilePortrait = width <= MOBILE_PORTRAIT_MAX_WIDTH && height > width;

  if (!isMobilePortrait) {
    return {
      isMobilePortrait,
      position: basePosition,
      target,
    };
  }

  if (SKETCH_MODE) return getPortraitPhotoView(basePosition, target);

  const forwardX = target[0] - basePosition[0];
  const forwardZ = target[2] - basePosition[2];
  const horizontalLength = Math.hypot(forwardX, forwardZ);
  const right = [
    -forwardZ / horizontalLength,
    0,
    forwardX / horizontalLength,
  ];
  const portraitPosition = basePosition.map((coordinate, index) => (
    target[index] + (coordinate - target[index]) * MOBILE_PORTRAIT_DISTANCE_SCALE
  ));
  const offsetTarget = target.map((coordinate, index) => (
    coordinate + right[index] * MOBILE_PORTRAIT_TARGET_RIGHT_OFFSET
  ));
  const directionX = offsetTarget[0] - portraitPosition[0];
  const directionZ = offsetTarget[2] - portraitPosition[2];
  const yawCos = Math.cos(MOBILE_PORTRAIT_YAW_OFFSET);
  const yawSin = Math.sin(MOBILE_PORTRAIT_YAW_OFFSET);
  const portraitTarget = [
    portraitPosition[0] + directionX * yawCos + directionZ * yawSin,
    offsetTarget[1],
    portraitPosition[2] - directionX * yawSin + directionZ * yawCos,
  ];

  return {
    isMobilePortrait,
    position: portraitPosition,
    target: portraitTarget,
  };
}

/** La fotografia solo es exacta desde su punto: en vertical se abre el angulo y se gira, sin mover la camara. */
export function getPortraitPhotoView(position, target) {
  const x = target[0] - position[0];
  const z = target[2] - position[2];
  const cos = Math.cos(PORTRAIT_VIEW.yaw);
  const sin = Math.sin(PORTRAIT_VIEW.yaw);
  return {
    fov: PORTRAIT_VIEW.fov,
    isMobilePortrait: true,
    position,
    target: [position[0] + x * cos + z * sin, target[1], position[2] - x * sin + z * cos],
  };
}
