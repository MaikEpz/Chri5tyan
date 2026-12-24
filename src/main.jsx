import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/host-grotesk";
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
import { setQuoteSetLoader } from "./presentation/features/quotes/quoteSetPort.js";
import { applyMotion } from "./presentation/motion.js";
import "./presentation/tailwind.css";
import "./presentation/styles.css";

const ReactThreeViewport = lazyNamed(
  () => import("./infrastructure/react-three/ReactThreeViewport.jsx"),
  "ReactThreeViewport",
);

const chrisModel = new ModelAsset({
  name: "Chri5tyan",
  source: SKETCH_MODE
    ? new URL("../Escritorio.glb", import.meta.url).href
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
// GitHub Pages no tiene servidor: ahi la cotizacion usa una copia de los precios publicados.
if (import.meta.env.VITE_STATIC_PREVIEW === "true" && !apiBaseUrl) {
  catalogService.getProductionQuoteConfiguration = () => (
    import("./infrastructure/preview/quoteConfiguration.json").then((module) => module.default)
  );
  const emptyPage = async () => ({ records: [], page: 0, totalElements: 0, totalPages: 0, hasMore: false });
  catalogService.listCasting = emptyPage;
  catalogService.listLocations = emptyPage;
  catalogService.listEquipment = emptyPage;
  catalogService.getManagedCatalogs = async () => ({ locationCategories: [], equipmentCategories: [] });
  catalogService.getCastingCatalogs = async () => ({ genders: [], skinTones: [], cultures: [], shirtSizes: [], hairColors: [], eyeColors: [], artisticProfiles: [], languages: [], experienceLevels: [] });
}
const initialAuthRoute = consumeAuthRoute(window);

applyMotion();
setQuoteSetLoader(() => import("./infrastructure/three/quote-set/createQuoteSet.js"));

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
