import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthDialog } from "../../src/presentation/features/auth/AuthDialog.jsx";
import { ResetPasswordPage } from "../../src/presentation/features/auth/ResetPasswordPage.jsx";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

describe("recuperación de contraseña", () => {
  it("controla por separado la visibilidad de la contraseña nueva y su confirmación", () => {
    render(
      <ResetPasswordPage
        authSessionService={{ resetPassword: vi.fn() }}
        token="reset-token"
      />,
    );

    const password = screen.getByLabelText("Nueva contraseña");
    const confirmation = screen.getByLabelText("Confirmar contraseña");
    expect(screen.getAllByRole("button", { name: /Mostrar .*contraseña/i })).toHaveLength(2);
    expect(password.type).toBe("password");
    expect(confirmation.type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: "Mostrar nueva contraseña" }));
    expect(password.type).toBe("text");
    expect(confirmation.type).toBe("password");

    fireEvent.click(screen.getByRole("button", { name: "Mostrar confirmar contraseña" }));
    expect(confirmation.type).toBe("text");
    expect(screen.getByRole("button", { name: "Ocultar confirmar contraseña" })).toBeTruthy();
  });

  it("solicita el enlace desde el diálogo sin revelar si la cuenta existe", async () => {
    const forgotPassword = vi.fn().mockResolvedValue(null);
    render(
      <AuthDialog
        authSessionService={{ forgotPassword }}
        open
        onAuthenticated={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Olvidé mi contraseña" }));
    fireEvent.change(screen.getByLabelText("Correo"), {
      target: { value: "maicol.epz@gmail.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar enlace de recuperación" }));

    await waitFor(() => expect(forgotPassword).toHaveBeenCalledWith("maicol.epz@gmail.com"));
    expect(await screen.findByText(/si la cuenta existe/i)).toBeTruthy();
  });

  it("valida que las contraseñas coincidan antes de usar la API", () => {
    const resetPassword = vi.fn();
    render(
      <ResetPasswordPage
        authSessionService={{ resetPassword }}
        token="reset-token"
      />,
    );

    fireEvent.change(screen.getByLabelText("Nueva contraseña"), {
      target: { value: "NuevaClaveSegura9!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
      target: { value: "OtraClaveSegura8!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Actualizar contraseña" }));

    expect(screen.getByRole("alert").textContent).toMatch(/no coinciden/i);
    expect(resetPassword).not.toHaveBeenCalled();
  });

  it("actualiza la contraseña y ofrece iniciar sesión", async () => {
    const resetPassword = vi.fn().mockResolvedValue(null);
    render(
      <ResetPasswordPage
        authSessionService={{ resetPassword }}
        token="reset-token"
      />,
    );

    fireEvent.change(screen.getByLabelText("Nueva contraseña"), {
      target: { value: "NuevaClaveSegura9!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
      target: { value: "NuevaClaveSegura9!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Actualizar contraseña" }));

    await waitFor(() => expect(resetPassword).toHaveBeenCalledWith("reset-token", "NuevaClaveSegura9!"));
    expect(await screen.findByText("Contraseña actualizada")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeTruthy();
  });

  it("permite pedir otro enlace cuando el token expiró", async () => {
    const forgotPassword = vi.fn().mockResolvedValue(null);
    const resetPassword = vi.fn().mockRejectedValue({ code: "INVALID_OR_EXPIRED_TOKEN" });
    render(
      <ResetPasswordPage
        authSessionService={{ forgotPassword, resetPassword }}
        token="expired-token"
      />,
    );

    fireEvent.change(screen.getByLabelText("Nueva contraseña"), {
      target: { value: "NuevaClaveSegura9!" },
    });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), {
      target: { value: "NuevaClaveSegura9!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Actualizar contraseña" }));

    await screen.findByText(/no es válido o expiró/i);
    fireEvent.change(screen.getByLabelText("Correo de tu cuenta"), {
      target: { value: "maicol.epz@gmail.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enviar un enlace nuevo" }));

    await waitFor(() => expect(forgotPassword).toHaveBeenCalledWith("maicol.epz@gmail.com"));
    expect(await screen.findByText(/si la cuenta existe/i)).toBeTruthy();
  });

  it("rechaza una contraseña débil antes de restablecerla", () => {
    const resetPassword = vi.fn();
    render(<ResetPasswordPage authSessionService={{ resetPassword }} token="reset-token" />);

    fireEvent.change(screen.getByLabelText("Nueva contraseña"), { target: { value: "password123" } });
    fireEvent.change(screen.getByLabelText("Confirmar contraseña"), { target: { value: "password123" } });
    fireEvent.submit(screen.getByRole("button", { name: "Actualizar contraseña" }).closest("form"));

    expect(screen.getByRole("alert").textContent).toMatch(/requisitos de seguridad/i);
    expect(resetPassword).not.toHaveBeenCalled();
  });
});
