import { classNames } from "../ui/classNames.js";
import { useFieldValidation } from "./FormValidationContext.js";

const CONTROL_BASE_CLASS = "w-full rounded-xl border border-white/15 bg-chris-surface text-white outline-none transition-colors placeholder:text-white/30 focus:border-white/35 focus:ring-2 focus:ring-white/10 disabled:cursor-not-allowed disabled:opacity-50";
const CONTROL_DENSITY_CLASS = Object.freeze({
  normal: "min-h-13 px-3.5 py-3",
  compact: "min-h-10 px-3 py-2 text-sm",
});

export function FormField({ label, labelHidden = false, type = "text", placeholder, options, wide = false, name, required = false, min, max, step, maxLength, autoComplete, textarea = false, defaultValue, value, onChange, disabled = false, className = "", controlClassName = "", density = "normal" }) {
  const { error, errorId } = useFieldValidation(name);
  const shared = { "aria-label": label, "aria-invalid": error ? true : undefined, "aria-describedby": error ? errorId : undefined, autoComplete, defaultValue: value !== undefined ? undefined : defaultValue, disabled, maxLength, name, onChange, placeholder, required, value };
  const controlClass = classNames(CONTROL_BASE_CLASS, CONTROL_DENSITY_CLASS[density] || CONTROL_DENSITY_CLASS.normal, controlClassName);
  return <label className={classNames("grid min-w-0 gap-2", wide && "col-span-full", className)}><span className={classNames("flex justify-between gap-4 text-sm text-chris-muted", labelHidden && "sr-only")}>{label}</span>{textarea ? <textarea className={classNames(controlClass, "min-h-28 resize-y")} {...shared} /> : options ? <select className={controlClass} {...shared}>{options.map((option) => { const [optionValue, optionLabel] = Array.isArray(option) ? option : [option, option]; return <option key={optionValue} value={optionValue}>{optionLabel}</option>; })}</select> : <input className={controlClass} max={max} min={min} step={step} type={type} {...shared} />}{error && <span id={errorId} className="text-xs text-chris-danger">{error}</span>}</label>;
}
