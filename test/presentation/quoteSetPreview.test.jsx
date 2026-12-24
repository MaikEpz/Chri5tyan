import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuoteSetPreview } from "../../src/presentation/features/quotes/QuoteSetPreview.jsx";
import { setQuoteSetLoader } from "../../src/presentation/features/quotes/quoteSetPort.js";
import { getLightScheme } from "../../src/presentation/features/quotes/quoteScene.js";
import { pickReference, pickShowcases } from "../../src/presentation/features/quotes/useQuoteShowcase.js";
import {
  PHOTO_PACKAGES,
  QUOTE_EXTRA,
  QUOTE_RATE_UNIT,
  calculateProductionQuote,
  changeQuoteOption,
  changeQuoteQuantity,
  createProductionQuote,
  setQuoteCastingSelections,
  setQuoteLocationSelection,
  toggleQuoteExtra,
} from "../../src/domain/production/productionQuote.js";
import { PRODUCTION_TYPE, configureProductionCatalog, getProductionType } from "../../src/domain/production/productionTypes.js";
import { DEMO_QUOTE_CONFIGURATION } from "../fixtures/quoteConfiguration.js";

configureProductionCatalog(DEMO_QUOTE_CONFIGURATION);
const formats = [PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT];
const people = (count) => Array.from({ length: count }, (_, index) => ({
  id: `p-${index}`, name: `Persona ${index}`, rate: { unit: QUOTE_RATE_UNIT.DAILY, value: 100 },
}));
const view = (quote, props) => (
  <QuoteSetPreview quote={quote} production={getProductionType(quote.type)} total={calculateProductionQuote(quote).total} {...props} />
);

let stage;
beforeEach(() => {
  localStorage.setItem("chris-motion", "reduced");
  stage = { update: vi.fn(), setMotion: vi.fn(), dispose: vi.fn() };
  setQuoteSetLoader(async () => ({ createQuoteSet: () => stage }));
});
afterEach(() => {
  cleanup();
  setQuoteSetLoader(null);
  localStorage.clear();
});
const count = (kind) => stage.update.mock.lastCall[0].filter((layer) => layer.kind === kind).length;

describe("set interactivo de la cotización", () => {
  it.each(formats)("pone y quita luces, cámaras, actores y extras en %s", async (type) => {
    const base = createProductionQuote(type);
    const { rerender, unmount } = render(view(base));
    await waitFor(() => expect(stage.update).toHaveBeenCalled());
    let quote = changeQuoteQuantity(changeQuoteQuantity(base, "lights", 6), "cameras", 4);
    quote = setQuoteCastingSelections(quote, people(3));
    for (const extra of Object.values(QUOTE_EXTRA)) quote = toggleQuoteExtra(quote, extra);
    rerender(view(quote));
    expect(["light", "camera", "casting", "smoke", "drone", "teleprompter"].map(count)).toEqual([6, 4, 3, 1, 1, 1]);
    rerender(view(base));
    expect(["light", "camera", "casting", "smoke"].map(count)).toEqual([base.lights, base.cameras, 0, 0]);
    unmount();
    expect(stage.dispose).toHaveBeenCalledOnce();
  });

  it("nombra el esquema de iluminación según las luces", () => {
    expect(getLightScheme(3)).toEqual({ title: "Esquema de 3 luces", roles: "Principal, relleno y contraluz" });
    render(view(changeQuoteQuantity(createProductionQuote(PRODUCTION_TYPE.REEL), "lights", 3)));
    expect(screen.getByText("Esquema de 3 luces")).toBeTruthy();
  });

  it.each(formats)("muestra total, diferencia, entregas, fotos y locación en %s", (type) => {
    const base = createProductionQuote(type);
    const { container, rerender } = render(view(base));
    const caption = container.querySelector("figcaption");
    expect(caption.getAttribute("aria-live")).toBe("polite");
    expect(screen.getByText("Fotos · Sin incluir")).toBeTruthy();
    let larger = changeQuoteOption(changeQuoteQuantity(base, "videos", 3), "photos", PHOTO_PACKAGES[1]);
    larger = setQuoteLocationSelection(larger, { id: "x", name: "Estudio Central", rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 45 } });
    larger = setQuoteCastingSelections(larger, people(6));
    const total = calculateProductionQuote(larger).total;
    const difference = total - calculateProductionQuote(base).total;
    rerender(view(larger));
    expect(caption.querySelector("strong").textContent).toBe(`$${total.toLocaleString("en-US")}`);
    expect(caption.querySelector("em").textContent).toBe(`+$${difference.toLocaleString("en-US")}`);
    for (const text of ["Entrega · 3 videos", `Fotos · ${PHOTO_PACKAGES[1]}`, "Casting · 6 personas", "Locación · Estudio Central", "+2 talentos"]) {
      expect(screen.getByText(text)).toBeTruthy();
    }
  });

  it("muestra la imagen fija si el set no puede cargarse", async () => {
    setQuoteSetLoader(() => Promise.reject(new Error("sin WebGL")));
    const { container } = render(view(createProductionQuote(PRODUCTION_TYPE.REEL)));
    await waitFor(() => expect(container.querySelector("img.quote-set-canvas")).toBeTruthy());
  });

  it("cambia el ejemplo según el presupuesto y respeta la orientación", () => {
    const entry = (title, portrait, category) => ({ title, portrait, category, video: `${title}.mp4`, poster: null, images: [] });
    const entries = [entry("boda", true, "Documental"), entry("cine", false, "Cine"), entry("tienda", true, "Comercial"), entry("spot", false, "Comercial")];
    const reels = pickShowcases(entries, PRODUCTION_TYPE.REEL);
    expect(reels.map((item) => item.title)).toEqual(["tienda", "boda"]);
    expect(pickShowcases(entries, PRODUCTION_TYPE.CINEMA)[0].title).toBe("cine");
    expect(pickReference(reels, 80, 80).title).toBe("tienda");
    expect(pickReference(reels, 200, 80).title).toBe("boda");
    expect(pickReference(reels, 900, 80).title).toBe("boda");
    expect(pickReference([], 80, 80)).toBeNull();
    render(view(createProductionQuote(PRODUCTION_TYPE.REEL), { showcase: reels }));
    expect(screen.getByText("Ejemplo: tienda")).toBeTruthy();
  });
});
