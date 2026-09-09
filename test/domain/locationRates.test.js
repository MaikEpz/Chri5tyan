import test from "node:test";
import assert from "node:assert/strict";
import { validateLocationRates, numericLocationRates, locationRateErrorFields, locationRatesSummary } from "../../src/domain/catalog/locationRates.js";
import { createLocationQuoteSelection, getLocationQuoteRates } from "../../src/application/production/quoteResourceSelections.js";
import { createProductionQuote, setQuoteLocationSelection, calculateProductionQuote } from "../../src/domain/production/productionQuote.js";
import { configureProductionCatalog } from "../../src/domain/production/productionTypes.js";
import { DEMO_QUOTE_CONFIGURATION } from "../../src/infrastructure/demo/DemoGateway.js";

configureProductionCatalog(DEMO_QUOTE_CONFIGURATION);

test("locaciones: al menos una tarifa, hasta tres y valores monetarios positivos", () => {
  for (const rates of [null, {}, { workday: null, daily: null, halfDay: null }]) assert.ok(validateLocationRates(rates).rates);
  for (const key of ["workday", "daily", "halfDay"]) {
    for (const value of [null, "", "0", "-1", "0.001", "10000000000", Infinity, "1e2", "texto"]) {
      assert.ok(validateLocationRates({ [key]: { value } })[`${key}Rate`]);
    }
    assert.deepEqual(validateLocationRates({ [key]: { value: "0.01" } }), {});
  }
  assert.deepEqual(validateLocationRates({ workday: { value: 1 }, daily: { value: 2 }, halfDay: { value: "9999999999.99" } }), {});
  assert.deepEqual(numericLocationRates({ daily: { value: "25.50", negotiable: true } }), { workday: null, daily: { value: 25.5, negotiable: true }, halfDay: null });
});

test("identifica errores anidados de creación, edición y administración", () => {
  assert.deepEqual(locationRateErrorFields({ "data.rates.daily.value": "Importe inválido", "rates.selectionValid": "Elige una", "halfDay.value": "Obligatorio" }), { dailyRate: "Importe inválido", rates: "Elige una", halfDayRate: "Obligatorio" });
});

test("cotiza un uso por modalidad fija sin transformar horas ni usar tarifas históricas", () => {
  const record = { id: "space", name: "Casa", hourlyBudget: 99, rates: { workday: { value: 60 }, daily: { value: 90.25 }, halfDay: { value: 40, negotiable: true } } };
  assert.equal(getLocationQuoteRates(record).length, 3);
  for (const rate of getLocationQuoteRates(record)) {
    const quote = setQuoteLocationSelection({ ...createProductionQuote("reel"), hours: 12 }, createLocationQuoteSelection(record, rate));
    const result = calculateProductionQuote(quote).selectedResources.location;
    assert.equal(result.quantity, 1);
    assert.equal(result.total, rate.value);
    assert.equal(result.rateUnit, rate.unit);
  }
  assert.throws(() => createLocationQuoteSelection(record, { unit: "HOURLY" }));
  assert.match(locationRatesSummary(record), /Referencial/);
  assert.doesNotMatch(locationRatesSummary(record), /hora/);
  assert.match(locationRatesSummary({ hourlyBudget: 99 }), /histórica/);
});
