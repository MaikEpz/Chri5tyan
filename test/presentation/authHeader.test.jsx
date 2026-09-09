import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AuthDialog } from "../../src/presentation/features/auth/AuthDialog.jsx";
import { legalDocuments } from "./legalFixtures.js";

afterEach(cleanup);

function setup() {
  render(<AuthDialog open authSessionService={{ getLegalDocuments: vi.fn().mockResolvedValue(legalDocuments) }} onAuthenticated={vi.fn()} onClose={vi.fn()} />);
}

it("usa el selector como encabezado sin la marca amarilla ni textos repetidos", async () => {
  setup();
  expect(screen.getByRole("dialog", { name: "Iniciar sesión" })).toBeTruthy();
  expect(screen.queryByText("Cuenta Chri5tyan")).toBeNull();
  expect(screen.queryByText("Continúa con tu cuenta")).toBeNull();
  expect(screen.queryByText(/Tu selección y los datos/)).toBeNull();
  expect(screen.queryByRole("heading")).toBeNull();
  fireEvent.click(screen.getByRole("tab", { name: "Crear cuenta" }));
  expect(screen.getByRole("dialog", { name: "Crear cuenta" })).toBeTruthy();
  expect(screen.queryByText("Crea tu cuenta")).toBeNull();
  expect(screen.getByLabelText("Nombres")).toBeTruthy();
  await screen.findByText(/Borrador en revisión/);
});

it("permite cambiar de pestaña con teclado y mantiene el foco en el selector", async () => {
  setup();
  const login = screen.getByRole("tab", { name: "Iniciar sesión" });
  const register = screen.getByRole("tab", { name: "Crear cuenta" });
  login.focus();
  fireEvent.keyDown(login, { key: "ArrowRight" });
  expect(document.activeElement).toBe(register);
  expect(register.getAttribute("aria-selected")).toBe("true");
  fireEvent.keyDown(register, { key: "Home" });
  expect(document.activeElement).toBe(login);
  expect(login.tabIndex).toBe(0);
  fireEvent.click(screen.getByRole("button", { name: "Olvidé mi contraseña" }));
  expect(screen.getByRole("heading", { name: "Recupera tu cuenta" })).toBeTruthy();
  expect(screen.getByRole("dialog", { name: "Recupera tu cuenta" })).toBeTruthy();
});
