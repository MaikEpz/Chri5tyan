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

test("suaviza los saltos del gestor de recursos y sigue avanzando durante la espera", () => {
  assert.equal(resolveGlobalLoadProgress(8, { active: true, assetProgress: 100, experienceReady: false, sceneReady: false }), 10);
  assert.equal(resolveGlobalLoadProgress(10, { active: true, assetProgress: 0, experienceReady: false, sceneReady: false, elapsedMs: 3600 }), 12);
  assert.equal(resolveGlobalLoadProgress(75, { active: false, assetProgress: 0, experienceReady: false, sceneReady: true, contentElapsedMs: 1600 }), 77);
});

test("nunca retrocede ni llega al cien antes de completar la carga", () => {
  assert.equal(resolveGlobalLoadProgress(68, { active: true, assetProgress: 12, experienceReady: false, sceneReady: false }), 68);
  assert.equal(resolveGlobalLoadProgress(96, { active: true, assetProgress: 100, experienceReady: false, sceneReady: true, contentElapsedMs: 30000 }), 96);
  assert.equal(resolveGlobalLoadProgress(96, { active: false, assetProgress: 0, experienceReady: true, sceneReady: true }), 100);
});
