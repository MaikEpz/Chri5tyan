import { LOCATION_PRODUCTION_NUMBERS, LOCATION_PRODUCTION_SERVICES, LOCATION_RESTRICTIONS } from "../../../domain/catalog/locationProduction.js";
import { FormField } from "./FormField.jsx";
import { CheckboxField } from "../ui/CheckboxField.jsx";
import { LocationRestrictionIcon } from "./LocationRestrictionIcon.jsx";
import { LocationFeatureIcon } from "./LocationFeatureIcon.jsx";

export function LocationProductionFields({ details, onChange, disabled = false }) {
  const update = (section, key, value) => onChange({ ...details, [section]: { ...details?.[section], [key]: value } });
  const choice = (section, { key, label }) => <FormField key={key} name={`${section}.${key}`} label={label} labelHidden disabled={disabled}
    density="compact"
    controlClassName="border-white/10 bg-black/20"
    options={[["", "No indicado"], ["true", "Disponible"], ["false", "No disponible"]]}
    value={details?.[section]?.[key] == null ? "" : String(details[section][key])}
    onChange={(event) => update(section, key, event.target.value === "" ? null : event.target.value === "true")} />;
  const restriction = ({ key, label }) => <CheckboxField
    key={key}
    name={`restrictions.${key}`}
    checked={details?.restrictions?.[key] !== false}
    aria-label={label}
    disabled={disabled}
    onChange={(event) => update("restrictions", key, event.target.checked)}
    className="min-h-14 flex-row-reverse justify-between gap-1.5 rounded-xl bg-white/[0.035] px-2.5 py-2 text-left transition-colors hover:bg-white/[0.06] has-[:checked]:bg-white/[0.075] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-white/20 sm:px-3"
  >
    <span className="flex min-w-0 items-center gap-2">
      <LocationRestrictionIcon type={key} compact />
      <span className="text-[0.68rem] leading-tight sm:text-xs">{label.replace(/^Se permite(?:n)?\s+/i, "")}</span>
    </span>
  </CheckboxField>;
  return <>
    <fieldset disabled={disabled} className="col-span-full grid gap-2.5 rounded-xl bg-black/15 p-3 sm:p-4">
      <legend className="px-2 text-base font-semibold">Características del espacio</legend>
      <p className="m-0 text-xs leading-relaxed text-chris-muted sm:text-sm">Añade únicamente la información que conozcas.</p>
      <p className="mt-1 mb-0 text-xs font-semibold tracking-[0.12em] text-white/45 uppercase">Capacidad y dimensiones</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {LOCATION_PRODUCTION_NUMBERS.map(({ key, label, min, max, step }) => <div key={key} className="grid min-w-0 content-start gap-2 rounded-xl bg-white/[0.035] p-2.5 transition-colors hover:bg-white/[0.055]">
          <div className="flex min-h-8 items-center gap-2"><LocationFeatureIcon type={key} compact /><span className="text-[0.68rem] leading-tight text-white/65 sm:text-xs">{label}</span></div>
          <FormField name={`productionFeatures.${key}`} label={label} labelHidden density="compact" controlClassName="border-white/10 bg-black/20"
            type="number" min={min} max={max} step={step} disabled={disabled} value={details?.productionFeatures?.[key] ?? ""}
            onChange={(event) => update("productionFeatures", key, event.target.value)} />
        </div>)}
      </div>
      <p className="mt-2 mb-0 text-xs font-semibold tracking-[0.12em] text-white/45 uppercase">Servicios disponibles</p>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {LOCATION_PRODUCTION_SERVICES.map((field) => <div key={field.key} className="grid min-w-0 content-start gap-2 rounded-xl bg-white/[0.035] p-2.5 transition-colors hover:bg-white/[0.055]">
          <div className="flex min-h-8 items-center gap-2"><LocationFeatureIcon type={field.key} compact /><span className="text-[0.68rem] leading-tight text-white/65 sm:text-xs">{field.label}</span></div>
          {choice("productionFeatures", { ...field, label: field.label })}
        </div>)}
      </div>
    </fieldset>
    <fieldset disabled={disabled} className="col-span-full grid gap-2.5 rounded-xl bg-black/15 p-3 sm:p-4">
      <legend className="px-2 text-base font-semibold">Restricciones</legend>
      <p className="m-0 text-xs leading-relaxed text-chris-muted sm:text-sm">Todo está permitido. Desmarca solo lo que no se admita.</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{LOCATION_RESTRICTIONS.map(restriction)}</div>
    </fieldset>
  </>;
}
