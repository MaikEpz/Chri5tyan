import test from "node:test";
import assert from "node:assert/strict";
import { CITIES, PROVINCES, getCitiesByProvince } from "../../src/domain/catalog/locationCatalogs.js";

test("expone los 15 cantones de Azuay en el orden del catálogo", () => {
  assert.deepEqual(getCitiesByProvince("azuay").map((city) => city.name), [
    "Camilo Ponce Enríquez", "Chordeleg", "Cuenca", "El Pan", "Girón",
    "Guachapala", "Gualaceo", "Nabón", "Oña", "Paute", "Pucará",
    "San Fernando", "Santa Isabel", "Sevilla de Oro", "Sígsig",
  ]);
});

test("expone las 24 provincias y los 222 cantones vigentes del Ecuador", () => {
  const expectedCounts = {
    azuay: 15,
    bolivar: 7,
    canar: 7,
    carchi: 6,
    chimborazo: 10,
    cotopaxi: 7,
    "el-oro": 14,
    esmeraldas: 7,
    galapagos: 3,
    guayas: 25,
    imbabura: 6,
    loja: 16,
    "los-rios": 13,
    manabi: 22,
    "morona-santiago": 13,
    napo: 5,
    orellana: 4,
    pastaza: 4,
    pichincha: 8,
    "santa-elena": 3,
    "santo-domingo-de-los-tsachilas": 2,
    sucumbios: 7,
    tungurahua: 9,
    "zamora-chinchipe": 9,
  };
  for (const [provinceId, count] of Object.entries(expectedCounts)) {
    assert.equal(getCitiesByProvince(provinceId).length, count, provinceId);
  }
  assert.equal(PROVINCES.length, 24);
  assert.equal(CITIES.length, 222);
  assert.equal(new Set(CITIES.map((city) => city.id)).size, CITIES.length);
  assert.equal(CITIES.some((city) => city.name === "Montañita"), false);
  assert.equal(getCitiesByProvince("pichincha").find((city) => city.id === "quito")?.name, "Quito");
  assert.equal(getCitiesByProvince("morona-santiago").some((city) => city.name === "Sevilla Don Bosco"), true);
});
