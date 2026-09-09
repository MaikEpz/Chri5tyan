import { useState } from "react";
import chrisLogoUrl from "../../../assets/branding/chris-logo.svg";
import { Button } from "../../components/ui/Button.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import { AuthDialog } from "./AuthDialog.jsx";

const EMAIL_KEY = "chris.verification.email";

export function EmailVerificationPage({ authSessionService, onContinue = () => {} }) {
  const [state, setState] = useState("ready");
  const [email, setEmail] = useState(() => sessionStorage.getItem(EMAIL_KEY) || "");
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const verify = async (event) => {
    event.preventDefault();
    if (!/^\d{6}$/.test(code)) {
      setMessage("Ingresa los 6 dígitos del código.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const result = await authSessionService.verifyEmail(email.trim(), code);
      setState(result.status === "ALREADY_VERIFIED" ? "already" : "verified");
      sessionStorage.removeItem(EMAIL_KEY);
    } catch (error) {
      setMessage(error?.message || "No pudimos verificar el código.");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!email.trim()) {
      setMessage("Ingresa el correo de tu cuenta.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      await authSessionService.resendVerification(email.trim());
      sessionStorage.setItem(EMAIL_KEY, email.trim());
      setCode("");
      setMessage("Si la cuenta está pendiente, enviaremos un código nuevo.");
    } catch (error) {
      setMessage(error?.message || "No pudimos solicitar otro código.");
    } finally {
      setBusy(false);
    }
  };

  const successful = state === "verified" || state === "already";
  return (
    <main className="grid min-h-dvh place-items-center bg-chris-background p-6 text-white">
      <section className="grid w-full max-w-136 gap-5 rounded-chris-dialog bg-black/60 p-[clamp(1.75rem,5vw,3rem)] shadow-chris-dialog backdrop-blur" aria-live="polite">
        <img className="max-h-14 w-32 object-contain object-left" src={chrisLogoUrl} alt="Chri5tyan" />
        {successful ? (
          <>
            <h1 className="m-0 text-[clamp(1.8rem,6vw,2.6rem)] leading-tight font-bold">
              {state === "already" ? "Tu cuenta ya estaba verificada" : "Correo verificado"}
            </h1>
            <p className="m-0 leading-relaxed text-chris-muted">Ya puedes iniciar sesión normalmente.</p>
            <Button onClick={() => setLoginOpen(true)}>Iniciar sesión</Button>
          </>
        ) : (
          <>
            <h1 className="m-0 text-[clamp(1.8rem,6vw,2.6rem)] leading-tight font-bold">Verifica tu correo</h1>
            <p className="m-0 leading-relaxed text-chris-muted">Escribe el código de 6 dígitos que enviamos a tu correo.</p>
            <form className="grid gap-4" onSubmit={verify}>
              <TextField label="Correo de tu cuenta" name="email" type="email" required value={email} autoComplete="email" onChange={(event) => setEmail(event.target.value)} />
              <TextField
                label="Código de verificación" name="code" type="text" required inputMode="numeric"
                autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6}
                placeholder="000000" value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
              />
              {message && <p className="m-0 text-sm text-chris-muted" role="status">{message}</p>}
              <Button type="submit" disabled={busy}>{busy ? "Verificando…" : "Verificar correo"}</Button>
              <Button type="button" variant="secondary" disabled={busy} onClick={resend}>Solicitar otro código</Button>
            </form>
          </>
        )}
        <Button className="justify-self-start px-0 underline" size="compact" variant="ghost" onClick={onContinue}>Volver al inicio</Button>
      </section>
      <AuthDialog
        authSessionService={authSessionService} open={loginOpen} initialMode="login"
        onAuthenticated={() => { setLoginOpen(false); onContinue(); }}
        onClose={() => setLoginOpen(false)}
      />
    </main>
  );
}
