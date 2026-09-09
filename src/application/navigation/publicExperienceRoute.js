import { isValidPublicSlug } from "../../domain/catalog/publicSlug.js";

export const PUBLIC_WORKSPACE_SECTIONS = Object.freeze({
  cotizaciones: "quotes",
  casting: "casting",
  locaciones: "locations",
  equipos: "equipment",
});

const PUBLIC_PATHS_BY_SECTION = Object.freeze(
  Object.fromEntries(Object.entries(PUBLIC_WORKSPACE_SECTIONS).map(([path, section]) => [section, path])),
);

export const HOME_EXPERIENCE_ROUTE = Object.freeze({ kind: "home" });

export function parsePublicExperienceRoute(hash = "") {
  const value = String(hash).replace(/^#/, "").split("?", 1)[0].replace(/\/+$/, "") || "/";
  if (value === "/") return HOME_EXPERIENCE_ROUTE;
  const section = PUBLIC_WORKSPACE_SECTIONS[value.replace(/^\//, "")];
  if (section) return { kind: "desktop", section };
  if (value === "/portafolio") return { kind: "portfolio", projectSlug: null };
  if (!value.startsWith("/portafolio/")) return null;
  let projectSlug;
  try {
    projectSlug = decodeURIComponent(value.slice("/portafolio/".length));
  } catch {
    return null;
  }
  return isValidPublicSlug(projectSlug)
    ? { kind: "portfolio", projectSlug }
    : null;
}

export function buildPublicExperienceHash(route) {
  if (!route || route.kind === "home") return "";
  if (route.kind === "desktop") {
    const path = PUBLIC_PATHS_BY_SECTION[route.section];
    if (!path) throw new TypeError("La sección pública no es válida.");
    return `#/${path}`;
  }
  if (route.kind === "portfolio") {
    if (!route.projectSlug) return "#/portafolio";
    if (!isValidPublicSlug(route.projectSlug)) throw new TypeError("El slug público no es válido.");
    return `#/portafolio/${encodeURIComponent(route.projectSlug)}`;
  }
  throw new TypeError("La ruta pública no es válida.");
}

export function buildPublicExperienceUrl(route, locationLike = window.location) {
  const hash = buildPublicExperienceHash(route);
  return `${locationLike.origin}${locationLike.pathname}${locationLike.search}${hash}`;
}

export function publicExperienceRouteKey(route) {
  return buildPublicExperienceHash(route) || "#/";
}

export function routeForWorkspaceSection(section) {
  return PUBLIC_PATHS_BY_SECTION[section] ? { kind: "desktop", section } : null;
}
