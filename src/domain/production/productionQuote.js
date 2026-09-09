import { locationQuoteRateLabel } from "../catalog/locationRates.js";
import { getProductionType } from "./productionTypes.js";

export const QUOTE_EXTRA = {
  SMOKE_MACHINE: "SMOKE_MACHINE",
  DRONE: "DRONE",
  TELEPROMPTER: "TELEPROMPTER",
};

export const PHOTO_PACKAGES = [];

export function synchronizeQuoteOptions(production) {
  const photos = production.photoPackages?.filter((item) => item.active !== false).map((item) => item.name);
  if (photos?.length) PHOTO_PACKAGES.splice(0, PHOTO_PACKAGES.length, ...photos);
  for (const option of production.extras || []) {
    if (option.code in QUOTE_EXTRA) QUOTE_EXTRA[option.code] = option.name;
  }
}

export const QUOTE_RATE_UNIT = Object.freeze({
  HOURLY: "HOURLY",
  HALF_DAY: "HALF_DAY",
  DAILY: "DAILY",
  WORKDAY: "WORKDAY",
});

export function createProductionQuote(type) {
  const production = getProductionType(type);
  synchronizeQuoteOptions(production);
  return {
    type: production.id,
    cameras: production.minimumCameras,
    lights: production.minimumLights,
    videos: 1,
    hours: production.baseHours,
    castingSelections: [],
    locationSelection: null,
    makeup: production.makeupByDefault,
    professionalSound: production.professionalSoundByDefault,
    photos: production.photoPackages?.find((item) => item.defaultOption && item.active !== false)?.name || PHOTO_PACKAGES[0],
    extras: [],
  };
}

export function getMinimumProductionHours(quote) {
  const production = getProductionType(quote.type);
  return production.baseHours + ((Math.max(1, quote.videos) - 1) * production.hoursPerExtraVideo);
}

export function hasProductionAssistant(quote) {
  const threshold = getProductionType(quote.type).assistantFromLights ?? 3;
  return threshold != null && quote.lights >= threshold;
}

export function getProductionHoursBreakdown(quote) {
  const production = getProductionType(quote.type);
  const minimumHours = getMinimumProductionHours(quote);
  return {
    baseHours: production.baseHours,
    videoHours: minimumHours - production.baseHours,
    manualHours: Math.max(0, quote.hours - minimumHours),
  };
}

export function calculateProductionQuote(quote) {
  const production = getProductionType(quote.type);
  const additions = [];
  const selectedResources = {
    casting: [],
    location: null,
    total: 0,
  };

  addPriceLine(
    additions,
    "Cámara adicional",
    quote.cameras - production.minimumCameras,
    production.prices.additionalCamera,
  );
  addPriceLine(
    additions,
    "Luz adicional",
    quote.lights - production.minimumLights,
    production.prices.additionalLight,
  );
  addPriceLine(
    additions,
    "Hora adicional",
    quote.hours - production.baseHours,
    production.prices.additionalHour,
  );
  addPriceLine(
    additions,
    "Edición de video adicional",
    quote.videos - 1,
    production.prices.additionalVideo,
  );
  quote.castingSelections.forEach((selection) => {
    const hourly = selection.rate.unit === QUOTE_RATE_UNIT.HOURLY;
    const rateLabel = selection.rate.unit === QUOTE_RATE_UNIT.HALF_DAY ? "media jornada" : hourly ? "hora" : "jornada completa";
    const line = addPriceLine(
      additions,
      `${selection.name} · Casting por ${rateLabel}`,
      hourly ? quote.hours : 1,
      selection.rate.value,
    );
    selectedResources.casting.push({
      kind: "CASTING",
      id: selection.id,
      name: selection.name,
      specialty: selection.specialty,
      availability: selection.availability,
      rateUnit: selection.rate.unit,
      negotiable: selection.rate.negotiable,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      total: line.total,
    });
  });

  if (quote.locationSelection) {
    const line = addPriceLine(
      additions,
      `${quote.locationSelection.name} · Locación por ${quote.locationSelection.rate.unit === QUOTE_RATE_UNIT.HOURLY ? "hora" : locationQuoteRateLabel(quote.locationSelection.rate.unit)}`,
      quote.locationSelection.rate.unit === QUOTE_RATE_UNIT.HOURLY ? quote.hours : 1,
      quote.locationSelection.rate.value,
    );
    selectedResources.location = {
      kind: "LOCATION",
      id: quote.locationSelection.id,
      name: quote.locationSelection.name,
      provinceName: quote.locationSelection.provinceName,
      cityName: quote.locationSelection.cityName,
      address: quote.locationSelection.address,
      availability: quote.locationSelection.availability,
      rateUnit: quote.locationSelection.rate.unit,
      negotiable: quote.locationSelection.rate.negotiable,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      total: line.total,
    };
  }

  if (quote.makeup && !production.makeupByDefault) {
    addPriceLine(additions, "Maquillaje", 1, production.prices.makeup);
  }
  if (quote.professionalSound && !production.professionalSoundByDefault) {
    addPriceLine(additions, "Sonido profesional", 1, production.prices.professionalSound);
  }
  if (hasProductionAssistant(quote)) {
    addPriceLine(additions, "Gaffer / Asistente", 1, production.prices.productionAssistant);
  }

  addPriceLine(
    additions,
    `Fotografías: ${quote.photos}`,
    1,
    production.prices.photos[quote.photos] ?? 0,
  );
  quote.extras.forEach((extra) => {
    addPriceLine(additions, extra, 1, production.prices.extras[extra] ?? 0);
  });

  const additionsTotal = additions.reduce((total, item) => total + item.total, 0);
  selectedResources.total = selectedResources.casting.reduce(
    (total, item) => total + item.total,
    selectedResources.location?.total ?? 0,
  );
  return {
    additions,
    additionsTotal,
    basePrice: production.basePrice,
    selectedResources,
    total: production.basePrice + additionsTotal,
  };
}

export function changeQuoteQuantity(quote, field, requestedValue) {
  const production = getProductionType(quote.type);
  const minimums = {
    cameras: production.minimumCameras,
    lights: production.minimumLights,
    videos: 1,
    hours: getMinimumProductionHours(quote),
  };
  const maximums = {
    cameras: production.maximumCameras,
    lights: production.maximumLights,
  };
  if (!(field in minimums)) {
    throw new Error(`Cantidad de cotización desconocida: ${field}`);
  }

  const normalizedValue = Math.max(
    minimums[field],
    Math.trunc(Number(requestedValue) || 0),
  );
  const value = field in maximums
    ? Math.min(maximums[field], normalizedValue)
    : normalizedValue;
  const nextQuote = { ...quote, [field]: value };
  if (field === "videos") {
    const { manualHours } = getProductionHoursBreakdown(quote);
    nextQuote.hours = getMinimumProductionHours(nextQuote) + manualHours;
  }
  return nextQuote;
}

export function toggleQuoteExtra(quote, extra) {
  const hasExtra = quote.extras.includes(extra);
  return {
    ...quote,
    extras: hasExtra
      ? quote.extras.filter((item) => item !== extra)
      : [...quote.extras, extra],
  };
}

export function setQuoteCastingSelections(quote, requestedSelections) {
  if (!Array.isArray(requestedSelections)) {
    throw new TypeError("Las selecciones de casting deben ser una lista.");
  }
  const selections = requestedSelections.map(normalizeCastingSelection);
  if (new Set(selections.map((selection) => selection.id)).size !== selections.length) {
    throw new RangeError("No se puede seleccionar el mismo perfil de casting más de una vez.");
  }
  return { ...quote, castingSelections: selections };
}

export function setQuoteLocationSelection(quote, requestedSelection) {
  return {
    ...quote,
    locationSelection: requestedSelection == null
      ? null
      : normalizeLocationSelection(requestedSelection),
  };
}

export function changeQuoteOption(quote, field, requestedValue) {
  if (field === "makeup" || field === "professionalSound") {
    if (typeof requestedValue !== "boolean") {
      throw new TypeError(`La opción ${field} debe ser booleana.`);
    }
    const production = getProductionType(quote.type);
    const included = field === "makeup"
      ? production.makeupByDefault
      : production.professionalSoundByDefault;
    return { ...quote, [field]: included || requestedValue };
  }

  if (field === "photos") {
    if (!PHOTO_PACKAGES.includes(requestedValue)) {
      throw new RangeError(`Paquete de fotografías desconocido: ${requestedValue}`);
    }
    return { ...quote, photos: requestedValue };
  }

  throw new Error(`Opción de cotización desconocida: ${field}`);
}

function addPriceLine(lines, label, requestedQuantity, unitPrice) {
  const quantity = Math.max(0, Math.trunc(Number(requestedQuantity) || 0));
  if (quantity === 0 || unitPrice <= 0) return null;
  const line = {
    id: `${label}-${lines.length}`,
    label,
    quantity,
    unitPrice,
    total: quantity * unitPrice,
  };
  lines.push(line);
  return line;
}

function normalizeCastingSelection(selection) {
  return {
    id: requiredText(selection?.id, "perfil de casting"),
    name: requiredText(selection?.name, "nombre del perfil"),
    specialty: String(selection?.specialty || ""),
    availability: String(selection?.availability || ""),
    rate: normalizeRate(selection?.rate, false),
  };
}

function normalizeLocationSelection(selection) {
  const rate = normalizeRate(selection?.rate, true);
  return {
    id: requiredText(selection?.id, "locación"),
    name: requiredText(selection?.name, "nombre de la locación"),
    provinceName: String(selection?.provinceName || ""),
    cityName: String(selection?.cityName || ""),
    address: String(selection?.address || ""),
    availability: String(selection?.availability || ""),
    rate,
  };
}

function normalizeRate(rate, allowWorkday) {
  const unit = rate?.unit;
  const isCastingFixedRate = unit === QUOTE_RATE_UNIT.HALF_DAY || unit === QUOTE_RATE_UNIT.DAILY;
  if (unit !== QUOTE_RATE_UNIT.HOURLY && (!isCastingFixedRate && !(allowWorkday && unit === QUOTE_RATE_UNIT.WORKDAY))) {
    throw new RangeError("La modalidad de tarifa seleccionada no es válida.");
  }
  const value = Number(rate?.value);
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError("La tarifa seleccionada debe ser un valor positivo.");
  }
  return { unit, value, negotiable: Boolean(rate?.negotiable) };
}

function requiredText(value, label) {
  const normalized = String(value || "").trim();
  if (!normalized) throw new TypeError(`Falta ${label} en la selección.`);
  return normalized;
}
