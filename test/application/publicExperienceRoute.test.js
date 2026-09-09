import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPublicExperienceHash,
  buildPublicExperienceUrl,
  parsePublicExperienceRoute,
} from "../../src/application/navigation/publicExperienceRoute.js";
import { createUniquePublicSlug, normalizePublicSlug } from "../../src/domain/catalog/publicSlug.js";

test("interpreta las rutas públicas del monitor y del teléfono", () => {
  assert.deepEqual(parsePublicExperienceRoute("#/cotizaciones"), { kind: "desktop", section: "quotes" });
  assert.deepEqual(parsePublicExperienceRoute("#/casting"), { kind: "desktop", section: "casting" });
  assert.deepEqual(parsePublicExperienceRoute("#/locaciones"), { kind: "desktop", section: "locations" });
  assert.deepEqual(parsePublicExperienceRoute("#/equipos"), { kind: "desktop", section: "equipment" });
  assert.deepEqual(parsePublicExperienceRoute("#/portafolio"), { kind: "portfolio", projectSlug: null });
  assert.deepEqual(parsePublicExperienceRoute("#/portafolio/la-ultima-luz"), {
    kind: "portfolio",
    projectSlug: "la-ultima-luz",
  });
});

test("rechaza rutas y slugs que no forman parte de la navegación pública", () => {
  assert.equal(parsePublicExperienceRoute("#/administracion"), null);
  assert.equal(parsePublicExperienceRoute("#/portafolio/../../privado"), null);
  assert.equal(parsePublicExperienceRoute("#/portafolio/%E0%A4%A"), null);
});

test("construye enlaces conservando el subdirectorio de GitHub Pages", () => {
  const route = { kind: "portfolio", projectSlug: "movimiento" };
  assert.equal(buildPublicExperienceHash(route), "#/portafolio/movimiento");
  assert.equal(buildPublicExperienceUrl(route, {
    origin: "https://example.github.io",
    pathname: "/chri5tyan/",
    search: "",
  }), "https://example.github.io/chri5tyan/#/portafolio/movimiento");
});

test("normaliza slugs estables y resuelve títulos duplicados", () => {
  assert.equal(normalizePublicSlug("  La última luz  "), "la-ultima-luz");
  assert.equal(createUniquePublicSlug("Movimiento", ["movimiento", "movimiento-2"]), "movimiento-3");
});
