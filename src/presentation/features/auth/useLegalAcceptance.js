import { useCallback, useState } from "react";
import { prepareLegalAcceptance } from "../../../application/auth/legalDocuments.js";

export function useLegalAcceptance(documents) {
  const [selection, setSelection] = useState(null);
  const resetAcceptance = useCallback(() => setSelection(null), []);
  const documentKey = documents ? JSON.stringify([documents.version, documents.contentHash]) : null;
  const current = documentKey && selection?.documentKey === documentKey ? selection : null;
  const confirmed = current?.confirmed === true;

  const setConfirmed = (checked) => {
    if (!documentKey) return;
    setSelection((previous) => ({
      ...(previous?.documentKey === documentKey ? previous : {}),
      documentKey,
      confirmed: checked === true,
    }));
  };

  return {
    confirmed,
    // The single visible statement explicitly covers both confirmations. Keep
    // the existing API contract without inferring acceptance from a link click.
    acceptance: prepareLegalAcceptance(documents, { termsAccepted: confirmed, privacyAcknowledged: confirmed }),
    setConfirmed,
    resetAcceptance,
  };
}
