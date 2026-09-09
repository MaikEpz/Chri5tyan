export function normalizeMapLocation(value) {
  if (!value || value.latitude == null || value.longitude == null) return null;
  const latitude = Number(value.latitude);
  const longitude = Number(value.longitude);
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  return {
    latitude,
    longitude,
    placeId: String(value.placeId || "").trim() || null,
  };
}

export function validateMapLocation(value) {
  if (value == null) return {};
  const point = normalizeMapLocation(value);
  if (!point) return { mapLocation: "Selecciona nuevamente la ubicación en el mapa" };
  if (point.latitude < -90 || point.latitude > 90) return { mapLocation: "La latitud debe estar entre -90 y 90" };
  if (point.longitude < -180 || point.longitude > 180) return { mapLocation: "La longitud debe estar entre -180 y 180" };
  if (point.placeId && !/^[A-Za-z0-9_-]{1,255}$/.test(point.placeId)) return { mapLocation: "La referencia del mapa no es válida" };
  return {};
}

export function googleMapsUrl(value) {
  const point = normalizeMapLocation(value);
  if (!point) return "";
  const query = `${point.latitude},${point.longitude}`;
  const parameters = new URLSearchParams({ api: "1", query });
  if (point.placeId) parameters.set("query_place_id", point.placeId);
  return `https://www.google.com/maps/search/?${parameters}`;
}

export function parseGoogleMapsLink(rawUrl) {
  try {
    const url = new URL(String(rawUrl || "").trim());
    const hosts = new Set(["google.com", "www.google.com", "maps.google.com"]);
    if (url.protocol !== "https:" || !hosts.has(url.hostname.toLowerCase())) return null;
    const decoded = decodeURIComponent(url.href);
    const match = decoded.match(/@(-?\d{1,3}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/)
      || decoded.match(/!3d(-?\d{1,3}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/)
      || ["q", "query", "ll"].map((key) => url.searchParams.get(key)?.match(/^\s*(-?\d{1,3}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/)).find(Boolean);
    if (!match) return null;
    const point = normalizeMapLocation({ latitude: match[1], longitude: match[2] });
    return Object.keys(validateMapLocation(point)).length ? null : point;
  } catch {
    return null;
  }
}
