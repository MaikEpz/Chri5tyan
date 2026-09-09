import { getCitiesByProvince, getProvinces } from "../../domain/catalog/locationCatalogs.js";
import { parseGoogleMapsLink } from "../../domain/catalog/locationMap.js";
import { createUniquePublicSlug } from "../../domain/catalog/publicSlug.js";

const CASTING_CATALOGS = Object.freeze({
  genders: [
    { id: "demo-gender-female", name: "Femenino", displayOrder: 1, active: true },
    { id: "demo-gender-male", name: "Masculino", displayOrder: 2, active: true },
    { id: "demo-gender-private", name: "Prefiero no contestar", displayOrder: 3, active: true },
  ],
  skinTones: [
    { id: "demo-skin-light", name: "Claro", displayOrder: 1, active: true },
    { id: "demo-skin-medium", name: "Medio", displayOrder: 2, active: true },
    { id: "demo-skin-dark", name: "Oscuro", displayOrder: 3, active: true },
  ],
  cultures: [
    { id: "demo-culture-mestiza", name: "Mestiza", displayOrder: 1, active: true },
    { id: "demo-culture-afro", name: "Afroecuatoriana", displayOrder: 2, active: true },
  ],
  shirtSizes: ["XS", "S", "M", "L", "XL", "XXL", "XXXL"].map((name, index) => ({ id: `demo-shirt-${name}`, name, displayOrder: (index + 1) * 10, active: true })),
  hairColors: ["Negro", "Castaño oscuro", "Castaño claro", "Rubio", "Pelirrojo", "Canoso", "Blanco", "Fantasía / otro", "Sin cabello"].map((name, index) => ({ id: `demo-hair-${index}`, name, displayOrder: (index + 1) * 10, active: true })),
  eyeColors: ["Marrón oscuro", "Marrón", "Avellana", "Verde", "Azul", "Gris", "Otro"].map((name, index) => ({ id: `demo-eye-${index}`, name, displayOrder: (index + 1) * 10, active: true })),
  artisticProfiles: ["Actor / actriz", "Modelo", "Extra", "Presentador", "Bailarín", "Cantante", "Creador de contenido"].map((name, index) => ({ id: `demo-artistic-${index}`, name, displayOrder: (index + 1) * 10, active: true })),
  languages: ["Español", "Inglés"].map((name, index) => ({ id: `demo-language-${index}`, name, displayOrder: (index + 1) * 10, active: true })),
  experienceLevels: ["Sin experiencia", "Principiante", "Intermedio", "Avanzado"].map((name, index) => ({ id: `demo-experience-${index}`, name, displayOrder: (index + 1) * 10, active: true })),
});

const MANAGED_CATALOGS = Object.freeze({
  locationCategories: ["Casa", "Departamento", "Quinta", "Hacienda", "Restaurante", "Bar", "Cafetería", "Hotel", "Oficina", "Local comercial", "Bodega", "Estudio", "Terraza", "Piscina", "Jardín", "Campo", "Bosque", "Montaña", "Espacio industrial", "Espacio urbano", "Otro"].map((name, index) => ({ id: `demo-location-category-${index}`, name, displayOrder: (index + 1) * 10, active: true })),
  equipmentCategories: [
    { id: "demo-equipment-camera", name: "Cámara", displayOrder: 10, active: true },
    { id: "demo-equipment-light", name: "Iluminación", displayOrder: 20, active: true },
  ],
  portfolioCategories: [
    { id: "demo-portfolio-reel", name: "Reel", displayOrder: 10, active: true },
    { id: "demo-portfolio-commercial", name: "Comercial", displayOrder: 20, active: true },
    { id: "demo-portfolio-cine", name: "Cine", displayOrder: 30, active: true },
  ],
});

const quoteOptions = (prices) => [
  { code: "NONE", name: "Sin fotografías", price: 0, active: true, defaultOption: true, displayOrder: 10 },
  { code: "UP_TO_5", name: "Hasta 5", price: prices[0], active: true, defaultOption: false, displayOrder: 20 },
  { code: "FROM_5_TO_10", name: "5 a 10", price: prices[1], active: true, defaultOption: false, displayOrder: 30 },
  { code: "MORE_THAN_10", name: "Más de 10", price: prices[2], active: true, defaultOption: false, displayOrder: 40 },
];
const quoteExtras = (prices) => [
  { code: "SMOKE_MACHINE", name: "Cámara de humo", price: prices[0], active: true, defaultOption: false, displayOrder: 10 },
  { code: "DRONE", name: "Drone", price: prices[1], active: true, defaultOption: false, displayOrder: 20 },
  { code: "TELEPROMPTER", name: "Teleprompter", price: prices[2], active: true, defaultOption: false, displayOrder: 30 },
];
export const DEMO_QUOTE_CONFIGURATION = {
  id: "demo-quote-catalog", version: 1, revision: 0, status: "PUBLISHED", currency: "USD",
  cinema: { active: true, title: "Conversemos sobre tu proyecto.", description: "Las producciones cinematográficas requieren una propuesta diseñada a medida.", message: "Hola, quisiera conversar sobre un proyecto de producción cine.", whatsappPhone: "+593967014787" },
  productions: [
    { id: "REEL", name: "Reel", format: "Vertical", active: true, displayOrder: 10, basePrice: 80, minimumCameras: 1, maximumCameras: 4, minimumLights: 2, maximumLights: 6, baseHours: 2, hoursPerExtraVideo: 1, assistantFromLights: 3, makeupByDefault: false, professionalSoundByDefault: false, prices: { additionalCamera: 35, additionalLight: 15, additionalHour: 25, additionalVideo: 40, castingPerson: 30, makeup: 30, professionalSound: 45, productionAssistant: 15 }, photoPackages: quoteOptions([25,45,75]), extras: quoteExtras([30,90,40]) },
    { id: "SPOT", name: "Spot publicitario", format: "Horizontal", active: true, displayOrder: 20, basePrice: 250, minimumCameras: 2, maximumCameras: 4, minimumLights: 3, maximumLights: 6, baseHours: 3, hoursPerExtraVideo: 2, assistantFromLights: 3, makeupByDefault: true, professionalSoundByDefault: true, prices: { additionalCamera: 65, additionalLight: 25, additionalHour: 45, additionalVideo: 80, castingPerson: 45, makeup: 0, professionalSound: 0, productionAssistant: 15 }, photoPackages: quoteOptions([35,65,110]), extras: quoteExtras([45,140,60]) },
  ], publishedAt: "2026-01-01T00:00:00Z",
};

const CASTING_RECORDS = [
  {
    id: "casting-ana-torres", sampleKey: "casting-ana-torres", artisticName: "Ana T.", fullName: "Ana Torres", contactEmail: "booking.ana@example.com", age: 27, heightCm: 168,
    gender: { id: "demo-gender-female", name: "Femenino" }, skinTone: { id: "demo-skin-medium", name: "Medio" }, shirtSize: { id: "demo-shirt-S", name: "S" }, pantsSize: 28, shoeSize: 37.5,
    hairColor: { id: "demo-hair-1", name: "Castaño oscuro" }, eyeColor: { id: "demo-eye-1", name: "Marrón" }, artisticProfiles: [{ id: "demo-artistic-0", name: "Actor / actriz" }, { id: "demo-artistic-1", name: "Modelo" }],
    culture: { id: "demo-culture-mestiza", name: "Mestiza" }, languages: [{ id: "demo-language-0", name: "Español" }, { id: "demo-language-1", name: "Inglés" }], experienceLevel: { id: "demo-experience-2", name: "Intermedio" }, aboutMe: "Actriz y modelo cuencana enfocada en comerciales, contenido de marca y producciones audiovisuales.",
    availability: "Tardes y fines de semana", rates: { hourly: { value: 20, negotiable: true }, halfDay: { value: 70, negotiable: true }, daily: { value: 120, negotiable: false } },
    socialLinks: [{ platform: "Instagram", url: "https://www.instagram.com/" }, { platform: "TikTok", url: "https://www.tiktok.com/" }],
    status: "APPROVED", createdAt: "2026-08-18T14:30:00Z", images: [],
  },
  {
    id: "casting-diego-morales", sampleKey: "casting-diego-morales", artisticName: "Diego Morales", fullName: "Diego Morales Vega", contactEmail: "diego.cast@example.com", age: 34, heightCm: 180,
    gender: { id: "demo-gender-male", name: "Masculino" }, skinTone: { id: "demo-skin-medium", name: "Medio" }, shirtSize: { id: "demo-shirt-L", name: "L" }, pantsSize: 34, shoeSize: 42,
    hairColor: { id: "demo-hair-0", name: "Negro" }, eyeColor: { id: "demo-eye-0", name: "Marrón oscuro" }, artisticProfiles: [{ id: "demo-artistic-0", name: "Actor / actriz" }, { id: "demo-artistic-3", name: "Presentador" }],
    culture: { id: "demo-culture-mestiza", name: "Mestiza" }, languages: [{ id: "demo-language-0", name: "Español" }], experienceLevel: { id: "demo-experience-3", name: "Avanzado" }, aboutMe: "Actor y presentador con experiencia en cine, televisión y campañas comerciales.",
    availability: "Disponibilidad completa", rates: { hourly: { value: 28, negotiable: false }, halfDay: { value: 95, negotiable: false }, daily: { value: 160, negotiable: true } },
    status: "APPROVED", createdAt: "2026-08-12T10:00:00Z", images: [],
  },
  {
    id: "demo-casting-camila", artisticName: "Camila Luz", fullName: "Camila Andrade", contactEmail: "camila@example.com", age: 23, heightCm: 164,
    gender: { name: "Femenino" }, skinTone: { name: "Claro" }, shirtSize: { name: "M" }, pantsSize: 30, shoeSize: 37,
    hairColor: { name: "Castaño claro" }, eyeColor: { name: "Avellana" }, artisticProfiles: [{ name: "Creador de contenido" }, { name: "Extra" }],
    culture: { name: "Mestiza" }, languages: [{ name: "Español" }, { name: "Inglés" }], experienceLevel: { name: "Principiante" }, aboutMe: "Creadora de contenido interesada en publicidad y ficción.",
    availability: "Fines de semana", rates: { halfDay: { value: 60, negotiable: true } }, socialLinks: [],
    status: "PENDING", createdAt: "2026-08-22T14:30:00Z", images: [],
  },
];

const LOCATION_RECORDS = [
  {
    id: "location-loft-urdesa", sampleKey: "location-loft-urdesa", name: "Loft Centro Histórico", address: "Sector San Sebastián, Cuenca",
    provinceId: "azuay", provinceName: "Azuay", cityId: "cuenca", cityName: "Cuenca",
    categoryId: "demo-location-category-1", category: { id: "demo-location-category-1", name: "Departamento" },
    description: "Loft contemporáneo con doble altura, ventanales amplios y luz natural durante la mañana.",
    availability: { timezone: "America/Guayaquil", days: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map((dayOfWeek) => ({ dayOfWeek, status: "AVAILABLE", allDay: false, timeSlots: [{ startTime: "08:00", endTime: "18:00" }] })).concat([{ dayOfWeek: "SATURDAY", status: "ON_REQUEST", allDay: false, timeSlots: [] }, { dayOfWeek: "SUNDAY", status: "UNAVAILABLE", allDay: false, timeSlots: [] }]), notes: "Confirmación con al menos 24 horas de anticipación." },
    mapLocation: { latitude: -2.90055, longitude: -79.00848, placeId: null },
    rates: { workday: { value: 420, negotiable: true }, daily: { value: 520, negotiable: true }, halfDay: { value: 260, negotiable: false } },
    productionFeatures: { maxPeople: 18, areaSqm: 145, roomCount: 2, bathroomCount: 2, ceilingHeightM: 4.2, hasOutdoorSpace: false, vehicleAccess: true, parkingAvailable: true, wifiAvailable: true },
    restrictions: { photographyAllowed: true, videoAllowed: true, commercialProductionsAllowed: true, eventsAllowed: false, noiseAllowed: false, musicAllowed: true, artificialSmokeAllowed: false, petsAllowed: false, foodAllowed: true, decorationChangesAllowed: true, furnitureMovingAllowed: true },
    status: "APPROVED",
    createdAt: "2026-08-20T09:15:00Z", images: [],
  },
  {
    id: "location-casa-rio", sampleKey: "location-casa-rio", name: "Casa del Río", address: "Vía Gualaceo–Chordeleg",
    provinceId: "azuay", provinceName: "Azuay", cityId: "gualaceo", cityName: "Gualaceo",
    categoryId: "demo-location-category-0", category: { id: "demo-location-category-0", name: "Casa" },
    description: "Casa amplia junto al río, con jardín, terraza, piscina y acceso directo para vehículos de producción.",
    availability: { timezone: "America/Guayaquil", days: ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"].map((dayOfWeek) => ({ dayOfWeek, status: "AVAILABLE", allDay: false, timeSlots: [{ startTime: "07:00", endTime: "19:00" }] })).concat([{ dayOfWeek: "SUNDAY", status: "ON_REQUEST", allDay: false, timeSlots: [] }]), notes: "Producciones nocturnas sujetas a aprobación." },
    mapLocation: { latitude: -2.89264, longitude: -78.77814, placeId: null },
    rates: { workday: { value: 650, negotiable: true }, daily: { value: 780, negotiable: true }, halfDay: { value: 380, negotiable: true } },
    productionFeatures: { maxPeople: 45, areaSqm: 680, roomCount: 5, bathroomCount: 4, ceilingHeightM: 3.1, hasOutdoorSpace: true, vehicleAccess: true, parkingAvailable: true, wifiAvailable: true },
    restrictions: { photographyAllowed: true, videoAllowed: true, commercialProductionsAllowed: true, eventsAllowed: true, noiseAllowed: true, musicAllowed: true, artificialSmokeAllowed: true, petsAllowed: true, foodAllowed: true, decorationChangesAllowed: true, furnitureMovingAllowed: true },
    status: "APPROVED",
    createdAt: "2026-08-10T16:45:00Z", images: [],
  },
  {
    id: "demo-location-studio", name: "Estudio Norte", address: "Av. Hurtado de Mendoza",
    provinceId: "azuay", provinceName: "Azuay", cityId: "cuenca", cityName: "Cuenca",
    categoryId: "demo-location-category-11", category: { id: "demo-location-category-11", name: "Estudio" },
    description: "Estudio en proceso de revisión.", availability: null,
    rates: { halfDay: { value: 190, negotiable: false } }, status: "PENDING",
    createdAt: "2026-08-24T16:45:00Z", images: [],
  },
];

const EQUIPMENT_RECORDS = [
  { id: "demo-equipment-fx3", name: "Sony FX3", categoryId: "demo-equipment-camera", categoryName: "Cámara", specifications: "Full Frame 4K, Montura E, 2 baterías", availabilityStatus: "AVAILABLE", availabilityNotes: "Disponible", dailyRate: 85, active: true, images: [] },
  { id: "demo-equipment-600d", name: "Aputure 600D Pro", categoryId: "demo-equipment-light", categoryName: "Iluminación", specifications: "Luz día, Bowens Mount, control inalámbrico", availabilityStatus: "AVAILABLE", availabilityNotes: "Disponible", dailyRate: 60, active: true, images: [] },
];

const PORTFOLIO_RECORDS = [
  { id: "reference-reel-movimiento", publicSlug: "movimiento", imageId: "reference-reel-movimiento", type: "VIDEO", title: "Movimiento", categoryId: "demo-portfolio-reel", categoryName: "Reel", client: "Marca de moda", description: "Una pieza breve enfocada en ritmo, textura y presencia de producto para redes sociales.", active: true, displayOrder: 1, mediaItems: [], location: { id: "location-loft-urdesa", name: "Loft Centro Histórico", cityName: "Cuenca" }, castingProfiles: [{ id: "casting-ana-torres", name: "Ana T.", fullName: "Ana Torres" }] },
  { id: "reference-spot-origen", publicSlug: "origen", imageId: "reference-spot-origen", type: "VIDEO", title: "Origen", categoryId: "demo-portfolio-commercial", categoryName: "Comercial", client: "Marca de café", description: "Un relato comercial que conecta el origen del producto con una experiencia cotidiana.", active: true, displayOrder: 2, mediaItems: [], location: { id: "location-casa-rio", name: "Casa del Río", cityName: "Gualaceo" }, castingProfiles: [{ id: "casting-ana-torres", name: "Ana T.", fullName: "Ana Torres" }, { id: "casting-diego-morales", name: "Diego Morales", fullName: "Diego Morales Vega" }] },
  { id: "reference-cinema-ultima-luz", publicSlug: "la-ultima-luz", imageId: "reference-cinema-ultima-luz", type: "VIDEO", title: "La última luz", categoryId: "demo-portfolio-cine", categoryName: "Cine", client: "Cortometraje", description: "Una referencia narrativa construida alrededor de actuaciones íntimas y fotografía atmosférica.", active: true, displayOrder: 3, mediaItems: [], location: { id: "location-casa-rio", name: "Casa del Río", cityName: "Gualaceo" }, castingProfiles: [{ id: "casting-diego-morales", name: "Diego Morales", fullName: "Diego Morales Vega" }] },
];

function page(records, parameters = {}) {
  const query = String(parameters.q || "").trim().toLocaleLowerCase("es");
  const filtered = records.filter((record) => {
    const matchesQuery = !query || JSON.stringify(record).toLocaleLowerCase("es").includes(query);
    const matchesStatus = !parameters.status || record.status === parameters.status;
    const matchesType = !parameters.type || record.type === parameters.type;
    const matchesActive = parameters.active == null || String(record.active) === String(parameters.active);
    const matchesCategory = !parameters.categoryId || record.categoryId === parameters.categoryId;
    const matchesLocation = !parameters.locationId || record.location?.id === parameters.locationId;
    const matchesCasting = !parameters.castingProfileId || record.castingProfiles?.some((profile) => profile.id === parameters.castingProfileId);
    const matchesProvince = !parameters.provinceId || record.provinceId === parameters.provinceId;
    const matchesCity = !parameters.cityId || record.cityId === parameters.cityId;
    const matchesGender = !parameters.genderId || record.gender?.id === parameters.genderId;
    const matchesCulture = !parameters.cultureId || record.culture?.id === parameters.cultureId;
    const matchesHair = !parameters.hairColorId || record.hairColor?.id === parameters.hairColorId;
    const matchesEyes = !parameters.eyeColorId || record.eyeColor?.id === parameters.eyeColorId;
    const matchesArtistic = !parameters.artisticProfileId || record.artisticProfiles?.some((profile) => profile.id === parameters.artisticProfileId);
    return matchesQuery && matchesStatus && matchesType && matchesActive && matchesCategory && matchesLocation && matchesCasting
      && matchesProvince && matchesCity && matchesGender && matchesCulture && matchesHair && matchesEyes && matchesArtistic;
  });
  const pageNumber = Number(parameters.page || 0);
  const size = Number(parameters.size || filtered.length || 20);
  const content = filtered.slice(pageNumber * size, (pageNumber + 1) * size);
  return { content, page: pageNumber, totalElements: filtered.length, totalPages: Math.ceil(filtered.length / size), last: (pageNumber + 1) * size >= filtered.length };
}

function authUnavailableError() {
  return Object.assign(new Error("El inicio de sesión requiere conexión con el servidor."), {
    status: 503,
    code: "AUTH_UNAVAILABLE",
  });
}

function unauthorizedError() {
  return Object.assign(new Error("La sesión ya no es válida."), {
    status: 401,
    code: "UNAUTHORIZED",
  });
}

export class DemoGateway {
  constructor() {
    this.casting = structuredClone(CASTING_RECORDS);
    this.locations = structuredClone(LOCATION_RECORDS);
    this.equipment = structuredClone(EQUIPMENT_RECORDS);
    this.portfolio = structuredClone(PORTFOLIO_RECORDS);
    this.catalogs = structuredClone(CASTING_CATALOGS);
    this.managedCatalogs = structuredClone(MANAGED_CATALOGS);
    this.quoteConfiguration = structuredClone(DEMO_QUOTE_CONFIGURATION);
  }

  async login() { throw authUnavailableError(); }
  async logout() {}

  async me() { throw unauthorizedError(); }
  async register() { throw new Error("El registro estará disponible cuando se conecte el backend."); }
  async getLegalDocuments() { throw new Error("Los documentos legales estarán disponibles al conectar el backend."); }
  async getProductionQuoteConfiguration() { return structuredClone(this.quoteConfiguration); }
  async getQuoteCatalogAdmin() { return { published: structuredClone(this.quoteConfiguration), draft: null }; }
  async createQuoteCatalogDraft() { this.quoteDraft = { ...structuredClone(this.quoteConfiguration), id: "demo-quote-draft", version: this.quoteConfiguration.version + 1, revision: 0, status: "DRAFT", publishedAt: null }; return structuredClone(this.quoteDraft); }
  async saveQuoteCatalogDraft(id, data) { if (!this.quoteDraft || id !== this.quoteDraft.id) throw new Error("Borrador no encontrado."); this.quoteDraft = { ...structuredClone(data), id, version: this.quoteDraft.version, revision: this.quoteDraft.revision + 1, status: "DRAFT" }; return structuredClone(this.quoteDraft); }
  async publishQuoteCatalogDraft(id) { if (!this.quoteDraft || id !== this.quoteDraft.id) throw new Error("Borrador no encontrado."); this.quoteConfiguration = { ...structuredClone(this.quoteDraft), status: "PUBLISHED", publishedAt: new Date().toISOString() }; this.quoteDraft = null; return structuredClone(this.quoteConfiguration); }
  async discardQuoteCatalogDraft() { this.quoteDraft = null; }
  async verifyEmail() { return { status: "VERIFIED" }; }
  async resendVerification() { return { accepted: true, retryAfterSeconds: 60 }; }
  async forgotPassword() { return null; }
  async resetPassword() { return null; }

  async listCasting(parameters = {}) { return page(this.casting.filter((record) => record.status === "APPROVED"), parameters); }
  async getCasting(id) {
    const record = this.casting.find((item) => item.id === id && item.status === "APPROVED");
    if (!record) throw new Error("El perfil de casting de demostración no existe.");
    return structuredClone(record);
  }
  async listLocations(parameters = {}) { return page(this.locations.filter((record) => record.status === "APPROVED"), parameters); }
  async getLocation(id) {
    const record = this.locations.find((item) => item.id === id && item.status === "APPROVED");
    if (!record) throw new Error("La locación de demostración no existe.");
    return structuredClone(record);
  }
  async listEquipment(parameters = {}) { return page([{ id: "equipment-sony-fx3", sampleKey: "equipment-sony-fx3" }, { id: "equipment-aputure-600d", sampleKey: "equipment-aputure-600d" }], parameters); }
  async listPortfolio(parameters = {}) { return page(this.portfolio.filter((record) => record.active), parameters); }
  async getPortfolioBySlug(slug) {
    const record = this.portfolio.find((item) => item.active && item.publicSlug === slug);
    if (!record) throw Object.assign(new Error("Este proyecto no está disponible."), { status: 404, code: "PORTFOLIO_NOT_FOUND" });
    return structuredClone(record);
  }
  async getProvinces() { return getProvinces(); }
  async getCities(provinceId) { return getCitiesByProvince(provinceId); }
  async getCastingCatalogs() { return this.activeCatalogs(); }
  async getManagedCatalogs() { return this.activeManagedCatalogs(); }

  async listCastingAdmin(parameters = {}) { return page(this.casting, parameters); }
  async listLocationsAdmin(parameters = {}) { return page(this.locations, parameters); }
  async listEquipmentAdmin(parameters = {}) { return page(this.equipment, parameters); }
  async listPortfolioAdmin(parameters = {}) { return page(this.portfolio, parameters); }
  async getCastingCatalogsAdmin() { return structuredClone(this.catalogs); }
  async getManagedCatalogsAdmin() { return structuredClone(this.managedCatalogs); }

  async moderateCasting(id, decision) { return this.moderate(this.casting, id, decision); }
  async updateLocationProductionDetails(id, details) { return this.update(this.locations, id, details); }
  async updateLocationRates(id, rates) { return this.update(this.locations, id, { rates }); }
  async moderateLocation(id, decision) { return this.moderate(this.locations, id, decision); }
  async createEquipment(data) { return this.create(this.equipment, { ...data, images: [] }, "equipment"); }
  async updateEquipment(id, data) { return this.update(this.equipment, id, data); }
  async deleteEquipment(id) { return this.remove(this.equipment, id); }
  async createPortfolioItem(data) {
    const publicSlug = createUniquePublicSlug(data.title, this.portfolio.map((item) => item.publicSlug));
    return this.create(this.portfolio, { ...data, publicSlug, ...this.portfolioRelations(data), mediaItems: [] }, "portfolio");
  }
  async updatePortfolioItem(id, data) { return this.update(this.portfolio, id, { ...data, ...this.portfolioRelations(data) }); }
  async deletePortfolioItem(id) { return this.remove(this.portfolio, id); }
  async reorderPortfolioItems({ categoryId, itemIds }) {
    const categoryItems = this.portfolio.filter((item) => item.categoryId === categoryId);
    if (new Set(itemIds).size !== itemIds.length || categoryItems.length !== itemIds.length
      || itemIds.some((id) => !categoryItems.some((item) => item.id === id))) {
      throw new Error("El orden debe incluir todos los proyectos de la categoría.");
    }
    itemIds.forEach((id, displayOrder) => {
      const item = this.portfolio.find((record) => record.id === id);
      item.displayOrder = displayOrder;
    });
    return categoryItems.sort((left, right) => left.displayOrder - right.displayOrder);
  }

  async createCastingCatalogOption(type, data) {
    const collection = this.catalogCollection(type);
    return this.create(collection, data, type.toLowerCase());
  }

  async updateCastingCatalogOption(type, id, data) { return this.update(this.catalogCollection(type), id, data); }
  async deleteCastingCatalogOption(type, id) { return this.update(this.catalogCollection(type), id, { active: false }); }
  async createManagedCatalogOption(type, data) { return this.create(this.managedCatalogCollection(type), data, type.toLowerCase()); }
  async updateManagedCatalogOption(type, id, data) { return this.update(this.managedCatalogCollection(type), id, data); }
  async deleteManagedCatalogOption(type, id) { return this.update(this.managedCatalogCollection(type), id, { active: false }); }

  async listMyCasting(parameters = {}) { return page(this.casting, parameters); }
  async listMyLocations(parameters = {}) { return page(this.locations, parameters); }
  async createCasting(data) { return this.create(this.casting, { ...data, status: "PENDING", images: [], createdAt: new Date().toISOString() }, "casting"); }
  async updateCasting(id, data) { return this.update(this.casting, id, data); }
  async createLocation(data) { return this.create(this.locations, { ...data, category: this.managedCatalogs.locationCategories.find((item) => item.id === data.categoryId) || null, status: "PENDING", images: [], createdAt: new Date().toISOString() }, "location"); }
  async updateLocation(id, data) { return this.update(this.locations, id, { ...data, category: this.managedCatalogs.locationCategories.find((item) => item.id === data.categoryId) || null, status: "PENDING" }); }
  async resolveLocationMapLink(url) {
    const point = parseGoogleMapsLink(url);
    if (!point) throw new Error("El enlace corto necesita conexión con el backend, o el enlace no contiene coordenadas.");
    return point;
  }
  async createCinemaRequest() { return { accepted: true, demo: true }; }
  resolveMediaUrl(path) { return path; }

  activeCatalogs() {
    return Object.fromEntries(Object.entries(this.catalogs).map(([key, options]) => [key, options.filter((option) => option.active)]));
  }

  activeManagedCatalogs() {
    return Object.fromEntries(Object.entries(this.managedCatalogs).map(([key, options]) => [key, options.filter((option) => option.active)]));
  }

  portfolioRelations(data) {
    const location = data.locationId
      ? this.locations.find((record) => record.id === data.locationId && record.status === "APPROVED")
      : null;
    const requestedCastingIds = new Set(data.castingProfileIds || []);
    return {
      location: location ? { id: location.id, name: location.name, cityName: location.cityName } : null,
      castingProfiles: this.casting
        .filter((record) => requestedCastingIds.has(record.id) && record.status === "APPROVED")
        .map((record) => ({ id: record.id, name: record.artisticName || record.fullName, fullName: record.fullName })),
    };
  }

  catalogCollection(type) {
    return this.catalogs[{
      GENDER: "genders", SKIN_TONE: "skinTones", CULTURE: "cultures", SHIRT_SIZE: "shirtSizes",
      HAIR_COLOR: "hairColors", EYE_COLOR: "eyeColors", ARTISTIC_PROFILE: "artisticProfiles",
      LANGUAGE: "languages", EXPERIENCE_LEVEL: "experienceLevels",
    }[type]];
  }

  managedCatalogCollection(type) {
    return this.managedCatalogs[{ EQUIPMENT_CATEGORY: "equipmentCategories", PORTFOLIO_CATEGORY: "portfolioCategories", LOCATION_CATEGORY: "locationCategories" }[type]];
  }

  moderate(records, id, decision) {
    return this.update(records, id, { status: decision.status, rejectionReason: decision.reason });
  }

  create(records, data, prefix) {
    const record = { ...data, id: `demo-${prefix}-${Date.now()}` };
    records.push(record);
    return record;
  }

  update(records, id, data) {
    const index = records.findIndex((record) => record.id === id);
    if (index < 0) throw new Error("El registro de demostración ya no existe.");
    records[index] = { ...records[index], ...data, id };
    return records[index];
  }

  remove(records, id) {
    const index = records.findIndex((record) => record.id === id);
    if (index >= 0) records.splice(index, 1);
    return null;
  }
}
