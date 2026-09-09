import assert from "node:assert/strict";
import test from "node:test";
import { prepareLegalAcceptance, validateLegalDocuments } from "../../src/application/auth/legalDocuments.js";

const documents = {
  version: "test-v1", contentHash: "a".repeat(64),
  termsText: "  Términos\n\nTexto exacto.\n", privacyText: "Privacidad\nDatos.",
  reviewRequired: true,
};

test("conserva el texto exacto y el estado de revisión sin acoplarse a datos del responsable", () => {
  const current = validateLegalDocuments({ ...documents, untrustedExtra: "ignored" });
  assert.deepEqual(current, documents);
  assert.equal(Object.isFrozen(current), true);
  assert.equal(validateLegalDocuments({ ...documents, reviewRequired: false }).reviewRequired, false);
});

test("rechaza respuestas parciales o con tipos inválidos, incluido el indicador de borrador", () => {
  const malformed = [null, {}, ...["version", "termsText", "privacyText"].flatMap((field) => [
    { ...documents, [field]: "  " }, { ...documents, [field]: 123 },
  ]), { ...documents, contentHash: "inventado" }, { ...documents, reviewRequired: undefined }, { ...documents, reviewRequired: "false" }];
  for (const value of malformed) assert.throws(() => validateLegalDocuments(value));
});

test("solo construye evidencia con dos confirmaciones booleanas explícitas", () => {
  for (const termsAccepted of [false, null, undefined, "true", 1]) {
    assert.equal(prepareLegalAcceptance(documents, { termsAccepted, privacyAcknowledged: true }), null);
    assert.equal(prepareLegalAcceptance(documents, { termsAccepted: true, privacyAcknowledged: termsAccepted }), null);
  }
  assert.equal(prepareLegalAcceptance(null, { termsAccepted: true, privacyAcknowledged: true }), null);
  assert.deepEqual(prepareLegalAcceptance(documents, { termsAccepted: true, privacyAcknowledged: true }), {
    termsAccepted: true, privacyAcknowledged: true, version: documents.version, contentHash: documents.contentHash,
  });
});
