import assert from "node:assert/strict";
import test from "node:test";
import { CatalogService } from "../../src/application/catalog/CatalogService.js";
import { PrepareUploadImagesUseCase } from "../../src/application/media/PrepareUploadImagesUseCase.js";

const photo = (name, size = 100) => new File([new Uint8Array(size)], name, { type: "image/jpeg" });

test("todas las altas y ediciones envían fotos optimizadas y conservan el multipart y los videos", async () => {
  const original = photo("original.jpg");
  const optimized = photo("original.jpg", 50);
  const video = new File(["video"], "reel.mp4", { type: "video/mp4" });
  const calls = [];
  const imagesSeen = [];
  const methods = ["createCasting", "updateCasting", "createLocation", "updateLocation", "createEquipment", "updateEquipment", "createPortfolioItem", "updatePortfolioItem"];
  const service = new CatalogService({
    catalogGateway: Object.fromEntries(methods.map((method) => [method, async (...args) => calls.push([method, ...args])])),
    imageProcessor: { async optimize(file) { imagesSeen.push(file); return optimized; } },
  });
  const data = { title: "Prueba", retainedImageIds: ["saved-1"] };
  const media = Object.freeze({ headshot: original, fullBodyPhoto: original, profilePhoto: original, additionalPhotos: [original], reel: video });
  const expectedMedia = { ...media, headshot: optimized, fullBodyPhoto: optimized, profilePhoto: optimized, additionalPhotos: [optimized] };
  await service.createCasting(data, media);
  await service.updateCasting("casting-1", data, media);
  await service.createLocation(data, [original]);
  await service.updateLocation("location-1", data, [original]);
  await service.createEquipment(data, [original]);
  await service.updateEquipment("equipment-1", data, [original]);
  await service.createPortfolioItem(data, [original, video]);
  await service.updatePortfolioItem("portfolio-1", data, [video, original]);
  assert.deepEqual(calls, [
    ["createCasting", data, expectedMedia], ["updateCasting", "casting-1", data, expectedMedia],
    ["createLocation", data, [optimized]], ["updateLocation", "location-1", data, [optimized]], ["createEquipment", data, [optimized]],
    ["updateEquipment", "equipment-1", data, [optimized]],
    ["createPortfolioItem", data, [optimized, video]],
    ["updatePortfolioItem", "portfolio-1", data, [video, optimized]],
  ]);
  assert.equal(imagesSeen.length, 14);
  assert.ok(imagesSeen.every((file) => file === original));
  assert.equal(media.headshot, original);
});

test("no envía ninguna petición si una de las fotografías falla", async () => {
  let requests = 0;
  const bad = photo("corrupt.jpg");
  const service = new CatalogService({
    catalogGateway: { createEquipment() { requests += 1; } },
    imageProcessor: { async optimize(file) { if (file === bad) throw new Error("corrupta"); return file; } },
  });
  await assert.rejects(service.createEquipment({}, [photo("ok.jpg"), bad]), /corrupta/);
  assert.equal(requests, 0);
});

test("valida todo el lote antes de procesarlo y limita la salida de adaptadores", async () => {
  let processed = 0;
  const useCase = new PrepareUploadImagesUseCase({ imageProcessor: { async optimize(file) { processed += 1; return file; } } });
  await assert.rejects(useCase.execute([photo("ok.jpg"), { type: "image/svg+xml", size: 1 }]));
  await assert.rejects(useCase.execute(Array(6).fill(photo("ok.jpg"))));
  await assert.rejects(useCase.casting({ additionalPhotos: Array(5).fill(photo("ok.jpg")) }));
  assert.equal(processed, 0);
  await assert.rejects(useCase.execute([photo("big.jpg", 6 * 1024 * 1024)]), /después de optimizarla/);
});

test("ediciones sin fotos nuevas no reprocesan archivos guardados", async () => {
  const useCase = new PrepareUploadImagesUseCase({ imageProcessor: { optimize() { assert.fail("No hay fotos nuevas"); } } });
  assert.deepEqual(await useCase.execute([]), []);
  assert.deepEqual(await useCase.casting({ headshot: null, reel: null }), { headshot: null, reel: null, additionalPhotos: [] });
  assert.deepEqual(await useCase.portfolio([]), []);
  await assert.rejects(useCase.portfolio([new File(["x"], "bad.txt", { type: "text/plain" })]), /imágenes o videos/);
});

test("el puerto es obligatorio para subir imágenes: no hay bypass silencioso", async () => {
  const service = new CatalogService({ catalogGateway: { createLocation() { assert.fail("No enviar"); } } });
  await assert.rejects(service.createLocation({}, [photo("test.jpg")]), /implemented by an adapter/);
});
