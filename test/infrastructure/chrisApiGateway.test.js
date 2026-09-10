import assert from "node:assert/strict";
import test from "node:test";
import { ChrisApiGateway } from "../../src/infrastructure/http/ChrisApiGateway.js";

test("consulta y administra versiones de cotización con autenticación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const draft = { revision: 3, cinema: {}, productions: [] };
  await gateway.getProductionQuoteConfiguration("public-signal");
  await gateway.getQuoteCatalogAdmin("admin-signal");
  await gateway.createQuoteCatalogDraft();
  await gateway.saveQuoteCatalogDraft("draft-1", draft);
  await gateway.publishQuoteCatalogDraft("draft-1", 4);
  await gateway.discardQuoteCatalogDraft("draft-1", 5);
  assert.deepEqual(calls, [
    ["/api/v1/production-catalog/configuration", { signal: "public-signal" }],
    ["/api/v1/production-catalog/admin", { authenticated: true, signal: "admin-signal" }],
    ["/api/v1/production-catalog/admin/drafts", { method: "POST", authenticated: true }],
    ["/api/v1/production-catalog/admin/drafts/draft-1", { method: "PUT", body: draft, authenticated: true }],
    ["/api/v1/production-catalog/admin/drafts/draft-1/publish?revision=4", { method: "POST", authenticated: true }],
    ["/api/v1/production-catalog/admin/drafts/draft-1?revision=5", { method: "DELETE", authenticated: true }],
  ]);
});

test("consulta documentos públicos y envía la aceptación sin alterarla", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const acceptance = { termsAccepted: true, privacyAcknowledged: true, version: "v1", contentHash: "hash" };
  const account = { email: "ana@example.com", legalAcceptance: acceptance };
  await gateway.getLegalDocuments("signal");
  await gateway.register(account);
  await gateway.login(account);
  await gateway.verifyEmail("ana@example.com", "482731");
  await gateway.logout();
  assert.deepEqual(calls, [
    ["/api/v1/auth/legal-documents", { signal: "signal" }],
    ["/api/v1/auth/register", { method: "POST", body: account }],
    ["/api/v1/auth/login", { method: "POST", body: account }],
    ["/api/v1/auth/verify-email", { method: "POST", body: { email: "ana@example.com", code: "482731" } }],
    ["/api/v1/auth/logout", { method: "POST", authenticated: true }],
  ]);
});

test("registra y administra solicitudes de privacidad con autenticación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const request = { requestType: "ACCESS", details: "Quiero una copia" };
  const manualRequest = { requesterName: "Luis", requesterEmail: "luis@example.com", ...request };
  const update = { status: "COMPLETED", resolution: "Copia entregada" };

  await gateway.listMyPrivacyRequests({ page: 0, size: 20 }, "mine-signal");
  await gateway.createPrivacyRequest(request);
  await gateway.listPrivacyRequestsAdmin({ status: "IN_PROGRESS" }, "admin-signal");
  await gateway.createPrivacyRequestManual(manualRequest);
  await gateway.updatePrivacyRequestStatus("privacy-1", update);

  assert.deepEqual(calls, [
    ["/api/v1/privacy-requests?page=0&size=20", { authenticated: true, signal: "mine-signal" }],
    ["/api/v1/privacy-requests", { method: "POST", body: request, authenticated: true }],
    ["/api/v1/privacy-requests/admin?status=IN_PROGRESS", { authenticated: true, signal: "admin-signal" }],
    ["/api/v1/privacy-requests/admin/manual", { method: "POST", body: manualRequest, authenticated: true }],
    ["/api/v1/privacy-requests/privacy-1/status", { method: "PATCH", body: update, authenticated: true }],
  ]);
});

test("consulta locaciones propias con autenticación y paginación sin enviar otro propietario", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  await gateway.listMyLocations({ page: 1, size: 12, sort: "createdAt,desc" }, "signal");
  assert.deepEqual(calls, [["/api/v1/locations/mine?page=1&size=12&sort=createdAt%2Cdesc", { authenticated: true, signal: "signal" }]]);
});

test("consulta detalles públicos exactos de casting y locación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });

  await gateway.getCasting("casting-1", "casting-signal");
  await gateway.getLocation("location-1", "location-signal");

  assert.deepEqual(calls, [
    ["/api/v1/casting/casting-1", { signal: "casting-signal" }],
    ["/api/v1/locations/location-1", { signal: "location-signal" }],
  ]);
});

test("consulta un proyecto publicado por slug sin autenticación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });

  await gateway.getPortfolioBySlug("la-ultima-luz", "portfolio-signal");

  assert.deepEqual(calls, [[
    "/api/v1/portfolio/by-slug/la-ultima-luz",
    { signal: "portfolio-signal" },
  ]]);
});

test("crea un pedido de equipo mediante un POST autenticado", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const order = { startDate: "2099-05-10", days: 3, fulfillmentMethod: "DELIVERY" };
  await gateway.createEquipmentOrder("equipment-1", order);
  assert.deepEqual(calls, [["/api/v1/equipment/equipment-1/orders", {
    method: "POST", body: order, authenticated: true,
  }]]);
});

test("resuelve enlaces de Google Maps mediante el backend autenticado", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  await gateway.resolveLocationMapLink("https://maps.app.goo.gl/example");
  assert.deepEqual(calls, [["/api/v1/locations/map-link/resolve", {
    method: "POST", body: { url: "https://maps.app.goo.gl/example" }, authenticated: true,
  }]]);
});

test("envía un tipo de locación y fotografías en el multipart de creación y actualización", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const data = {
    name: "Casa",
    categoryId: "house",
    mapLocation: { latitude: -2.9001285, longitude: -79.0058965, placeId: "ChIJCuenca_123" },
    rates: { daily: { value: 99.5, negotiable: true } },
  };
  const photo = new File(["optimized"], "photo.jpg", { type: "image/jpeg" });
  await gateway.createLocation(data, [photo]);
  await gateway.updateLocation("loc-1", data, [photo]);
  for (const [index, method] of ["POST", "PUT"].entries()) {
    const [url, options] = calls[index];
    assert.equal(url, index === 0 ? "/api/v1/locations" : "/api/v1/locations/loc-1");
    assert.equal(options.method, method);
    assert.equal(options.authenticated, true);
    assert.deepEqual(JSON.parse(await options.body.get("data").text()), data);
    assert.equal(options.body.getAll("images")[0].size, photo.size);
  }
});

test("envía las solicitudes de recuperación a los endpoints públicos", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({
    apiClient: { request: async (...parameters) => calls.push(parameters) },
  });

  await gateway.forgotPassword("client@example.com");
  await gateway.resetPassword("reset-token", "new-password");

  assert.deepEqual(calls, [
    ["/api/v1/auth/forgot-password", { method: "POST", body: { email: "client@example.com" } }],
    ["/api/v1/auth/reset-password", { method: "POST", body: { token: "reset-token", newPassword: "new-password" } }],
  ]);
});

test("usa endpoints autenticados para consultar la moderación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({
    apiClient: {
      request: async (...parameters) => calls.push(parameters),
    },
  });

  await gateway.listCastingAdmin({ status: "PENDING", page: 0 }, "signal");
  await gateway.listLocationsAdmin({ q: "centro", page: 1 }, "signal");

  assert.deepEqual(calls, [
    ["/api/v1/casting/admin?status=PENDING&page=0", { authenticated: true, signal: "signal" }],
    ["/api/v1/locations/admin?q=centro&page=1", { authenticated: true, signal: "signal" }],
  ]);
});

test("envía la decisión administrativa con PATCH y autenticación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({
    apiClient: {
      request: async (...parameters) => calls.push(parameters),
    },
  });
  const approval = { status: "APPROVED", reason: null };
  const rejection = { status: "REJECTED", reason: "Falta información" };

  await gateway.moderateCasting("casting-1", approval);
  await gateway.moderateLocation("location-1", rejection);

  assert.deepEqual(calls, [
    ["/api/v1/casting/casting-1/status", {
      method: "PATCH",
      body: approval,
      authenticated: true,
    }],
    ["/api/v1/locations/location-1/status", {
      method: "PATCH",
      body: rejection,
      authenticated: true,
    }],
  ]);
});

test("consulta y actualiza el perfil de casting propio con autenticación", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({
    apiClient: {
      request: async (...parameters) => calls.push(parameters),
    },
  });
  const image = new File(["image"], "actor.jpg", { type: "image/jpeg" });

  await gateway.listMyCasting({ page: 0, size: 1 }, "signal");
  await gateway.updateCasting("casting-1", { artisticName: "Actor" }, {
    headshot: image,
    additionalPhotos: [image],
  });

  assert.deepEqual(calls[0], [
    "/api/v1/casting/mine?page=0&size=1",
    { authenticated: true, signal: "signal" },
  ]);
  assert.equal(calls[1][0], "/api/v1/casting/casting-1");
  assert.equal(calls[1][1].method, "PUT");
  assert.equal(calls[1][1].authenticated, true);
  assert.ok(calls[1][1].body instanceof FormData);
  assert.equal(calls[1][1].body.get("headshot").name, "actor.jpg");
  assert.equal(calls[1][1].body.getAll("additionalPhotos")[0].name, "actor.jpg");
});

test("gestiona equipos y portafolio únicamente mediante llamadas autenticadas", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({
    apiClient: { request: async (...parameters) => calls.push(parameters) },
  });
  const photo = new File(["photo"], "piece.webp", { type: "image/webp" });

  await gateway.listEquipmentAdmin({ active: true, page: 0 }, "signal");
  await gateway.createEquipment({ name: "FX3" }, [photo]);
  await gateway.listPortfolio({ type: "PHOTO", page: 0 }, "signal");
  await gateway.createPortfolioItem({ title: "Campaña" }, [photo]);
  await gateway.deletePortfolioItem("piece-1");

  assert.deepEqual(calls[0], [
    "/api/v1/equipment/admin?active=true&page=0",
    { authenticated: true, signal: "signal" },
  ]);
  assert.equal(calls[1][1].authenticated, true);
  assert.ok(calls[1][1].body instanceof FormData);
  assert.deepEqual(calls[2], [
    "/api/v1/portfolio?type=PHOTO&page=0",
    { signal: "signal" },
  ]);
  assert.equal(calls[3][1].authenticated, true);
  assert.equal(calls[3][1].body.getAll("mediaFiles")[0].name, "piece.webp");
  assert.deepEqual(calls[4], [
    "/api/v1/portfolio/piece-1",
    { method: "DELETE", authenticated: true },
  ]);
});

test("edita tarifas administrativas con PATCH autenticado sin enviar otros campos", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const rates = { workday: null, daily: { value: 80.25, negotiable: false }, halfDay: null };
  await gateway.updateLocationRates("location", rates);
  assert.deepEqual(calls, [["/api/v1/locations/location/rates", { method: "PATCH", body: rates, authenticated: true }]]);
});

test("envía características y restricciones al endpoint administrativo autenticado", async () => {
  const calls = [];
  const gateway = new ChrisApiGateway({ apiClient: { request: async (...args) => calls.push(args) } });
  const details = { productionFeatures: { roomCount: 0, wifiAvailable: false }, restrictions: { petsAllowed: false, foodAllowed: null } };
  await gateway.updateLocationProductionDetails("location", details);
  assert.deepEqual(calls, [["/api/v1/locations/location/production-details", { method: "PATCH", body: details, authenticated: true }]]);
});
