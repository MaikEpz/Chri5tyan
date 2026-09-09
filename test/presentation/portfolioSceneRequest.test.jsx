import { useEffect } from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ViewerScene } from "../../src/infrastructure/react-three/ViewerScene.jsx";

const captured = vi.hoisted(() => ({ controls: null, phone: null }));
const desktopAnchor = { position: [0, 0, 0], width: 2, height: 1 };
const phoneAnchor = { position: [1, 0, 0], width: 1, height: 2 };
vi.mock("@react-three/fiber", () => ({ useThree: (selector) => selector({ size: { width: 1200, height: 800 } }) }));
vi.mock("../../src/infrastructure/react-three/controls/ScrollLookControls.jsx", () => ({ ScrollLookControls: (props) => { captured.controls = props; return null; } }));
vi.mock("../../src/infrastructure/react-three/effects/AmbientDust.jsx", () => ({ AmbientDust: () => null }));
vi.mock("../../src/infrastructure/react-three/effects/WindowGodRays.jsx", () => ({ WindowGodRays: () => null }));
vi.mock("../../src/infrastructure/react-three/lights/SceneLighting.jsx", () => ({ SceneLighting: () => null }));
vi.mock("../../src/infrastructure/react-three/model/LoadedModel.jsx", () => ({ LoadedModel: Model }));
vi.mock("../../src/infrastructure/react-three/monitor/MonitorScreen.jsx", () => ({ MonitorScreen: (props) => {
  if (props.showUnlockBar) captured.phone = props;
  return null;
} }));
function Model({ onScreenAnchor, onPhoneScreenAnchor }) {
  useEffect(() => { onScreenAnchor(desktopAnchor); onPhoneScreenAnchor(phoneAnchor); }, [onScreenAnchor, onPhoneScreenAnchor]);
  return null;
}
afterEach(() => { cleanup(); vi.useRealTimers(); });

it("la solicitud externa usa el ancla, acercamiento y desbloqueo habituales del iPhone", async () => {
  vi.useFakeTimers();
  const onMonitorOpen = vi.fn();
  const onMonitorReady = vi.fn();
  const onCameraReturnComplete = vi.fn();
  const props = { modelAsset: { source: "test.glb" }, lowPowerMode: true, onMonitorOpen, onMonitorReady, onCameraReturnComplete };
  const view = render(<ViewerScene {...props} />);
  expect(onMonitorOpen).not.toHaveBeenCalled();
  view.rerender(<ViewerScene {...props} portfolioRequestKey={1} />);
  await act(async () => vi.advanceTimersByTime(20));
  expect(onMonitorOpen).toHaveBeenCalledExactlyOnceWith("phone");
  expect(captured.controls.focusAnchor).toBe(phoneAnchor);
  expect(captured.controls.onReturnComplete).toBe(onCameraReturnComplete);
  expect(captured.phone.isFocused).toBe(true);
  const origin = { width: 60, height: 120, left: 50, top: 50 };
  act(() => captured.controls.onFocusComplete(origin));
  expect(captured.phone.unlocking).toBe(true);
  expect(onMonitorReady).not.toHaveBeenCalled();
  await act(async () => vi.advanceTimersByTime(720));
  expect(onMonitorReady).toHaveBeenCalledExactlyOnceWith(origin);
  expect(captured.phone.unlocking).toBe(false);
  view.rerender(<ViewerScene {...props} portfolioRequestKey={1} />);
  expect(onMonitorOpen).toHaveBeenCalledTimes(1);
});
