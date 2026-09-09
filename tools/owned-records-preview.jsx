// Development-only visual fixture. No authentication or API calls are performed.
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { LocationsView } from "../src/presentation/features/locations/LocationsView.jsx";
import { AdminModerationView } from "../src/presentation/features/admin/AdminModerationView.jsx";
import { CastingView } from "../src/presentation/features/casting/CastingView.jsx";
import { CatalogService } from "../src/application/catalog/CatalogService.js";
import { DemoGateway } from "../src/infrastructure/demo/DemoGateway.js";
import { CompressorJsImageProcessor } from "../src/infrastructure/browser/CompressorJsImageProcessor.js";
import "../src/presentation/tailwind.css";
import "../src/presentation/styles.css";
import "@fontsource/poppins/400.css";
import "@fontsource/poppins/600.css";
import loft from "../src/assets/examples/locations/loft-urdesa.jpg";
import house from "../src/assets/examples/locations/casa-rio.jpg";
import actor from "../src/assets/examples/casting/ana-torres.jpg";
import actorTwo from "../src/assets/examples/casting/diego-morales.jpg";

class PreviewGateway extends DemoGateway {
  listMyLocations(parameters) { return this.listLocationsAdmin(parameters); }
  listMyCasting(parameters) { return this.listCastingAdmin(parameters); }
}
const gateway = new PreviewGateway();
gateway.locations.forEach((record, index) => {
  record.rates = { workday: { value: 120.50, negotiable: true }, daily: { value: 180, negotiable: false }, halfDay: { value: 80, negotiable: false } };
  record.images = [{ id: `image-${index}`, url: index ? house : loft }];
  record.category = gateway.managedCatalogs.locationCategories[index ? 0 : 1];
});
gateway.locations[1].status = "REJECTED";
gateway.locations[1].rejectionReason = "Añade una dirección más precisa para poder revisar este espacio.";
gateway.casting.forEach((record, index) => {
  record.artisticName = record.fullName;
  record.headshot = { id: `headshot-${index}`, url: index ? actorTwo : actor };
});
const service = new CatalogService({ catalogGateway: gateway, imageProcessor: new CompressorJsImageProcessor() });
function Preview() {
  const [role, setRole] = useState("ADMIN");
  const [section, setSection] = useState("locations");
  const user = { id: `preview-${role}`, role, givenNames: "Cuenta", familyNames: "Prueba", email: "preview@example.com" };
  return <main className="mx-auto max-w-7xl p-5 sm:p-10">
    <aside className="mb-8 flex flex-wrap items-center gap-4 rounded-xl border border-white/15 p-4 text-sm text-white/65">
      <strong>Vista de pruebas con datos simulados. No escribe en el servidor.</strong>
      <label>Rol <select aria-label="Rol de prueba" value={role} onChange={(event) => setRole(event.target.value)}><option value="ADMIN">Administrador</option><option value="CLIENT">Usuario normal</option></select></label>
      <label>Sección <select aria-label="Sección de prueba" value={section} onChange={(event) => setSection(event.target.value)}><option value="locations">Locaciones</option><option value="casting">Casting</option><option value="admin">Administración de tarifas</option></select></label>
    </aside>
    {section === "admin" ? <AdminModerationView catalogService={service} initialResource="location" /> : section === "locations" ? <LocationsView catalogService={service} user={user} runProtected={(fn) => fn()} /> : <CastingView catalogService={service} user={user} runProtected={(fn) => fn()} />}
  </main>;
}
createRoot(document.getElementById("root")).render(<Preview />);
