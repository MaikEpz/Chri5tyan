export const LOCATION_RATE_OPTIONS = Object.freeze([
  { key: "workday", unit: "WORKDAY", label: "jornada" },
  { key: "daily", unit: "DAILY", label: "día" },
  { key: "halfDay", unit: "HALF_DAY", label: "media jornada" },
]);

export const LOCATION_RATE_FIELD_LABELS = Object.freeze({
  rates: "Tarifas referenciales",
  ...Object.fromEntries(LOCATION_RATE_OPTIONS.map(({ key, label }) => [`${key}Rate`, `Tarifa por ${label}`])),
});

export function validateLocationRates(rates) {
  const errors = {};
  if (!LOCATION_RATE_OPTIONS.some(({ key }) => rates?.[key] != null)) errors.rates = "Selecciona al menos una tarifa referencial";
  for (const { key } of LOCATION_RATE_OPTIONS) {
    if (rates?.[key] == null) continue;
    const raw = String(rates[key].value ?? "").trim();
    const amount = Number(raw);
    if (!/^\d+(\.\d{1,2})?$/.test(raw) || !Number.isFinite(amount) || amount <= 0 || amount > 9999999999.99) {
      errors[`${key}Rate`] = "Indica un valor mayor que 0 y hasta 9999999999.99, con máximo dos decimales";
    }
  }
  return errors;
}

export function numericLocationRates(rates) {
  return Object.fromEntries(LOCATION_RATE_OPTIONS.map(({ key }) => [key, rates?.[key] == null ? null : {
    value: Number(rates[key].value), negotiable: Boolean(rates[key].negotiable),
  }]));
}

export function locationRateErrorFields(details = {}) {
  return Object.fromEntries(Object.entries(details).filter(([, value]) => typeof value === "string").map(([path, value]) => {
    const key = path.replace(/^data\./, "");
    const option = LOCATION_RATE_OPTIONS.find((item) => key === `rates.${item.key}` || key.startsWith(`rates.${item.key}.`) || key === item.key || key.startsWith(`${item.key}.`));
    return [option ? `${option.key}Rate` : /^(rates|selectionValid)(\.|$)/.test(key) ? "rates" : key, value];
  }));
}

export function locationRatesSummary(record) {
  const published = LOCATION_RATE_OPTIONS.filter(({ key }) => record.rates?.[key]?.value != null).map(({ key, label }) => {
    const rate = record.rates[key];
    return `$${Number(rate.value).toFixed(2)} / ${label}${rate.negotiable ? " · Negociable" : ""}`;
  });
  if (published.length) return `Referencial: ${published.join(" · ")}`;
  return record.hourlyBudget != null ? `Tarifa histórica: $${Number(record.hourlyBudget).toFixed(2)} / hora · Pendiente de actualizar` : "Tarifas pendientes de actualizar";
}

export function locationQuoteRateLabel(unit) {
  return LOCATION_RATE_OPTIONS.find((option) => option.unit === unit)?.label || (unit === "HOURLY" ? "hora (histórica)" : "modalidad no disponible");
}
