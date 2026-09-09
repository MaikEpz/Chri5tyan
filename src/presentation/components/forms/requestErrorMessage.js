export function requestErrorMessage(error, fallback, labels = {}) {
  const details = error?.details || error?.validationErrors;
  const commonLabels = { minAge: "Edad mínima", maxAge: "Edad máxima", maxRate: "Presupuesto máximo", rateUnit: "Modalidad de tarifa", name: "Nombre", displayOrder: "Orden", reason: "Motivo de rechazo", status: "Estado" };
  const fields = details && typeof details === "object" && !Array.isArray(details)
    ? Object.entries(details).filter(([, value]) => typeof value === "string")
        .map(([field, value]) => `${labels[field] || commonLabels[field] || field}: ${value}`)
    : [];
  return [error?.message || fallback, ...fields].filter(Boolean).join(" · ");
}
