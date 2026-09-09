import { useEffect } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ViewerPage } from "../../src/presentation/components/ViewerPage.jsx";
import { usePublicExperienceRoute } from "../../src/presentation/hooks/usePublicExperienceRoute.js";

vi.mock("../../src/presentation/components/monitor/monitorExperiencePreload.js", () => ({
  preloadMonitorExperience: () => Promise.resolve(),
  loadProductionWorkspaceModule: async () => ({ ProductionWorkspace: DesktopWorkspace }),
  loadPhonePortfolioWorkspaceModule: async () => ({ PhonePortfolioWorkspace: PhoneWorkspace }),
}));

function DesktopWorkspace({ onReady, requestedSection, routeSource }) {
  useEffect(() => onReady(), [onReady]);
  return <output data-testid="desktop-route">{requestedSection}:{routeSource}</output>;
}

function PhoneWorkspace({ onReady, requestedProjectSlug, routeSource }) {
  useEffect(() => onReady(), [onReady]);
  return <output data-testid="phone-route">{requestedProjectSlug || "portfolio"}:{routeSource}</output>;
}

function RouteViewport({
  onMonitorOpen,
  onMonitorReady,
  onWorldReady,
  screenRequestKey,
  screenRequestSource,
}) {
  useEffect(() => onWorldReady(), [onWorldReady]);
  useEffect(() => {
    if (!screenRequestKey) return;
    onMonitorOpen(screenRequestSource);
    onMonitorReady({ width: 120, height: 80, left: 20, top: 30 });
  }, [onMonitorOpen, onMonitorReady, screenRequestKey, screenRequestSource]);
  return <output data-testid="screen-request">{screenRequestKey}:{screenRequestSource || "none"}</output>;
}

function RouteHistoryHarness() {
  const navigation = usePublicExperienceRoute();
  const label = navigation.route.kind === "desktop"
    ? navigation.route.section
    : navigation.route.kind;
  return <>
    <output data-testid="history-route">{label}:{navigation.source}</output>
    <button type="button" onClick={() => navigation.navigate({ kind: "desktop", section: "equipment" })}>Equipos</button>
  </>;
}

async function completeApproach() {
  const shell = await waitFor(() => {
    const element = document.querySelector(".monitor-immersive-shell");
    expect(element).toBeTruthy();
    return element;
  });
  for (const type of ["animationend", "webkitAnimationEnd"]) {
    const event = new Event(type, { bubbles: true });
    Object.defineProperty(event, "animationName", { value: "monitor-immersive-enter" });
    fireEvent(shell, event);
  }
}

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

it("espera la carga global y abre la sección solicitada en la PC", async () => {
  let finishPreload;
  window.history.replaceState(null, "", "/#/casting");
  render(<ViewerPage
    modelAsset={{ name: "Chri5tyan" }}
    preloadMonitorExperienceFn={() => new Promise((resolve) => { finishPreload = resolve; })}
    ViewportComponent={RouteViewport}
  />);

  expect(screen.getByTestId("screen-request").textContent).toBe("0:none");
  await act(async () => finishPreload());
  await waitFor(() => expect(screen.getByTestId("screen-request").textContent).toBe("1:desktop"));
  expect(screen.queryByRole("dialog", { name: "¿Pantalla completa?" })).toBeNull();
  await completeApproach();
  expect((await screen.findByTestId("desktop-route")).textContent).toBe("casting:external");
});

it("abre el iPhone y entrega el slug público solicitado", async () => {
  window.history.replaceState(null, "", "/#/portafolio/movimiento");
  render(<ViewerPage modelAsset={{ name: "Chri5tyan" }} ViewportComponent={RouteViewport} />);

  await waitFor(() => expect(screen.getByTestId("screen-request").textContent).toBe("1:phone"));
  await completeApproach();
  expect((await screen.findByTestId("phone-route")).textContent).toBe("movimiento:external");
});

it("sincroniza navegación interna y entradas externas del historial", async () => {
  window.history.replaceState(null, "", "/#/casting");
  render(<RouteHistoryHarness />);

  expect(screen.getByTestId("history-route").textContent).toBe("casting:external");
  fireEvent.click(screen.getByRole("button", { name: "Equipos" }));
  expect(window.location.hash).toBe("#/equipos");
  expect(screen.getByTestId("history-route").textContent).toBe("equipment:internal");

  window.history.replaceState(null, "", "/#/casting");
  window.dispatchEvent(new PopStateEvent("popstate"));
  await waitFor(() => expect(screen.getByTestId("history-route").textContent).toBe("casting:external"));
});
