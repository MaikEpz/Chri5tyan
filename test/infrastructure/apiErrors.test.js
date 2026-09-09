import assert from "node:assert/strict";
import test from "node:test";
import { ApiClient } from "../../src/infrastructure/http/ApiClient.js";

test("conserva validationErrors del backend, incluidos campos anidados", async () => {
  const details = { age: "Edad no válida", "rates.hourly.value": "Debe ser positivo" };
  const client = new ApiClient({ fetchImplementation: async () => new Response(JSON.stringify({ message: "Datos inválidos", code: "VALIDATION_ERROR", validationErrors: details }), { status: 400 }) });
  await assert.rejects(client.request("/casting"), (error) => {
    assert.deepEqual(error.details, details);
    assert.equal(error.status, 400);
    return true;
  });
});

test("maneja errores sin JSON, fallos de red y respuestas de éxito ilegibles", async () => {
  for (const [status, expected] of [[413, /tamaño/], [401, /sesión/], [503, /temporalmente/]]) {
    const client = new ApiClient({ fetchImplementation: async () => new Response("proxy error", { status }) });
    await assert.rejects(client.request("/casting"), expected);
  }
  await assert.rejects(new ApiClient({ fetchImplementation: async () => { throw new TypeError("fetch failed"); } }).request("/casting"), /conectar/);
  await assert.rejects(new ApiClient({ fetchImplementation: async () => new Response("not-json") }).request("/casting"), /no válida/);
});
