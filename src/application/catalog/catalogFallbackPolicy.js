import { SAMPLE_CASTING, SAMPLE_EQUIPMENT, SAMPLE_LOCATIONS } from "./sampleRecords.js";
import { isLocationAvailable, LOCATION_WEEKDAYS } from "../../domain/catalog/locationAvailability.js";

const CASTING_FILTERS = Object.freeze({
  "casting-ana-torres": { age: 27, genderId: "10000000-0000-0000-0000-000000000001", cultureId: "30000000-0000-0000-0000-000000000001", availability: "Tardes y fines de semana", dailyRate: 120 },
  "casting-diego-morales": { age: 34, genderId: "10000000-0000-0000-0000-000000000002", cultureId: "30000000-0000-0000-0000-000000000001", availability: "Disponibilidad completa", dailyRate: 160 },
});
function sampleAvailability(startTime, endTime) {
  return { timezone: "America/Guayaquil", notes: "Datos de ejemplo", days: LOCATION_WEEKDAYS.map(({ value }) => ({
    dayOfWeek: value, status: "AVAILABLE", allDay: false, timeSlots: [{ startTime, endTime }],
  })) };
}
const LOCATION_FILTERS = Object.freeze({
  "location-loft-urdesa": { provinceId: "azuay", cityId: "cuenca", city: "Cuenca", availability: sampleAvailability("08:00", "18:00"), budget: 260 },
  "location-casa-rio": { provinceId: "azuay", cityId: "gualaceo", city: "Gualaceo", availability: sampleAvailability("07:00", "19:00"), budget: 380 },
});

function includesText(value, requested) {
  return !requested || String(value).toLocaleLowerCase("es").includes(String(requested).trim().toLocaleLowerCase("es"));
}

function filterFallback(records, query, category, predicate = () => true) {
  const normalized = String(query || "").trim().toLocaleLowerCase("es");
  return records.filter((record) => {
    const matchesCategory = !category || category === "Todos" || record.specialty === category;
    const haystack = `${record.name} ${record.specialty} ${record.summary || ""} ${record.details.join(" ")}`.toLocaleLowerCase("es");
    return matchesCategory && (!normalized || haystack.includes(normalized)) && predicate(record);
  }).map((record) => ({ ...record, sampleKey: record.id, isSample: true }));
}

export function castingFallback(parameters) {
  return filterFallback(SAMPLE_CASTING, parameters.q, null, (record) => {
    const metadata = CASTING_FILTERS[record.id];
    const rateKey = { HOURLY: "hourly", HALF_DAY: "halfDay", DAILY: "daily" }[parameters.rateUnit];
    const requestedRate = rateKey ? Number(record.rates?.[rateKey]?.value) : null;
    return (!parameters.genderId || metadata.genderId === parameters.genderId)
      && (!parameters.minAge || metadata.age >= Number(parameters.minAge))
      && (!parameters.cultureId || metadata.cultureId === parameters.cultureId)
      && (!parameters.hairColorId || record.hairColor?.id === parameters.hairColorId)
      && (!parameters.eyeColorId || record.eyeColor?.id === parameters.eyeColorId)
      && (!parameters.artisticProfileId || record.artisticProfiles?.some((profile) => profile.id === parameters.artisticProfileId))
      && (!parameters.rateUnit || (Number.isFinite(requestedRate)
        && (!parameters.maxRate || requestedRate <= Number(parameters.maxRate))))
      && includesText(metadata.availability, parameters.availability);
  });
}

export function locationFallback(parameters) {
  return filterFallback(SAMPLE_LOCATIONS, parameters.q, null, (record) => {
    const metadata = LOCATION_FILTERS[record.id];
    const matchesProvince = !parameters.provinceId || (record.provinceId || metadata?.provinceId) === parameters.provinceId;
    const matchesCity = !parameters.cityId || (record.cityId || metadata?.cityId) === parameters.cityId || (parameters.city && includesText(record.cityName || metadata?.city, parameters.city));
    const key = { WORKDAY: "workday", DAILY: "daily", HALF_DAY: "halfDay" }[parameters.rateUnit];
    const amount = key ? record.rates?.[key]?.value : null;
    return matchesProvince && matchesCity
      && isLocationAvailable(metadata?.availability, parameters.availableDay, parameters.availableFrom, parameters.availableTo)
      && (!parameters.rateUnit || amount != null)
      && (parameters.minBudget == null || (amount != null && amount >= Number(parameters.minBudget)))
      && (parameters.maxBudget == null || (amount != null && amount <= Number(parameters.maxBudget)));
  });
}

export function equipmentFallback(parameters) {
  return filterFallback(SAMPLE_EQUIPMENT, parameters.q, parameters.category);
}

export function isRecoverableCatalogError(error) {
  return error?.code === "NETWORK_ERROR" || error?.status >= 500;
}
