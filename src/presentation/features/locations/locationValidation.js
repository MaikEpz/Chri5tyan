import { LOCATION_PRODUCTION_LABELS, validateLocationProduction } from "../../../domain/catalog/locationProduction.js";
import { validateImageFile } from "../../../domain/media/imageUploadPolicy.js";

import { LOCATION_RATE_FIELD_LABELS, validateLocationRates, locationRateErrorFields } from "../../../domain/catalog/locationRates.js";
import { validateLocationAvailability } from "../../../domain/catalog/locationAvailability.js";
import { validateMapLocation } from "../../../domain/catalog/locationMap.js";

export const LOCATION_FIELD_LABELS = Object.freeze({
  name: "Nombre de la locación", address: "Dirección", provinceId: "Provincia", cityId: "Ciudad",
  categoryId: "Tipo de locación", availability: "Disponibilidad semanal", description: "Descripción",
  mapLocation: "Ubicación en el mapa",
  publicationAuthorized: "Autorización de publicación",
  mediaAndLocationRightsConfirmed: "Derechos sobre la locación y sus imágenes",
  ...LOCATION_RATE_FIELD_LABELS, ...LOCATION_PRODUCTION_LABELS, images: "Fotos",
});

export function validateLocationData(data, { categories = [], currentCategory = null, cities = [], images = [], creating = true } = {}) {
  const errors = {};
  for (const [key, max] of [["name", 140], ["address", 250], ["description", 4000]]) {
    if (!String(data[key] ?? "").trim()) errors[key] = "Completa este campo";
    else if (data[key].length > max) errors[key] = `Máximo ${max} caracteres`;
  }
  const availabilityError = validateLocationAvailability(data.availability);
  if (availabilityError) errors.availability = availabilityError;
  if (!data.cityId || !cities.some((city) => city.id === data.cityId)) errors.cityId = "Selecciona una ciudad válida";
  const options = currentCategory && !categories.some((entry) => entry.id === currentCategory.id)
    ? [...categories, currentCategory] : categories;
  if (!data.categoryId) errors.categoryId = "Selecciona un tipo de locación";
  else if (!options.some((item) => item.id === data.categoryId
      && (item.active !== false || currentCategory?.id === data.categoryId))) {
    errors.categoryId = "Selecciona un tipo de locación válido y activo";
  }
  Object.assign(errors, validateLocationRates(data.rates), validateLocationProduction(data), validateMapLocation(data.mapLocation));
  if (data.publicationAuthorized !== true) errors.publicationAuthorized = "Debes autorizar la publicación de la ficha";
  if (data.mediaAndLocationRightsConfirmed !== true) errors.mediaAndLocationRightsConfirmed = "Debes confirmar que tienes derechos o autorización sobre el espacio y sus imágenes";
  if (creating && images.length < 1) errors.images = "Debe subir al menos 1 foto y máximo 5 fotos";
  else if (images.length > 5) errors.images = "Se permiten máximo 5 fotos";
  else {
    try { images.forEach((file) => validateImageFile(file)); }
    catch (error) { errors.images = error.message; }
  }
  return errors;
}

export function locationRequestErrors(error) {
  if (["INVALID_IMAGE", "IMAGE_TOO_LARGE", "IMAGE_DIMENSIONS_TOO_LARGE", "ANIMATED_IMAGE", "IMAGE_PROCESSING_FAILED", "IMAGE_PROCESSING_TIMEOUT"].includes(error?.code)) {
    return { images: error.message };
  }
  return Object.fromEntries(Object.entries(locationRateErrorFields(error?.details)).filter(([, message]) => typeof message === "string")
    .map(([key, message]) => [key.replace(/^data\./, "")
      .replace(/^categoryIds(?:\[.*\])?$/, "categoryId")
      .replace(/^availability\..*$/, "availability")
      .replace(/^mapLocation\..*$/, "mapLocation"), message]));
}
