import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import { AuthSessionService } from "./application/auth/AuthSessionService.js";
import { ApiClient } from "./infrastructure/http/ApiClient.js";
import { AuthApiGateway } from "./infrastructure/http/gateways/AuthApiGateway.js";
import { LegalDocumentPage } from "./presentation/features/auth/LegalDocumentPage.jsx";
import "./presentation/tailwind.css";

// Public, read-only composition: no session storage, token or 3D dependencies.
const authSessionService = new AuthSessionService({
  authGateway: new AuthApiGateway({
    apiClient: new ApiClient({ baseUrl: String(import.meta.env.VITE_API_BASE_URL || "").trim() }),
  }),
});

createRoot(document.querySelector("#app")).render(
  <StrictMode>
    <LegalDocumentPage
      authSessionService={authSessionService}
      kind={document.documentElement.dataset.legalDocument}
    />
  </StrictMode>,
);
