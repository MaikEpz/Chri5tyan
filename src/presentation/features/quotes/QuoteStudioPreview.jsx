import { useEffect, useMemo, useState } from "react";
import verticalStudio from "../../../assets/quotes/studio/studio-vertical-base.webp";
import horizontalStudio from "../../../assets/quotes/studio/studio-horizontal-base.webp";
import cinemaCamera from "../../../assets/quotes/studio/cinema-camera-monitor.webp";
import softboxLight from "../../../assets/quotes/studio/softbox-light.webp";
import castingPerson1 from "../../../assets/quotes/studio/casting-person-1.webp";
import castingPerson2 from "../../../assets/quotes/studio/casting-person-2.webp";
import castingPerson3 from "../../../assets/quotes/studio/casting-person-3.webp";
import castingPerson4 from "../../../assets/quotes/studio/casting-person-4.webp";
import gafferAssistant from "../../../assets/quotes/studio/gaffer-assistant.webp";
import makeupArtist from "../../../assets/quotes/studio/makeup-artist.webp";
import soundOperator from "../../../assets/quotes/studio/sound-operator.webp";
import photoEquipment from "../../../assets/quotes/studio/photo-equipment.webp";
import smokeMachine from "../../../assets/quotes/studio/smoke-machine.webp";
import droneFlying from "../../../assets/quotes/studio/drone-flying.webp";
import teleprompter from "../../../assets/quotes/studio/teleprompter-script.webp";
import { PRODUCTION_TYPE } from "../../../domain/production/productionTypes.js";
import { PHOTO_PACKAGES } from "../../../domain/production/productionQuote.js";
import { describeQuoteScene, getQuoteSceneLayers, MAX_VISIBLE_CASTING } from "./quoteScene.js";

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const ASSETS = Object.freeze({
  camera: cinemaCamera,
  softbox: softboxLight,
  casting: [
    castingPerson1,
    castingPerson2,
    castingPerson3,
    castingPerson4,
  ],
  gaffer: gafferAssistant,
  makeup: makeupArtist,
  sound: soundOperator,
  photo: photoEquipment,
  smoke: smokeMachine,
  drone: droneFlying,
  teleprompter,
});

const VERTICAL_COMPOSITION = Object.freeze({
  camera: [
    { left: "5%", bottom: "-23%", width: "24.3%", z: 18 },
    { right: "4%", bottom: "-23%", width: "23.4%", z: 18, flip: true },
    { left: "21%", bottom: "-27%", width: "22.5%", z: 19 },
    { right: "21%", bottom: "-27%", width: "21.6%", z: 19, flip: true },
  ],
  light: [
    { left: "-5%", bottom: "2%", width: "29%", z: 6, flip: true },
    { right: "-5%", bottom: "2%", width: "29%", z: 6 },
    { left: "13%", bottom: "16%", width: "22%", z: 5, flip: true },
    { right: "13%", bottom: "16%", width: "22%", z: 5 },
    { left: "31%", bottom: "25%", width: "18%", z: 4, flip: true },
    { right: "31%", bottom: "25%", width: "18%", z: 4 },
  ],
  casting: [
    { left: "39%", bottom: "4%", width: "22%", z: 11 },
    { left: "27%", bottom: "4%", width: "20%", z: 10 },
    { right: "26%", bottom: "4%", width: "20%", z: 10 },
    { right: "16%", bottom: "4%", width: "19%", z: 9 },
  ],
  makeup: [{ right: "-4%", bottom: "3%", width: "20%", z: 12, flip: true }],
  sound: [{ left: "2%", bottom: "2%", width: "27%", z: 13 }],
  gaffer: [{ right: "8%", bottom: "4%", width: "20%", z: 8, flip: true }],
  photo: [
    { right: "17%", bottom: "-6%", width: "21%", z: 16 },
    { left: "16%", bottom: "-8%", width: "18%", z: 15, flip: true },
    { right: "36%", bottom: "-10%", width: "17%", z: 15 },
  ],
  smoke: [{ left: "35%", bottom: "-4%", width: "20%", z: 14 }],
  drone: [{ right: "7%", top: "7%", width: "21%", z: 15 }],
  teleprompter: [{ left: "41%", bottom: "-11%", width: "18%", z: 17 }],
});

const HORIZONTAL_COMPOSITION = Object.freeze({
  camera: [
    { left: "1%", bottom: "-23%", width: "24.3%", z: 18 },
    { right: "1%", bottom: "-23%", width: "23.4%", z: 18, flip: true },
    { left: "21%", bottom: "-27%", width: "22.5%", z: 19 },
    { right: "21%", bottom: "-27%", width: "21.6%", z: 19, flip: true },
  ],
  light: [
    { left: "-5%", bottom: "3%", width: "28%", z: 6, flip: true },
    { right: "-5%", bottom: "3%", width: "28%", z: 6 },
    { left: "13%", bottom: "15%", width: "23%", z: 5, flip: true },
    { right: "13%", bottom: "15%", width: "23%", z: 5 },
    { left: "32%", bottom: "24%", width: "18%", z: 4, flip: true },
    { right: "32%", bottom: "24%", width: "18%", z: 4 },
  ],
  casting: [
    { left: "40%", bottom: "4%", width: "20%", z: 11 },
    { left: "30%", bottom: "4%", width: "18%", z: 10 },
    { right: "29%", bottom: "4%", width: "18%", z: 10 },
    { right: "19%", bottom: "4%", width: "17%", z: 9 },
  ],
  makeup: [{ right: "-4%", bottom: "3%", width: "19%", z: 12, flip: true }],
  sound: [{ left: "1%", bottom: "2%", width: "25%", z: 13 }],
  gaffer: [{ right: "12%", bottom: "3%", width: "19%", z: 8, flip: true }],
  photo: [
    { right: "20%", bottom: "-8%", width: "20%", z: 16 },
    { left: "19%", bottom: "-9%", width: "18%", z: 15, flip: true },
    { right: "39%", bottom: "-10%", width: "16%", z: 15 },
  ],
  smoke: [{ left: "37%", bottom: "-6%", width: "19%", z: 14 }],
  drone: [{ right: "9%", top: "8%", width: "19%", z: 15 }],
  teleprompter: [{ left: "41%", bottom: "-11%", width: "18%", z: 17 }],
});

function getLayerAsset(layer) {
  if (layer.kind === "casting") {
    return ASSETS.casting[layer.slot % ASSETS.casting.length];
  }
  return ASSETS[layer.asset];
}

function getLayerStyle(layer, composition) {
  const slots = composition[layer.kind];
  const slot = slots[layer.slot % slots.length];
  return {
    left: slot.left,
    right: slot.right,
    top: slot.top,
    bottom: slot.bottom,
    width: slot.width,
    zIndex: slot.z,
    "--quote-layer-flip": slot.flip ? -1 : 1,
  };
}

function useAnimatedLayers(activeLayers) {
  const [renderedLayers, setRenderedLayers] = useState(() => activeLayers);

  useEffect(() => {
    const activeIds = new Set(activeLayers.map((layer) => layer.id));
    setRenderedLayers((previousLayers) => [
      ...activeLayers.map((layer) => ({ ...layer, isExiting: false })),
      ...previousLayers
        .filter((layer) => !activeIds.has(layer.id))
        .map((layer) => ({ ...layer, isExiting: true })),
    ]);

    const cleanupTimer = window.setTimeout(() => {
      setRenderedLayers((layers) => layers.filter((layer) => !layer.isExiting));
    }, 180);

    return () => window.clearTimeout(cleanupTimer);
  }, [activeLayers]);

  return renderedLayers;
}

export function QuoteStudioPreview({ quote, production, total }) {
  const castingCount = quote.castingSelections.length;
  const additionalCastingCount = Math.max(0, castingCount - MAX_VISIBLE_CASTING);
  const locationName = quote.locationSelection?.name || "Sin locación";
  const photoDelivery = quote.photos === (production.photoPackages?.find((item) => item.defaultOption)?.name || PHOTO_PACKAGES[0]) ? "Sin incluir" : quote.photos;
  const isVertical = production.id === PRODUCTION_TYPE.REEL;
  const composition = isVertical
    ? VERTICAL_COMPOSITION
    : HORIZONTAL_COMPOSITION;
  const background = isVertical ? verticalStudio : horizontalStudio;
  const activeLayers = useMemo(
    () => getQuoteSceneLayers(quote, production),
    [quote, production],
  );
  const layers = useAnimatedLayers(activeLayers);

  return (
    <figure
      className="quote-studio-preview"
      aria-label={describeQuoteScene(quote, production)}
    >
      <img
        className="quote-studio-background"
        src={background}
        alt=""
        decoding="async"
        loading="eager"
      />
      <figcaption aria-atomic="true" aria-live="polite">
        <span className="quote-studio-location" title={locationName} aria-label={`Locación: ${locationName}`}>{locationName}</span>
        <strong>{USD_FORMATTER.format(total)}</strong>
        <small>Entrega · {quote.videos} {quote.videos === 1 ? "video" : "videos"}</small>
        <small>Fotos · {photoDelivery}</small>
        <small>Casting · {castingCount} {castingCount === 1 ? "persona" : "personas"}</small>
      </figcaption>
      {additionalCastingCount > 0 && (
        <div className="quote-studio-casting-overflow" aria-hidden="true">
          +{additionalCastingCount} {additionalCastingCount === 1 ? "talento" : "talentos"}
        </div>
      )}
      <div className="quote-studio-layers" aria-hidden="true">
        {layers.map((layer) => (
          <img
            key={layer.id}
            className={`quote-studio-layer is-${layer.kind}${layer.isExiting ? " is-exiting" : ""}`}
            src={getLayerAsset(layer)}
            alt=""
            decoding="async"
            style={getLayerStyle(layer, composition)}
          />
        ))}
      </div>
    </figure>
  );
}
