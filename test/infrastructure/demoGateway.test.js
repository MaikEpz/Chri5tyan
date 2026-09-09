import assert from "node:assert/strict";
import test from "node:test";
import { DemoGateway } from "../../src/infrastructure/demo/DemoGateway.js";
import { PublicCatalogService } from "../../src/application/catalog/PublicCatalogService.js";

test("desactiva el acceso administrativo temporal cuando no hay backend", async () => {
  const gateway = new DemoGateway();

  await assert.rejects(
    gateway.login({ email: "admin", password: "admin" }),
    (error) => error.status === 503 && error.code === "AUTH_UNAVAILABLE",
  );
  await assert.rejects(
    gateway.me(),
    (error) => error.status === 401 && error.code === "UNAUTHORIZED",
  );
});

test("expone datos de ejemplo y permite moderarlos sin backend", async () => {
  const gateway = new DemoGateway();
  const pending = await gateway.listCastingAdmin({ status: "PENDING", page: 0, size: 20 });

  assert.equal(pending.content.length, 1);
  await gateway.moderateCasting(pending.content[0].id, { status: "APPROVED", reason: null });

  const approved = await gateway.listCastingAdmin({ status: "APPROVED", page: 0, size: 20 });
  assert.equal(approved.content.some((record) => record.id === pending.content[0].id), true);
});

test("las operaciones administrativas de demostración se conservan en memoria", async () => {
  const gateway = new DemoGateway();
  const created = await gateway.createEquipment({
    name: "Grabadora demo",
    category: "Sonido",
    specifications: "32-bit float",
    availability: "Disponible",
    dailyRate: 30,
    active: true,
  });

  assert.equal((await gateway.listEquipmentAdmin({ page: 0, size: 20 })).content.some((item) => item.id === created.id), true);
  await gateway.deleteEquipment(created.id);
  assert.equal((await gateway.listEquipmentAdmin({ page: 0, size: 20 })).content.some((item) => item.id === created.id), false);
});

test("los ejemplos relacionan portafolio, locaciones y casting con filtros bidireccionales", async () => {
  const gateway = new DemoGateway();

  const casaProjects = await gateway.listPortfolio({ locationId: "location-casa-rio", page: 0, size: 20 });
  assert.deepEqual(casaProjects.content.map((project) => project.title), ["Origen", "La última luz"]);
  assert.equal(casaProjects.content.every((project) => project.location.cityName === "Gualaceo"), true);

  const anaProjects = await gateway.listPortfolio({ castingProfileId: "casting-ana-torres", page: 0, size: 20 });
  assert.deepEqual(anaProjects.content.map((project) => project.title), ["Movimiento", "Origen"]);

  const locations = await gateway.listLocations({ page: 0, size: 20 });
  assert.equal(locations.content.every((location) => location.provinceId === "azuay"), true);
  assert.equal(locations.content.every((location) => location.rates?.halfDay?.value > 0), true);
});

test("al crear un proyecto demo resuelve únicamente relaciones aprobadas", async () => {
  const gateway = new DemoGateway();
  const project = await gateway.createPortfolioItem({
    title: "Proyecto enlazado",
    locationId: "location-loft-urdesa",
    castingProfileIds: ["casting-ana-torres", "demo-casting-camila"],
  });

  assert.deepEqual(project.location, { id: "location-loft-urdesa", name: "Loft Centro Histórico", cityName: "Cuenca" });
  assert.deepEqual(project.castingProfiles.map((profile) => profile.id), ["casting-ana-torres"]);
});

test("el servicio público adapta los ejemplos modernos sin perder sus relaciones", async () => {
  const service = new PublicCatalogService({ catalogGateway: new DemoGateway() });

  const projects = await service.listPortfolio({ castingProfileId: "casting-diego-morales", page: 0, size: 20 });
  assert.deepEqual(projects.records.map((project) => project.category), ["Comercial", "Cine"]);
  assert.equal(projects.records[0].location.name, "Casa del Río");

  const locations = await service.listLocations({ provinceId: "azuay", page: 0, size: 20 });
  assert.deepEqual(locations.records.map((location) => location.cityName), ["Cuenca", "Gualaceo"]);
  assert.equal(locations.records[0].weeklyAvailability.days.length, 7);
  assert.equal(locations.records[0].productionFeatures.wifiAvailable, true);
});
