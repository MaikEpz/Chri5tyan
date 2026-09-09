import assert from "node:assert/strict";
import test from "node:test";
import { ExportProductionQuoteUseCase } from "../../src/application/production/ExportProductionQuoteUseCase.js";

test("delega la exportación en el puerto PDF configurado", async () => {
  const calls = [];
  const useCase = new ExportProductionQuoteUseCase({
    quotePdfExporter: {
      export: async (quoteData) => {
        calls.push(quoteData);
      },
    },
  });
  const quoteData = { quote: { type: "reel" }, pricing: { total: 80 } };

  await useCase.execute(quoteData);

  assert.deepEqual(calls, [quoteData]);
});

test("requiere un exportador PDF válido", () => {
  assert.throws(
    () => new ExportProductionQuoteUseCase({ quotePdfExporter: null }),
    /quote PDF exporter/i,
  );
});

test("prepara y descarga por separado sin volver a generar el PDF", async () => {
  const data = { pricing: { total: 80 } };
  const artifact = { bytes: new Uint8Array([37, 80, 68, 70]), filename: "quote.pdf", mimeType: "application/pdf" };
  const downloads = [];
  let preparations = 0;
  const useCase = new ExportProductionQuoteUseCase({ quotePdfExporter: {
    export() {},
    async prepare(received) { assert.equal(received, data); preparations += 1; return artifact; },
    download(received) { downloads.push(received); },
  } });
  const prepared = await useCase.prepare(data);
  assert.equal(downloads.length, 0);
  useCase.download(prepared);
  useCase.download(prepared);
  assert.equal(preparations, 1);
  assert.equal(downloads[0], artifact);
  assert.equal(downloads[1], artifact);
});

test("propaga los errores de preparación y descarga", async () => {
  const failure = new Error("PDF unavailable");
  const useCase = new ExportProductionQuoteUseCase({ quotePdfExporter: {
    export() {},
    async prepare() { throw failure; },
    download() { throw failure; },
  } });
  await assert.rejects(useCase.prepare({}), failure);
  assert.throws(() => useCase.download({}), failure);
});
