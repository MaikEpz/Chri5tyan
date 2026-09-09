import assert from "node:assert/strict";
import test from "node:test";
import { validateImageFile, validateImageDimensions } from "../../src/domain/media/imageUploadPolicy.js";

test("permite originales grandes pero mantiene el límite de 5 MB después de comprimir", () => {
  const file = { type: "image/jpeg", size: 8 * 1024 * 1024 };
  assert.doesNotThrow(() => validateImageFile(file));
  assert.throws(() => validateImageFile(file, { output: true }), /después de optimizarla/);
  assert.throws(() => validateImageFile({ ...file, size: 21 * 1024 * 1024 }), /20 MB/);
});

test("rechaza tipos activos, formatos no admitidos y archivos vacíos", () => {
  for (const type of ["image/svg+xml", "image/heic", "image/gif", "text/html", ""]) {
    assert.throws(() => validateImageFile({ type, size: 100 }), /JPEG, PNG o WebP/);
  }
  for (const size of [0, -1, NaN, Infinity]) {
    assert.throws(() => validateImageFile({ type: "image/jpeg", size }));
  }
});

test("limita dimensiones antes de asignar el bitmap", () => {
  assert.doesNotThrow(() => validateImageDimensions({ width: 6000, height: 4000 }));
  for (const dimensions of [{ width: 8000, height: 6000 }, { width: 9000, height: 100 }, { width: 0, height: 1 }]) {
    assert.throws(() => validateImageDimensions(dimensions));
  }
});
