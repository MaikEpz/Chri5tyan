import test from "node:test";
import assert from "node:assert/strict";
import { validateLocationData, locationRequestErrors } from "../../src/presentation/features/locations/locationValidation.js";
import { LOCATION_WEEKDAYS } from "../../src/domain/catalog/locationAvailability.js";

const availability = { timezone: "America/Guayaquil", notes: "Feriados bajo consulta", days: LOCATION_WEEKDAYS.map(({ value }) => ({
  dayOfWeek: value, status: value === "MONDAY" ? "AVAILABLE" : "UNAVAILABLE", allDay: value === "MONDAY", timeSlots: [],
})) };
const data = { name: "Casa", address: "Calle", description: "Casa con jardín", availability, cityId: "city", categoryId: "house", rates: { workday: { value: "20.50", negotiable: false } }, publicationAuthorized: true, mediaAndLocationRightsConfirmed: true };
const options = { categories: [{ id: "house", active: true }, { id: "garden", active: true }], cities: [{ id: "city" }], images: [{ type: "image/jpeg", size: 10 * 1024 * 1024 }] };
test("valida un solo tipo, tarifa y originales grandes antes de optimizar", () => {
  assert.deepEqual(validateLocationData(data, options), {});
  for (const categoryId of ["", "unknown"]) assert.ok(validateLocationData({ ...data, categoryId }, options).categoryId);
  for (const value of ["", "0", "-1", "0.555", "10000000000"]) assert.ok(validateLocationData({ ...data, rates: { workday: { value } } }, options).workdayRate);
  assert.ok(validateLocationData(data, { ...options, images: [] }).images);
  assert.ok(validateLocationData({ ...data, publicationAuthorized: false }, options).publicationAuthorized);
  assert.ok(validateLocationData({ ...data, mediaAndLocationRightsConfirmed: false }, options).mediaAndLocationRightsConfirmed);
});
test("permite conservar la categoría inactiva actual pero no seleccionarla de nuevas", () => {
  const category = { id: "house", active: false };
  assert.ok(validateLocationData(data, { ...options, categories: [category] }).categoryId);
  assert.deepEqual(validateLocationData(data, { ...options, categories: [category], currentCategory: category }), {});
});
test("muestra errores de servidor y del compresor en su campo", () => {
  assert.deepEqual(locationRequestErrors({ details: { "categoryIds[0]": "No válido" } }), { categoryId: "No válido" });
  assert.deepEqual(locationRequestErrors({ code: "IMAGE_PROCESSING_FAILED", message: "No se pudo comprimir" }), { images: "No se pudo comprimir" });
  assert.deepEqual(locationRequestErrors({ details: { "availability.days[0].timeSlots": "Se solapan" } }), { availability: "Se solapan" });
  assert.deepEqual(locationRequestErrors({ details: { "mapLocation.latitude": "Fuera de rango" } }), { mapLocation: "Fuera de rango" });
});
test("valida coordenadas y referencias del mapa", () => {
  const valid = { latitude: -2.9001285, longitude: -79.0058965, placeId: "ChIJCuenca_123" };
  assert.deepEqual(validateLocationData({ ...data, mapLocation: valid }, options), {});
  assert.ok(validateLocationData({ ...data, mapLocation: { ...valid, latitude: 91 } }, options).mapLocation);
  assert.ok(validateLocationData({ ...data, mapLocation: { ...valid, placeId: "id no valido" } }, options).mapLocation);
});
test("rechaza semanas vacías, intervalos invertidos y solapamientos", () => {
  assert.ok(validateLocationData({ ...data, availability: { ...availability, days: availability.days.map((day) => ({ ...day, status: "UNAVAILABLE", allDay: false })) } }, options).availability);
  const invalidDay = { ...availability.days[0], allDay: false, timeSlots: [{ startTime: "10:00", endTime: "12:00" }, { startTime: "11:00", endTime: "13:00" }] };
  assert.match(validateLocationData({ ...data, availability: { ...availability, days: [invalidDay, ...availability.days.slice(1)] } }, options).availability, /solaparse/);
});
