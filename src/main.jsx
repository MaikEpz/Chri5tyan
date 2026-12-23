import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-800.css";
import { ModelViewerUseCase } from "./application/ModelViewerUseCase.js";
import { AuthSessionService } from "./application/auth/AuthSessionService.js";
import { consumeAuthRoute } from "./application/auth/verificationRoute.js";
import { CatalogService } from "./application/catalog/CatalogService.js";
import { ExportProductionQuoteUseCase } from "./application/production/ExportProductionQuoteUseCase.js";
import { ModelAsset } from "./domain/ModelAsset.js";
import { BrowserSessionStore } from "./infrastructure/browser/BrowserSessionStore.js";
import { CompressorJsImageProcessor } from "./infrastructure/browser/CompressorJsImageProcessor.js";
import { ApiClient } from "./infrastructure/http/ApiClient.js";
import { ChrisApiGateway } from "./infrastructure/http/ChrisApiGateway.js";
import { JsPdfQuoteExporter } from "./infrastructure/pdf/JsPdfQuoteExporter.js";
import { SKETCH_MODE } from "./infrastructure/react-three/sketchMode.js";
import { App } from "./presentation/App.jsx";
import { lazyNamed } from "./presentation/lazyNamed.js";
import chrisLogoSvg from "./assets/branding/chris-logo.svg?raw";
import "./presentation/tailwind.css";
import "./presentation/styles.css";

const ReactThreeViewport = lazyNamed(
  () => import("./infrastructure/react-three/ReactThreeViewport.jsx"),
  "ReactThreeViewport",
);

const chrisModel = new ModelAsset({
  name: "Chri5tyan",
  source: SKETCH_MODE
    ? new URL("../Boceto.glb", import.meta.url).href
    : new URL("../Chris.glb", import.meta.url).href,
});

const modelViewerUseCase = new ModelViewerUseCase({ modelAsset: chrisModel });
const quoteWhatsappNumber = String(import.meta.env.VITE_QUOTE_WHATSAPP_NUMBER || "").trim() || "593967014787";
const exportProductionQuoteUseCase = new ExportProductionQuoteUseCase({
  quotePdfExporter: new JsPdfQuoteExporter({ logoSvg: chrisLogoSvg }),
});
const sessionStore = new BrowserSessionStore();
const apiBaseUrl = String(import.meta.env.VITE_API_BASE_URL || "").trim();
const apiClient = new ApiClient({
  baseUrl: apiBaseUrl,
  tokenProvider: () => sessionStore.getToken(),
  onUnauthorized: () => sessionStore.clear(),
});
const apiGateway = new ChrisApiGateway({ apiClient });
const authSessionService = new AuthSessionService({
  authGateway: apiGateway,
  sessionStore,
});
const catalogService = new CatalogService({
  catalogGateway: apiGateway,
  imageProcessor: new CompressorJsImageProcessor(),
});
const initialAuthRoute = consumeAuthRoute(window);

createRoot(document.querySelector("#app")).render(
  <StrictMode>
    <App
      initialAuthRoute={initialAuthRoute}
      authSessionService={authSessionService}
      catalogService={catalogService}
      exportProductionQuoteUseCase={exportProductionQuoteUseCase}
      quoteWhatsappNumber={quoteWhatsappNumber}
      modelViewerUseCase={modelViewerUseCase}
      ViewportComponent={ReactThreeViewport}
    />
  </StrictMode>,
);
