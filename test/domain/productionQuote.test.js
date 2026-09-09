import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateProductionQuote,
  changeQuoteOption,
  changeQuoteQuantity,
  createProductionQuote,
  getMinimumProductionHours,
  getProductionHoursBreakdown,
  hasProductionAssistant,
  QUOTE_RATE_UNIT,
  setQuoteCastingSelections,
  setQuoteLocationSelection,
  toggleQuoteExtra,
} from "../../src/domain/production/productionQuote.js";
import { configureProductionCatalog, PRODUCTION_TYPE, getProductionType } from "../../src/domain/production/productionTypes.js";
import { DEMO_QUOTE_CONFIGURATION } from "../../src/infrastructure/demo/DemoGateway.js";

configureProductionCatalog(DEMO_QUOTE_CONFIGURATION);

test("maquillaje y sonido incluidos no se pueden quitar de Spot y siguen siendo opcionales en Reel", () => {
  for (const field of ["makeup", "professionalSound"]) {
    const spot = createProductionQuote(PRODUCTION_TYPE.SPOT);
    const updated = changeQuoteOption(spot, field, false);
    assert.equal(updated[field], true);
    assert.equal(calculateProductionQuote(updated).total, calculateProductionQuote(spot).total);
    const reel = createProductionQuote(PRODUCTION_TYPE.REEL);
    const enabled = changeQuoteOption(reel, field, true);
    assert.equal(enabled[field], true);
    assert.equal(changeQuoteOption(enabled, field, false)[field], false);
  }
});

for (const type of [PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT]) {
  test(`${type}: quitar videos retira sus horas y devuelve el precio original`, () => {
    const original = createProductionQuote(type);
    const increased = changeQuoteQuantity(original, "videos", 4);
    const restored = changeQuoteQuantity(increased, "videos", 1);
    assert.deepEqual(restored, original);
    assert.deepEqual(calculateProductionQuote(restored), calculateProductionQuote(original));
    assert.equal(original.videos, 1);
    assert.equal(increased.videos, 4);
  });

  test(`${type}: las horas manuales no son absorbidas por los videos adicionales`, () => {
    const production = getProductionType(type);
    let quote = changeQuoteQuantity(createProductionQuote(type), "hours", production.baseHours + 3);
    quote = changeQuoteQuantity(quote, "videos", 3);
    assert.equal(quote.hours, production.baseHours + 3 + 2 * production.hoursPerExtraVideo);
    assert.deepEqual(getProductionHoursBreakdown(quote), {
      baseHours: production.baseHours,
      videoHours: 2 * production.hoursPerExtraVideo,
      manualHours: 3,
    });
    quote = changeQuoteQuantity(quote, "videos", 2);
    assert.equal(quote.hours, production.baseHours + production.hoursPerExtraVideo + 3);
    quote = changeQuoteQuantity(quote, "videos", 1);
    assert.equal(quote.hours, production.baseHours + 3);
  });

  test(`${type}: conserva los ajustes manuales realizados después de añadir videos`, () => {
    let quote = changeQuoteQuantity(createProductionQuote(type), "videos", 3);
    quote = changeQuoteQuantity(quote, "hours", quote.hours + 2);
    quote = changeQuoteQuantity(quote, "hours", quote.hours - 1);
    quote = changeQuoteQuantity(quote, "videos", 2);
    assert.equal(getProductionHoursBreakdown(quote).manualHours, 1);
    quote = changeQuoteQuantity(quote, "hours", 0);
    assert.equal(getProductionHoursBreakdown(quote).manualHours, 0);
    assert.equal(quote.hours, getMinimumProductionHours(quote));
    quote = changeQuoteQuantity(quote, "videos", 1);
    assert.equal(quote.hours, getProductionType(type).baseHours);
  });
}

test("al retirar videos se recalculan casting y locación con las horas restantes", () => {
  let quote = changeQuoteQuantity(createProductionQuote(PRODUCTION_TYPE.REEL), "hours", 3);
  quote = setQuoteCastingSelections(quote, [{
    id: "actor", name: "Actor", rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 20 },
  }]);
  quote = setQuoteLocationSelection(quote, {
    id: "studio", name: "Estudio", rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 45 },
  });
  const initialPrice = calculateProductionQuote(quote);
  quote = changeQuoteQuantity(quote, "videos", 3);
  assert.equal(calculateProductionQuote(quote).selectedResources.total, 5 * 65);
  quote = changeQuoteQuantity(quote, "videos", 1);
  assert.equal(quote.hours, 3);
  assert.deepEqual(calculateProductionQuote(quote), initialPrice);
});

test("un reel nace con los mínimos del negocio", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  assert.equal(quote.cameras, 1);
  assert.equal(quote.lights, 2);
  assert.equal(quote.hours, 2);
  assert.equal(quote.makeup, false);
});

test("un spot nace con sonido profesional y asistente", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.SPOT);
  assert.equal(quote.cameras, 2);
  assert.equal(quote.lights, 3);
  assert.equal(quote.professionalSound, true);
  assert.equal(hasProductionAssistant(quote), true);
});

test("cada entrega adicional eleva el mínimo de horas", () => {
  const reel = changeQuoteQuantity(createProductionQuote(PRODUCTION_TYPE.REEL), "videos", 3);
  const spot = changeQuoteQuantity(createProductionQuote(PRODUCTION_TYPE.SPOT), "videos", 3);
  assert.equal(getMinimumProductionHours(reel), 4);
  assert.equal(reel.hours, 4);
  assert.equal(getMinimumProductionHours(spot), 7);
  assert.equal(spot.hours, 7);
});

test("ninguna cantidad puede bajar de su mínimo", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.SPOT);
  assert.equal(changeQuoteQuantity(quote, "cameras", 0).cameras, 2);
  assert.equal(changeQuoteQuantity(quote, "lights", 1).lights, 3);
  assert.equal(changeQuoteQuantity(quote, "hours", 0).hours, 3);
});

test("los recursos físicos respetan máximos de cámaras y luces", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);

  assert.equal(changeQuoteQuantity(quote, "cameras", 99).cameras, 4);
  assert.equal(changeQuoteQuantity(quote, "lights", 99).lights, 6);
});

test("los extras se agregan y eliminan sin mutar la cotización", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  const withDrone = toggleQuoteExtra(quote, "Drone");
  const withoutDrone = toggleQuoteExtra(withDrone, "Drone");
  assert.deepEqual(quote.extras, []);
  assert.deepEqual(withDrone.extras, ["Drone"]);
  assert.deepEqual(withoutDrone.extras, []);
});

test("las opciones solo aceptan campos y valores conocidos", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);

  assert.equal(changeQuoteOption(quote, "makeup", true).makeup, true);
  assert.equal(changeQuoteOption(quote, "photos", "Hasta 5").photos, "Hasta 5");
  assert.throws(
    () => changeQuoteOption(quote, "makeup", "sí"),
    /debe ser booleana/,
  );
  assert.throws(
    () => changeQuoteOption(quote, "photos", "Paquete inventado"),
    /Paquete de fotografías desconocido/,
  );
  assert.throws(
    () => changeQuoteOption(quote, "type", PRODUCTION_TYPE.SPOT),
    /Opción de cotización desconocida/,
  );
});

test("los paquetes base cuestan 80 y 250 dólares y Spot suma el gaffer", () => {
  const reel = calculateProductionQuote(createProductionQuote(PRODUCTION_TYPE.REEL));
  const spot = calculateProductionQuote(createProductionQuote(PRODUCTION_TYPE.SPOT));

  assert.equal(reel.total, 80);
  assert.equal(reel.basePrice, 80);
  assert.equal(spot.basePrice, 250);
  assert.equal(spot.total, 265);
  assert.deepEqual(reel.additions, []);
  assert.equal(spot.additions.length, 1);
  assert.equal(spot.additions[0].label, "Gaffer / Asistente");
  assert.equal(spot.additions[0].total, 15);
});

test("el gaffer cuesta 15 una sola vez desde tres luces y se retira al bajar a dos", () => {
  for (const type of [PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT]) {
    const base = createProductionQuote(type);
    for (const lights of [3, 4, 6]) {
      const quote = changeQuoteQuantity(base, "lights", lights);
      const lines = calculateProductionQuote(quote).additions.filter((line) => line.label === "Gaffer / Asistente");
      assert.equal(lines.length, 1);
      assert.equal(lines[0].quantity, 1);
      assert.equal(lines[0].total, 15);
    }
  }
  const reel = createProductionQuote(PRODUCTION_TYPE.REEL);
  const threeLights = changeQuoteQuantity(reel, "lights", 3);
  assert.equal(calculateProductionQuote(threeLights).total, 110);
  assert.equal(calculateProductionQuote(changeQuoteQuantity(threeLights, "lights", 2)).total, 80);
});

test("cada recurso adicional aumenta el total del reel", () => {
  let quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  quote = changeQuoteQuantity(quote, "cameras", 2);
  quote = changeQuoteQuantity(quote, "lights", 3);
  quote = { ...quote, makeup: true, professionalSound: true, photos: "Hasta 5" };
  quote = toggleQuoteExtra(quote, "Drone");

  const pricing = calculateProductionQuote(quote);

  assert.equal(pricing.total, 335);
  assert.equal(pricing.additionsTotal, 255);
});

test("un video horizontal adicional cobra edición y horas requeridas", () => {
  const quote = changeQuoteQuantity(
    createProductionQuote(PRODUCTION_TYPE.SPOT),
    "videos",
    2,
  );
  const pricing = calculateProductionQuote(quote);

  assert.equal(quote.hours, 5);
  assert.equal(pricing.total, 435);
});

test("suma perfiles y locación directamente desde las selecciones", () => {
  let quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  quote = setQuoteCastingSelections(quote, [
    {
      id: "casting-1",
      name: "Ana Torres",
      rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 20, negotiable: true },
    },
    {
      id: "casting-2",
      name: "Diego Morales",
      rate: { unit: QUOTE_RATE_UNIT.DAILY, value: 160, negotiable: false },
    },
    {
      id: "casting-3",
      name: "María Paz",
      rate: { unit: QUOTE_RATE_UNIT.HALF_DAY, value: 70, negotiable: true },
    },
  ]);
  quote = setQuoteLocationSelection(quote, {
    id: "location-1",
    name: "Loft Urdesa",
    rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 45, negotiable: false },
  });

  const pricing = calculateProductionQuote(quote);

  assert.equal(pricing.total, 440);
  assert.deepEqual(
    pricing.additions.map((item) => [item.label, item.quantity, item.total]),
    [
      ["Ana Torres · Casting por hora", 2, 40],
      ["Diego Morales · Casting por jornada completa", 1, 160],
      ["María Paz · Casting por media jornada", 1, 70],
      ["Loft Urdesa · Locación por hora", 2, 90],
    ],
  );
  assert.deepEqual(
    pricing.selectedResources.casting.map((item) => ({
      id: item.id,
      rateUnit: item.rateUnit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: item.total,
    })),
    [
      { id: "casting-1", rateUnit: QUOTE_RATE_UNIT.HOURLY, quantity: 2, unitPrice: 20, total: 40 },
      { id: "casting-2", rateUnit: QUOTE_RATE_UNIT.DAILY, quantity: 1, unitPrice: 160, total: 160 },
      { id: "casting-3", rateUnit: QUOTE_RATE_UNIT.HALF_DAY, quantity: 1, unitPrice: 70, total: 70 },
    ],
  );
  assert.equal(pricing.selectedResources.location.total, 90);
  assert.equal(pricing.selectedResources.total, 360);
});

test("recalcula las selecciones horarias al cambiar la duración", () => {
  let quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  quote = setQuoteCastingSelections(quote, [{
    id: "casting-1",
    name: "Ana Torres",
    rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 20 },
  }]);
  quote = setQuoteLocationSelection(quote, {
    id: "location-1",
    name: "Loft Urdesa",
    rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 45 },
  });
  quote = changeQuoteQuantity(quote, "hours", 4);

  assert.equal(calculateProductionQuote(quote).total, 390);
});

test("permite una cantidad dinámica de perfiles y evita duplicados", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  const selection = (id) => ({
    id,
    name: `Perfil ${id}`,
    rate: { unit: QUOTE_RATE_UNIT.DAILY, value: 100 },
  });

  assert.equal(
    setQuoteCastingSelections(quote, [1, 2, 3, 4, 5, 6].map(selection)).castingSelections.length,
    6,
  );
  assert.throws(
    () => setQuoteCastingSelections(quote, [selection("1"), selection("1")]),
    /mismo perfil/,
  );
});

test("el dominio conserva solo datos cotizables y exige tarifas positivas", () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  const selected = setQuoteCastingSelections(quote, [{
    id: "casting-1",
    name: "Ana Torres",
    imageUrl: "https://cdn.example.com/ana.jpg",
    rate: { unit: QUOTE_RATE_UNIT.DAILY, value: 120 },
  }]);

  assert.equal("imageUrl" in selected.castingSelections[0], false);
  assert.throws(
    () => setQuoteCastingSelections(quote, [{
      id: "casting-free",
      name: "Sin tarifa",
      rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 0 },
    }]),
    /valor positivo/,
  );
});
