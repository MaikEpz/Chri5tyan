// Preserve the server's exact text and fingerprint; presentation must not invent
// a legal version or silently accept a partial response.
export function validateLegalDocuments(value) {
  const textFields = ["version", "termsText", "privacyText"];
  if (!value || textFields.some((key) => typeof value[key] !== "string" || !value[key].trim())
    || typeof value.contentHash !== "string" || !/^[a-f0-9]{64}$/.test(value.contentHash)
    || typeof value.reviewRequired !== "boolean") {
    throw new Error("Los documentos legales no están disponibles.");
  }
  return Object.freeze({
    version: value.version,
    contentHash: value.contentHash,
    termsText: value.termsText,
    privacyText: value.privacyText,
    reviewRequired: value.reviewRequired,
  });
}

export function prepareLegalAcceptance(documents, confirmations) {
  if (!documents || confirmations?.termsAccepted !== true || confirmations?.privacyAcknowledged !== true) return null;
  const current = validateLegalDocuments(documents);
  return {
    termsAccepted: true,
    privacyAcknowledged: true,
    version: current.version,
    contentHash: current.contentHash,
  };
}
