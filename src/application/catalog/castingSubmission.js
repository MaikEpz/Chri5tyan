export function buildCastingSubmissionCommand({
  fields,
  socialLinks = [],
  additionalPhotoSlots = [],
  additionalPhotoUploads = [],
  coverPhotoIndex = null,
  retainReel = false,
  currentReelId = null,
  ratesEnabled = {},
}) {
  const coverEntry = coverPhotoIndex == null ? null : additionalPhotoSlots[coverPhotoIndex];

  return {
    artisticName: fields.artisticName,
    contactEmail: fields.contactEmail,
    socialLinks: socialLinks.map(({ platform, url }) => ({
      platform: platform.trim(),
      url: url.trim(),
    })),
    age: Number(fields.age),
    genderId: fields.genderId,
    heightCm: Number(fields.heightCm),
    shirtSizeId: fields.shirtSizeId,
    pantsSize: Number(fields.pantsSize),
    shoeSize: Number(fields.shoeSize),
    hairColorId: fields.hairColorId,
    eyeColorId: fields.eyeColorId,
    skinToneId: fields.skinToneId,
    cultureId: fields.cultureId,
    artisticProfileIds: fields.artisticProfileIds || [],
    languageIds: fields.languageIds || [],
    experienceLevelId: fields.experienceLevelId,
    aboutMe: fields.aboutMe,
    availability: fields.availability,
    retainedAdditionalPhotoIds: additionalPhotoSlots.flatMap((slot) => (
      slot?.photo?.id ? [slot.photo.id] : []
    )),
    coverPhotoId: coverEntry?.photo?.id || null,
    coverPhotoUploadIndex: coverEntry?.file
      ? additionalPhotoUploads.indexOf(coverEntry.file)
      : null,
    retainedReelId: retainReel ? currentReelId : null,
    rates: {
      hourly: ratesEnabled.hourly ? {
        value: Number(fields.hourlyRate),
        negotiable: fields.hourlyNegotiable === "on",
      } : null,
      halfDay: ratesEnabled.halfDay ? {
        value: Number(fields.halfDayRate),
        negotiable: fields.halfDayNegotiable === "on",
      } : null,
      daily: ratesEnabled.daily ? {
        value: Number(fields.dailyRate),
        negotiable: fields.dailyNegotiable === "on",
      } : null,
    },
    publicationAuthorized: fields.publicationAuthorized === "on",
    sensitiveDataAuthorized: fields.sensitiveDataAuthorized === "on",
    mediaRightsConfirmed: fields.mediaRightsConfirmed === "on",
  };
}

export function isSecureCastingUrl(value) {
  try {
    const url = new URL(value);
    return /^https:\/\/[^\s]+$/.test(value)
      && url.protocol === "https:"
      && Boolean(url.hostname)
      && !url.username
      && !url.password;
  } catch {
    return false;
  }
}

export function validateCastingData(data, catalogs = {}, current = null) {
  const errors = {};
  for (const [field, max] of Object.entries({ artisticName: 120, contactEmail: 190, aboutMe: 3000, availability: 2000 })) {
    if (!String(data[field] ?? "").trim()) errors[field] = "Este campo es obligatorio.";
    else if (String(data[field]).length > max) errors[field] = `Máximo ${max} caracteres.`;
  }
  if (data.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.contactEmail)) errors.contactEmail = "Escribe un correo válido.";
  for (const [field, min, max, step] of [["age", 18, 100, 1], ["heightCm", 100, 230, 1], ["pantsSize", 20, 80, 0.5], ["shoeSize", 25, 55, 0.5]]) {
    const value = data[field];
    if (typeof value !== "number" || !Number.isFinite(value) || value < min || value > max) errors[field] = `Indica un número entre ${min} y ${max}.`;
    else if (!Number.isInteger(value / step)) errors[field] = step === 1 ? "Indica un número entero." : "Usa incrementos de 0.5.";
  }
  for (const [field, catalog, property] of [
    ["genderId", "genders", "gender"], ["cultureId", "cultures", "culture"], ["shirtSizeId", "shirtSizes", "shirtSize"],
    ["skinToneId", "skinTones", "skinTone"], ["hairColorId", "hairColors", "hairColor"], ["eyeColorId", "eyeColors", "eyeColor"],
    ["experienceLevelId", "experienceLevels", "experienceLevel"],
  ]) {
    const id = data[field];
    if (!id) errors[field] = "Selecciona una opción.";
    else if (id !== current?.[property]?.id && !(catalogs[catalog] || []).some((option) => option.id === id && option.active !== false)) errors[field] = "Selecciona una opción activa del catálogo.";
  }
  for (const [field, catalog] of [["artisticProfileIds", "artisticProfiles"], ["languageIds", "languages"]]) {
    const ids = data[field];
    if (!Array.isArray(ids) || !ids.length) errors[field] = "Selecciona al menos una opción.";
    else if (new Set(ids).size !== ids.length) errors[field] = "No repitas selecciones.";
    else if (ids.some((id) => !(current?.[catalog] || []).some((item) => item.id === id) && !(catalogs[catalog] || []).some((option) => option.id === id && option.active !== false))) errors[field] = "Hay selecciones no válidas o inactivas.";
  }
  if (!data.rates || ![data.rates.hourly, data.rates.halfDay, data.rates.daily].some(Boolean)) errors.rates = "Indica al menos una tarifa por hora, media jornada o jornada completa.";
  for (const [type, field] of [["hourly", "hourlyRate"], ["halfDay", "halfDayRate"], ["daily", "dailyRate"]]) {
    const rate = data.rates?.[type];
    if (!rate) continue;
    if (!Number.isFinite(rate.value) || rate.value <= 0 || rate.value > 9999999999.99) errors[field] = "Indica un valor mayor que cero y de hasta 9999999999.99 USD.";
    else if (!/^\d+(?:\.\d{1,2})?$/.test(String(rate.value))) errors[field] = "Usa como máximo 2 decimales.";
  }
  if (!Array.isArray(data.socialLinks) || data.socialLinks.length > 10) errors.socialLinks = "Se permiten como máximo 10 redes sociales.";
  else data.socialLinks.forEach((link, index) => {
    if (!link?.platform?.trim() || link.platform.length > 50) errors[`socialLinks[${index}].platform`] = "Escribe un nombre de hasta 50 caracteres.";
    if (!link?.url || link.url.length > 500 || !isSecureCastingUrl(link.url)) errors[`socialLinks[${index}].url`] = "Usa una URL HTTPS válida de hasta 500 caracteres, sin credenciales.";
  });
  if (data.publicationAuthorized !== true) errors.publicationAuthorized = "Debes autorizar la publicación del perfil.";
  if (data.sensitiveDataAuthorized !== true) errors.sensitiveDataAuthorized = "Debes autorizar expresamente el tratamiento y publicación de los datos sensibles seleccionados.";
  if (data.mediaRightsConfirmed !== true) errors.mediaRightsConfirmed = "Debes confirmar que tienes derechos o autorización sobre las imágenes, el video y la voz.";
  return errors;
}
