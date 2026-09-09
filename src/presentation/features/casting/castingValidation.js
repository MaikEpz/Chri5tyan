export const CASTING_FIELD_LABELS = Object.freeze({
  artisticName: "Nombre artístico", contactEmail: "Correo de contacto", age: "Edad", genderId: "Género",
  cultureId: "Cultura", heightCm: "Estatura (cm)", shirtSizeId: "Talla de camiseta", pantsSize: "Talla de pantalón",
  shoeSize: "Talla de zapatos", hairColorId: "Color de cabello", eyeColorId: "Color de ojos", skinToneId: "Tono de piel",
  artisticProfileIds: "Aptitudes artísticas", languageIds: "Idiomas", experienceLevelId: "Nivel de experiencia",
  aboutMe: "Sobre mí", availability: "Horarios disponibles", socialLinks: "Redes sociales", rates: "Tarifas",
  hourlyRate: "Valor por hora", halfDayRate: "Valor por media jornada", dailyRate: "Valor por jornada completa",
  retainedAdditionalPhotoIds: "Fotografías adicionales conservadas", retainedReelId: "Reel conservado",
  headshot: "Foto principal / headshot", fullBodyPhoto: "Foto de cuerpo completo", profilePhoto: "Foto de perfil",
  additionalPhotos: "Fotografías adicionales", reel: "Reel / videobook", data: "Datos del perfil",
  publicationAuthorized: "Autorización de publicación",
  sensitiveDataAuthorized: "Autorización de datos sensibles",
  mediaRightsConfirmed: "Derechos sobre imagen, video y voz",
});

export function castingFieldLabels(links = []) {
  const labels = { ...CASTING_FIELD_LABELS };
  links.forEach((_, index) => {
    labels[`socialLinks[${index}].platform`] = `Red social ${index + 1}`;
    labels[`socialLinks[${index}].url`] = `URL de red social ${index + 1}`;
  });
  return labels;
}

export function normalizeCastingErrors(details) {
  if (!details || typeof details !== "object" || Array.isArray(details)) return {};
  const aliases = { "rates.hourly.value": "hourlyRate", "rates.halfDay.value": "halfDayRate", "rates.daily.value": "dailyRate" };
  const result = {};
  for (const [path, value] of Object.entries(details)) {
    const field = path.replace(/^data\./, "");
    const key = aliases[field] || field.replace(/^(artisticProfileIds|languageIds|retainedAdditionalPhotoIds)\[.*$/, "$1");
    const text = Array.isArray(value) ? value.filter((item) => typeof item === "string").join(". ") : value;
    if (typeof text === "string" && text.trim()) result[key] = text;
  }
  return result;
}
