import { LOCATION_RATE_OPTIONS } from "../../../domain/catalog/locationRates.js";
import { CheckboxField } from "../ui/CheckboxField.jsx";
import { FormField } from "./FormField.jsx";

function RateIcon({ type }) {
  const paths = type === "workday"
    ? <><path d="M4 7h16v13H4zM8 4v5m8-5v5M4 11h16" /><path d="m9 16 2 2 4-4" /></>
    : type === "daily"
      ? <><circle cx="12" cy="12" r="8" /><path d="M12 7v5l3 2" /></>
      : <><path d="M4 7h16v13H4zM8 4v5m8-5v5M4 11h16" /><path d="M12 11v9" /></>;
  return <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white/[0.06] text-white/65" aria-hidden="true">
    <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths}</svg>
  </span>;
}

export function LocationRatesFields({ rates, onChange, errors = {}, disabled = false }) {
  const activeRates = LOCATION_RATE_OPTIONS.filter(({ key }) => rates?.[key] != null);
  return <fieldset disabled={disabled} className="col-span-full grid gap-3">
    <legend className="sr-only">Tarifas referenciales de la locación</legend>
    <p className="m-0 text-xs leading-relaxed text-chris-muted sm:text-sm">Selecciona las modalidades que ofreces e indica su valor referencial en USD.</p>
    {errors.rates && <small className="text-chris-danger">{errors.rates}</small>}
    <div className="grid grid-cols-3 gap-2">{LOCATION_RATE_OPTIONS.map(({ key, label }) => {
      const rate = rates?.[key];
      return <CheckboxField key={key} name="rates" value={key} checked={rate != null} aria-invalid={Boolean(errors.rates)}
        className="min-h-16 flex-col justify-center gap-1.5 rounded-xl bg-black/15 px-2 py-2 text-center transition-colors hover:bg-white/[0.05] has-[:checked]:bg-white/[0.08] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white/20 sm:min-h-14 sm:flex-row sm:justify-start sm:px-3 sm:text-left"
        onChange={(event) => onChange({ ...rates, [key]: event.target.checked ? { value: "", negotiable: false } : null })}>
        <span className="flex min-w-0 flex-col items-center gap-1 sm:flex-row sm:gap-2"><RateIcon type={key} /><span className="text-[0.68rem] leading-tight sm:text-xs">Por {label}</span></span>
      </CheckboxField>;
    })}</div>
    {activeRates.length > 0 && <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{activeRates.map(({ key, label }) => {
      const rate = rates[key];
      const update = (change) => onChange({ ...rates, [key]: { ...rate, ...change } });
      return <div className="grid min-w-0 gap-2 rounded-xl bg-white/[0.035] p-3" key={key}>
        <div className="flex items-center gap-2 text-xs font-semibold text-white/70"><RateIcon type={key} />Por {label}</div>
        <FormField label={`Tarifa por ${label}`} name={`${key}Rate`} required type="number" min="0.01" max="9999999999.99" step="0.01"
          density="compact" value={rate.value ?? ""} onChange={(event) => update({ value: event.target.value })} />
        <CheckboxField className="min-h-8 text-xs" name={`${key}Negotiable`} aria-label={`Negociable por ${label}`} checked={Boolean(rate.negotiable)}
          onChange={(event) => update({ negotiable: event.target.checked })}>Precio negociable</CheckboxField>
      </div>;
    })}</div>}
  </fieldset>;
}
