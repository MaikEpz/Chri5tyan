import { useEffect, useState } from "react";
import { PRODUCTION_TYPE } from "../../../domain/production/productionTypes.js";

// Trabajo publicado que sirve de ejemplo en cada formato. Se toma del portafolio, en su orden.
const PREFERRED_CATEGORY = Object.freeze({
  [PRODUCTION_TYPE.REEL]: /comercial/i,
  [PRODUCTION_TYPE.SPOT]: /comercial/i,
  [PRODUCTION_TYPE.CINEMA]: /cine/i,
});

const isImage = (media) => media?.url && media.contentType?.startsWith("image/");
const isVideo = (media) => media?.url && media.contentType?.startsWith("video/");

function measure(url) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalHeight > image.naturalWidth);
    image.onerror = () => resolve(null);
    image.src = url;
  });
}

/** Trabajos con video en la orientacion del formato; primero los de su categoria, en el orden publicado. */
export function pickShowcases(entries, type) {
  const portrait = type === PRODUCTION_TYPE.REEL;
  const fitting = entries.filter((entry) => entry.video && entry.portrait === portrait);
  const preferred = (entry) => Boolean(PREFERRED_CATEGORY[type]?.test(entry.category || ""));
  return [...fitting.filter(preferred), ...fitting.filter((entry) => !preferred(entry))];
}

// Cada nivel de presupuesto, en veces el precio base, muestra un ejemplo distinto.
const BUDGET_STEPS = [1.8, 3.2, 5];

export function pickReference(showcases, total, basePrice) {
  if (!showcases?.length) return null;
  const level = BUDGET_STEPS.filter((step) => total >= basePrice * step).length;
  return showcases[Math.min(level, showcases.length - 1)];
}

export function useQuoteShowcase(catalogService) {
  const [entries, setEntries] = useState([]);
  useEffect(() => {
    if (typeof catalogService?.listPortfolio !== "function") return undefined;
    const controller = new AbortController();
    void Promise.resolve(catalogService.listPortfolio({ page: 0, size: 20, sort: "displayOrder,asc" }, controller.signal))
      .then((page) => Promise.all((page?.records || []).map(async (record) => {
        const media = record.mediaItems || [];
        const images = media.filter(isImage).map((item) => item.url);
        const video = media.find(isVideo)?.url || null;
        const poster = record.cover?.url || images[0] || null;
        return { title: record.title, category: record.categoryName || record.category, video, poster, images, portrait: video && poster ? await measure(poster) : null };
      })))
      .then((next) => { if (!controller.signal.aborted) setEntries(next); })
      .catch(() => undefined);
    return () => controller.abort();
  }, [catalogService]);
  return entries;
}
