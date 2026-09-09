import { LOCATION_PRODUCTION_NUMBERS, LOCATION_PRODUCTION_SERVICES, LOCATION_RESTRICTIONS } from "../../../domain/catalog/locationProduction.js";

export function LocationProductionSummary({ record, defaultOpen = false }) {
  const rows = (fields, section, isRestriction = false) => fields.map(({ key, label }) => {
    const value = record?.[section]?.[key];
    const text = isRestriction
      ? (value === false ? "No permitido" : "Permitido")
      : value == null ? "Sin especificar" : typeof value === "boolean" ? (value ? "Sí" : "No") : String(value);
    return <div key={key} className="grid gap-1 rounded-lg bg-black/15 p-2"><dt className="text-white/50">{label}</dt><dd className="m-0 text-white/85">{text}</dd></div>;
  });
  return <details open={defaultOpen || undefined} className="my-3 rounded-xl bg-white/3 p-3 text-xs">
    <summary className="cursor-pointer font-semibold">Características de producción y restricciones</summary>
    <h3 className="mt-4 mb-2 text-sm">Características de producción</h3>
    <dl className="grid grid-cols-2 gap-2">{rows([...LOCATION_PRODUCTION_NUMBERS, ...LOCATION_PRODUCTION_SERVICES], "productionFeatures")}</dl>
    <h3 className="mt-4 mb-2 text-sm">Restricciones</h3>
    <dl className="grid grid-cols-2 gap-2">{rows(LOCATION_RESTRICTIONS, "restrictions", true)}</dl>
  </details>;
}
