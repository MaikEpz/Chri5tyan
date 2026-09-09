import assert from "node:assert/strict";
import test from "node:test";
import {
  resolveGlobalLoadProgress,
  resolveInitialLoadComplete,
} from "../../src/infrastructure/react-three/initialLoading.js";

test("mantiene el loader global hasta completar escena y contenidos iniciales", () => {
  assert.equal(resolveInitialLoadComplete(false, { active: true, experienceReady: false }), false);
  assert.equal(resolveInitialLoadComplete(false, { active: false, experienceReady: false }), false);
  assert.equal(resolveInitialLoadComplete(false, { active: true, experienceReady: true }), false);
  assert.equal(resolveInitialLoadComplete(false, { active: false, experienceReady: true }), true);
});

test("una carga tardía no vuelve a abrir el loader global", () => {
  assert.equal(resolveInitialLoadComplete(true, { active: true, experienceReady: true }), true);
});

test("reparte el progreso global en 75 por ciento de escena y 25 de contenido", () => {
  assert.equal(resolveGlobalLoadProgress(0, { active: true, assetProgress: 40, experienceReady: false, sceneReady: false }), 30);
  assert.equal(resolveGlobalLoadProgress(30, { active: true, assetProgress: 100, experienceReady: false, sceneReady: false }), 75);
  assert.equal(resolveGlobalLoadProgress(75, { active: false, assetProgress: 0, experienceReady: false, sceneReady: true }), 75);
  assert.equal(resolveGlobalLoadProgress(96, { active: false, assetProgress: 0, experienceReady: true, sceneReady: true }), 100);
});

test("el progreso global nunca retrocede aunque el gestor de recursos se reinicie", () => {
  assert.equal(resolveGlobalLoadProgress(68, { active: true, assetProgress: 12, experienceReady: false, sceneReady: false }), 68);
  assert.equal(resolveGlobalLoadProgress(82, { active: false, assetProgress: 0, experienceReady: false, sceneReady: true }), 82);
});
