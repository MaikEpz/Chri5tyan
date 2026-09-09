import { useEffect, useRef, useState } from "react";
import { LocationProductionFields } from "../../components/forms/LocationProductionFields.jsx";
import { RegistrationForm } from "../../components/forms/RegistrationForm.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { LOCATION_PRODUCTION_LABELS, validateLocationProduction, normalizeLocationProduction } from "../../../domain/catalog/locationProduction.js";
import { AdminIcon } from "../../components/admin/AdminIcon.jsx";

export function LocationProductionDialog({ record, catalogService, onClose, onSaved }) {
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => previous?.focus?.();
  }, []);
  const [details, setDetails] = useState({ productionFeatures: record.productionFeatures, restrictions: record.restrictions });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const invalid = validateLocationProduction(details);
    setErrors(invalid);
    if (Object.keys(invalid).length) return;
    setBusy(true);
    try {
      await catalogService.updateLocationProductionDetails(record.id, normalizeLocationProduction(details));
      onSaved();
    } catch (failure) {
      setError(failure?.message || "No se pudieron guardar las características y restricciones.");
      setErrors(Object.fromEntries(Object.entries(failure?.details || {}).filter(([, message]) => typeof message === "string").map(([key, message]) => [key.replace(/^data\./, ""), message])));
    } finally { setBusy(false); }
  }
  return <Dialog ref={dialog} tabIndex={-1} onKeyDown={(event) => {
    if (event.key === "Escape" && !busy) onClose();
    if (event.key === "Tab") {
      const controls = [...dialog.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),[tabindex="0"]')];
      if (!controls.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }} className="max-w-5xl p-5" labelledBy="location-production-dialog-title">
    <header className="flex items-start justify-between gap-4">
      <h2 className="m-0" id="location-production-dialog-title">Editar producción: {record.name}</h2>
      <Button className="shrink-0" disabled={busy} size="icon" variant="ghost" aria-label="Cerrar edición de producción" onClick={onClose}><AdminIcon name="close" /></Button>
    </header>
    <p>Estos cambios conservan las fotos, las tarifas y el estado de publicación.</p>
    <RegistrationForm noValidate busy={busy} error={error} validationErrors={errors} fieldLabels={LOCATION_PRODUCTION_LABELS} submitLabel="Guardar características" onSubmit={submit}>
      <LocationProductionFields details={details} onChange={setDetails} disabled={busy} />
      <Button disabled={busy} variant="secondary" onClick={onClose}>Cancelar</Button>
    </RegistrationForm>
  </Dialog>;
}
