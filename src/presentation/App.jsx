import { useState } from "react";
import { ViewerPage } from "./components/ViewerPage.jsx";
import { EmailVerificationPage } from "./features/auth/EmailVerificationPage.jsx";
import { ResetPasswordPage } from "./features/auth/ResetPasswordPage.jsx";

export function App({
  initialAuthRoute,
  authSessionService,
  catalogService,
  exportProductionQuoteUseCase,
  quoteWhatsappNumber,
  modelViewerUseCase,
  ViewportComponent,
}) {
  const [authRoute, setAuthRoute] = useState(initialAuthRoute);
  const modelAsset = modelViewerUseCase.getModelAsset();

  if (authRoute?.type === "verify-email") {
    return (
      <EmailVerificationPage
        authSessionService={authSessionService}
        token={authRoute.token}
        onContinue={() => setAuthRoute(null)}
      />
    );
  }

  if (authRoute?.type === "reset-password") {
    return (
      <ResetPasswordPage
        authSessionService={authSessionService}
        token={authRoute.token}
        onContinue={() => setAuthRoute(null)}
      />
    );
  }

  return (
    <ViewerPage
      authSessionService={authSessionService}
      catalogService={catalogService}
      exportProductionQuoteUseCase={exportProductionQuoteUseCase}
      quoteWhatsappNumber={quoteWhatsappNumber}
      modelAsset={modelAsset}
      ViewportComponent={ViewportComponent}
    />
  );
}
