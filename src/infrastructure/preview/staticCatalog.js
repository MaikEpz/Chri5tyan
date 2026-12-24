// Catalogo de la version publicada sin servidor: responde igual que la API, con ejemplos incluidos en la web.
const normalize = (value) => String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const same = (wanted, ...actual) => !wanted || actual.includes(wanted);
const matchesText = (query, ...values) => normalize(query).split(/\s+/).filter(Boolean).every((word) => normalize(values.join(" ")).includes(word));

const RATE_KEYS = Object.freeze({ HOURLY: "hourly", HALF_DAY: "halfDay", DAILY: "daily", WORKDAY: "workday" });

function withinBudget(rates, unit, maximum) {
  if (!unit) return true;
  const rate = rates?.[RATE_KEYS[unit]];
  if (!rate) return false;
  return !maximum || Number(rate.value) <= Number(maximum);
}

function opensOn(availability, day, from, to) {
  if (!day) return true;
  const entry = availability?.days?.find((item) => item.dayOfWeek === day);
  if (!entry || entry.status === "UNAVAILABLE") return false;
  if (!from || !to || entry.allDay || !entry.timeSlots?.length) return true;
  return entry.timeSlots.some((slot) => slot.startTime <= from && slot.endTime >= to);
}

function paginate(records, { page = 0, size = 12 } = {}) {
  const totalPages = Math.ceil(records.length / size);
  return {
    content: records.slice(page * size, (page + 1) * size),
    page, size, totalElements: records.length, totalPages, first: page === 0, last: page + 1 >= totalPages,
  };
}

function find(records, matches) {
  const record = records.find(matches);
  if (!record) throw Object.assign(new Error("Este contenido no está disponible."), { status: 404 });
  return record;
}

export function createStaticCatalog(data) {
  return {
    listPortfolio: async (parameters) => paginate(data.portfolio, parameters),
    getPortfolioBySlug: async (slug) => find(data.portfolio, (item) => item.publicSlug === slug),
    listCasting: async (parameters = {}) => paginate(data.casting.filter((item) => (
      matchesText(parameters.q, item.fullName, item.artisticName, item.aboutMe)
      && matchesText(parameters.availability, item.availability)
      && (!parameters.minAge || item.age >= Number(parameters.minAge))
      && same(parameters.genderId, item.gender?.id)
      && same(parameters.skinToneId, item.skinTone?.id)
      && same(parameters.cultureId, item.culture?.id)
      && same(parameters.hairColorId, item.hairColor?.id)
      && same(parameters.eyeColorId, item.eyeColor?.id)
      && same(parameters.artisticProfileId, ...(item.artisticProfiles || []).map((profile) => profile.id))
      && withinBudget(item.rates, parameters.rateUnit, parameters.maxRate)
    )), parameters),
    getCasting: async (id) => find(data.casting, (item) => item.id === id),
    listLocations: async (parameters = {}) => paginate(data.locations.filter((item) => (
      matchesText(parameters.q, item.name, item.description, item.address, item.category?.name)
      && same(parameters.provinceId, item.provinceId)
      && same(parameters.cityId, item.cityId)
      && opensOn(item.availability, parameters.availableDay, parameters.availableFrom, parameters.availableTo)
      && withinBudget(item.rates, parameters.rateUnit, parameters.maxBudget)
    )), parameters),
    getLocation: async (id) => find(data.locations, (item) => item.id === id),
    listEquipment: async (parameters = {}) => paginate(data.equipment.filter((item) => (
      matchesText(parameters.q, item.name, item.specifications, item.categoryName)
      && same(parameters.categoryId, item.categoryId)
    )), parameters),
    getCastingCatalogs: async () => data.castingCatalogs,
    getManagedCatalogs: async () => data.catalogs,
    getProductionQuoteConfiguration: async () => data.quoteConfiguration,
  };
}
