import { useEffect, useState } from "react";
import { validateLegalDocuments } from "../../../application/auth/legalDocuments.js";

export function useLegalDocuments(authSessionService, open = true, attempt = 0) {
  const [documents, setDocuments] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return undefined;
    const controller = new AbortController();
    setDocuments(null);
    setError("");
    Promise.resolve()
      .then(() => authSessionService.getLegalDocuments(controller.signal))
      .then((response) => {
        if (!controller.signal.aborted) setDocuments(validateLegalDocuments(response));
      })
      .catch(() => {
        if (!controller.signal.aborted) setError("No se pudieron cargar los términos y el aviso de privacidad.");
      });
    return () => controller.abort();
  }, [authSessionService, open, attempt]);

  return { documents, error };
}
