import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EmailVerificationPage } from "../../src/presentation/features/auth/EmailVerificationPage.jsx";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe("EmailVerificationPage", () => {
  it("verifica correo y código sin crear una sesión automática", async () => {
    const verifyEmail = vi.fn().mockResolvedValue({ status: "VERIFIED" });
    const authSessionService = { verifyEmail, resendVerification: vi.fn(), login: vi.fn() };
    render(<EmailVerificationPage authSessionService={authSessionService} />);

    fireEvent.change(screen.getByLabelText("Correo de tu cuenta"), { target: { value: "maria@example.com" } });
    fireEvent.change(screen.getByLabelText("Código de verificación"), { target: { value: "48a2731" } });
    expect(screen.getByLabelText("Código de verificación").value).toBe("482731");
    fireEvent.click(screen.getByRole("button", { name: "Verificar correo" }));

    await screen.findByText("Correo verificado");
    expect(verifyEmail).toHaveBeenCalledWith("maria@example.com", "482731");
    expect(authSessionService.login).not.toHaveBeenCalled();
  });

  it("muestra el error del código y permite solicitar uno nuevo", async () => {
    const resendVerification = vi.fn().mockResolvedValue({ accepted: true, retryAfterSeconds: 60 });
    const authSessionService = {
      verifyEmail: vi.fn().mockRejectedValue({ message: "El código de verificación venció" }),
      resendVerification,
      login: vi.fn(),
    };
    render(<EmailVerificationPage authSessionService={authSessionService} />);

    fireEvent.change(screen.getByLabelText("Correo de tu cuenta"), { target: { value: "maicol.epz@gmail.com" } });
    fireEvent.change(screen.getByLabelText("Código de verificación"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Verificar correo" }));
    expect(await screen.findByText(/código de verificación venció/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Solicitar otro código" }));

    await waitFor(() => expect(resendVerification).toHaveBeenCalledWith("maicol.epz@gmail.com"));
    expect(await screen.findByText(/enviaremos un código nuevo/i)).toBeTruthy();
  });

  it("continúa dentro de React después de iniciar sesión", async () => {
    const onContinue = vi.fn();
    const authSessionService = {
      verifyEmail: vi.fn().mockResolvedValue({ status: "VERIFIED" }),
      resendVerification: vi.fn(),
      login: vi.fn().mockResolvedValue({ accessToken: "token", user: { id: "user-1" } }),
    };
    render(<EmailVerificationPage authSessionService={authSessionService} onContinue={onContinue} />);
    fireEvent.change(screen.getByLabelText("Correo de tu cuenta"), { target: { value: "usuario@example.com" } });
    fireEvent.change(screen.getByLabelText("Código de verificación"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Verificar correo" }));
    await screen.findByText("Correo verificado");
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    fireEvent.change(screen.getByLabelText("Correo"), { target: { value: "usuario@example.com" } });
    fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "password123" } });
    fireEvent.submit(screen.getByRole("dialog").querySelector("form"));

    await waitFor(() => expect(onContinue).toHaveBeenCalledOnce());
  });
});
