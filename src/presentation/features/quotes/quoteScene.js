import {
  PHOTO_PACKAGES,
  QUOTE_EXTRA,
  hasProductionAssistant,
} from "../../../domain/production/productionQuote.js";


// A visual limit only: every selected profile remains in pricing and the PDF.
export const MAX_VISIBLE_CASTING = 4;

function createRepeatedLayers(kind, count, asset = kind) {
  return Array.from({ length: count }, (_, index) => ({
    id: `${kind}-${index + 1}`,
    kind,
    asset,
    slot: index,
  }));
}

export function getQuoteSceneLayers(quote, production) {
  const cameraCount = Math.min(
    production.maximumCameras,
    Math.max(production.minimumCameras, quote.cameras),
  );
  const lightCount = Math.min(
    production.maximumLights,
    Math.max(production.minimumLights, quote.lights),
  );
  const castingCount = Math.min(quote.castingSelections.length, MAX_VISIBLE_CASTING);
  const layers = [
    ...createRepeatedLayers("camera", cameraCount),
    ...createRepeatedLayers("light", lightCount, "softbox"),
    ...createRepeatedLayers("casting", castingCount),
  ];

  if (quote.makeup) {
    layers.push({ id: "makeup", kind: "makeup", asset: "makeup", slot: 0 });
  }
  if (quote.professionalSound) {
    layers.push({ id: "sound", kind: "sound", asset: "sound", slot: 0 });
  }
  if (hasProductionAssistant(quote)) {
    layers.push({ id: "gaffer", kind: "gaffer", asset: "gaffer", slot: 0 });
  }

  const photoCount = Math.max(0, Math.min(3, PHOTO_PACKAGES.indexOf(quote.photos)));
  layers.push(...createRepeatedLayers("photo", photoCount));

  if (quote.extras.includes(QUOTE_EXTRA.SMOKE_MACHINE)) {
    layers.push({ id: "smoke", kind: "smoke", asset: "smoke", slot: 0 });
  }
  if (quote.extras.includes(QUOTE_EXTRA.DRONE)) {
    layers.push({ id: "drone", kind: "drone", asset: "drone", slot: 0 });
  }
  if (quote.extras.includes(QUOTE_EXTRA.TELEPROMPTER)) {
    layers.push({
      id: "teleprompter",
      kind: "teleprompter",
      asset: "teleprompter",
      slot: 0,
    });
  }

  return layers;
}

export function describeQuoteScene(quote, production) {
  const details = [
    `${quote.cameras} ${quote.cameras === 1 ? "cámara" : "cámaras"}`,
    `${quote.lights} ${quote.lights === 1 ? "luz" : "luces"}`,
  ];

  if (quote.castingSelections.length > 0) {
    details.push(
      `${quote.castingSelections.length} ${quote.castingSelections.length === 1
        ? "persona de casting"
        : "personas de casting"}`,
    );
  }
  if (quote.makeup) details.push("artista de maquillaje con brochas y paleta");
  if (quote.professionalSound) details.push("sonido profesional");
  if (hasProductionAssistant(quote)) details.push("gaffer o asistente");
  if (quote.photos !== PHOTO_PACKAGES[0]) {
    details.push(`equipo fotográfico para ${quote.photos.toLowerCase()} fotografías`);
  }
  details.push(...quote.extras.map((extra) => extra.toLowerCase()));

  return `Set ${production.format.toLowerCase()} con ${details.join(", ")}.`;
}

const LIGHT_ROLES = ["principal", "relleno", "contraluz", "fondo", "segundo contraluz", "fondo derecho"];

/** Nombre del esquema que se ve en el set, en el orden en que se suman las luces. */
export function getLightScheme(lights) {
  const roles = LIGHT_ROLES.slice(0, Math.max(1, lights));
  const list = roles.length > 1 ? `${roles.slice(0, -1).join(", ")} y ${roles.at(-1)}` : roles[0];
  return {
    title: `Esquema de ${roles.length} ${roles.length === 1 ? "luz" : "luces"}`,
    roles: list.charAt(0).toUpperCase() + list.slice(1),
  };
}
