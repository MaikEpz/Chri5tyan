export const LOCATION_PRODUCTION_NUMBERS = Object.freeze([
  {
    "key": "maxPeople",
    "label": "Capacidad máxima de personas",
    "min": 1,
    "max": 100000,
    "step": 1
  },
  {
    "key": "areaSqm",
    "label": "Metros cuadrados aproximados (m²)",
    "min": 0.01,
    "max": 1000000,
    "step": 0.01
  },
  {
    "key": "roomCount",
    "label": "Número de habitaciones",
    "min": 0,
    "max": 10000,
    "step": 1
  },
  {
    "key": "bathroomCount",
    "label": "Número de baños",
    "min": 0,
    "max": 10000,
    "step": 1
  },
  {
    "key": "ceilingHeightM",
    "label": "Altura de techos (m)",
    "min": 0.01,
    "max": 100,
    "step": 0.01
  }
]);
export const LOCATION_PRODUCTION_SERVICES = Object.freeze([
  {
    "key": "hasOutdoorSpace",
    "label": "Espacio exterior"
  },
  {
    "key": "vehicleAccess",
    "label": "Acceso vehicular"
  },
  {
    "key": "parkingAvailable",
    "label": "Parqueadero"
  },
  {
    "key": "wifiAvailable",
    "label": "Internet / Wi-Fi"
  }
]);
export const LOCATION_RESTRICTIONS = Object.freeze([
  {
    "key": "photographyAllowed",
    "label": "Se permite fotografía"
  },
  {
    "key": "videoAllowed",
    "label": "Se permite video"
  },
  {
    "key": "commercialProductionsAllowed",
    "label": "Se permiten producciones comerciales"
  },
  {
    "key": "eventsAllowed",
    "label": "Se permiten eventos"
  },
  {
    "key": "noiseAllowed",
    "label": "Se permite ruido"
  },
  {
    "key": "musicAllowed",
    "label": "Se permite música"
  },
  {
    "key": "artificialSmokeAllowed",
    "label": "Se permite humo artificial"
  },
  {
    "key": "petsAllowed",
    "label": "Se permiten mascotas"
  },
  {
    "key": "foodAllowed",
    "label": "Se permite comida"
  },
  {
    "key": "decorationChangesAllowed",
    "label": "Se permite modificar decoración"
  },
  {
    "key": "furnitureMovingAllowed",
    "label": "Se permite mover muebles"
  }
]);

export const LOCATION_PRODUCTION_LABELS = Object.freeze({
  productionFeatures: "Características de producción", restrictions: "Restricciones",
  ...Object.fromEntries([...LOCATION_PRODUCTION_NUMBERS, ...LOCATION_PRODUCTION_SERVICES].map(({ key, label }) => [`productionFeatures.${key}`, label])),
  ...Object.fromEntries(LOCATION_RESTRICTIONS.map(({ key, label }) => [`restrictions.${key}`, label])),
});

export function validateLocationProduction(details) {
  const errors = {};
  for (const { key, min, max, step } of LOCATION_PRODUCTION_NUMBERS) {
    const raw = details?.productionFeatures?.[key];
    if (raw == null || raw === "") continue;
    const text = String(raw).trim(), value = Number(text);
    const valid = step === 1 ? /^\d+$/.test(text) : /^\d+(\.\d{1,2})?$/.test(text);
    if (!valid || !Number.isFinite(value) || value < min || value > max) {
      errors[`productionFeatures.${key}`] = `Indica un valor entre ${min} y ${max}${step === 1 ? ", sin decimales" : ", con máximo dos decimales"}`;
    }
  }
  for (const [section, fields] of [["productionFeatures", LOCATION_PRODUCTION_SERVICES], ["restrictions", LOCATION_RESTRICTIONS]]) {
    for (const { key } of fields) {
      const value = details?.[section]?.[key];
      if (value != null && typeof value !== "boolean") errors[`${section}.${key}`] = "Selecciona Sí, No o Sin especificar";
    }
  }
  return errors;
}

export function normalizeLocationProduction(details) {
  return {
    productionFeatures: Object.fromEntries([
      ...LOCATION_PRODUCTION_NUMBERS.map(({ key }) => [key, details?.productionFeatures?.[key] == null || details.productionFeatures[key] === "" ? null : Number(details.productionFeatures[key])]),
      ...LOCATION_PRODUCTION_SERVICES.map(({ key }) => [key, details?.productionFeatures?.[key] ?? null]),
    ]),
    restrictions: Object.fromEntries(LOCATION_RESTRICTIONS.map(({ key }) => [key, details?.restrictions?.[key] !== false])),
  };
}
