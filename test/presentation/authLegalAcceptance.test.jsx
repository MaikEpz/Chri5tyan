import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthDialog } from "../../src/presentation/features/auth/AuthDialog.jsx";
import { legalDocuments, legalAcceptance } from "./legalFixtures.js";

afterEach(() => { cleanup(); sessionStorage.clear(); });
const terms = () => screen.getByLabelText("Acepto los términos y condiciones y confirmo la lectura del aviso de privacidad.");
const error = (code) => Object.assign(new Error("Revisa los documentos actuales."), { code });
function setup(overrides = {}, initialMode = "login") {
  const service = { getLegalDocuments: vi.fn().mockResolvedValue(legalDocuments), login: vi.fn().mockResolvedValue({ user: {} }), register: vi.fn(), ...overrides };
  const onAuthenticated = vi.fn();
  const props = { authSessionService: service, open: true, initialMode, onAuthenticated, onClose: vi.fn() };
  const result = render(<AuthDialog {...props} />);
  return { ...result, service, onAuthenticated, props };
}
async function ready() { await waitFor(() => expect(screen.getByRole("button", { name: "Leer términos y condiciones" }).disabled).toBe(false)); }
function credentials() {
  fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "ana@example.com" } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "password123" } });
}
function accept() { fireEvent.click(terms()); }

it("muestra una sola casilla desmarcada y bloquea el registro hasta aceptarla", async () => {
  const { service } = setup({}, "register");
  await ready();
  const submit = screen.getByRole("button", { name: "Crear cuenta" });
  expect(terms().checked).toBe(false);
  expect(submit.disabled).toBe(true);
  expect(screen.getAllByRole("checkbox")).toHaveLength(1);
  fireEvent.click(terms());
  expect(submit.disabled).toBe(false);
  expect(service.register).not.toHaveBeenCalled();
  fireEvent.click(terms());
  expect(submit.disabled).toBe(true);
});

it("permite leer documentos, volver con Escape y restaura el foco sin perder el formulario", async () => {
  setup({}, "register");
  await ready();
  credentials();
  const trigger = screen.getByRole("button", { name: "Leer términos y condiciones" });
  trigger.focus();
  fireEvent.click(trigger);
  expect(screen.getByText("Condiciones de uso de Chri5tyan.")).toBeTruthy();
  const back = screen.getByRole("button", { name: "Volver" });
  expect(document.activeElement).toBe(back);
  fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
  expect(document.activeElement).toBe(screen.getByRole("article"));
  fireEvent.keyDown(document, { key: "Tab" });
  expect(document.activeElement).toBe(back);
  fireEvent.keyDown(document, { key: "Escape" });
  expect(document.activeElement).toBe(trigger);
  expect(screen.getByLabelText("Contraseña").value).toBe("password123");
  expect(terms().checked).toBe(false);
  fireEvent.click(screen.getByRole("button", { name: "Leer aviso de privacidad" }));
  expect(screen.getByText("Datos de cuenta y perfiles.")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Volver" }));
});

it("pide aceptación a una cuenta anterior y reenvía la versión exacta sin perder credenciales", async () => {
  const login = vi.fn().mockRejectedValueOnce(error("LEGAL_ACCEPTANCE_REQUIRED")).mockResolvedValue({ user: { id: "ana" } });
  const { onAuthenticated } = setup({ login });
  await ready(); credentials();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  await waitFor(() => expect(terms().disabled).toBe(false));
  expect(onAuthenticated).not.toHaveBeenCalled();
  expect(terms().checked).toBe(false);
  expect(document.activeElement).toBe(terms());
  accept();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  await waitFor(() => expect(login).toHaveBeenLastCalledWith({ email: "ana@example.com", password: "password123", legalAcceptance }));
  await waitFor(() => expect(onAuthenticated).toHaveBeenCalledTimes(1));
});

it("no vuelve a exigir casillas si el servidor admite el inicio de sesión", async () => {
  const { service, onAuthenticated } = setup();
  await ready(); credentials();
  expect(screen.queryByRole("checkbox")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  await waitFor(() => expect(onAuthenticated).toHaveBeenCalledOnce());
  expect(service.login).toHaveBeenCalledWith({ email: "ana@example.com", password: "password123" });
});

it("bloquea el registro si fallan los documentos y permite reintentar", async () => {
  const getLegalDocuments = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(legalDocuments);
  setup({ getLegalDocuments }, "register");
  await screen.findByText("No se pudieron cargar los términos y el aviso de privacidad.");
  expect(screen.getByRole("button", { name: "Crear cuenta" }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Reintentar documentos" }));
  await ready();
  expect(terms().checked).toBe(false);
});

it("descarta confirmaciones al cambiar los documentos y exige la versión nueva", async () => {
  const updated = { ...legalDocuments, version: "test-v2", contentHash: "b".repeat(64) };
  const getLegalDocuments = vi.fn().mockResolvedValueOnce(legalDocuments).mockResolvedValueOnce(legalDocuments).mockResolvedValue(updated);
  const login = vi.fn().mockRejectedValueOnce(error("LEGAL_ACCEPTANCE_REQUIRED")).mockRejectedValueOnce(error("LEGAL_DOCUMENTS_CHANGED")).mockResolvedValue({ user: {} });
  setup({ getLegalDocuments, login });
  await ready(); credentials();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  await waitFor(() => expect(terms().disabled).toBe(false));
  accept();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  await waitFor(() => expect(getLegalDocuments).toHaveBeenCalledTimes(3));
  await ready();
  expect(terms().checked).toBe(false);
  expect(screen.getByLabelText("Contraseña").value).toBe("password123");
  accept();
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
  await waitFor(() => expect(login).toHaveBeenLastCalledWith(expect.objectContaining({ legalAcceptance: { ...legalAcceptance, version: updated.version, contentHash: updated.contentHash } })));
});

it("cancela la consulta de documentos al cerrar", async () => {
  const getLegalDocuments = vi.fn().mockImplementation(() => new Promise(() => {}));
  const { unmount } = setup({ getLegalDocuments });
  await waitFor(() => expect(getLegalDocuments).toHaveBeenCalledOnce());
  const signal = getLegalDocuments.mock.calls[0][0];
  unmount();
  expect(signal.aborted).toBe(true);
});

it("integra ambos enlaces en la frase de aceptación sin marcar la casilla al leer", async () => {
  setup({}, "register");
  await ready();
  expect(screen.getByRole("group", { name: "Términos y privacidad" })).toBeTruthy();
  const labelRow = screen.getByRole("group", { name: "Términos y privacidad" });
  expect(labelRow.querySelector("button").getAttribute("aria-label")).toBe("Leer términos y condiciones");
  const sentence = labelRow.querySelector("button").closest("p");
  expect(sentence.querySelectorAll("button")).toHaveLength(2);
  expect(sentence.textContent).toBe("Acepto los términos y condiciones y confirmo la lectura del aviso de privacidad.");
  expect(sentence.querySelector("button").closest("label")).toBeNull();
  fireEvent.click(labelRow.querySelector("button"));
  fireEvent.click(screen.getByRole("button", { name: "Volver" }));
  expect(terms().checked).toBe(false);
});

it("no acepta documentos malformados y retira el aviso al recibir documentos definitivos", async () => {
  setup({ getLegalDocuments: vi.fn().mockResolvedValueOnce({ ...legalDocuments, reviewRequired: undefined }).mockResolvedValue({ ...legalDocuments, reviewRequired: false }) }, "register");
  await screen.findByRole("alert");
  expect(terms().disabled).toBe(true);
  expect(screen.getByRole("button", { name: "Crear cuenta" }).disabled).toBe(true);
  fireEvent.click(screen.getByRole("button", { name: "Reintentar documentos" }));
  await ready();
  expect(screen.queryByRole("note")).toBeNull();
  expect(terms().checked).toBe(false);
});

it("limpia las confirmaciones al cerrar y reabrir el registro", async () => {
  const { rerender, props } = setup({}, "register");
  await ready(); accept();
  rerender(<AuthDialog {...props} open={false} />);
  rerender(<AuthDialog {...props} />);
  await ready();
  expect(terms().checked).toBe(false);
});
