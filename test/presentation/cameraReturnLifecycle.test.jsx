import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import * as THREE from "three";
import { ScrollLookControls } from "../../src/infrastructure/react-three/controls/ScrollLookControls.jsx";

const state = vi.hoisted(() => ({ frame: null, context: null }));
vi.mock("@react-three/fiber", () => ({
  useFrame: (callback) => { state.frame = callback; },
  useThree: () => state.context,
}));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it.each([false, true])("notifica una vez al finalizar el retorno real de cámara (movimiento reducido: %s)", (reducedMotion) => {
  vi.stubGlobal("matchMedia", () => ({ matches: reducedMotion, addEventListener() {}, removeEventListener() {} }));
  state.context = { camera: new THREE.PerspectiveCamera(58, 1, .1, 1000), gl: { domElement: document.createElement("canvas") } };
  const onReturnComplete = vi.fn();
  const props = { enabled: true, cameraPosition: [0, 1, 10], cameraTarget: [0, 0, 0], onReturnComplete };
  const focusAnchor = { position: [0, 0, 0], quaternion: [0, 0, 0, 1], normal: [0, 0, 1], width: 2, height: 1 };
  const clock = { getElapsedTime: () => 0 };
  const view = render(<ScrollLookControls {...props} focusAnchor={focusAnchor} resetKey={0} />);
  act(() => state.frame({ clock }, 1.6));
  expect(onReturnComplete).not.toHaveBeenCalled();
  view.rerender(<ScrollLookControls {...props} resetKey={1} />);
  act(() => state.frame({ clock }, .75));
  expect(onReturnComplete).not.toHaveBeenCalled();
  act(() => state.frame({ clock }, .76));
  expect(onReturnComplete).toHaveBeenCalledTimes(1);
  expect(state.context.camera.position.toArray()).toEqual(props.cameraPosition);
  act(() => state.frame({ clock }, .1));
  expect(onReturnComplete).toHaveBeenCalledTimes(1);
});
