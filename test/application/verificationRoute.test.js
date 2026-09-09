import assert from "node:assert/strict";
import test from "node:test";
import {
  consumeAuthRoute,
  parseAuthRoute,
  consumeVerificationRoute,
  parseVerificationRoute,
} from "../../src/application/auth/verificationRoute.js";

test("la pantalla de verificación ya no transporta secretos en la URL", () => {
  assert.deepEqual(
    parseVerificationRoute("#/verify-email?token=v2.token.signature"),
    { type: "verify-email", token: "" },
  );
  assert.equal(parseVerificationRoute("#/otra-ruta?token=secret"), null);
});

test("lee y consume el token de recuperación sin conservarlo en el historial", () => {
  assert.deepEqual(
    parseAuthRoute("#/reset-password?token=reset.signature"),
    { type: "reset-password", token: "reset.signature" },
  );

  let replacement = "";
  const browserWindow = {
    location: {
      hash: "#/reset-password?token=secret-reset-token",
      pathname: "/app",
      search: "?source=email",
    },
    history: {
      replaceState: (_state, _title, value) => { replacement = value; },
    },
  };

  const route = consumeAuthRoute(browserWindow);

  assert.deepEqual(route, { type: "reset-password", token: "secret-reset-token" });
  assert.equal(replacement, "/app?source=email#/reset-password");
  assert.equal(replacement.includes("secret-reset-token"), false);
});

test("ignora tokens antiguos de verificación y limpia la URL", () => {
  let replacement = "";
  const browserWindow = {
    location: {
      hash: "#/verify-email?token=secret-token",
      pathname: "/",
      search: "",
    },
    history: {
      replaceState: (_state, _title, value) => { replacement = value; },
    },
  };

  const route = consumeVerificationRoute(browserWindow);

  assert.equal(route.token, "");
  assert.equal(replacement, "/#/verify-email");
  assert.equal(replacement.includes("secret-token"), false);
});
