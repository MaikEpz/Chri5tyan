import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthDialog } from "../../src/presentation/features/auth/AuthDialog.jsx";
import { legalDocuments, legalAcceptance } from "./legalFixtures.js";

async function acceptDocuments() {
  await waitFor(() => expect(screen.getByLabelText("Acepto los términos y condiciones y confirmo la lectura del aviso de privacidad.").disabled).toBe(false));
  fireEvent.click(screen.getByLabelText("Acepto los términos y condiciones y confirmo la lectura del aviso de privacidad."));
}

describe("registro de cuenta", () => {
  afterEach(() => {
    cleanup();
    sessionStorage.clear();
  });

  it("no muestra credenciales administrativas temporales al iniciar sesión", () => {
    render(
      <AuthDialog
        authSessionService={{ login: vi.fn() }}
        open
        initialMode="login"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.queryByText(/Acceso temporal de demostración/i)).toBeNull();
    expect(screen.queryByText(/admin \/ admin/i)).toBeNull();
  });

  it("permite mostrar y volver a ocultar la contraseña de acceso", () => {
    render(
      <AuthDialog
        authSessionService={{ login: vi.fn() }}
        open
        initialMode="login"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const password = screen.getByLabelText("Contraseña");
    expect(password.type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(password.type).toBe("text");
    expect(screen.getByRole("button", { name: "Ocultar contraseña" }).getAttribute("aria-pressed")).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "Ocultar contraseña" }));
    expect(password.type).toBe("password");
  });

  it("mantiene exactamente un control de visibilidad en login y crear cuenta", async () => {
    render(
      <AuthDialog
        authSessionService={{ getLegalDocuments: vi.fn().mockResolvedValue(legalDocuments), login: vi.fn() }}
        open
        initialMode="login"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getAllByRole("button", { name: "Mostrar contraseña" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(screen.getByLabelText("Contraseña").type).toBe("text");
    fireEvent.click(screen.getByRole("tab", { name: "Crear cuenta" }));
    expect(screen.getByLabelText("Contraseña").type).toBe("password");
    expect(screen.getAllByRole("button", { name: "Mostrar contraseña" })).toHaveLength(1);
    await waitFor(() => expect(screen.getByLabelText("Acepto los términos y condiciones y confirmo la lectura del aviso de privacidad.").disabled).toBe(false));
  });

  it("vuelve a ocultar la contraseña al abandonar el control o pulsar Escape", () => {
    render(
      <AuthDialog authSessionService={{ getLegalDocuments: vi.fn().mockResolvedValue(legalDocuments), login: vi.fn() }} open onAuthenticated={vi.fn()} onClose={vi.fn()} />,
    );
    const password = screen.getByLabelText("Contraseña");
    fireEvent.change(password, { target: { value: "secreto123" } });
    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(password.type).toBe("text");
    fireEvent.keyDown(password, { key: "Escape" });
    expect(password.type).toBe("password");
    fireEvent.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    fireEvent.blur(password.parentElement, { relatedTarget: document.body });
    expect(password.type).toBe("password");
  });

  it("envía nombres y apellidos separados al servicio de autenticación", async () => {
    const register = vi.fn().mockResolvedValue({
      user: { email: "maria@example.com" },
      verificationRequired: true,
      resendAfterSeconds: 60,
    });
    const verifyEmail = vi.fn().mockResolvedValue({ status: "VERIFIED" });

    render(
      <AuthDialog
        authSessionService={{ register, verifyEmail, getLegalDocuments: async () => legalDocuments }}
        open
        initialMode="register"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nombres"), { target: { value: "María José" } });
    fireEvent.change(screen.getByLabelText("Apellidos"), { target: { value: "Pérez Andrade" } });
    fireEvent.change(screen.getByLabelText("Fecha de nacimiento"), { target: { value: "1992-04-18" } });
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "maria@example.com" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "CastingSeguro9!" } });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), { target: { value: "CastingSeguro9!" } });
    const phone = screen.getByLabelText("Teléfono");
    fireEvent.change(phone, { target: { value: "9912345678" } });
    expect(phone.value).toBe("991 234 567");
    await acceptDocuments();
    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(register).toHaveBeenCalledWith({
      givenNames: "María José",
      familyNames: "Pérez Andrade",
      birthDate: "1992-04-18",
      email: "maria@example.com",
      password: "CastingSeguro9!",
      phoneCountryCode: "+593",
      phoneNumber: "991234567",
      legalAcceptance,
    }));
    const code = await screen.findByLabelText("Código de verificación");
    fireEvent.change(code, { target: { value: "48-2731" } });
    expect(code.value).toBe("482731");
    fireEvent.click(screen.getByRole("button", { name: "Verificar correo" }));
    await waitFor(() => expect(verifyEmail).toHaveBeenCalledWith("maria@example.com", "482731"));
    expect(await screen.findByText("Correo verificado")).toBeTruthy();
  });

  it("hace obligatorios la fecha y el teléfono y ofrece los países de América", () => {
    render(
      <AuthDialog
        authSessionService={{ register: vi.fn() }}
        open
        initialMode="register"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const birthDate = screen.getByLabelText("Fecha de nacimiento");
    const phone = screen.getByLabelText("Teléfono");

    expect(birthDate.required).toBe(true);
    expect(birthDate.max).not.toBe("");
    expect(phone.required).toBe(true);
    expect(phone.placeholder).toBe("XXX XXX XXX");
    expect(screen.queryByText(/número restante/i)).toBeNull();
    expect(screen.getByText("+593")).toBeTruthy();
    const countries = screen.getByRole("button", { name: "País del teléfono" });
    expect(countries.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(countries);

    expect(countries.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("listbox", { name: "Países de América" })).toBeTruthy();
    const options = screen.getAllByRole("option").map((option) => option.textContent);
    expect(options.some((option) => option.includes("Estados Unidos"))).toBe(true);
    expect(options.some((option) => option.includes("Brasil"))).toBe(true);
    expect(options.some((option) => option.includes("Canadá"))).toBe(true);
  });

  it("normaliza un teléfono estadounidense según el país seleccionado", async () => {
    const register = vi.fn().mockResolvedValue({ verificationRequired: false });
    render(
      <AuthDialog
        authSessionService={{ register, getLegalDocuments: async () => legalDocuments }}
        open
        initialMode="register"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Nombres"), { target: { value: "John" } });
    fireEvent.change(screen.getByLabelText("Apellidos"), { target: { value: "Smith" } });
    fireEvent.change(screen.getByLabelText("Fecha de nacimiento"), { target: { value: "1990-05-10" } });
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "john@example.com" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "CastingSeguro9!" } });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), { target: { value: "CastingSeguro9!" } });
    fireEvent.click(screen.getByRole("button", { name: "País del teléfono" }));
    const unitedStates = screen.getAllByRole("option")
      .find((option) => option.textContent.includes("Estados Unidos"));
    fireEvent.click(unitedStates);
    const phone = screen.getByLabelText("Teléfono");
    expect(phone.placeholder).toBe("XXX XXX XXXX");
    fireEvent.change(phone, { target: { value: "41555526719" } });
    expect(phone.value).toBe("415 555 2671");
    await acceptDocuments();
    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(register).toHaveBeenCalledWith(expect.objectContaining({
      phoneCountryCode: "+1",
      phoneNumber: "4155552671",
    })));
  });

  it("actualiza los requisitos pendientes y cambia de rojo a verde", async () => {
    const register = vi.fn();
    render(
      <AuthDialog
        authSessionService={{ register, getLegalDocuments: async () => legalDocuments }}
        open
        initialMode="register"
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const password = screen.getByLabelText("Contraseña");
    expect(screen.queryByText("Entre 12 y 72 caracteres")).toBeNull();
    expect(screen.queryByRole("button", { name: "Ver requisitos de contraseña" })).toBeNull();
    expect(password.getAttribute("aria-invalid")).toBe("false");
    fireEvent.change(password, { target: { value: "password123" } });
    expect(password.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Falta cumplir:")).toBeTruthy();
    expect(screen.getByText(/Una letra mayúscula/)).toBeTruthy();
    expect(screen.getByText(/Un símbolo/)).toBeTruthy();
    expect(screen.queryByText(/Una letra minúscula/)).toBeNull();
    fireEvent.change(password, { target: { value: "Password123" } });
    expect(screen.queryByText(/Una letra mayúscula/)).toBeNull();
    fireEvent.change(password, { target: { value: "password123" } });
    expect(screen.getByText(/Una letra mayúscula/)).toBeTruthy();
    fireEvent.change(password, { target: { value: "CastingSeguro9!" } });
    expect(password.getAttribute("aria-invalid")).toBe("false");
    expect(password.getAttribute("data-valid")).toBe("true");
    expect(screen.getByText("La contraseña cumple todos los requisitos.")).toBeTruthy();
    expect(screen.queryByText("Falta cumplir:")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.change(password, { target: { value: "password123" } });
    await acceptDocuments();
    fireEvent.submit(screen.getByRole("button", { name: "Crear cuenta" }).closest("form"));

    expect(screen.getByText("Falta cumplir:")).toBeTruthy();
    expect(register).not.toHaveBeenCalled();
  });

  it("muestra el error específico de contraseña devuelto por el backend", async () => {
    const register = vi.fn().mockRejectedValue({
      message: "La solicitud contiene datos inválidos",
      details: { password: "La contraseña fue rechazada por la política de seguridad" },
    });
    render(
      <AuthDialog
        authSessionService={{ register, getLegalDocuments: async () => legalDocuments }}
        open initialMode="register" onAuthenticated={vi.fn()} onClose={vi.fn()}
      />,
    );
    fireEvent.change(screen.getByLabelText("Nombres"), { target: { value: "María" } });
    fireEvent.change(screen.getByLabelText("Apellidos"), { target: { value: "Pérez" } });
    fireEvent.change(screen.getByLabelText("Fecha de nacimiento"), { target: { value: "1992-04-18" } });
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "maria@example.com" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "CastingSeguro9!" } });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), { target: { value: "CastingSeguro9!" } });
    fireEvent.change(screen.getByLabelText("Teléfono"), { target: { value: "991234567" } });
    await acceptDocuments();
    fireEvent.submit(screen.getByRole("button", { name: "Crear cuenta" }).closest("form"));

    expect((await screen.findByRole("alert")).textContent).toMatch(/rechazada por la política/i);
  });

  it("no envía el registro cuando la confirmación no coincide", async () => {
    const register = vi.fn();
    render(
      <AuthDialog
        authSessionService={{ register, getLegalDocuments: async () => legalDocuments }}
        open initialMode="register" onAuthenticated={vi.fn()} onClose={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "CastingSeguro9!" } });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), { target: { value: "OtraClaveSegura8!" } });
    fireEvent.submit(screen.getByRole("button", { name: "Crear cuenta" }).closest("form"));

    expect(screen.getByText("Las contraseñas no coinciden.")).toBeTruthy();
    expect(register).not.toHaveBeenCalled();
  });

  it("marca la confirmación solo al completar la longitud y actualiza coincidencias", () => {
    render(
      <AuthDialog
        authSessionService={{ register: vi.fn(), getLegalDocuments: async () => legalDocuments }}
        open initialMode="register" onAuthenticated={vi.fn()} onClose={vi.fn()}
      />,
    );

    const password = screen.getByLabelText("Contraseña");
    const confirmation = screen.getByLabelText("Confirmar contraseña");
    fireEvent.change(password, { target: { value: "CastingSeguro9!" } });
    fireEvent.change(confirmation, { target: { value: "CastingSeguro9" } });
    expect(confirmation.getAttribute("aria-invalid")).toBe("false");
    expect(confirmation.getAttribute("data-valid")).toBeNull();
    expect(screen.queryByText("Las contraseñas no coinciden.")).toBeNull();

    fireEvent.change(confirmation, { target: { value: "CastingSeguro9?" } });
    expect(confirmation.getAttribute("aria-invalid")).toBe("true");
    expect(screen.getByText("Las contraseñas no coinciden.")).toBeTruthy();

    fireEvent.change(confirmation, { target: { value: "CastingSeguro9!" } });
    expect(confirmation.getAttribute("aria-invalid")).toBe("false");
    expect(confirmation.getAttribute("data-valid")).toBe("true");
    expect(screen.getByText("Las contraseñas coinciden.")).toBeTruthy();

    fireEvent.change(password, { target: { value: "CastingSeguro9?" } });
    expect(confirmation.getAttribute("aria-invalid")).toBe("true");
  });
});
