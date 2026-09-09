import { useEffect, useRef, useState } from "react";
import { LocationRatesFields } from "../../components/forms/LocationRatesFields.jsx";
import { RegistrationForm } from "../../components/forms/RegistrationForm.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Dialog } from "../../components/ui/Dialog.jsx";
import { LOCATION_RATE_FIELD_LABELS, validateLocationRates, numericLocationRates, locationRateErrorFields } from "../../../domain/catalog/locationRates.js";
import { AdminIcon } from "../../components/admin/AdminIcon.jsx";

export function LocationRatesDialog({ record, catalogService, onClose, onSaved }) {
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => previous?.focus?.();
  }, []);
  const [rates, setRates] = useState(record.rates || {});
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const invalid = validateLocationRates(rates);
    setErrors(invalid);
    if (Object.keys(invalid).length) return;
    setBusy(true);
    try {
      await catalogService.updateLocationRates(record.id, numericLocationRates(rates));
      onSaved();
    } catch (failure) {
      setError(failure?.message || "No se pudieron guardar las tarifas.");
      setErrors(locationRateErrorFields(failure?.details));
    } finally { setBusy(false); }
  }
  return <Dialog ref={dialog} tabIndex={-1} onKeyDown={(event) => {
    if (event.key === "Escape" && !busy) onClose();
    if (event.key === "Tab") {
      const controls = [...dialog.current.querySelectorAll('button:not([disabled]),input:not([disabled]),[tabindex="0"]')];
      if (!controls.length) { event.preventDefault(); return; }
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  }} className="max-w-5xl p-5" labelledBy="location-rates-dialog-title">
    <header className="flex items-start justify-between gap-4">
      <h2 className="m-0" id="location-rates-dialog-title">Editar tarifas: {record.name}</h2>
      <Button className="shrink-0" disabled={busy} size="icon" variant="ghost" aria-label="Cerrar edición de tarifas" onClick={onClose}><AdminIcon name="close" /></Button>
    </header>
    <p>Estos cambios conservarán las fotos, el resto de los datos y el estado de publicación.</p>
    <RegistrationForm noValidate busy={busy} error={error} validationErrors={errors} fieldLabels={LOCATION_RATE_FIELD_LABELS} submitLabel="Guardar tarifas" onSubmit={submit}>
      <LocationRatesFields rates={rates} onChange={setRates} errors={errors} disabled={busy} />
      <Button disabled={busy} variant="secondary" onClick={onClose}>Cancelar</Button>
    </RegistrationForm>
  </Dialog>;
}
