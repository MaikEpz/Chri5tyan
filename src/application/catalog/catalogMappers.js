import { locationRatesSummary, numericLocationRates } from "../../domain/catalog/locationRates.js";
import { getCityById, getProvinceById } from "../../domain/catalog/locationCatalogs.js";
import { SAMPLE_CASTING, SAMPLE_EQUIPMENT, SAMPLE_LOCATIONS } from "./sampleRecords.js";
import { formatLocationAvailability, normalizeLocationAvailability } from "../../domain/catalog/locationAvailability.js";

const SAMPLE_BY_KEY = new Map([...SAMPLE_CASTING, ...SAMPLE_LOCATIONS, ...SAMPLE_EQUIPMENT].map((record) => [record.id, record]));

function initials(name) {
  return String(name || "").split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
}

function money(value, unit) {
  return `$${Number(value || 0).toLocaleString("en-US")} por ${unit}`;
}

function rateLabel(rate, unit) {
  if (!rate) return null;
  const suffix = rate.negotiable ? " · negociable" : "";
  return `$${Number(rate.value).toLocaleString("en-US")} / ${unit}${suffix}`;
}

function numericRate(rate) {
  if (!rate || rate.value == null) return null;
  const value = Number(rate.value);
  return Number.isFinite(value) ? { ...rate, value } : null;
}

function mapImages(record, gateway) {
  return [...(record.images || [])].sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0)).map((item) => ({ ...item, url: gateway.resolveMediaUrl(item.url) }));
}

function equipmentFulfillment(record) {
  const fulfillment = record.fulfillment;
  return {
    studioPickupAvailable: fulfillment?.studioPickupAvailable ?? true,
    deliveryAvailable: fulfillment?.deliveryAvailable ?? false,
    deliveryFee: fulfillment?.deliveryFee == null ? null : Number(fulfillment.deliveryFee),
  };
}

function mapMediaItem(item, gateway) {
  return item ? { ...item, url: gateway.resolveMediaUrl(item.url) } : null;
}

function sampleRecord(record) {
  const sample = SAMPLE_BY_KEY.get(record.sampleKey);
  if (!sample) return null;
  const images = sample.imageUrl ? Array(5).fill(null).map((_, index) => ({ id: `${sample.id}-${index}`, url: sample.imageUrl })) : [];
  return { ...sample, id: record.id, sampleKey: record.sampleKey, images, isSample: true };
}

export function mapCasting(record, gateway) {
  const sample = sampleRecord(record);
  if (sample) {
    return {
      ...sample,
      kind: "casting",
      avatarImageUrl: sample.imageUrl,
      coverImageUrl: sample.imageUrl,
    };
  }
  const headshot = mapMediaItem(record.headshot, gateway);
  const fullBodyPhoto = mapMediaItem(record.fullBodyPhoto, gateway);
  const profilePhoto = mapMediaItem(record.profilePhoto, gateway);
  const additionalPhotos = [...(record.additionalPhotos || [])]
    .sort((left, right) => (left.sortOrder ?? 0) - (right.sortOrder ?? 0))
    .map((item) => mapMediaItem(item, gateway));
  const photos = [headshot, fullBodyPhoto, profilePhoto, ...additionalPhotos].filter(Boolean);
  return {
    id: record.id,
    imageUrl: photos[0]?.url || null,
    images: photos,
    kind: "casting",
    avatarImageUrl: headshot?.url || null,
    coverImageUrl: additionalPhotos[0]?.url || fullBodyPhoto?.url || profilePhoto?.url || headshot?.url || null,
    initials: initials(record.artisticName || record.fullName),
    name: record.artisticName || record.fullName,
    fullName: record.fullName,
    artisticName: record.artisticName,
    age: record.age,
    heightCm: record.heightCm,
    gender: record.gender,
    skinTone: record.skinTone,
    culture: record.culture,
    contactEmail: record.contactEmail,
    socialLinks: record.socialLinks || [],
    specialty: "Talento audiovisual",
    details: [
      `${record.age} años`, `${(record.heightCm / 100).toFixed(2)} m`,
      record.artisticProfiles?.map((item) => item.name).join(", "),
      record.hairColor?.name && `Cabello ${record.hairColor.name}`,
      record.eyeColor?.name && `Ojos ${record.eyeColor.name}`,
      record.shirtSize?.name && `Camiseta ${record.shirtSize.name}`,
      record.pantsSize != null && `Pantalón ${record.pantsSize}`,
      record.shoeSize != null && `Zapatos ${record.shoeSize}`,
      record.experienceLevel?.name,
      record.languages?.map((item) => item.name).join(", "),
      record.aboutMe,
    ].filter(Boolean),
    cardDetails: [`${record.age} años`, `${(record.heightCm / 100).toFixed(2)} m`, record.artisticProfiles?.map((item) => item.name).join(", ")].filter(Boolean),
    summary: record.aboutMe,
    availability: record.availability,
    budget: [
      rateLabel(record.rates?.hourly, "hora"),
      rateLabel(record.rates?.halfDay, "media jornada"),
      rateLabel(record.rates?.daily, "jornada completa"),
    ].filter(Boolean).join(" · "),
    rates: {
      hourly: numericRate(record.rates?.hourly),
      halfDay: numericRate(record.rates?.halfDay),
      daily: numericRate(record.rates?.daily),
    },
    shirtSize: record.shirtSize,
    pantsSize: record.pantsSize,
    shoeSize: record.shoeSize,
    hairColor: record.hairColor,
    eyeColor: record.eyeColor,
    artisticProfiles: record.artisticProfiles || [],
    languages: record.languages || [],
    experienceLevel: record.experienceLevel,
    aboutMe: record.aboutMe,
    headshot,
    fullBodyPhoto,
    profilePhoto,
    additionalPhotos,
    reel: mapMediaItem(record.reel, gateway),
    isSample: false,
  };
}

export function mapLocation(record, gateway) {
  const category = record.category ?? record.categories?.[0] ?? null;
  const sample = sampleRecord(record);
  const weeklyAvailability = normalizeLocationAvailability(record.availability ?? sample?.weeklyAvailability);
  const availability = formatLocationAvailability(weeklyAvailability);
  if (sample) return { ...sample, kind: "location", availability, weeklyAvailability, productionFeatures: record.productionFeatures, restrictions: record.restrictions, ...(record.rates ? { rates: numericLocationRates(record.rates), budget: locationRatesSummary(record) } : {}), category, cardDetails: [...(sample.cardDetails || []), ...(category ? [category.name] : [])] };
  const provinceName = record.provinceName || getProvinceById(record.provinceId)?.name || record.province;
  const cityName = record.cityName || getCityById(record.cityId)?.name || record.city;
  return {
    id: record.id,
    imageUrl: record.images?.[0]?.url ? gateway.resolveMediaUrl(record.images[0].url) : null,
    images: mapImages(record, gateway),
    initials: initials(record.name),
    name: record.name,
    provinceId: record.provinceId,
    provinceName,
    cityId: record.cityId,
    cityName,
    address: record.address,
    mapLocation: record.mapLocation,
    specialty: [cityName, provinceName].filter(Boolean).join(", ") || "Locación audiovisual",
    details: [[cityName, provinceName].filter(Boolean).join(", "), record.address].filter(Boolean),
    category,
    cardDetails: [category?.name, record.address].filter(Boolean),
    summary: record.description,
    availability,
    weeklyAvailability,
    kind: "location",
    productionFeatures: record.productionFeatures,
    restrictions: record.restrictions,
    budget: locationRatesSummary(record),
    rates: numericLocationRates(record.rates),
    hourlyBudget: record.hourlyBudget == null ? null : Number(record.hourlyBudget),
    hourlyBudgetNegotiable: Boolean(record.hourlyBudgetNegotiable),
    isSample: false,
  };
}

export function mapEquipment(record, gateway) {
  const availabilityLabels = { AVAILABLE: "Disponible", LIMITED: "Disponibilidad limitada", UNAVAILABLE: "No disponible" };
  const sample = sampleRecord(record);
  if (sample) {
    return {
      ...sample,
      code: record.code || null,
      fulfillment: equipmentFulfillment(record),
      cardDetails: record.code
        ? [`Código ${record.code}`, ...(sample.cardDetails || [])]
        : sample.cardDetails || [],
    };
  }
  return {
    id: record.id,
    kind: "equipment",
    imageUrl: record.images?.[0]?.url ? gateway.resolveMediaUrl(record.images[0].url) : null,
    images: mapImages(record, gateway),
    initials: initials(record.name),
    name: record.name,
    code: record.code || null,
    categoryId: record.categoryId,
    categoryName: record.categoryName,
    specialty: record.categoryName,
    details: String(record.specifications || "").split(",").map((detail) => detail.trim()).filter(Boolean),
    cardDetails: record.code ? [`Código ${record.code}`] : [],
    summary: record.specifications,
    availabilityStatus: record.availabilityStatus,
    availabilityNotes: record.availabilityNotes,
    availability: [availabilityLabels[record.availabilityStatus], record.availabilityNotes].filter(Boolean).join(" · "),
    dailyRate: Number(record.dailyRate),
    fulfillment: equipmentFulfillment(record),
    budget: money(record.dailyRate, "día"),
    isSample: false,
  };
}

export function mapModerationRecord(record, kind, gateway) {
  if (kind !== "casting") return { ...record, kind, media: mapImages(record, gateway) };
  const headshot = mapMediaItem(record.headshot, gateway);
  const fullBodyPhoto = mapMediaItem(record.fullBodyPhoto, gateway);
  const profilePhoto = mapMediaItem(record.profilePhoto, gateway);
  const additionalPhotos = (record.additionalPhotos || []).map((item) => mapMediaItem(item, gateway));
  return {
    ...record,
    kind,
    headshot,
    fullBodyPhoto,
    profilePhoto,
    additionalPhotos,
    reel: mapMediaItem(record.reel, gateway),
    media: [headshot, fullBodyPhoto, profilePhoto, ...additionalPhotos].filter(Boolean),
  };
}

function resolveMedia(item, gateway) {
  return item ? { ...item, url: gateway.resolveMediaUrl(item.url) } : null;
}

export function mapEquipmentAdmin(record, gateway) {
  return { ...record, category: record.categoryName, availability: record.availabilityNotes, images: (record.images || []).map((item) => resolveMedia(item, gateway)) };
}

export function mapPortfolio(record, gateway) {
  const mediaItems = (record.mediaItems || []).map((item) => resolveMedia(item, gateway));
  return {
    ...record,
    category: record.categoryName,
    mediaItems,
    featuredMedia: resolveMedia(record.featuredMedia || record.media, gateway),
    media: resolveMedia(record.media, gateway),
    cover: resolveMedia(record.cover, gateway),
    images: (record.images || []).map((item) => resolveMedia(item, gateway)),
    location: record.location || null,
    castingProfiles: record.castingProfiles || [],
  };
}

export function mapPage(response, mapper, gateway) {
  return { records: response.content.map((record) => mapper(record, gateway)), page: response.page, totalElements: response.totalElements, totalPages: response.totalPages, hasMore: !response.last };
}
