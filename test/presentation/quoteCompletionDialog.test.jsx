import { StrictMode, useRef, useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QuoteCompletionDialog } from "../../src/presentation/features/quotes/QuoteCompletionDialog.jsx";
import { JsPdfQuoteExporter } from "../../src/infrastructure/pdf/JsPdfQuoteExporter.js";

const snapshot = { production: { name: "Reel", format: "Vertical" }, pricing: { total: 80 }, quote: { cameras: 1 } };
const artifact = { bytes: new Uint8Array([37, 80, 68, 70]), filename: "quote.pdf", mimeType: "application/pdf" };
function setup(overrides = {}) {
  const service = { prepare: vi.fn().mockResolvedValue(artifact), download: vi.fn(), ...overrides };
  function Harness() {
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    return <><button ref={ref} onClick={() => setOpen(true)}>Continuar</button>{open && <QuoteCompletionDialog snapshot={snapshot} exportProductionQuoteUseCase={service} whatsappNumber="593967014787" returnFocusRef={ref} onClose={() => setOpen(false)} />}</>;
  }
  render(<StrictMode><Harness /></StrictMode>);
  fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
  return service;
}
async function ready() { await screen.findByText("PDF listo para descargar."); }
function clickLink(name) {
  const link = screen.getByRole("link", { name });
  // Observe the native navigation request without leaving the test page.
  let allowed;
  const preventNavigation = (event) => { allowed = !event.defaultPrevented; event.preventDefault(); };
  document.addEventListener("click", preventNavigation, { once: true });
  fireEvent.click(link);
  return { allowed, link };
}
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

describe("finalizar cotización", () => {
  it("prepara una sola vez, incluso en StrictMode, sin descargar al abrir", async () => {
    let resolve;
    const service = setup({ prepare: vi.fn(() => new Promise((done) => { resolve = done; })) });
    expect(screen.getByText("Preparando PDF…")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Descargar PDF" }).disabled).toBe(true);
    expect(screen.getByText("Descargar y abrir WhatsApp").getAttribute("href")).toBeNull();
    await waitFor(() => expect(service.prepare).toHaveBeenCalledTimes(1));
    await act(async () => resolve(artifact));
    expect(service.prepare).toHaveBeenCalledWith(snapshot);
    expect(service.download).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox").value).toBe("Hola, quisiera coordinar una producción de Reel (Vertical). El total estimado de mi cotización es $80.");
  });

  it("codifica el mensaje editado, descarga el mismo PDF y conserva el diálogo", async () => {
    const service = setup();
    await ready();
    const message = "¡Hola! Producción & fotos\n¿Mañana? + 50% #sí";
    fireEvent.change(screen.getByRole("textbox"), { target: { value: message } });
    const { link, allowed } = clickLink("Descargar y abrir WhatsApp");
    expect(allowed).toBe(true);
    expect(new URL(link.href).searchParams.get("text")).toBe(message);
    expect(new URL(link.href).pathname).toBe("/593967014787");
    expect(link.target).toBe("_blank");
    expect(link.rel).toBe("noopener noreferrer");
    expect(service.download).toHaveBeenCalledWith(artifact);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByText("Después de abrir el chat, adjunta el PDF descargado.")).toBeTruthy();
    expect(clickLink("Descargar y abrir WhatsApp").allowed).toBe(false);
    expect(service.download).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.getByRole("button", { name: "Descargar PDF" }).disabled).toBe(false));
    fireEvent.click(screen.getByRole("button", { name: "Descargar PDF" }));
    expect(service.download).toHaveBeenNthCalledWith(2, artifact);
    expect(service.prepare).toHaveBeenCalledTimes(1);
  });

  it("abre solo el chat sin iniciar una descarga", async () => {
    const service = setup(); await ready();
    expect(clickLink("Abrir solo WhatsApp").allowed).toBe(true);
    expect(service.download).not.toHaveBeenCalled();
  });

  it("permite reintentar un error de preparación sin perder el mensaje", async () => {
    const service = setup({ prepare: vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValue(artifact) });
    await screen.findByRole("alert");
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "Mi mensaje" } });
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    await ready();
    expect(service.prepare).toHaveBeenCalledTimes(2);
    expect(service.download).not.toHaveBeenCalled();
    expect(screen.getByRole("textbox").value).toBe("Mi mensaje");
  });

  it("no abre el chat si falla la descarga combinada y mantiene el PDF preparado", async () => {
    const service = setup({ download: vi.fn(() => { throw new Error(); }) }); await ready();
    expect(clickLink("Descargar y abrir WhatsApp").allowed).toBe(false);
    expect(screen.getByRole("alert").textContent).toContain("No se pudo iniciar la descarga");
    expect(service.prepare).toHaveBeenCalledTimes(1);
  });

  it("controla el foco, cierra con Escape y prepara de nuevo al reabrir", async () => {
    const service = setup(); await ready();
    const close = screen.getByRole("button", { name: "Cerrar cotización" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(screen.getByRole("link", { name: "Abrir solo WhatsApp" }));
    fireEvent.keyDown(document.activeElement, { key: "Tab" });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Continuar" }));
    expect(document.body.style.overflow).not.toBe("hidden");
    fireEvent.click(document.activeElement); await ready();
    expect(service.prepare).toHaveBeenCalledTimes(2);
  });

  it("permite cerrar mientras prepara sin descargar al terminar", async () => {
    let resolve;
    const service = setup({ prepare: vi.fn(() => new Promise((done) => { resolve = done; })) });
    await waitFor(() => expect(service.prepare).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Cerrar cotización" }));
    await act(async () => resolve(artifact));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(service.download).not.toHaveBeenCalled();
  });
});

it("el adaptador descarga los bytes con el nombre correcto y libera la URL", () => {
  vi.useFakeTimers();
  const createObjectURL = vi.fn(() => "blob:quote");
  const revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", { createObjectURL, revokeObjectURL });
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function () {
    expect(this.download).toBe(artifact.filename);
    expect(this.getAttribute("href")).toBe("blob:quote");
  });
  new JsPdfQuoteExporter().download(artifact);
  expect(click).toHaveBeenCalledTimes(1);
  expect(createObjectURL.mock.calls[0][0].type).toBe("application/pdf");
  expect(document.querySelector('a[download]')).toBeNull();
  expect(revokeObjectURL).not.toHaveBeenCalled();
  vi.runAllTimers();
  expect(revokeObjectURL).toHaveBeenCalledWith("blob:quote");
});
