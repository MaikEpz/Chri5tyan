import { Suspense, useState } from "react";
import { lazyNamed } from "../../lazyNamed.js";
import { AdminNavigation } from "../../components/admin/AdminNavigation.jsx";
import { LoadingSkeletons } from "../../components/ui/LoadingSkeletons.jsx";
import { AdminOverview } from "./AdminOverview.jsx";

const AdminEquipmentView = lazyNamed(() => import("./AdminEquipmentView.jsx"), "AdminEquipmentView");
const AdminModerationView = lazyNamed(() => import("./AdminModerationView.jsx"), "AdminModerationView");
const AdminPortfolioView = lazyNamed(() => import("./AdminPortfolioView.jsx"), "AdminPortfolioView");
const AdminCatalogsView = lazyNamed(() => import("./AdminCatalogsView.jsx"), "AdminCatalogsView");
const AdminQuoteCatalogView = lazyNamed(() => import("./AdminQuoteCatalogView.jsx"), "AdminQuoteCatalogView");
const AdminPrivacyRequestsView = lazyNamed(() => import("./AdminPrivacyRequestsView.jsx"), "AdminPrivacyRequestsView");

export function AdminView({
  catalogService,
  user = null,
  runProtected = null,
  CastingEditor = null,
  LocationEditor = null,
}) {
  const [section, setSection] = useState("overview");

  return (
    <div className="admin-workspace">
      <AdminNavigation value={section} onChange={setSection} />
      <main className="admin-workspace-content">
        <Suspense fallback={<AdminSectionFallback />}>
          {section === "overview" && <AdminOverview onNavigate={setSection} />}
          {(section === "casting" || section === "location") && (
            <AdminModerationView
              key={section}
              catalogService={catalogService}
              user={user}
              runProtected={runProtected}
              CastingEditor={CastingEditor}
              LocationEditor={LocationEditor}
              initialResource={section}
              hideResourceTabs
            />
          )}
          {section === "equipment" && (
            <AdminEquipmentView catalogService={catalogService} />
          )}
          {section === "portfolio" && (
            <AdminPortfolioView catalogService={catalogService} />
          )}
          {section === "catalogs" && <AdminCatalogsView catalogService={catalogService} />}
          {section === "quotes" && (
            <AdminQuoteCatalogView catalogService={catalogService} />
          )}
          {section === "privacy" && (
            <AdminPrivacyRequestsView catalogService={catalogService} />
          )}
        </Suspense>
      </main>
    </div>
  );
}

function AdminSectionFallback() {
  return (
    <div className="workspace-view">
      <LoadingSkeletons count={3} label="Cargando administración" variant="admin" />
    </div>
  );
}
