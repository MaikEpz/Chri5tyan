import test from "node:test";
import assert from "node:assert/strict";
import { googleMapsUrl, normalizeMapLocation, parseGoogleMapsLink, validateMapLocation } from "../../src/domain/catalog/locationMap.js";

test("normaliza y valida coordenadas del mapa", () => {
  assert.deepEqual(normalizeMapLocation({ latitude: "-2.9001285", longitude: "-79.0058965", placeId: "ChIJCuenca_123" }), {
    latitude: -2.9001285, longitude: -79.0058965, placeId: "ChIJCuenca_123",
  });
  assert.deepEqual(validateMapLocation({ latitude: -2.9, longitude: -79 }), {});
  assert.ok(validateMapLocation({ latitude: 91, longitude: -79 }).mapLocation);
  assert.ok(validateMapLocation({ latitude: -2.9, longitude: -181 }).mapLocation);
});

test("extrae coordenadas de enlaces completos de Google Maps", () => {
  assert.deepEqual(parseGoogleMapsLink("https://www.google.com/maps/place/Cuenca/@-2.9001285,-79.0058965,17z"), {
    latitude: -2.9001285, longitude: -79.0058965, placeId: null,
  });
  assert.deepEqual(parseGoogleMapsLink("https://maps.google.com/?q=-2.9%2C-79"), {
    latitude: -2.9, longitude: -79, placeId: null,
  });
  assert.equal(parseGoogleMapsLink("https://example.com/@-2.9,-79"), null);
});

test("construye un enlace público sin interpolar datos inseguros", () => {
  const url = new URL(googleMapsUrl({ latitude: -2.9, longitude: -79, placeId: "ChIJCuenca_123" }));
  assert.equal(url.origin, "https://www.google.com");
  assert.equal(url.searchParams.get("query"), "-2.9,-79");
  assert.equal(url.searchParams.get("query_place_id"), "ChIJCuenca_123");
});
