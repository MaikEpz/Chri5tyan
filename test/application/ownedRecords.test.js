import assert from "node:assert/strict";
import test from "node:test";
import { CatalogService } from "../../src/application/catalog/CatalogService.js";

test("conserva todos los registros privados, sus estados y la paginación", async () => {
  const gateway = {
    listMyLocations: async () => ({ content: [{ id: "one", status: "PENDING", images: [{ url: "/photo" }] }, { id: "two", status: "REJECTED", images: [] }], page: 0, last: false, totalElements: 3 }),
    listMyCasting: async () => ({ content: [{ id: "actor-one" }, { id: "actor-two" }], page: 0, last: true }),
    resolveMediaUrl: (url) => "https://example.com" + url,
  };
  const service = new CatalogService({ catalogGateway: gateway });
  const locations = await service.listMyLocations({ page: 0 });
  assert.deepEqual(locations.records.map((item) => item.id), ["one", "two"]);
  assert.equal(locations.records[0].media[0].url, "https://example.com/photo");
  assert.equal(locations.hasMore, true);
  assert.equal((await service.listMyCastings({ page: 0 })).records.length, 2);
});

test("no usa datos de ejemplo cuando falla la lista privada", async () => {
  const service = new CatalogService({ catalogGateway: { listMyLocations: async () => { throw new Error("No autorizado"); } } });
  await assert.rejects(service.listMyLocations({ page: 0 }), /No autorizado/);
});
