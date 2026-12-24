import { useEffect, useMemo, useRef, useState } from "react";
import horizontalStudio from "../../../assets/quotes/studio/studio-horizontal-base.webp";
import { PRODUCTION_TYPE } from "../../../domain/production/productionTypes.js";
import { PHOTO_PACKAGES, hasProductionAssistant } from "../../../domain/production/productionQuote.js";
import { getMotion, subscribeMotion } from "../../motion.js";
import { MAX_VISIBLE_CASTING, describeQuoteScene, getLightScheme, getQuoteSceneLayers } from "./quoteScene.js";
import { loadQuoteSet } from "./quoteSetPort.js";
import { pickReference } from "./useQuoteShowcase.js";

const USD = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const plural = (count, one, many) => `${count} ${count === 1 ? one : many}`;

/** Estudio 3D: recibe lo que hay en el set y anima cada entrada y salida. */
function SetStage({ layers }) {
  const hostRef = useRef(null);
  const setRef = useRef(null);
  const layersRef = useRef(layers);
  const [failed, setFailed] = useState(false);
  layersRef.current = layers;

  useEffect(() => {
    const request = loadQuoteSet();
    if (!request) { setFailed(true); return undefined; }
    let active = true;
    // Un canvas por montaje: StrictMode vuelve a montar y el contexto anterior ya se libero.
    const canvas = document.createElement("canvas");
    hostRef.current.replaceChildren(canvas);
    void request.then(({ createQuoteSet }) => {
      if (!active) return;
      setRef.current = createQuoteSet(canvas, { motion: getMotion() });
      setRef.current.update(layersRef.current);
    }).catch(() => { if (active) setFailed(true); });
    const unsubscribe = subscribeMotion(() => setRef.current?.setMotion(getMotion()));
    return () => {
      active = false;
      unsubscribe();
      setRef.current?.dispose();
      setRef.current = null;
    };
  }, []);

  useEffect(() => { setRef.current?.update(layers); }, [layers]);

  return failed
    ? <img className="quote-set-canvas" src={horizontalStudio} alt="" decoding="async" />
    : <div ref={hostRef} className="quote-set-canvas" />;
}

/** Trabajo real al que se parece ese presupuesto. Al cambiar de nivel, uno se disuelve en el otro. */
function Reference({ reference }) {
  const [shown, setShown] = useState([reference]);
  useEffect(() => {
    setShown((previous) => [...previous.filter((item) => item.video !== reference.video).slice(-1), reference]);
    const timer = window.setTimeout(() => setShown([reference]), 1500);
    return () => window.clearTimeout(timer);
  }, [reference]);

  return shown.map((item) => (
    <video
      key={item.video}
      ref={(video) => { if (video && getMotion() === "full") void video.play()?.catch(() => undefined); }}
      src={item.video}
      poster={item.poster || undefined}
      muted
      loop
      playsInline
      preload="metadata"
      tabIndex={-1}
      aria-hidden="true"
    />
  ));
}

export function QuoteSetPreview({ production, quote, showcase = [], total }) {
  const isVertical = production.id === PRODUCTION_TYPE.REEL;
  const layers = useMemo(() => getQuoteSceneLayers(quote, production), [production, quote]);
  const reference = pickReference(showcase, total, production.basePrice);
  const scheme = getLightScheme(quote.lights);
  const [change, setChange] = useState(null);
  const totalRef = useRef(total);

  useEffect(() => {
    const difference = total - totalRef.current;
    totalRef.current = total;
    if (difference) setChange(difference);
  }, [total]);

  const castingCount = quote.castingSelections.length;
  const hiddenCasting = castingCount - MAX_VISIBLE_CASTING;
  const locationName = quote.locationSelection?.name;
  const defaultPhotos = production.photoPackages?.find((item) => item.defaultOption)?.name || PHOTO_PACKAGES[0];
  const crew = [
    hasProductionAssistant(quote) && "Gaffer",
    quote.makeup && "Maquillaje",
    quote.professionalSound && "Sonido",
    ...quote.extras,
  ].filter(Boolean);

  return (
    <figure className="quote-set" data-format={isVertical ? "vertical" : "horizontal"} aria-label={describeQuoteScene(quote, production)}>
      <div className="quote-set-stage" aria-hidden="true">
        <SetStage layers={layers} />
        <span className="quote-set-frame" />
        <p className="quote-set-scheme" key={quote.lights}>
          <strong>{scheme.title}</strong>
          <span>{scheme.roles}</span>
        </p>
        {hiddenCasting > 0 && <p className="quote-set-more">+{plural(hiddenCasting, "talento", "talentos")}</p>}
      </div>

      <figcaption aria-live="polite" aria-atomic="true">
        <span className="quote-result-lead">{reference ? "Puedes llegar a esto con" : "Tu producción"}</span>
        <strong key={total}>{USD.format(total)}</strong>
        <em key={`cambio-${total}`}>{change ? `${change > 0 ? "+" : "−"}${USD.format(Math.abs(change))}` : `Base ${USD.format(production.basePrice)}`}</em>
        <small>{plural(quote.cameras, "cámara", "cámaras")} · {plural(quote.lights, "luz", "luces")} · {quote.hours} h</small>
        <small>Entrega · {plural(quote.videos, "video", "videos")}</small>
        <small>Fotos · {quote.photos === defaultPhotos ? "Sin incluir" : quote.photos}</small>
        <small>Casting · {plural(castingCount, "persona", "personas")}</small>
        {locationName && <small className="quote-set-location" title={locationName}>Locación · {locationName}</small>}
        {crew.length > 0 && <small className="quote-set-crew">{crew.join(" · ")}</small>}
      </figcaption>

      {reference && (
        <div className="quote-set-reference">
          <div><Reference reference={reference} /></div>
          <p>Ejemplo: {reference.title}</p>
        </div>
      )}
    </figure>
  );
}
