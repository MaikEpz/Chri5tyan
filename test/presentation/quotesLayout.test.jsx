import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuotesView } from "../../src/presentation/features/quotes/QuotesView.jsx";
import { configureProductionCatalog } from "../../src/domain/production/productionTypes.js";
import { DEMO_QUOTE_CONFIGURATION } from "../../src/infrastructure/demo/DemoGateway.js";

configureProductionCatalog(DEMO_QUOTE_CONFIGURATION);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function renderQuotes(desktop, exportProductionQuoteUseCase = {}, onOpenPortfolio = vi.fn()) {
  vi.stubGlobal("ResizeObserver", class {
    observe() {}
    disconnect() {}
  });
  vi.stubGlobal("matchMedia", () => ({
    matches: desktop,
    addEventListener() {},
    removeEventListener() {},
  }));
  return render(
    <div className="monitor-immersive-shell is-content-visible">
      <div className="monitor-app production-workspace">
        <QuotesView catalogService={{}} exportProductionQuoteUseCase={exportProductionQuoteUseCase} quoteWhatsappNumber="593967014787" onOpenPortfolio={onOpenPortfolio} />
      </div>
    </div>,
  );
}

describe("barra de tipos de producción", () => {
  it.each([
    [true, "Reel vertical", 80], [false, "Reel vertical", 80],
    [true, "Spot horizontal", 265], [false, "Spot horizontal", 265],
  ])("abre una copia coherente desde Continuar (PC: %s, tipo: %s)", async (desktop, type, total) => {
    const artifact = { bytes: new Uint8Array([37]), filename: "quote.pdf", mimeType: "application/pdf" };
    const service = { prepare: vi.fn().mockResolvedValue(artifact), download: vi.fn() };
    renderQuotes(desktop, service);
    fireEvent.click(screen.getByRole("tab", { name: type }));
    const addHour = within(screen.getByText("Horas").closest(".quantity-control")).getByRole("button", { name: "+" });
    const continueButton = screen.getByRole("button", { name: `Continuar · $${total}` });
    fireEvent.click(continueButton);
    await screen.findByText("PDF listo para descargar.");
    const original = service.prepare.mock.calls[0][0];
    const originalHours = original.quote.hours;
    expect(original.pricing.total).toBe(total);
    expect(screen.getByRole("textbox", { name: "Mensaje para WhatsApp" }).value).toContain(`$${total}`);
    // Even an external update behind the modal cannot change its snapshot.
    fireEvent.click(addHour);
    expect(original.quote.hours).toBe(originalHours);
    expect(service.prepare).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Descargar PDF" }));
    expect(service.download).toHaveBeenCalledWith(artifact);
    fireEvent.click(screen.getByRole("button", { name: "Cerrar cotización" }));
    expect(document.activeElement).toBe(continueButton);
    fireEvent.click(continueButton);
    await screen.findByText("PDF listo para descargar.");
    expect(service.prepare).toHaveBeenCalledTimes(2);
    expect(service.prepare.mock.calls[1][0].quote.hours).toBe(originalHours + 1);
    expect(service.prepare.mock.calls[1][0].pricing.total).toBeGreaterThan(total);
  });

  it.each([true, false])("bloquea los servicios incluidos solo en Spot (escritorio: %s)", (desktop) => {
    renderQuotes(desktop);
    fireEvent.click(screen.getByRole("tab", { name: "Spot horizontal" }));
    for (const name of [/^Maquillaje/, /^Sonido profesional/]) {
      const control = screen.getByRole("checkbox", { name });
      expect(control.disabled).toBe(true);
      expect(control.checked).toBe(true);
      expect(control.closest("label").textContent).toContain("Incluido en el precio base");
      fireEvent.click(control.closest("label"));
      expect(control.checked).toBe(true);
    }
    expect(screen.getByRole("button", { name: "Continuar · $265" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Reel vertical" }));
    for (const name of [/^Maquillaje/, /^Sonido profesional/]) {
      const control = screen.getByRole("checkbox", { name });
      expect(control.disabled).toBe(false);
      expect(control.checked).toBe(false);
      fireEvent.click(control);
      expect(control.checked).toBe(true);
      fireEvent.click(control);
      expect(control.checked).toBe(false);
    }
  });

  it("informa el extra de gaffer y lo suma o retira al cambiar las luces", () => {
    renderQuotes(true);
    expect(screen.getByText("Gaffer desde 3 luces · +$15")).toBeTruthy();
    const lights = within(screen.getByText("Luces", { selector: ".quantity-control span" }).closest(".quantity-control"));
    fireEvent.click(lights.getByRole("button", { name: "+" }));
    expect(screen.getByText("Gaffer / Asistente · +$15")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continuar · $110" })).toBeTruthy();
    fireEvent.click(lights.getByRole("button", { name: "−" }));
    expect(screen.getByRole("button", { name: "Continuar · $80" })).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Spot horizontal" }));
    expect(screen.getByText("Gaffer / Asistente · +$15")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Continuar · $265" })).toBeTruthy();
  });

  it.each([true, false])("ordena Extras antes de Talento y espacios y conserva sus controles (escritorio: %s)", (desktop) => {
    const { container } = renderQuotes(desktop);
    for (const name of ["Reel vertical", "Spot horizontal"]) {
      fireEvent.click(screen.getByRole("tab", { name }));
      const sections = [...container.querySelectorAll(".config-grid > section")];
      expect(sections.map((section) => section.querySelector("h3").textContent)).toEqual([
        "Equipo técnico", "Producción", "Entrega", "Extras", "Talento y espacios",
      ]);
      expect(sections.map((section) => section.querySelector(".config-title > span").textContent)).toEqual([
        "01", "02", "03", "04", "05",
      ]);
      const extras = within(sections[3]);
      const teleprompter = extras.getByRole("checkbox", { name: /Teleprompter/ });
      expect(extras.getAllByRole("checkbox")).toHaveLength(3);
      expect(teleprompter.closest(".toggle-row")).not.toBeNull();
      expect(teleprompter.checked).toBe(false);
      fireEvent.click(teleprompter);
      expect(teleprompter.checked).toBe(true);
      expect(container.querySelector(".summary-extras").textContent).toContain("Teleprompter");
      fireEvent.click(teleprompter);
      expect(teleprompter.checked).toBe(false);

      const photos = screen.getByRole("button", { name: /Fotografías: Sin fotografías/ });
      fireEvent.click(photos);
      fireEvent.click(screen.getByRole("option", { name: /^Hasta 5/ }));
      expect(photos.getAttribute("aria-expanded")).toBe("false");
      expect(photos.textContent).toContain("Hasta 5");
      expect(document.activeElement).toBe(photos);
      expect(container.querySelector(".quote-summary dl").textContent).toContain("Hasta 5");
      fireEvent.click(photos);
      fireEvent.keyDown(photos, { key: "Escape" });
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(within(sections[4]).getByRole("button", { name: /Casting/ })).toBeTruthy();
      expect(within(sections[4]).getByRole("button", { name: /Locación/ })).toBeTruthy();
    }
  });

  it("conserva el encabezado compacto y su información en Reel y Spot", () => {
    renderQuotes(true);
    for (const name of ["Reel vertical", "Spot horizontal"]) {
      fireEvent.click(screen.getByRole("tab", { name }));
      const heading = screen.getByRole("heading", { name: "Diseña tu producción", level: 1 });
      expect(heading.closest(".quote-intro")).not.toBeNull();
      expect(heading.closest(".quote-content-column")).not.toBeNull();
      expect(heading.closest(".quote-visual-column")).toBeNull();
      expect(within(heading.parentElement).getByText("Cotizaciones")).toBeTruthy();
      expect(within(heading.parentElement).getByText("Configura los recursos. Los mínimos se ajustan automáticamente según el proyecto.")).toBeTruthy();
      expect(heading.parentElement.querySelector(".text-chris-accent")).toBeNull();
    }
  });

  it.each([true, false])("muestra imagen y contacto sin la introducción de cotizaciones en cine (escritorio: %s)", (desktop) => {
    const onOpenPortfolio = vi.fn();
    renderQuotes(desktop, {}, onOpenPortfolio);
    fireEvent.click(screen.getByRole("tab", { name: "Producción cine" }));
    const image = screen.getByRole("img", { name: "Cámara de cine e iluminación profesional en un set de rodaje" });
    expect(image.closest(".quote-visual-column")).not.toBeNull();
    expect(image.getAttribute("width")).toBe("1536");
    expect(image.getAttribute("height")).toBe("1024");
    expect(screen.queryByRole("heading", { name: "Diseña tu producción" })).toBeNull();
    expect(screen.queryByText("Configura los recursos. Los mínimos se ajustan automáticamente según el proyecto.")).toBeNull();
    const heading = screen.getByRole("heading", { name: "Conversemos sobre tu proyecto." });
    expect(heading.closest(".quote-content-column")).not.toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Enviar solicitud" })).toBeNull();
    const whatsapp = screen.getByRole("link", { name: "Hablemos por WhatsApp sobre producción cine" });
    expect(whatsapp.textContent).toBe("Hablemos por WhatsApp");
    expect(whatsapp.querySelector("svg")).toBeTruthy();
    expect(new URL(whatsapp.href).pathname).toBe("/593967014787");
    expect(whatsapp.rel).toBe("noopener noreferrer");
    expect(whatsapp.target).toBe("_blank");
    fireEvent.click(screen.getByRole("button", { name: "Ver portafolio" }));
    expect(onOpenPortfolio).toHaveBeenCalledTimes(1);
  });

  it("mantiene las horas manuales al sumar y quitar entregas desde los controles", () => {
    renderQuotes(true);
    const hours = within(screen.getByText("Horas").closest(".quantity-control"));
    const videos = within(screen.getByText("Videos").closest(".quantity-control"));
    fireEvent.click(hours.getByRole("button", { name: "+" }));
    fireEvent.click(videos.getByRole("button", { name: "+" }));
    expect(hours.getByText("4")).toBeTruthy();
    expect(screen.getByText("Incluye 1 h extra por videos adicionales.")).toBeTruthy();
    expect(screen.getByText("Cada video adicional suma una hora de producción.")).toBeTruthy();
    expect(screen.queryByText(/h manuales/)).toBeNull();
    fireEvent.click(videos.getByRole("button", { name: "−" }));
    expect(hours.getByText("3")).toBeTruthy();
    expect(screen.queryByText(/h extra por videos adicionales/)).toBeNull();
    expect(screen.queryByText("0 h por videos")).toBeNull();
    expect(screen.getByRole("button", { name: "Continuar · $105" })).toBeTruthy();
    fireEvent.click(hours.getByRole("button", { name: "−" }));
    expect(hours.getByText("2")).toBeTruthy();
    expect(hours.getByRole("button", { name: "−" }).disabled).toBe(true);
    expect(screen.getByRole("button", { name: "Continuar · $80" })).toBeTruthy();
  });

  it("usa la misma capa visual fija para Reel, Spot y Cine en escritorio", () => {
    const { container } = renderQuotes(true);
    const shell = container.querySelector(".monitor-immersive-shell");
    for (const name of ["Reel vertical", "Producción cine", "Spot horizontal", "Reel vertical"]) {
      fireEvent.click(screen.getByRole("tab", { name }));
      const bar = screen.getByRole("tablist", { name: "Tipo de producción" });
      expect(bar.parentElement.classList.contains("is-desktop-portal")).toBe(true);
      expect(bar.parentElement.parentElement).toBe(shell);
      expect(screen.getAllByRole("tablist", { name: "Tipo de producción" })).toHaveLength(1);
      expect(screen.getByRole("tab", { name }).getAttribute("aria-selected")).toBe("true");
    }
  });

  it("mantiene una sola barra en el contenido de la página en móvil", () => {
    renderQuotes(false);
    for (const name of ["Reel vertical", "Producción cine", "Spot horizontal"]) {
      fireEvent.click(screen.getByRole("tab", { name }));
      const bar = screen.getByRole("tablist", { name: "Tipo de producción" });
      expect(bar.parentElement.classList.contains("quote-visual-column")).toBe(true);
      expect(bar.parentElement.classList.contains("is-desktop-portal")).toBe(false);
      expect(bar.closest(".production-workspace")).not.toBeNull();
    }
  });
});
