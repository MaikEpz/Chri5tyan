import { useEffect } from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ViewerPage } from "../../src/presentation/components/ViewerPage.jsx";

vi.mock("../../src/presentation/components/monitor/monitorExperiencePreload.js", () => ({
  preloadMonitorExperience: () => Promise.resolve(),
  loadProductionWorkspaceModule: async () => ({ ProductionWorkspace: TestWorkspace }),
  loadPhonePortfolioWorkspaceModule: async () => ({ PhonePortfolioWorkspace: TestPortfolio }),
}));

function TestWorkspace({ onReady, onOpenPortfolio, onBack }) {
  useEffect(() => onReady(), [onReady]);
  return <><button onClick={onOpenPortfolio}>Ver portafolio</button><button onClick={onBack}>Volver</button></>;
}
function TestPortfolio({ onReady }) {
  useEffect(() => onReady(), [onReady]);
  return <h1>Portafolio del iPhone</h1>;
}
function Viewport({ onWorldReady, onMonitorOpen, onMonitorReady, onCameraReturnComplete, portfolioRequestKey, cameraResetKey }) {
  useEffect(() => onWorldReady(), [onWorldReady]);
  useEffect(() => {
    if (portfolioRequestKey) onMonitorOpen("phone");
  }, [portfolioRequestKey, onMonitorOpen]);
  return <>
    <output data-testid="request">{portfolioRequestKey}</output>
    <output data-testid="reset">{cameraResetKey}</output>
    <button onClick={() => onMonitorOpen("desktop")}>Abrir PC</button>
    <button onClick={() => onMonitorReady({ width: 100, height: 100, left: 0, top: 0 })}>Acercamiento terminado</button>
    <button onClick={onCameraReturnComplete}>Retorno 3D terminado</button>
  </>;
}
function animationEnd(element, animationName) {
  for (const type of ["animationend", "webkitAnimationEnd"]) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, "animationName", { value: animationName });
    fireEvent(element, event);
  }
}
async function openDesktop() {
  render(<ViewerPage modelAsset={{ name: "Chris" }} ViewportComponent={Viewport} />);
  fireEvent.click(screen.getByText("Abrir PC"));
  fireEvent.click(screen.getByText("Acercamiento terminado"));
  animationEnd(document.querySelector(".monitor-immersive-shell"), "monitor-immersive-enter");
  await act(async () => { await Promise.resolve(); });
  await act(async () => vi.advanceTimersByTime(50));
}
beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => { cleanup(); window.history.replaceState(null, "", "/"); vi.useRealTimers(); vi.unstubAllGlobals(); });

it("espera cierre de PC y retorno 3D antes de solicitar la apertura animada del iPhone", async () => {
  await openDesktop();
  fireEvent.click(screen.getByText("Ver portafolio"));
  expect(document.querySelector(".monitor-immersive-shell.is-logo-returning")).toBeTruthy();
  expect(screen.getByTestId("request").textContent).toBe("0");
  animationEnd(document.querySelector(".monitor-logo-layer"), "monitor-logo-return");
  await act(async () => vi.advanceTimersByTime(20));
  expect(document.querySelector(".monitor-immersive-shell.is-closing")).toBeTruthy();
  expect(screen.getByTestId("request").textContent).toBe("0");
  animationEnd(document.querySelector(".monitor-immersive-shell"), "monitor-immersive-exit");
  expect(document.querySelector(".monitor-immersive-shell")).toBeNull();
  expect(screen.getByTestId("reset").textContent).toBe("1");
  expect(screen.getByTestId("request").textContent).toBe("0");
  fireEvent.click(screen.getByText("Retorno 3D terminado"));
  expect(screen.getByTestId("request").textContent).toBe("1");
  expect(document.querySelector(".monitor-immersive-shell")).toBeNull();
  fireEvent.click(screen.getByText("Acercamiento terminado"));
  expect(document.querySelector(".monitor-immersive-shell.is-phone-source")).toBeTruthy();
  animationEnd(document.querySelector(".monitor-immersive-shell"), "monitor-immersive-enter");
  await act(async () => { await Promise.resolve(); });
  expect(screen.getByText("Portafolio del iPhone")).toBeTruthy();
  fireEvent.click(screen.getByText("Retorno 3D terminado"));
  expect(screen.getByTestId("request").textContent).toBe("1");
});

it("conserva el cierre normal sin abrir portafolio", async () => {
  await openDesktop();
  fireEvent.click(screen.getByText("Volver"));
  await act(async () => vi.advanceTimersByTime(1800));
  fireEvent.click(screen.getByText("Retorno 3D terminado"));
  expect(screen.getByTestId("request").textContent).toBe("0");
  expect(screen.queryByText("Portafolio del iPhone")).toBeNull();
});

it("usa los fallbacks de cierre si el navegador no entrega animationend", async () => {
  await openDesktop();
  fireEvent.click(screen.getByText("Ver portafolio"));
  await act(async () => vi.advanceTimersByTime(650));
  await act(async () => vi.advanceTimersByTime(1100));
  expect(document.querySelector(".monitor-immersive-shell")).toBeNull();
  expect(screen.getByTestId("request").textContent).toBe("0");
  fireEvent.click(screen.getByText("Retorno 3D terminado"));
  expect(screen.getByTestId("request").textContent).toBe("1");
});
