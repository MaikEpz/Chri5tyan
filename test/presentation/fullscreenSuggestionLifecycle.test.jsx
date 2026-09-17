import { useEffect } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ViewerPage } from "../../src/presentation/components/ViewerPage.jsx";

function ReadyViewport({
  deferLoadComplete = false,
  onboardingMounted,
  onboardingVisible,
  onInitialLoadComplete,
  onMonitorClose,
  onMonitorOpen,
  onMonitorReady,
  onWorldReady,
}) {
  useEffect(() => onWorldReady(), [onWorldReady]);
  useEffect(() => { if (!deferLoadComplete) onInitialLoadComplete(); }, [deferLoadComplete, onInitialLoadComplete]);
  return (
    <section aria-label="Visor de prueba">
      <span
        data-testid="guide-state"
        data-mounted={onboardingMounted}
        data-visible={onboardingVisible}
      />
      {deferLoadComplete && <button type="button" onClick={onInitialLoadComplete}>Mostrar mundo</button>}
      <button type="button" onClick={() => onMonitorOpen("desktop")}>Abrir monitor</button>
      <button type="button" onClick={() => onMonitorReady({ height: 100, left: 0, top: 0, width: 100 })}>Monitor listo</button>
      <button type="button" onClick={onMonitorClose}>Cerrar monitor</button>
    </section>
  );
}

function renderViewer(preloadMonitorExperienceFn = () => Promise.resolve(), ViewportComponent = ReadyViewport) {
  return render(
    <ViewerPage
      authSessionService={{}}
      catalogService={{}}
      createCinemaRequestUseCase={{}}
      exportProductionQuoteUseCase={{}}
      modelAsset={{ name: "Chris" }}
      preloadMonitorExperienceFn={preloadMonitorExperienceFn}
      ViewportComponent={ViewportComponent}
    />,
  );
}

beforeEach(() => {
  window.history.replaceState(null, "", "/");
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })));
  vi.stubGlobal("requestAnimationFrame", (callback) => callback());
});

afterEach(() => {
  cleanup();
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
});

describe("aviso móvil de pantalla completa", () => {
  it("oculta las etiquetas hasta retirar la pantalla de carga", async () => {
    renderViewer(() => Promise.resolve(), (props) => <ReadyViewport {...props} deferLoadComplete />);
    const guideState = screen.getByTestId("guide-state");
    await waitFor(() => expect(guideState.dataset.mounted).toBe("true"));
    expect(guideState.dataset.visible).toBe("false");
    expect(screen.queryByRole("dialog", { name: "¿Pantalla completa?" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Mostrar mundo" }));
    await waitFor(() => expect(guideState.dataset.visible).toBe("true"));
  });

  it("espera a que el mundo y los contenidos estén preparados", async () => {
    let finishPreload;
    renderViewer(() => new Promise((resolve) => { finishPreload = resolve; }));

    expect(screen.queryByRole("dialog", { name: "¿Pantalla completa?" })).toBeNull();
    await act(async () => finishPreload());
    expect(await screen.findByRole("dialog", { name: "¿Pantalla completa?" })).toBeTruthy();
  });

  it("aparece en la primera carga y no vuelve tras descartarlo durante la sesión", async () => {
    renderViewer();

    expect(await screen.findByRole("dialog", { name: "¿Pantalla completa?" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Ahora no" }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "¿Pantalla completa?" })).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Abrir monitor" }));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar monitor" }));

    expect(screen.queryByRole("dialog", { name: "¿Pantalla completa?" })).toBeNull();
  });

  it("activa un modo visual aislado cuando el navegador no ofrece la API nativa", async () => {
    renderViewer();

    fireEvent.click(await screen.findByRole("button", { name: "Activar" }));

    expect(await screen.findByText("Modo inmersivo activado")).toBeTruthy();
    expect(document.documentElement.classList.contains("is-visual-fullscreen")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Entendido" }));
    expect(screen.queryByText("Modo inmersivo activado")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Salir de pantalla completa" }));
    await waitFor(() => expect(document.documentElement.classList.contains("is-visual-fullscreen")).toBe(false));
  });

  it("mantiene siempre disponibles las etiquetas de la PC y el iPhone", async () => {
    renderViewer();
    fireEvent.click(await screen.findByRole("button", { name: "Ahora no" }));
    const guideState = screen.getByTestId("guide-state");

    await waitFor(() => expect(guideState.dataset.visible).toBe("true"));
    expect(guideState.dataset.mounted).toBe("true");
    expect(screen.queryByRole("button", { name: /guía/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Abrir monitor" }));

    expect(guideState.dataset.mounted).toBe("true");
    expect(guideState.dataset.visible).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "Monitor listo" }));
    expect(guideState.dataset.mounted).toBe("true");
    expect(localStorage.getItem("chris.viewer.onboarding.v1")).toBeNull();
  });
});
