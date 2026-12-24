import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { createStaticCatalog } from "../../src/infrastructure/preview/staticCatalog.js";

const folder = new URL("../../src/infrastructure/preview/", import.meta.url);
const data = JSON.parse(await readFile(new URL("examples.json", folder), "utf8"));
const catalog = createStaticCatalog(data);

test("los ejemplos publicados tienen todos sus archivos y ninguno sobra", async () => {
  const used = new Set(JSON.stringify(data).match(/[\w-]+\.(?:webp|mp4)/g));
  assert.deepEqual([...used].sort(), (await readdir(new URL("media/", folder))).sort());
});

test("las fichas inventadas se identifican como ejemplo", () => {
  for (const item of [...data.locations, ...data.equipment]) assert.match(item.name, /\(ejemplo\)$/);
  for (const item of data.casting) assert.match(item.artisticName || item.fullName, /\(ejemplo\)$/);
});

test("pagina y filtra como la API", async () => {
  const first = await catalog.listPortfolio({ page: 0, size: 4 });
  assert.equal(first.content.length, 4);
  assert.equal(first.last, false);
  assert.equal((await catalog.listPortfolio({ page: 2, size: 4 })).last, true);
  assert.equal((await catalog.listCasting({ q: "lucia" })).totalElements, 1);
  assert.equal((await catalog.listCasting({ minAge: "99" })).totalElements, 0);
  assert.equal((await catalog.listCasting({ minAge: "99" })).last, true);
  await assert.rejects(catalog.getPortfolioBySlug("no-existe"), { status: 404 });
});
