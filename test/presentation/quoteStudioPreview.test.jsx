import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { QuoteStudioPreview } from "../../src/presentation/features/quotes/QuoteStudioPreview.jsx";
import { createProductionQuote, changeQuoteQuantity, changeQuoteOption, calculateProductionQuote, toggleQuoteExtra, QUOTE_EXTRA } from "../../src/domain/production/productionQuote.js";
import { configureProductionCatalog, PRODUCTION_TYPE, getProductionType } from "../../src/domain/production/productionTypes.js";
import { DEMO_QUOTE_CONFIGURATION } from "../../src/infrastructure/demo/DemoGateway.js";
import { PHOTO_PACKAGES, QUOTE_RATE_UNIT, setQuoteLocationSelection, setQuoteCastingSelections } from "../../src/domain/production/productionQuote.js";

configureProductionCatalog(DEMO_QUOTE_CONFIGURATION);

afterEach(cleanup);

describe("información del estudio interactivo", () => {
  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("limita solo los avatares y actualiza el total y los talentos adicionales en %s", (type) => {
    const production = getProductionType(type);
    const base = createProductionQuote(type);
    const { container, rerender } = render(<QuoteStudioPreview quote={base} production={production} total={calculateProductionQuote(base).total} />);
    for (const count of [0, 1, 4, 5, 6, 12, 4, 1, 0]) {
      const quote = setQuoteCastingSelections(base, Array.from({ length: count }, (_, index) => ({
        id: `person-${index}`, name: `Persona ${index + 1}`, rate: { unit: QUOTE_RATE_UNIT.DAILY, value: 100 },
      })));
      const pricing = calculateProductionQuote(quote);
      rerender(<QuoteStudioPreview quote={quote} production={production} total={pricing.total} />);
      expect(container.querySelectorAll(".is-casting:not(.is-exiting)")).toHaveLength(Math.min(count, 4));
      expect(container.querySelectorAll(".is-casting").length).toBeLessThanOrEqual(4);
      expect(screen.getByText(`Casting · ${count} ${count === 1 ? "persona" : "personas"}`)).toBeTruthy();
      const badge = container.querySelector(".quote-studio-casting-overflow");
      if (count > 4) {
        expect(badge.textContent).toBe(`+${count - 4} ${count === 5 ? "talento" : "talentos"}`);
        expect(badge.getAttribute("aria-hidden")).toBe("true");
      } else {
        expect(badge).toBeNull();
      }
      expect(quote.castingSelections).toHaveLength(count);
      expect(pricing.total).toBe(calculateProductionQuote(base).total + count * 100);
    }
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("actualiza fotos y locación en el recuadro compacto de %s", (type) => {
    const production = getProductionType(type);
    let quote = createProductionQuote(type);
    const preview = () => <QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />;
    const { container, rerender } = render(preview());
    const caption = container.querySelector("figcaption");
    expect(caption.textContent).toContain("Sin locación");
    expect(caption.textContent).not.toContain(`${production.name} · ${production.format}`);
    expect(caption.textContent).toContain("Fotos · Sin incluir");
    for (const option of PHOTO_PACKAGES.slice(1)) {
      quote = changeQuoteOption(quote, "photos", option);
      rerender(preview());
      expect(caption.textContent).toContain(`Fotos · ${option}`);
      expect(caption.textContent).toContain("Entrega · 1 video");
    }
    for (const name of ["Estudio Central", "Locación con un nombre muy largo que debe permanecer dentro del recuadro"]) {
      quote = setQuoteLocationSelection(quote, { id: "studio", name, rate: { unit: QUOTE_RATE_UNIT.HOURLY, value: 45 } });
      rerender(preview());
      const location = caption.querySelector(".quote-studio-location");
      expect(location.textContent).toBe(name);
      expect(location.title).toBe(name);
      expect(location.getAttribute("aria-label")).toBe(`Locación: ${name}`);
    }
    quote = setQuoteLocationSelection(changeQuoteOption(quote, "photos", PHOTO_PACKAGES[0]), null);
    rerender(preview());
    expect(caption.textContent).toContain("Sin locación");
    expect(caption.textContent).toContain("Fotos · Sin incluir");
    expect(caption.querySelector("strong").textContent).toBe(`$${calculateProductionQuote(quote).total.toLocaleString("en-US")}`);
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("muestra el dron desplegado en su posición aérea en %s", (type) => {
    const production = getProductionType(type);
    const base = createProductionQuote(type);
    const quote = toggleQuoteExtra(base, QUOTE_EXTRA.DRONE);
    const { container, rerender } = render(<QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />);
    const drone = container.querySelector(".is-drone");
    expect(drone.getAttribute("src")).toContain("drone-flying.webp");
    expect(drone.style.top).toBe(type === PRODUCTION_TYPE.REEL ? "7%" : "8%");
    expect(drone.style.right).toBe(type === PRODUCTION_TYPE.REEL ? "7%" : "9%");
    expect(drone.style.width).toBe(type === PRODUCTION_TYPE.REEL ? "21%" : "19%");
    rerender(<QuoteStudioPreview quote={base} production={production} total={calculateProductionQuote(base).total} />);
    expect(container.querySelector(".is-drone").classList.contains("is-exiting")).toBe(true);
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("sitúa al avatar de maquillaje más cerca del borde derecho que el gaffer en %s", (type) => {
    const production = getProductionType(type);
    const base = changeQuoteQuantity(createProductionQuote(type), "lights", 4);
    const quote = changeQuoteOption(base, "makeup", true);
    const { container, rerender } = render(<QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />);
    const makeup = container.querySelector(".is-makeup");
    const gaffer = container.querySelector(".is-gaffer");
    expect(makeup.getAttribute("src")).toContain("makeup-artist.webp");
    expect(makeup.style.right).toBe("-4%");
    expect(parseFloat(makeup.style.right)).toBeLessThan(parseFloat(gaffer.style.right));
    expect(makeup.style.getPropertyValue("--quote-layer-flip")).toBe("-1");
    expect(makeup.style.width).toBe(type === PRODUCTION_TYPE.REEL ? "20%" : "19%");
    const withoutMakeup = changeQuoteOption(quote, "makeup", false);
    rerender(<QuoteStudioPreview quote={withoutMakeup} production={production} total={calculateProductionQuote(withoutMakeup).total} />);
    expect(container.querySelector(".is-makeup").classList.contains("is-exiting")).toBe(type === PRODUCTION_TYPE.REEL);
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("muestra las cuatro cámaras traseras más bajas y compactas en %s", (type) => {
    const production = getProductionType(type);
    const quote = changeQuoteQuantity(createProductionQuote(type), "cameras", 4);
    const { container } = render(<QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />);
    const cameras = [...container.querySelectorAll(".is-camera")];
    expect(cameras).toHaveLength(4);
    expect(cameras.map((camera) => camera.style.bottom)).toEqual(["-23%", "-23%", "-27%", "-27%"]);
    expect(cameras.map((camera) => camera.style.width)).toEqual(["24.3%", "23.4%", "22.5%", "21.6%"]);
    expect(cameras[2].style.left).toBe("21%");
    expect(cameras[3].style.right).toBe("21%");
    expect(cameras.map((camera) => camera.style.getPropertyValue("--quote-layer-flip"))).toEqual(["1", "-1", "1", "-1"]);
    cameras.forEach((camera) => expect(camera.getAttribute("src")).toContain("cinema-camera-monitor.webp"));
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("centra el nuevo teleprompter entre las cámaras interiores en %s", (type) => {
    const production = getProductionType(type);
    const base = changeQuoteQuantity(createProductionQuote(type), "cameras", 4);
    const quote = toggleQuoteExtra(base, QUOTE_EXTRA.TELEPROMPTER);
    const { container, rerender } = render(<QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />);
    const prompter = container.querySelector(".is-teleprompter");
    expect(prompter.getAttribute("src")).toContain("teleprompter-script.webp");
    expect(parseFloat(prompter.style.left) + parseFloat(prompter.style.width) / 2).toBe(50);
    expect(prompter.style.bottom).toBe("-11%");
    const cameras = container.querySelectorAll(".is-camera");
    const leftCenter = parseFloat(cameras[2].style.left) + parseFloat(cameras[2].style.width) / 2;
    const rightCenter = 100 - parseFloat(cameras[3].style.right) - parseFloat(cameras[3].style.width) / 2;
    expect(leftCenter).toBeLessThan(parseFloat(prompter.style.left));
    expect(rightCenter).toBeGreaterThan(parseFloat(prompter.style.left) + parseFloat(prompter.style.width));
    rerender(<QuoteStudioPreview quote={base} production={production} total={calculateProductionQuote(base).total} />);
    expect(container.querySelector(".is-teleprompter").classList.contains("is-exiting")).toBe(true);
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("invierte las luces exteriores y centrales sin moverlas en %s", (type) => {
    const production = getProductionType(type);
    const quote = changeQuoteQuantity(createProductionQuote(type), "lights", 6);
    const { container } = render(<QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />);
    const lights = [...container.querySelectorAll(".is-light")];
    expect(lights).toHaveLength(6);
    expect(lights.map((light) => light.style.getPropertyValue("--quote-layer-flip"))).toEqual(["-1", "1", "-1", "1", "-1", "1"]);
    const vertical = type === PRODUCTION_TYPE.REEL;
    const positions = ["-5%", "-5%", "13%", "13%", vertical ? "31%" : "32%", vertical ? "31%" : "32%"];
    const widths = vertical ? ["29%", "29%", "22%", "22%", "18%", "18%"] : ["28%", "28%", "23%", "23%", "18%", "18%"];
    lights.forEach((light, index) => {
      expect(light.style[index % 2 ? "right" : "left"]).toBe(positions[index]);
      expect(light.style.width).toBe(widths[index]);
    });
  });

  it.each([PRODUCTION_TYPE.REEL, PRODUCTION_TYPE.SPOT])("actualiza entregas y precio sin añadir imágenes en %s", (type) => {
    const quote = createProductionQuote(type);
    const production = getProductionType(type);
    const { container, rerender } = render(<QuoteStudioPreview quote={quote} production={production} total={calculateProductionQuote(quote).total} />);
    expect(screen.getByText("Entrega · 1 video")).toBeTruthy();
    const imageCount = container.querySelectorAll("img").length;
    const updated = changeQuoteQuantity(quote, "videos", 3);
    const total = calculateProductionQuote(updated).total;
    rerender(<QuoteStudioPreview quote={updated} production={production} total={total} />);
    expect(screen.getByText("Entrega · 3 videos")).toBeTruthy();
    expect(screen.getByText(`$${total.toLocaleString("en-US")}`)).toBeTruthy();
    expect(container.querySelectorAll("img")).toHaveLength(imageCount);
    expect(container.querySelector("figcaption").getAttribute("aria-live")).toBe("polite");
  });
});
