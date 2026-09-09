import { LOCATION_RATE_OPTIONS } from "../../domain/catalog/locationRates.js";
import { QUOTE_RATE_UNIT } from "../../domain/production/productionQuote.js";

function numericPositiveRate(rate, unit) {
  if (!rate || rate.value == null) return null;
  const value = Number(rate.value);
  if (!Number.isFinite(value) || value <= 0) return null;
  return {
    unit,
    value,
    negotiable: Boolean(rate.negotiable),
  };
}

export function getCastingQuoteRates(record) {
  return [
    numericPositiveRate(record?.rates?.hourly, QUOTE_RATE_UNIT.HOURLY),
    numericPositiveRate(record?.rates?.halfDay, QUOTE_RATE_UNIT.HALF_DAY),
    numericPositiveRate(record?.rates?.daily, QUOTE_RATE_UNIT.DAILY),
  ].filter(Boolean);
}

export function getLocationQuoteRates(record) {
  const rates = LOCATION_RATE_OPTIONS.map(({ key, unit }) => numericPositiveRate(record?.rates?.[key], unit)).filter(Boolean);
  if (rates.length) return rates;
  const legacy = numericPositiveRate(record?.hourlyBudget == null ? null : { value: record.hourlyBudget, negotiable: record.hourlyBudgetNegotiable }, QUOTE_RATE_UNIT.HOURLY);
  return legacy ? [legacy] : [];
}

export function canQuoteLocation(record) { return getLocationQuoteRates(record).length > 0; }

export function createCastingQuoteSelection(record, rate) {
  return {
    id: record.id,
    name: record.name,
    specialty: record.specialty,
    availability: record.availability,
    rate: {
      unit: rate.unit,
      value: Number(rate.value),
      negotiable: Boolean(rate.negotiable),
    },
  };
}

export function createLocationQuoteSelection(record, requestedRate) {
  const rate = getLocationQuoteRates(record).find((item) => !requestedRate || item.unit === requestedRate.unit);
  if (!rate) throw new RangeError("Selecciona una tarifa disponible de la locación.");
  return {
    id: record.id,
    name: record.name,
    provinceName: record.provinceName,
    cityName: record.cityName,
    address: record.address || record.details?.[1] || "",
    availability: record.availability,
    rate,
  };
}
