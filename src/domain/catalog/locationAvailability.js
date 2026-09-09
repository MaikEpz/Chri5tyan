export const LOCATION_TIMEZONE = "America/Guayaquil";

export const LOCATION_WEEKDAYS = Object.freeze([
  { value: "MONDAY", label: "Lunes", shortLabel: "Lun" },
  { value: "TUESDAY", label: "Martes", shortLabel: "Mar" },
  { value: "WEDNESDAY", label: "Miércoles", shortLabel: "Mié" },
  { value: "THURSDAY", label: "Jueves", shortLabel: "Jue" },
  { value: "FRIDAY", label: "Viernes", shortLabel: "Vie" },
  { value: "SATURDAY", label: "Sábado", shortLabel: "Sáb" },
  { value: "SUNDAY", label: "Domingo", shortLabel: "Dom" },
]);

export const LOCATION_AVAILABILITY_STATUSES = Object.freeze([
  { value: "AVAILABLE", label: "Disponible" },
  { value: "UNAVAILABLE", label: "No disponible" },
  { value: "ON_REQUEST", label: "Bajo consulta" },
]);

function normalizeTime(value) {
  return /^\d{2}:\d{2}/.test(String(value || "")) ? String(value).slice(0, 5) : "";
}

function emptyDay(dayOfWeek) {
  return { dayOfWeek, status: "UNAVAILABLE", allDay: false, timeSlots: [] };
}

export function emptyLocationAvailability() {
  return {
    timezone: LOCATION_TIMEZONE,
    days: LOCATION_WEEKDAYS.map(({ value }) => emptyDay(value)),
    notes: "",
  };
}

export function normalizeLocationAvailability(value) {
  const empty = emptyLocationAvailability();
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { ...empty, notes: typeof value === "string" ? value : "" };
  }
  const source = new Map((Array.isArray(value.days) ? value.days : []).map((day) => [day?.dayOfWeek, day]));
  return {
    timezone: value.timezone || LOCATION_TIMEZONE,
    days: LOCATION_WEEKDAYS.map(({ value: dayOfWeek }) => {
      const day = source.get(dayOfWeek);
      if (!day) return emptyDay(dayOfWeek);
      return {
        dayOfWeek,
        status: day.status || "UNAVAILABLE",
        allDay: Boolean(day.allDay),
        timeSlots: Array.isArray(day.timeSlots)
          ? day.timeSlots.map((slot) => ({ startTime: normalizeTime(slot?.startTime), endTime: normalizeTime(slot?.endTime) }))
          : [],
      };
    }),
    notes: String(value.notes || ""),
  };
}

export function validateLocationAvailability(value) {
  const availability = normalizeLocationAvailability(value);
  if (availability.timezone !== LOCATION_TIMEZONE) return "La zona horaria debe ser America/Guayaquil";
  if (!Array.isArray(value?.days) || value.days.length !== 7
      || new Set(value.days.map((day) => day?.dayOfWeek)).size !== 7) {
    return "Configura los siete días de la semana sin repetirlos";
  }
  let hasAvailability = false;
  for (const [index, day] of availability.days.entries()) {
    const label = LOCATION_WEEKDAYS[index].label;
    if (!LOCATION_AVAILABILITY_STATUSES.some((status) => status.value === day.status)) return `${label}: selecciona un estado válido`;
    if (day.status === "AVAILABLE") {
      hasAvailability = true;
      if (day.allDay && day.timeSlots.length) return `${label}: selecciona todo el día o intervalos, no ambos`;
      if (!day.allDay && !day.timeSlots.length) return `${label}: añade al menos un intervalo o selecciona todo el día`;
      const sorted = [...day.timeSlots].sort((left, right) => left.startTime.localeCompare(right.startTime));
      let previousEnd = "";
      for (const slot of sorted) {
        if (!/^\d{2}:\d{2}$/.test(slot.startTime) || !/^\d{2}:\d{2}$/.test(slot.endTime)
            || slot.startTime >= slot.endTime) return `${label}: revisa las horas de inicio y fin`;
        if (previousEnd && slot.startTime < previousEnd) return `${label}: los intervalos no pueden solaparse`;
        previousEnd = slot.endTime;
      }
    } else {
      if (day.allDay || day.timeSlots.length) return `${label}: solamente los días disponibles pueden tener horarios`;
      if (day.status === "ON_REQUEST") hasAvailability = true;
    }
  }
  if (!hasAvailability) return "Indica al menos un día disponible o bajo consulta";
  if (availability.notes.length > 500) return "La nota de disponibilidad admite máximo 500 caracteres";
  return "";
}

export function formatLocationAvailability(value) {
  const availability = normalizeLocationAvailability(value);
  const parts = availability.days.flatMap((day, index) => {
    if (day.status === "UNAVAILABLE") return [];
    const label = LOCATION_WEEKDAYS[index].shortLabel;
    if (day.status === "ON_REQUEST") return [`${label}: bajo consulta`];
    if (day.allDay) return [`${label}: todo el día`];
    return [`${label}: ${day.timeSlots.map((slot) => `${slot.startTime}–${slot.endTime}`).join(", ")}`];
  });
  if (availability.notes) parts.push(availability.notes);
  return parts.join(" · ") || "Sin disponibilidad semanal configurada";
}

export function isLocationAvailable(value, dayOfWeek, from, to) {
  if (!dayOfWeek) return true;
  const day = normalizeLocationAvailability(value).days.find((item) => item.dayOfWeek === dayOfWeek);
  if (!day || day.status === "UNAVAILABLE") return false;
  if (!from && !to) return true;
  if (day.status !== "AVAILABLE") return false;
  if (day.allDay) return true;
  return day.timeSlots.some((slot) => slot.startTime <= from && slot.endTime >= to);
}
