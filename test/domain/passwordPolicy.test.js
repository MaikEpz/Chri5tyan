import test from "node:test";
import assert from "node:assert/strict";
import { passwordPolicyChecks, validatePassword } from "../../src/domain/auth/passwordPolicy.js";

test("política de contraseñas: acepta todos los requisitos", () => {
  assert.equal(validatePassword("CastingSeguro9!"), "");
  assert.equal(passwordPolicyChecks("CastingSeguro9!").every((check) => check.valid), true);
  for (const symbol of [".", "-", "_"]) {
    assert.equal(validatePassword(`CastingSeguro9${symbol}`), "");
  }
});

test("política de contraseñas: rechaza valores débiles", () => {
  for (const password of [
    "Corta9!", "castingseguro9!", "CASTINGSEGURO9!", "CastingSeguro!",
    "CastingSeguro99", "Casting Seguro9!", "Password123!",
  ]) assert.notEqual(validatePassword(password), "", password);
});
