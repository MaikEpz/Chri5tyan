export const PRODUCTION_TYPE = Object.freeze({ REEL: "reel", SPOT: "spot", CINEMA: "cinema" });

// Runtime catalog. Commercial data is injected from the public API (or DemoGateway offline).
export const PRODUCTION_CATALOG = {};
let catalogVersion = null;

export function configureProductionCatalog(configuration) {
  if (!configuration?.productions?.length) throw new TypeError("La configuración de cotizaciones no contiene producciones.");
  for (const key of Object.keys(PRODUCTION_CATALOG)) delete PRODUCTION_CATALOG[key];
  for (const item of configuration.productions) {
    const id = String(item.id).toLowerCase();
    const photoPackages = (item.photoPackages || []).filter((option) => option.active !== false);
    const extras = (item.extras || []).filter((option) => option.active !== false);
    PRODUCTION_CATALOG[id] = {
      ...item,
      id,
      basePrice: Number(item.basePrice),
      prices: {
        ...Object.fromEntries(Object.entries(item.prices || {}).map(([key, value]) => [key, Number(value)])),
        photos: Object.fromEntries(photoPackages.map((option) => [option.name, Number(option.price)])),
        extras: Object.fromEntries(extras.map((option) => [option.name, Number(option.price)])),
      },
      photoPackages,
      extras,
    };
  }
  catalogVersion = String(configuration.version);
  return PRODUCTION_CATALOG;
}

export function getProductionCatalogVersion() { return catalogVersion; }

export function getFallbackQuoteConfiguration() {
  if (!Object.keys(PRODUCTION_CATALOG).length) throw new Error("No existe una configuración de cotizaciones cargada.");
  return {
    version: catalogVersion,
    cinema: { active: true, title: "Conversemos sobre tu proyecto.", description: "Las producciones cinematográficas requieren una propuesta diseñada a medida.", message: "Hola, quisiera conversar sobre un proyecto de producción cine.", whatsappPhone: "+593967014787" },
    productions: Object.values(PRODUCTION_CATALOG).map((item) => ({ ...item, id: item.id.toUpperCase() })),
  };
}

export function getProductionType(type) {
  const productionType = PRODUCTION_CATALOG[type];
  if (!productionType) throw new Error(`Tipo de producción desconocido: ${type}`);
  return productionType;
}
