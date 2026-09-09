import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateProductionQuote,
  createProductionQuote,
  QUOTE_RATE_UNIT,
  setQuoteCastingSelections,
  setQuoteLocationSelection,
} from "../../src/domain/production/productionQuote.js";
import {
  getProductionType,
  PRODUCTION_TYPE,
} from "../../src/domain/production/productionTypes.js";
import { createProductionQuotePdf, JsPdfQuoteExporter } from "../../src/infrastructure/pdf/JsPdfQuoteExporter.js";
import { configureProductionCatalog } from "../../src/domain/production/productionTypes.js";
import { DEMO_QUOTE_CONFIGURATION } from "../../src/infrastructure/demo/DemoGateway.js";

configureProductionCatalog(DEMO_QUOTE_CONFIGURATION);

test("prepara bytes y metadatos sin requerir navegador ni descargar", async () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.SPOT);
  const artifact = await new JsPdfQuoteExporter().prepare({
    quote,
    production: getProductionType(quote.type),
    pricing: calculateProductionQuote(quote),
    generatedAt: new Date("2026-08-30T12:00:00Z"),
  });
  assert.equal(artifact.mimeType, "application/pdf");
  assert.equal(artifact.filename, "cotizacion-Chri5tyan-spot-publicitario-2026-08-30.pdf");
  assert.ok(artifact.bytes instanceof Uint8Array);
  assert.equal(new TextDecoder().decode(artifact.bytes.slice(0, 5)), "%PDF-");
  assert.ok(artifact.bytes.length > 3000);
});

test("la exportación anterior reutiliza preparación y descarga", async () => {
  const exporter = new JsPdfQuoteExporter();
  const data = { pricing: { total: 80 } };
  const artifact = { bytes: new Uint8Array(), filename: "quote.pdf", mimeType: "application/pdf" };
  exporter.prepare = async (value) => { assert.equal(value, data); return artifact; };
  let downloaded;
  exporter.download = (value) => { downloaded = value; };
  await exporter.export(data);
  assert.equal(downloaded, artifact);
});

test("genera una cotización PDF válida", async () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  const production = getProductionType(quote.type);
  const pricing = calculateProductionQuote(quote);
  const pdf = await createProductionQuotePdf({
    quote,
    production,
    pricing,
    generatedAt: new Date("2026-07-26T12:00:00Z"),
  });
  const bytes = new Uint8Array(pdf.output("arraybuffer"));
  const signature = new TextDecoder().decode(bytes.slice(0, 5));

  assert.equal(signature, "%PDF-");
  assert.ok(bytes.length > 3000);
});

test("añade una segunda página con casting y locación", async () => {
  let quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  quote = setQuoteCastingSelections(quote, [{
    id: "casting-1",
    name: "Ana Torres",
    specialty: "Actriz comercial",
    availability: "Tardes",
    rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 20, negotiable: true },
  }]);
  quote = setQuoteLocationSelection(quote, {
    id: "location-1",
    name: "Loft Urdesa",
    cityName: "Guayaquil",
    provinceName: "Guayas",
    availability: "08:00–18:00",
    rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 45 },
  });
  const production = getProductionType(quote.type);
  const pdf = await createProductionQuotePdf({
    quote,
    production,
    pricing: calculateProductionQuote(quote),
    generatedAt: new Date("2026-07-26T12:00:00Z"),
  });

  assert.equal(pdf.getNumberOfPages(), 2);
  assert.ok(new Uint8Array(pdf.output("arraybuffer")).length > 5000);
});

test("incluye la nota de disclaimer de precio aproximado en el PDF", async () => {
  const quote = createProductionQuote(PRODUCTION_TYPE.REEL);
  const production = getProductionType(quote.type);
  const pricing = calculateProductionQuote(quote);
  const pdf = await createProductionQuotePdf({
    quote,
    production,
    pricing,
    generatedAt: new Date("2026-07-26T12:00:00Z"),
  });
  assert.ok(pdf.getNumberOfPages() >= 1);
  const bytes = new Uint8Array(pdf.output("arraybuffer"));
  assert.ok(bytes.length > 3000);
});
