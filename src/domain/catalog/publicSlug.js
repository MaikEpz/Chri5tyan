export const PUBLIC_SLUG_MAX_LENGTH = 80;

const PUBLIC_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function normalizePublicSlug(value = "") {
  return String(value)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("es")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, PUBLIC_SLUG_MAX_LENGTH)
    .replace(/-+$/g, "");
}

export function isValidPublicSlug(value) {
  const slug = String(value || "");
  return slug.length > 0
    && slug.length <= PUBLIC_SLUG_MAX_LENGTH
    && PUBLIC_SLUG_PATTERN.test(slug);
}

export function createUniquePublicSlug(title, existingSlugs = []) {
  const base = normalizePublicSlug(title) || "proyecto";
  const used = new Set(existingSlugs.map((slug) => String(slug).toLocaleLowerCase("es")));
  if (!used.has(base)) return base;
  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) suffix += 1;
  return `${base}-${suffix}`;
}
