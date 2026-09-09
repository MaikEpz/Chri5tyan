import assert from "node:assert/strict";
import test from "node:test";
import { normalizeCastingErrors } from "../../src/presentation/features/casting/castingValidation.js";
test("mapea errores anidados a los controles sin ocultar claves desconocidas", () => {
  assert.deepEqual(normalizeCastingErrors({ "rates.halfDay.value": "Positivo", "socialLinks[0].url": "HTTPS", newerField: "Error", irrelevant: null }),
    { halfDayRate: "Positivo", "socialLinks[0].url": "HTTPS", newerField: "Error" });
});
