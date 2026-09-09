import { useId } from "react";
import { CheckboxField } from "../../components/ui/CheckboxField.jsx";

export function LegalAcceptancePanel({ documents, error, required, busy, termsRef, confirmed, onConfirmationChange, onRead, onRetry }) {
  const descriptionId = useId();
  const checkboxId = useId();
  const loading = !documents && !error;
  const documentLink = (kind, text, action) => (
    <button
      type="button"
      aria-label={action}
      disabled={!documents}
      className="inline rounded text-left text-inherit underline underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-white disabled:opacity-40"
      onClick={() => onRead(kind)}
    >{text}</button>
  );

  return (
    <fieldset className="m-0 min-w-0 border-0 p-0 text-xs text-white/60" aria-describedby={required ? descriptionId : undefined}>
      <legend className="sr-only">Términos y privacidad</legend>
      <div aria-busy={loading}>
        <div className="flex items-start gap-3">
          {required && <CheckboxField
            ref={termsRef}
            id={checkboxId}
            aria-label="Acepto los términos y condiciones y confirmo la lectura del aviso de privacidad."
            aria-describedby={descriptionId}
            className="min-h-11 shrink-0 py-2"
            name="legalConfirmed"
            checked={confirmed}
            required
            disabled={busy || !documents}
            onChange={(event) => onConfirmationChange(event.target.checked)}
          />}
          <p className="m-0 min-w-0 py-2 text-sm leading-relaxed text-white/70">
            {required && <label htmlFor={checkboxId} className="cursor-pointer">Acepto los </label>}
            {documentLink("terms", required ? "términos y condiciones" : "Términos y condiciones", "Leer términos y condiciones")}
            {required ? <label htmlFor={checkboxId} className="cursor-pointer"> y confirmo la lectura del </label> : " y "}
            {documentLink("privacy", "aviso de privacidad", "Leer aviso de privacidad")}.
          </p>
        </div>
      </div>
      {required && <p id={descriptionId} className="mb-0 mt-1 pl-[1.875rem] leading-relaxed">No incluye permisos de publicación ni publicidad.</p>}
      {documents?.reviewRequired && required && <p role="note" className="mb-0 mt-2 rounded-xl bg-white/5 px-3 py-2 leading-relaxed"><span className="font-medium text-white/80">Borrador en revisión.</span> Pendiente de completar antes de su publicación definitiva.</p>}
      {loading && <p role="status" className="mb-0 mt-2">Cargando documentos legales…</p>}
      {error && <div className="mt-2"><p className="m-0" role="alert">{error}</p><button type="button" className="min-h-11 rounded px-1 underline focus-visible:outline-2 focus-visible:outline-white" onClick={onRetry}>Reintentar documentos</button></div>}
    </fieldset>
  );
}
