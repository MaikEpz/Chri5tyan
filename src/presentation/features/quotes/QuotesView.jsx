import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import cinemaProductionImage from "../../../assets/quotes/cinema-production.webp";
import { configureProductionCatalog, getFallbackQuoteConfiguration, PRODUCTION_TYPE } from "../../../domain/production/productionTypes.js";
import { getMotion } from "../../motion.js";
import { Tabs } from "../../components/layout/Tabs.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { QuoteConfigurator } from "./QuoteConfigurator.jsx";
import { pickShowcases, useQuoteShowcase } from "./useQuoteShowcase.js";
import { useDesktopQuoteVisualPortal } from "./useDesktopQuoteVisualPortal.js";

export function QuotesView({
  catalogService,
  exportProductionQuoteUseCase,
  quoteWhatsappNumber,
  onOpenPortfolio,
}) {
  const synchronousFallback = typeof catalogService.getProductionQuoteConfiguration !== "function" ? getFallbackQuoteConfiguration() : null;
  const [productionType, setProductionType] = useState(() => synchronousFallback?.productions?.[0]?.id?.toLowerCase() || null);
  const [configuration, setConfiguration] = useState(synchronousFallback);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const portfolio = useQuoteShowcase(catalogService);
  const showcases = useMemo(() => pickShowcases(portfolio, productionType), [portfolio, productionType]);

  useEffect(() => {
    if (typeof catalogService.getProductionQuoteConfiguration !== "function") {
      configureProductionCatalog(synchronousFallback);
      return undefined;
    }
    const controller = new AbortController();
    setLoadError("");
    const request = catalogService.getProductionQuoteConfiguration(controller.signal);
    Promise.resolve(request)
      .then((value) => {
        if (controller.signal.aborted) return;
        configureProductionCatalog(value);
        setConfiguration(value);
        const first = value.productions?.[0]?.id?.toLowerCase();
        setProductionType((current) => current && value.productions.some((item) => item.id.toLowerCase() === current) ? current : first || (value.cinema?.active ? PRODUCTION_TYPE.CINEMA : null));
      })
      .catch((error) => { if (error?.name !== "AbortError") setLoadError(error?.message || "No se pudo cargar la configuración de cotizaciones."); });
    return () => controller.abort();
  }, [catalogService, reloadKey]);

  if (loadError) return <div className="workspace-view"><section className="config-card"><h2>No pudimos cargar las cotizaciones</h2><p>{loadError}</p><Button onClick={() => setReloadKey((value) => value + 1)}>Reintentar</Button></section></div>;
  if (!configuration || !productionType) return <div className="workspace-view"><p role="status">Cargando configuración de cotizaciones…</p></div>;

  const intro = (
    <header className="quote-intro view-intro-compact">
      <span>Cotizaciones</span>
      <h1>Diseña tu producción</h1>
      <p>Configura los recursos. Los mínimos se ajustan automáticamente según el proyecto.</p>
    </header>
  );

  const tabs = (
    <Tabs
      label="Tipo de producción"
      value={productionType}
      onChange={setProductionType}
      items={[
        ...configuration.productions.map((item) => [item.id.toLowerCase(), `${item.name.replace(/ publicitario$/i, "")} ${item.format.toLocaleLowerCase("es")}`]),
        ...(configuration.cinema?.active ? [[PRODUCTION_TYPE.CINEMA, "Producción cine"]] : []),
      ]}
    />
  );

  return (
    <div className="workspace-view quotes-workspace-view">
      {intro}
      {productionType === PRODUCTION_TYPE.CINEMA ? (
        <CinemaLayout showcase={showcases[0]} tabs={tabs}>
          <CinemaContact
            cinema={configuration.cinema}
            whatsappNumber={configuration.cinema.whatsappPhone || quoteWhatsappNumber}
            onOpenPortfolio={onOpenPortfolio}
          />
        </CinemaLayout>
      ) : (
        <QuoteConfigurator
          catalogService={catalogService}
          exportProductionQuoteUseCase={exportProductionQuoteUseCase}
          quoteWhatsappNumber={configuration.cinema?.whatsappPhone || quoteWhatsappNumber}
          key={productionType}
          showcase={showcases}
          tabs={tabs}
          type={productionType}
        />
      )}
    </div>
  );
}

function CinemaLayout({ children, showcase, tabs }) {
  const visualRef = useRef(null);
  const { placeholderRef, portalTarget } = useDesktopQuoteVisualPortal(visualRef);
  const visualColumn = (
    <aside
      ref={visualRef}
      className={`quote-visual-column cinema-visual-column${portalTarget ? " is-desktop-portal" : ""}`}
    >
      {tabs}
      <figure className="quote-cinema-stage">
        <figcaption><span className="quote-result-lead">Puedes llegar a esto</span><strong>A medida</strong></figcaption>
        {showcase?.video ? <div className="quote-cinema-frame"><video src={showcase.video} poster={showcase.poster || undefined} autoPlay={getMotion() === "full"} muted loop playsInline preload="metadata" aria-label={`Ejemplo de producción: ${showcase.title}`} /></div> : <img
          src={cinemaProductionImage}
          alt="Cámara de cine e iluminación profesional en un set de rodaje"
          width="1536"
          height="1024"
        />}
        <ul className="quote-result-credits">
          <li>Guion y desarrollo</li><li>Dirección de fotografía</li><li>Equipo completo</li><li>Color y sonido final</li>
        </ul>
        {showcase?.title && <p className="quote-result-source">Ejemplo: {showcase.title}</p>}
      </figure>
    </aside>
  );

  return (
    <>
      <div className="cinema-layout">
        {portalTarget
          ? <div ref={placeholderRef} className="quote-visual-placeholder" aria-hidden="true" />
          : visualColumn}
        <div className="quote-content-column">
          {children}
        </div>
      </div>
      {portalTarget && createPortal(visualColumn, portalTarget)}
    </>
  );
}

function CinemaContact({ cinema, whatsappNumber, onOpenPortfolio }) {
  const number = String(whatsappNumber ?? "").replace(/[+\s()-]/g, "");
  const validNumber = /^[1-9]\d{7,14}$/.test(number);
  const message = cinema.message;

  return (
    <section className="cinema-contact">
      <span className="config-kicker">Producción cine</span>
      <h2>{cinema.title}</h2>
      <p>{cinema.description}</p>
      <a
        className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-white/20 bg-neutral-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-white/35 hover:bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white aria-disabled:opacity-40 sm:w-auto"
        href={validNumber ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : undefined}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Hablemos por WhatsApp sobre producción cine"
        title="Hablemos por WhatsApp"
        aria-disabled={!validNumber}
      >
        <svg aria-hidden="true" className="shrink-0" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.5 11.7a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.4-4.7a8.5 8.5 0 1 1 16.1-4.1Z" />
          <path d="m8.2 7.2 1.4-.2 1.1 2.6-1.2 1.2a8.3 8.3 0 0 0 3.7 3.3l1.1-1.3 2.5 1.2-.2 1.5c-.2.9-1.3 1.3-2.2 1.1-4.2-.9-7.3-4.1-7.6-7.1-.1-1 .5-2 1.4-2.3Z" />
        </svg>
        <span>Hablemos por WhatsApp</span>
      </a>
      {!validNumber && <p role="status" className="mt-2 text-sm">Contacto de WhatsApp no disponible.</p>}
      <section className="mt-8 rounded-2xl bg-white/5 p-5" aria-label="Referencias de producción">
        <h3 className="text-base font-medium text-white">Referencias</h3>
        <p className="mt-1 mb-4 text-sm">Conoce nuestro trabajo en el portafolio.</p>
        <Button variant="secondary" className="min-h-12 w-full gap-3 text-sm sm:w-auto" onClick={onOpenPortfolio} disabled={!onOpenPortfolio}>
          Ver portafolio
          <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M5 12h14m-6-6 6 6-6 6" /></svg>
        </Button>
      </section>
    </section>
  );
}
