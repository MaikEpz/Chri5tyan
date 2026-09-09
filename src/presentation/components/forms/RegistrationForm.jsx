import { useEffect, useId, useRef } from "react";
import { Button } from "../ui/Button.jsx";
import { FormValidationContext } from "./FormValidationContext.js";

const NO_ERRORS = Object.freeze({});
export function RegistrationForm({ children, submitLabel, onSubmit, busy = false, busyLabel = "Enviando…", message = "", error = "", validationErrors = NO_ERRORS, fieldLabels = {}, noValidate = false }) {
  const form = useRef(null);
  const summary = useRef(null);
  const prefix = useId();
  const entries = Object.entries(validationErrors);
  const hasErrors = Boolean(error || entries.length);
  useEffect(() => { if (hasErrors) summary.current?.focus(); }, [error, validationErrors, hasErrors]);
  function focusField(name) {
    const control = form.current?.elements.namedItem(name);
    const target = control?.focus ? control : control?.[0];
    target?.focus();
    target?.scrollIntoView?.({ block: "center", behavior: "smooth" });
  }
  return (
    <FormValidationContext.Provider value={{ errors: validationErrors, prefix }}>
      <form ref={form} noValidate={noValidate} aria-busy={busy} className="grid grid-cols-1 gap-5 rounded-chris-card bg-white/2 p-[clamp(1rem,3vw,2rem)] min-[901px]:grid-cols-2" onSubmit={onSubmit}>
        {hasErrors && (
          <div ref={summary} tabIndex={-1} className="col-span-full rounded-xl border border-red-400/30 bg-red-400/5 p-4 text-sm text-chris-danger" role="alert">
            <p className="m-0">{error || "Revisa los campos indicados antes de continuar."}</p>
            {entries.length > 0 && <ul className="mt-3 grid gap-2 pl-5">
              {entries.map(([field, detail]) => <li key={field}><button className="cursor-pointer border-0 bg-transparent text-left text-inherit underline" type="button" onClick={() => focusField(field)}>{fieldLabels[field] || field}: {detail}</button></li>)}
            </ul>}
          </div>
        )}
        {children}
        {message && !hasErrors && <div className="col-span-full mt-1 rounded-xl bg-white/4 p-4 text-sm text-chris-muted" role="status">{message}</div>}
        <Button className="justify-self-start" type="submit" disabled={busy}>{busy ? busyLabel : submitLabel}</Button>
      </form>
    </FormValidationContext.Provider>
  );
}
