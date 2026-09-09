import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LegalDocumentPage } from "../../src/presentation/features/auth/LegalDocumentPage.jsx";
import { legalDocuments } from "./legalFixtures.js";

afterEach(cleanup);

it.each([["terms", "Términos y condiciones", "Condiciones de uso de Chri5tyan."], ["privacy", "Aviso de privacidad", "Datos de cuenta y perfiles."]])("lee la página pública %s sin sesión ni formulario", async (kind, title, text) => {
  const service = { getLegalDocuments: vi.fn().mockResolvedValue(legalDocuments) };
  render(<LegalDocumentPage authSessionService={service} kind={kind} />);
  expect(screen.getByRole("status")).toBeTruthy();
  await screen.findByText(text);
  expect(screen.getByRole("heading", { level: 1, name: title })).toBeTruthy();
  expect(screen.getByRole("article", { name: title })).toBeTruthy();
  expect(screen.getByRole("note")).toBeTruthy();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(screen.getByRole("link", { name: "Volver al inicio" }).getAttribute("href")).toBe("../");
  const current = screen.getByRole("link", { name: kind === "terms" ? "Términos y condiciones" : "Privacidad" });
  expect(current.getAttribute("aria-current")).toBe("page");
  expect(service.getLegalDocuments.mock.calls[0][0]).toBeInstanceOf(AbortSignal);
});

it("permite reintentar y renderiza las secciones del backend como contenido seguro", async () => {
  const service = { getLegalDocuments: vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ ...legalDocuments, reviewRequired: false, termsText: "1. Contacto\nsoyprueban52@gmail.com\n\n<script>no ejecutar</script>" }) };
  render(<LegalDocumentPage authSessionService={service} kind="terms" />);
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar documentos" }));
  await screen.findByRole("heading", { name: "1. Contacto", level: 2 });
  expect(screen.queryByRole("note")).toBeNull();
  expect(screen.getByRole("link", { name: "soyprueban52@gmail.com" }).getAttribute("href")).toBe("mailto:soyprueban52@gmail.com");
  expect(screen.getByText("<script>no ejecutar</script>")).toBeTruthy();
  expect(screen.getByRole("article").querySelector("script")).toBeNull();
});

it("cancela la petición pendiente al abandonar la página", async () => {
  const service = { getLegalDocuments: vi.fn().mockImplementation(() => new Promise(() => {})) };
  const { unmount } = render(<LegalDocumentPage authSessionService={service} kind="privacy" />);
  await waitFor(() => expect(service.getLegalDocuments).toHaveBeenCalledOnce());
  const signal = service.getLegalDocuments.mock.calls[0][0];
  unmount();
  expect(signal.aborted).toBe(true);
});
