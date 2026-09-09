import assert from "node:assert/strict";
import test from "node:test";
import { CompressorJsImageProcessor } from "../../src/infrastructure/browser/CompressorJsImageProcessor.js";
import { inspectImageHeader } from "../../src/infrastructure/browser/imageFileHeader.js";

// Header fixtures intentionally test preflight; actual browser decoding is checked separately.
function jpeg(width = 1200, height = 800, size = 100) {
  const data = new Uint8Array(size);
  data.set([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, height >> 8, height & 255, width >> 8, width & 255, 1, 1, 0x11, 0]);
  return new File([data], "photo.jpg", { type: "image/jpeg" });
}
function chunk(type, body) {
  const data = new Uint8Array(body.length + 12);
  new DataView(data.buffer).setUint32(0, body.length);
  data.set(new TextEncoder().encode(type), 4);
  data.set(body, 8);
  return data;
}
function png(animated = false) {
  const ihdr = new Uint8Array(13);
  const view = new DataView(ihdr.buffer);
  view.setUint32(0, 100);
  view.setUint32(4, 100);
  return new File([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), ...(animated ? [chunk("acTL", new Uint8Array(8))] : []), chunk("IDAT", new Uint8Array(1)), chunk("IEND", new Uint8Array())], "alpha.png", { type: "image/png" });
}
function webp(kind, animated = false) {
  const body = new Uint8Array(kind === "VP8L" ? 6 : 10);
  if (kind === "VP8L") { body[0] = 0x2f; new DataView(body.buffer).setUint32(1, 99 | (79 << 14), true); }
  if (kind === "VP8 ") { body.set([0x9d, 1, 0x2a], 3); new DataView(body.buffer).setUint16(6, 100, true); new DataView(body.buffer).setUint16(8, 80, true); }
  if (kind === "VP8X") { body[0] = animated ? 2 : 0; body[4] = 99; body[7] = 79; }
  const result = new Uint8Array(20 + body.length);
  result.set(new TextEncoder().encode("RIFF"));
  const view = new DataView(result.buffer);
  view.setUint32(4, result.length - 8, true);
  result.set(new TextEncoder().encode("WEBP"), 8);
  result.set(new TextEncoder().encode(kind), 12);
  view.setUint32(16, body.length, true);
  result.set(body, 20);
  return result.buffer;
}

test("lee JPEG, PNG, WebP con y sin pérdidas y rechaza MIME falsificado", async () => {
  assert.deepEqual(inspectImageHeader(await jpeg().arrayBuffer(), "image/jpeg"), { type: "image/jpeg", width: 1200, height: 800 });
  assert.equal(inspectImageHeader(await png().arrayBuffer(), "image/png").width, 100);
  for (const kind of ["VP8 ", "VP8L"]) assert.deepEqual(inspectImageHeader(webp(kind), "image/webp"), { type: "image/webp", width: 100, height: 80 });
  const bytes = await jpeg().arrayBuffer();
  assert.throws(() => inspectImageHeader(bytes, "image/png"), /no coincide/);
  assert.throws(() => inspectImageHeader(new TextEncoder().encode("<svg onload='evil()'/>").buffer, "image/jpeg"), /contenido/);
});

test("rechaza animaciones, dimensiones enormes y cabeceras truncadas antes de cargar el codec", async () => {
  const processor = new CompressorJsImageProcessor({ loadCompressor() { assert.fail("No cargar el codec"); } });
  await assert.rejects(processor.optimize(png(true)), { code: "ANIMATED_IMAGE" });
  assert.throws(() => inspectImageHeader(webp("VP8X", true), "image/webp"), { code: "ANIMATED_IMAGE" });
  await assert.rejects(processor.optimize(jpeg(8000, 6000)), { code: "IMAGE_DIMENSIONS_TOO_LARGE" });
  const bytes = await jpeg().arrayBuffer();
  for (let length = 0; length < 15; length += 1) assert.throws(() => inspectImageHeader(bytes.slice(0, length), "image/jpeg"));
  await assert.rejects(processor.optimize(new File(["fake"], "x.jpg", { type: "image/jpeg" })), /contenido/);
});

test("aplica el perfil conservador y mantiene el original cuando la copia es mayor", async () => {
  let options;
  let result = jpeg(1200, 800, 50);
  const processor = new CompressorJsImageProcessor({ loadCompressor: async () => class {
    constructor(_file, config) { options = config; queueMicrotask(() => config.success.call(this, result)); }
  } });
  const original = jpeg();
  assert.equal(await processor.optimize(original), result);
  assert.equal(options.quality, 0.85);
  assert.equal(options.maxWidth, 2560);
  assert.equal(options.maxHeight, 2560);
  assert.equal(options.retainExif, false);
  assert.equal(options.convertSize, Infinity);
  assert.deepEqual(options.convertTypes, []);
  result = jpeg(1200, 800, 150);
  assert.equal(await processor.optimize(original), original);
  result = jpeg(1200, 800, 98);
  assert.equal(await processor.optimize(original), original);
});

test("conserva transparencia cuando WebP solo puede exportarse como PNG", async () => {
  const original = new File([webp("VP8L")], "alpha.webp", { type: "image/webp" });
  const processor = new CompressorJsImageProcessor({ loadCompressor: async () => class {
    constructor(_file, config) { queueMicrotask(() => config.success.call(this, png())); }
  } });
  // PNG is larger: retaining the already valid WebP avoids both growth and flattening.
  assert.equal(await processor.optimize(original), original);
});

test("un timeout aborta el trabajo y no bloquea las siguientes imágenes", async () => {
  let attempts = 0;
  let aborted = false;
  const result = jpeg(1200, 800, 50);
  const processor = new CompressorJsImageProcessor({ timeoutMs: 25, loadCompressor: async () => class {
    constructor(_file, options) {
      attempts += 1;
      if (attempts > 1) queueMicrotask(() => options.success.call(this, result));
    }
    abort() { aborted = true; }
  } });
  await assert.rejects(processor.optimize(jpeg()), { code: "IMAGE_PROCESSING_TIMEOUT" });
  assert.equal(aborted, true);
  assert.equal(await processor.optimize(jpeg()), result);
});

test("serializa solicitudes concurrentes y no deja pasar archivos superiores al límite de salida", async () => {
  let active = 0;
  let peak = 0;
  const processor = new CompressorJsImageProcessor({ loadCompressor: async () => class {
    constructor(file, options) {
      peak = Math.max(peak, ++active);
      setTimeout(() => { active -= 1; options.success.call(this, file); }, 5);
    }
  } });
  await Promise.all([processor.optimize(jpeg()), processor.optimize(jpeg()), processor.optimize(jpeg())]);
  assert.equal(peak, 1);
  await assert.rejects(processor.optimize(jpeg(1200, 800, 6 * 1024 * 1024)), /después de optimizarla/);
});
