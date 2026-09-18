import { useEffect, useRef, useState } from "react";
import { Button } from "../../components/ui/Button.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { SegmentedControl } from "../../components/ui/SegmentedControl.jsx";
import { TextField } from "../../components/ui/TextField.jsx";
import {
  normalizeInternationalPhoneNumber,
} from "../../components/forms/internationalPhone.js";
import { InternationalPhoneField } from "../../components/forms/InternationalPhoneField.jsx";
import { LegalAcceptancePanel } from "./LegalAcceptancePanel.jsx";
import { LegalDocumentDialog } from "./LegalDocumentDialog.jsx";
import { useLegalDocuments } from "./useLegalDocuments.js";
import { useLegalAcceptance } from "./useLegalAcceptance.js";
import { passwordPolicyChecks, validatePassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "../../../domain/auth/passwordPolicy.js";

const EMAIL_KEY = "chris.verification.email";
const GENERIC_RECOVERY_MESSAGE = "Si la cuenta existe y puede recibir el correo, enviaremos las instrucciones.";

function yesterdayIsoDate() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function maskEmail(email) {
  const [local = "", domain = ""] = String(email).split("@");
  if (!domain) return email;
  return `${local.slice(0, 1)}***@${domain}`;
}

export function AuthDialog({
  authSessionService,
  open,
  initialMode = "login",
  onAuthenticated,
  onClose,
}) {
  const [mode, setMode] = useState(initialMode);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(null);
  const [countdown, setCountdown] = useState(0);
  const [resendMessage, setResendMessage] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [verificationError, setVerificationError] = useState("");
  const [verificationComplete, setVerificationComplete] = useState(false);
  const [recoverySent, setRecoverySent] = useState(false);
  const [phoneValue, setPhoneValue] = useState();
  const [phoneError, setPhoneError] = useState("");
  const [passwordValue, setPasswordValue] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [passwordConfirmationError, setPasswordConfirmationError] = useState("");
  const [legalAttempt, setLegalAttempt] = useState(0);
  const { documents: legalDocuments, error: legalError } = useLegalDocuments(authSessionService, open, legalAttempt);
  const [legalRequired, setLegalRequired] = useState(false);
  const { confirmed, setConfirmed, resetAcceptance, acceptance } = useLegalAcceptance(legalDocuments);
  const [legalView, setLegalView] = useState(null);
  const termsRef = useRef(null);
  const [rememberedEmail, setRememberedEmail] = useState(
    () => sessionStorage.getItem(EMAIL_KEY) || "",
  );

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError("");
      setPending(null);
      setResendMessage("");
      setVerificationCode("");
      setVerificationError("");
      setVerificationComplete(false);
      setRecoverySent(false);
      setPhoneValue(undefined);
      setPhoneError("");
      setPasswordValue("");
      setPasswordError("");
      setPasswordConfirmation("");
      setPasswordConfirmationError("");
      setLegalRequired(false);
      resetAcceptance();
      setLegalView(null);
    }
  }, [open, initialMode, resetAcceptance]);

  useEffect(() => {
    resetAcceptance();
  }, [authSessionService, open, legalAttempt, resetAcceptance]);

  useEffect(() => {
    if (legalRequired && legalDocuments) termsRef.current?.focus();
  }, [legalRequired, legalDocuments]);

  useEffect(() => {
    if (countdown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCountdown((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [countdown > 0]);

  if (!open) return null;

  const unmetPasswordChecks = mode === "register" && passwordValue
    ? passwordPolicyChecks(passwordValue).filter((check) => !check.valid)
    : [];
  const passwordValid = mode === "register" && Boolean(passwordValue) && unmetPasswordChecks.length === 0 && !passwordError;
  const confirmationReady = mode === "register" && Boolean(passwordValue && passwordConfirmation)
    && passwordConfirmation.length >= passwordValue.length;
  const confirmationMatches = confirmationReady && passwordConfirmation === passwordValue;
  const confirmationMismatch = confirmationReady && !confirmationMatches;

  const showPending = (email, retryAfterSeconds = 0) => {
    const normalized = String(email).trim();
    sessionStorage.setItem(EMAIL_KEY, normalized);
    setRememberedEmail(normalized);
    setPending({ email: normalized, maskedEmail: maskEmail(normalized) });
    setCountdown(retryAfterSeconds);
    setResendMessage("");
    setVerificationCode("");
    setVerificationError("");
    setVerificationComplete(false);
  };

  const verifyPendingCode = async (event) => {
    event.preventDefault();
    if (!pending || !/^\d{6}$/.test(verificationCode)) {
      setVerificationError("Ingresa los 6 dígitos del código.");
      return;
    }
    setBusy(true);
    setVerificationError("");
    try {
      await authSessionService.verifyEmail(pending.email, verificationCode);
      setVerificationComplete(true);
      setCountdown(0);
      sessionStorage.removeItem(EMAIL_KEY);
    } catch (verificationFailure) {
      setVerificationError(verificationFailure?.message || "No pudimos verificar el código.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") || "").trim();
    const normalizedPhone = mode === "register"
      ? normalizeInternationalPhoneNumber(phoneValue)
      : null;

    setPhoneError("");
    setPasswordError("");
    setPasswordConfirmationError("");
    if (mode === "register") {
      const validationError = validatePassword(passwordValue);
      if (validationError) {
        return;
      }
      if (!passwordConfirmation) {
        setPasswordConfirmationError("Confirma tu contraseña.");
        return;
      }
      if (passwordValue !== passwordConfirmation) {
        if (!confirmationReady) setPasswordConfirmationError("Las contraseñas no coinciden.");
        return;
      }
    }
    if (mode === "register" && !normalizedPhone) {
      setPhoneError("Ingresa un número válido para el país seleccionado.");
      return;
    }

    const needsAcceptance = mode === "register" || (mode === "login" && legalRequired);
    if (needsAcceptance && !acceptance) {
      setError("Marca la casilla de términos y privacidad para continuar.");
      termsRef.current?.focus();
      return;
    }
    const legalAcceptance = needsAcceptance ? acceptance : undefined;

    setBusy(true);
    setError("");
    try {
      if (mode === "forgot") {
        await authSessionService.forgotPassword(email);
        setRememberedEmail(email);
        setRecoverySent(true);
      } else if (mode === "login") {
        const session = await authSessionService.login({
          email,
          password: values.get("password"),
          ...(legalAcceptance ? { legalAcceptance } : {}),
        });
        await onAuthenticated(session);
      } else {
        const registration = await authSessionService.register({
          givenNames: String(values.get("givenNames") || "").trim(),
          familyNames: String(values.get("familyNames") || "").trim(),
          birthDate: values.get("birthDate"),
          email,
          password: values.get("password"),
          phoneCountryCode: normalizedPhone.phoneCountryCode,
          phoneNumber: normalizedPhone.phoneNumber,
          legalAcceptance,
        });
        if (registration?.verificationRequired) {
          showPending(
            registration.user?.email || email,
            registration.resendAfterSeconds || 60,
          );
        }
      }
    } catch (submitError) {
      if (["LEGAL_ACCEPTANCE_REQUIRED", "LEGAL_DOCUMENTS_CHANGED"].includes(submitError?.code)) {
        setLegalRequired(true);
        resetAcceptance();
        setError(submitError.message || "Revisa y acepta los documentos actuales para continuar.");
        setLegalAttempt((value) => value + 1);
      } else if (submitError?.code === "EMAIL_NOT_VERIFIED") {
        showPending(email);
      } else if (submitError?.code === "ACCOUNT_ALREADY_EXISTS") {
        sessionStorage.setItem(EMAIL_KEY, email);
        setRememberedEmail(email);
        setMode("login");
        setError("La cuenta ya está verificada. Inicia sesión con tu contraseña.");
      } else if (mode === "register" && submitError?.details?.password) {
        setPasswordError(submitError.details.password);
      } else {
        setError(submitError?.message || "No se pudo completar la operación.");
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!pending || countdown > 0) return;
    setBusy(true);
    setResendMessage("");
    try {
      const response = await authSessionService.resendVerification(pending.email);
      const seconds = response?.retryAfterSeconds || 60;
      setCountdown(seconds);
      setVerificationCode("");
      setVerificationError("");
      setResendMessage("Código nuevo solicitado. Revisa también Spam y Promociones.");
    } catch (resendError) {
      setResendMessage(resendError?.message || "No pudimos solicitar otro enlace.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      className="max-w-120 p-[clamp(1.5rem,4vw,2.5rem)]"
      labelledBy={pending || mode === "forgot" ? "auth-title" : undefined}
      aria-label={!pending && mode !== "forgot" ? (mode === "login" ? "Iniciar sesión" : "Crear cuenta") : undefined}
    >
        <Button
          className="absolute top-4 right-4 text-xl font-normal"
          size="icon"
          variant="secondary"
          aria-label="Cerrar"
          onClick={onClose}
        >×</Button>
        {(pending || mode === "forgot") && (
          <h2 className="my-3 pr-12 text-2xl font-semibold" id="auth-title">
            {pending ? "Revisa tu correo" : "Recupera tu cuenta"}
          </h2>
        )}

        {pending ? (
          <div className="mt-6 grid gap-4" role="status">
            {verificationComplete ? (
              <>
                <h3 className="m-0 text-xl font-semibold">Correo verificado</h3>
                <p className="m-0 leading-relaxed text-chris-muted">Tu cuenta ya está activa. Ahora puedes iniciar sesión.</p>
                <Button onClick={() => { setPending(null); setMode("login"); setVerificationComplete(false); }}>Iniciar sesión</Button>
              </>
            ) : (
              <>
                <p className="m-0 leading-relaxed text-chris-muted">Enviamos un código de 6 dígitos a:</p>
                <strong className="[overflow-wrap:anywhere] text-base text-white">{pending.maskedEmail}</strong>
                <form className="grid gap-3" onSubmit={verifyPendingCode}>
                  <TextField
                    label="Código de verificación"
                    name="verificationCode"
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    minLength={6}
                    maxLength={6}
                    placeholder="000000"
                    value={verificationCode}
                    aria-invalid={Boolean(verificationError)}
                    onChange={(event) => {
                      setVerificationCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                      if (verificationError) setVerificationError("");
                    }}
                  />
                  {verificationError && <p className="m-0 text-sm text-chris-danger" role="alert">{verificationError}</p>}
                  <Button type="submit" disabled={busy}>{busy ? "Verificando…" : "Verificar correo"}</Button>
                </form>
                <p className="m-0 text-sm text-white/45">El código vence en 15 minutos. Revisa también Spam y Promociones.</p>
                <Button disabled={busy || countdown > 0} onClick={resend}>
                  {countdown > 0 ? `Solicitar otro código en ${countdown}s` : busy ? "Solicitando…" : "Solicitar otro código"}
                </Button>
                {resendMessage && <p className="m-0 text-sm text-chris-muted" role="status">{resendMessage}</p>}
                <div className="flex flex-wrap gap-2">
                  <Button className="px-0 underline" size="compact" variant="ghost" onClick={() => { setPending(null); setMode("register"); setRememberedEmail(""); }}>
                    Cambiar correo
                  </Button>
                  <Button className="px-0 underline" size="compact" variant="ghost" onClick={() => { setPending(null); setMode("login"); }}>
                    Volver al login
                  </Button>
                </div>
              </>
            )}
          </div>
        ) : mode === "forgot" ? (
          <>
            <p className="leading-relaxed text-white/50">
              Escribe tu correo y te enviaremos un enlace para crear una nueva contraseña.
            </p>
            {recoverySent ? (
              <div className="grid gap-4" role="status">
                <p className="m-0 leading-relaxed text-chris-muted">{GENERIC_RECOVERY_MESSAGE}</p>
                <p className="m-0 text-sm text-white/45">Revisa también las carpetas Spam y Promociones.</p>
                <Button onClick={() => { setMode("login"); setRecoverySent(false); setError(""); }}>
                  Volver al inicio de sesión
                </Button>
              </div>
            ) : (
              <form className="grid gap-4" onSubmit={handleSubmit}>
                <TextField label="Correo" name="email" type="email" required autoComplete="email" defaultValue={rememberedEmail} />
                {error && <p className="m-0 text-sm text-chris-danger" role="alert">{error}</p>}
                <Button type="submit" disabled={busy}>
                  {busy ? "Solicitando…" : "Enviar enlace de recuperación"}
                </Button>
                <Button className="justify-self-start px-0 underline" size="compact" variant="ghost" onClick={() => { setMode("login"); setError(""); }}>
                  Volver al inicio de sesión
                </Button>
              </form>
            )}
          </>
        ) : (
          <>
            <div className="mb-6 pt-8">
              <SegmentedControl
                label="Acceso"
                value={mode}
                onChange={(nextMode) => { setMode(nextMode); setPasswordValue(""); setPasswordError(""); setPasswordConfirmation(""); setPasswordConfirmationError(""); setLegalRequired(false); resetAcceptance(); setError(""); }}
                items={[["login", "Iniciar sesión"], ["register", "Crear cuenta"]]}
              />
            </div>
            <form className="grid gap-4" onSubmit={handleSubmit}>
              {mode === "register" && (
                <>
                  <TextField label="Nombres" name="givenNames" required maxLength="80" autoComplete="given-name" />
                  <TextField label="Apellidos" name="familyNames" required maxLength="80" autoComplete="family-name" />
                  <TextField label="Fecha de nacimiento" name="birthDate" type="date" required max={yesterdayIsoDate()} autoComplete="bday" />
                </>
              )}
              <TextField key={`${mode}-${rememberedEmail}`} label="Correo" name="email" type={mode === "login" ? "text" : "email"} required autoComplete={mode === "login" ? "username" : "email"} defaultValue={rememberedEmail} />
              <TextField
                key={`password-${mode}`}
                label="Contraseña"
                name="password"
                type="password"
                required
                minLength={mode === "register" ? PASSWORD_MIN_LENGTH : undefined}
                maxLength={mode === "register" ? PASSWORD_MAX_LENGTH : undefined}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={passwordValue}
                aria-describedby={mode === "register" && (passwordValue || passwordError) ? "registration-password-feedback" : undefined}
                aria-invalid={mode === "register" && Boolean(unmetPasswordChecks.length || passwordError)}
                data-valid={passwordValid ? "true" : undefined}
                onChange={(event) => {
                  setPasswordValue(event.target.value);
                  if (passwordError) setPasswordError("");
                  if (passwordConfirmationError) setPasswordConfirmationError("");
                }}
              />
              {mode === "register" && (passwordValue || passwordError) && (
                <div id="registration-password-feedback" className="grid gap-2">
                  {passwordError && <p className="m-0 text-xs text-chris-danger" role="alert">{passwordError}</p>}
                  {unmetPasswordChecks.length > 0 && (
                    <div className="text-xs text-chris-danger" aria-live="polite">
                      <p className="m-0">Falta cumplir:</p>
                      <ul className="m-0 grid list-none gap-y-0.5 p-0">
                        {unmetPasswordChecks.map((check) => <li key={check.id}>• {check.label}</li>)}
                      </ul>
                    </div>
                  )}
                  {passwordValid && <p className="m-0 text-xs text-emerald-300" role="status">La contraseña cumple todos los requisitos.</p>}
                </div>
              )}
              {mode === "register" && (
                <>
                  <TextField
                    label="Confirmar contraseña"
                    name="passwordConfirmation"
                    type="password"
                    required
                    minLength={PASSWORD_MIN_LENGTH}
                    maxLength={PASSWORD_MAX_LENGTH}
                    autoComplete="new-password"
                    value={passwordConfirmation}
                    aria-describedby={confirmationReady || passwordConfirmationError ? "registration-password-confirmation-feedback" : undefined}
                    aria-invalid={Boolean(confirmationMismatch || passwordConfirmationError)}
                    data-valid={confirmationMatches ? "true" : undefined}
                    onChange={(event) => {
                      setPasswordConfirmation(event.target.value);
                      if (passwordConfirmationError) setPasswordConfirmationError("");
                    }}
                  />
                  {(confirmationReady || passwordConfirmationError) && (
                    <p
                      id="registration-password-confirmation-feedback"
                      className={confirmationMatches ? "m-0 text-xs text-emerald-300" : "m-0 text-xs text-chris-danger"}
                      role="status"
                    >
                      {passwordConfirmationError || (confirmationMatches ? "Las contraseñas coinciden." : "Las contraseñas no coinciden.")}
                    </p>
                  )}
                </>
              )}
              {mode === "register" && (
                <InternationalPhoneField
                  value={phoneValue}
                  disabled={busy}
                  error={phoneError}
                  onChange={(value) => {
                    setPhoneValue(value);
                    if (phoneError) setPhoneError("");
                  }}
                />
              )}
              <LegalAcceptancePanel
                documents={legalDocuments}
                error={legalError}
                required={mode === "register" || legalRequired}
                busy={busy}
                termsRef={termsRef}
                confirmed={confirmed}
                onConfirmationChange={setConfirmed}
                onRead={setLegalView}
                onRetry={() => setLegalAttempt((value) => value + 1)}
              />
              {error && <p className="m-0 text-sm text-chris-danger" role="alert">{error}</p>}
              <Button type="submit" disabled={busy || ((mode === "register" || legalRequired) && !acceptance)}>
                {busy ? "Procesando…" : mode === "login" ? "Iniciar sesión" : "Crear cuenta"}
              </Button>
              {mode === "login" && (
                <Button className="justify-self-start px-0 underline" size="compact" variant="ghost" onClick={() => { setMode("forgot"); setError(""); setRecoverySent(false); }}>
                  Olvidé mi contraseña
                </Button>
              )}
            </form>
          </>
        )}
        {legalView && legalDocuments && <LegalDocumentDialog documents={legalDocuments} kind={legalView} onClose={() => setLegalView(null)} />}
    </Dialog>
  );
}
