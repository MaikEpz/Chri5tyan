export const ADMIN_NAV_GROUPS = Object.freeze([
  {
    id: "review",
    label: "Revisión",
    items: Object.freeze([
      { id: "casting", label: "Casting", description: "Revisa perfiles enviados", icon: "casting" },
      { id: "location", label: "Locaciones", description: "Aprueba espacios registrados", icon: "location" },
      { id: "privacy", label: "Privacidad", description: "Atiende derechos de datos", icon: "privacy" },
    ]),
  },
  {
    id: "content",
    label: "Contenido",
    items: Object.freeze([
      { id: "equipment", label: "Equipos", description: "Gestiona el inventario", icon: "equipment" },
      { id: "portfolio", label: "Portafolio", description: "Publica proyectos y medios", icon: "portfolio" },
    ]),
  },
  {
    id: "settings",
    label: "Configuración",
    items: Object.freeze([
      { id: "catalogs", label: "Catálogos", description: "Edita opciones del sistema", icon: "catalogs" },
      { id: "quotes", label: "Cotizaciones", description: "Ajusta precios y reglas", icon: "quotes" },
    ]),
  },
]);

export const ADMIN_OVERVIEW_ITEM = Object.freeze({
  id: "overview",
  label: "Resumen",
  description: "Inicio de Administración",
  icon: "overview",
});

export function findAdminNavigationItem(id) {
  if (id === ADMIN_OVERVIEW_ITEM.id) return ADMIN_OVERVIEW_ITEM;
  return ADMIN_NAV_GROUPS.flatMap((group) => group.items).find((item) => item.id === id) || ADMIN_OVERVIEW_ITEM;
}
