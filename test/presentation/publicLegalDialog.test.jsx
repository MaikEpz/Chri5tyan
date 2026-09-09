import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { PublicLegalDialog } from "../../src/presentation/features/auth/PublicLegalDialog.jsx";
import { ProductionWorkspace } from "../../src/presentation/features/workspace/ProductionWorkspace.jsx";
import { legalDocuments } from "./legalFixtures.js";

vi.mock("../../src/presentation/features/quotes/QuotesView.jsx", () => ({
  QuotesView: () => <input aria-label="Selección de prueba" defaultValue="Reel" />,
}));
vi.mock("../../src/presentation/features/admin/AdminView.jsx", () => ({
  AdminView: () => <h1>Administración de prueba</h1>,
}));

afterEach(cleanup);

function authService(user = null) {
  return {
    getSession: () => user ? { user } : null,
    subscribe: () => () => {},
    restore: vi.fn().mockResolvedValue(null),
    getLegalDocuments: vi.fn().mockResolvedValue(legalDocuments),
  };
}

it("ofrece páginas independientes desde el pie sin modificar la cotización", () => {
  const service = authService();
  render(<ProductionWorkspace authSessionService={service} catalogService={{}} />);
  const selection = screen.getByLabelText("Selección de prueba");
  fireEvent.change(selection, { target: { value: "Mi selección" } });
  expect(service.getLegalDocuments).not.toHaveBeenCalled();
  const footer = screen.getByRole("contentinfo", { name: "Información legal" });
  const terms = within(footer).getByRole("link", { name: "Términos y condiciones" });
  expect(terms.getAttribute("href")).toBe("./terminos/");
  expect(terms.target).toBe("_blank");
  expect(terms.rel).toBe("noopener noreferrer");
  expect(screen.queryByLabelText("Contraseña")).toBeNull();
  expect(screen.queryByRole("checkbox")).toBeNull();
  expect(selection.value).toBe("Mi selección");
  expect(within(footer).getByRole("link", { name: "Privacidad" }).getAttribute("href")).toBe("./privacidad/");
  expect(service.getLegalDocuments).not.toHaveBeenCalled();
});

it("mantiene los enlaces disponibles con sesión administrativa", async () => {
  render(<ProductionWorkspace authSessionService={authService({ role: "ADMIN", fullName: "Admin" })} catalogService={{}} />);
  await screen.findByRole("heading", { name: "Administración de prueba" });
  expect(screen.getByRole("link", { name: "Privacidad" }).getAttribute("href")).toBe("./privacidad/");
});

it("muestra carga, error y reintento manteniendo el lector accesible", async () => {
  let reject;
  const service = { getLegalDocuments: vi.fn().mockImplementationOnce(() => new Promise((resolve, fail) => { reject = fail; })).mockResolvedValue(legalDocuments) };
  render(<PublicLegalDialog authSessionService={service} kind="terms" onClose={vi.fn()} />);
  expect(screen.getByRole("status").textContent).toBe("Cargando documentos legales…");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Volver" }));
  await waitFor(() => expect(reject).toBeTypeOf("function"));
  reject(new Error("offline"));
  await screen.findByRole("alert");
  const retry = screen.getByRole("button", { name: "Reintentar documentos" });
  retry.focus();
  fireEvent.click(retry);
  await screen.findByText("Condiciones de uso de Chri5tyan.");
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Volver" }));
});

it("hace clicable el correo del dueño y mantiene los enlaces dentro del ciclo de foco", async () => {
  const service = { getLegalDocuments: async () => ({ ...legalDocuments, termsText: "Contacto: soyprueban52@gmail.com." }) };
  render(<PublicLegalDialog authSessionService={service} kind="terms" onClose={vi.fn()} />);
  const contact = await screen.findByRole("link", { name: "soyprueban52@gmail.com" });
  expect(contact.getAttribute("href")).toBe("mailto:soyprueban52@gmail.com");
  contact.focus();
  fireEvent.keyDown(document, { key: "Tab" });
  expect(document.activeElement).toBe(screen.getByRole("button", { name: "Volver" }));
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(contact);
});

it("cancela una lectura pendiente al cerrar sin conservar una respuesta anterior", async () => {
  const service = { getLegalDocuments: vi.fn().mockImplementation(() => new Promise(() => {})) };
  const { unmount } = render(<PublicLegalDialog authSessionService={service} kind="terms" onClose={vi.fn()} />);
  await waitFor(() => expect(service.getLegalDocuments).toHaveBeenCalledOnce());
  const signal = service.getLegalDocuments.mock.calls[0][0];
  unmount();
  expect(signal.aborted).toBe(true);
});

it("muestra secciones legibles y el estado de borrador sin interpretar HTML del documento", async () => {
  const service = { getLegalDocuments: async () => ({ ...legalDocuments, termsText: "Título\n\n1. Responsable\nTexto <script>alert(1)</script> literal.\n\n2. Contacto\nsoyprueban52@gmail.com" }) };
  render(<PublicLegalDialog authSessionService={service} kind="terms" onClose={vi.fn()} />);
  await screen.findByRole("heading", { name: "1. Responsable", level: 3 });
  expect(screen.getByRole("heading", { name: "2. Contacto", level: 3 })).toBeTruthy();
  expect(screen.getByRole("note").textContent).toBe("Borrador en revisión");
  expect(screen.getByText("Texto <script>alert(1)</script> literal.")).toBeTruthy();
  expect(screen.getByRole("article").querySelector("script")).toBeNull();
});
