export const legalDocuments = {
  version: "test-v1",
  contentHash: "a".repeat(64),
  termsText: "Términos de prueba.\n\nCondiciones de uso de Chri5tyan.",
  privacyText: "Aviso de prueba.\n\nDatos de cuenta y perfiles.",
  reviewRequired: true,
};
export const legalAcceptance = {
  termsAccepted: true,
  privacyAcknowledged: true,
  version: legalDocuments.version,
  contentHash: legalDocuments.contentHash,
};
