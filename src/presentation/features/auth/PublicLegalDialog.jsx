import { useState } from "react";
import { LegalDocumentDialog } from "./LegalDocumentDialog.jsx";
import { useLegalDocuments } from "./useLegalDocuments.js";

export function PublicLegalDialog({ authSessionService, kind, onClose }) {
  const [attempt, setAttempt] = useState(0);
  const { documents, error } = useLegalDocuments(authSessionService, true, attempt);
  return (
    <LegalDocumentDialog
      documents={documents}
      error={error}
      kind={kind}
      onClose={onClose}
      onRetry={() => setAttempt((value) => value + 1)}
    />
  );
}
