import test from "node:test";
import assert from "node:assert/strict";
import { validateLocationProduction, normalizeLocationProduction, LOCATION_PRODUCTION_NUMBERS, LOCATION_PRODUCTION_SERVICES, LOCATION_RESTRICTIONS } from "../../src/domain/catalog/locationProduction.js";
import { locationRequestErrors } from "../../src/presentation/features/locations/locationValidation.js";
import { mapLocation } from "../../src/application/catalog/catalogMappers.js";

test("valida límites y decimales de todos los datos numéricos opcionales", () => {
  assert.deepEqual(validateLocationProduction({}), {});
  for (const { key, min, max, step } of LOCATION_PRODUCTION_NUMBERS) {
    for (const value of [min - step, max + step, "no-numérico", Infinity, step === 1 ? 1.5 : 1.555]) {
      assert.ok(validateLocationProduction({ productionFeatures: { [key]: value } })[`productionFeatures.${key}`]);
    }
    for (const value of [min, max, "", null]) assert.deepEqual(validateLocationProduction({ productionFeatures: { [key]: value } }), {});
  }
});

test("mantiene tres estados en servicios y asume permitidas las restricciones no desmarcadas", () => {
  assert.equal(LOCATION_PRODUCTION_SERVICES.length, 4);
  assert.equal(LOCATION_RESTRICTIONS.length, 11);
  for (const { key } of LOCATION_PRODUCTION_SERVICES) {
    for (const value of [true, false, null]) {
      assert.deepEqual(validateLocationProduction({ productionFeatures: { [key]: value } }), {});
      assert.equal(normalizeLocationProduction({ productionFeatures: { [key]: value } }).productionFeatures[key], value);
    }
    assert.ok(validateLocationProduction({ productionFeatures: { [key]: "false" } })[`productionFeatures.${key}`]);
  }
  for (const { key } of LOCATION_RESTRICTIONS) {
    for (const value of [true, false, null]) assert.deepEqual(validateLocationProduction({ restrictions: { [key]: value } }), {});
    assert.equal(normalizeLocationProduction({ restrictions: { [key]: false } }).restrictions[key], false);
    assert.equal(normalizeLocationProduction({ restrictions: { [key]: null } }).restrictions[key], true);
    assert.ok(validateLocationProduction({ restrictions: { [key]: "false" } })[`restrictions.${key}`]);
  }
  assert.equal(normalizeLocationProduction({ productionFeatures: { roomCount: "0", areaSqm: "20.50" } }).productionFeatures.roomCount, 0);
  assert.equal(normalizeLocationProduction({ productionFeatures: { areaSqm: "20.50" } }).productionFeatures.areaSqm, 20.5);
});

test("preserva datos públicos y vincula errores anidados con su campo", () => {
  const record = { id: "location", name: "Casa", productionFeatures: { maxPeople: 20 }, restrictions: { videoAllowed: false }, images: [] };
  const gateway = { resolveMediaUrl: (url) => url };
  for (const sampleKey of [undefined, "location-loft-urdesa"]) {
    const mapped = mapLocation({ ...record, sampleKey }, gateway);
    assert.equal(mapped.kind, "location");
    assert.deepEqual(mapped.productionFeatures, record.productionFeatures);
    assert.deepEqual(mapped.restrictions, record.restrictions);
  }
  assert.deepEqual(locationRequestErrors({ details: { "data.productionFeatures.maxPeople": "Fuera de rango", "restrictions.petsAllowed": "No válido" } }),
    { "productionFeatures.maxPeople": "Fuera de rango", "restrictions.petsAllowed": "No válido" });
});
