import { useState } from "react";
import chrisLogoUrl from "../../../assets/branding/chris-logo.svg";
import { Button } from "../../components/ui/Button.jsx";
import { Notice } from "../../components/ui/Notice.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { AuthDialog } from "./AuthDialog.jsx";
import { validatePassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../../../domain/auth/passwordPolicy.js";
import { PasswordRequirements } from "./PasswordRequirements.jsx";

const GENERIC_RECOVERY_MESSAGE = "Si la cuenta existe y puede recibir el correo, enviaremos las instrucciones.";

export function ResetPasswordPage({ authSessionService, token, onContinue = () => {} }) {
  const [state, setState] = useState(token ? "ready" : "invalid");
  const [error, setError] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryMessage, setRecoveryMessage] = useState("");
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [newPassword, setNewPassword] = useState("");

  const resetPassword = async (event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const submittedPassword = String(values.get("newPassword") || "");
    const confirmation = String(values.get("passwordConfirmation") || "");

    setError("");
    if (validatePassword(submittedPassword)) {
      setError("La contraseña no cumple todos los requisitos de seguridad.");
      return;
    }
    if (submittedPassword !== confirmation) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setState("submitting");
    try {
      await authSessionService.resetPassword(token, submittedPassword);
      setState("success");
    } catch (submitError) {
      if (submitError?.code === "INVALID_OR_EXPIRED_TOKEN") {
        setState("invalid");
      } else {
        setState("ready");
        setError(submitError?.details?.newPassword || submitError?.message || "No pudimos actualizar la contraseña.");
      }
    }
  };

  const requestAnotherLink = async (event) => {
    event.preventDefault();
    setRecoveryBusy(true);
    setRecoveryMessage("");
    try {
      await authSessionService.forgotPassword(recoveryEmail.trim());
      setRecoveryMessage(GENERIC_RECOVERY_MESSAGE);
    } catch (requestError) {
      setRecoveryMessage(requestError?.message || "No pudimos solicitar otro enlace.");
    } finally {
      setRecoveryBusy(false);
    }
  };

  return (
    <main className="grid min-h-dvh place-items-center bg-chris-background p-6 text-white">
      <section className="grid w-full max-w-136 gap-5 rounded-chris-dialog bg-black/60 p-[clamp(1.75rem,5vw,3rem)] shadow-chris-dialog backdrop-blur" aria-live="polite">
        <img className="max-h-14 w-32 object-contain object-left" src={chrisLogoUrl} alt="Chri5tyan" />

        {state === "success" ? (
          <>
            <h1 className="m-0 text-[clamp(1.8rem,6vw,2.6rem)] leading-tight font-bold">Contraseña actualizada</h1>
            <p className="m-0 leading-relaxed text-chris-muted">Ya puedes acceder con tu nueva contraseña.</p>
            <Button onClick={() => setLoginOpen(true)}>Iniciar sesión</Button>
          </>
        ) : state === "invalid" ? (
          <>
            <h1 className="m-0 text-[clamp(1.8rem,6vw,2.6rem)] leading-tight font-bold">El enlace no es válido o expiró</h1>
            <p className="m-0 leading-relaxed text-chris-muted">Solicita un enlace nuevo para restablecer tu contraseña.</p>
            <form className="grid gap-4" onSubmit={requestAnotherLink}>
              <TextField
                label="Correo de tu cuenta"
                name="email"
                type="email"
                required
                value={recoveryEmail}
                onChange={(event) => setRecoveryEmail(event.target.value)}
                autoComplete="email"
              />
              <Button type="submit" disabled={recoveryBusy}>
                {recoveryBusy ? "Solicitando…" : "Enviar un enlace nuevo"}
              </Button>
              {recoveryMessage && <Notice>{recoveryMessage}</Notice>}
            </form>
          </>
        ) : (
          <>
            <h1 className="m-0 text-[clamp(1.8rem,6vw,2.6rem)] leading-tight font-bold">Crea una nueva contraseña</h1>
            <p className="m-0 leading-relaxed text-chris-muted">Usa una contraseña nueva y difícil de adivinar.</p>
            <form className="grid gap-4" onSubmit={resetPassword}>
              <TextField
                label="Nueva contraseña"
                name="newPassword"
                type="password"
                required
                minLength={PASSWORD_MIN_LENGTH}
                maxLength={PASSWORD_MAX_LENGTH}
                autoComplete="new-password"
                disabled={state === "submitting"}
                value={newPassword}
                aria-describedby="reset-password-requirements"
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  if (error) setError("");
                }}
              />
              <div id="reset-password-requirements">
                <PasswordRequirements password={newPassword} />
              </div>
              <TextField
                label="Confirmar contraseña"
                name="passwordConfirmation"
                type="password"
                required
                minLength={PASSWORD_MIN_LENGTH}
                maxLength={PASSWORD_MAX_LENGTH}
                autoComplete="new-password"
                disabled={state === "submitting"}
              />
              {error && <Notice role="alert" tone="danger">{error}</Notice>}
              <Button type="submit" disabled={state === "submitting"}>
                {state === "submitting" ? "Actualizando…" : "Actualizar contraseña"}
              </Button>
            </form>
          </>
        )}

        <Button className="justify-self-start px-0 underline" size="compact" variant="ghost" onClick={onContinue}>
          Volver al inicio
        </Button>
      </section>
      <AuthDialog
        authSessionService={authSessionService}
        open={loginOpen}
        initialMode="login"
        onAuthenticated={() => {
          setLoginOpen(false);
          onContinue();
        }}
        onClose={() => setLoginOpen(false)}
      />
    </main>
  );
}
