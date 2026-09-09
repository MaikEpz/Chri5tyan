import { LOCATION_AVAILABILITY_STATUSES, LOCATION_TIMEZONE, LOCATION_WEEKDAYS } from "../../../domain/catalog/locationAvailability.js";
import { Button } from "../ui/Button.jsx";
import { CheckboxField } from "../ui/CheckboxField.jsx";
import { useFieldValidation } from "./FormValidationContext.js";
import { useState } from "react";

const CONTROL = "min-h-10 rounded-xl border border-white/15 bg-chris-surface px-3 py-2 text-sm text-white outline-none focus:border-white/35 focus:ring-2 focus:ring-white/10 disabled:opacity-50";
const CALENDAR_STATUSES = Object.freeze(["AVAILABLE", "ON_REQUEST", "UNAVAILABLE"]
  .map((value) => LOCATION_AVAILABILITY_STATUSES.find((status) => status.value === value)));

function CalendarIcon({ className = "size-5" }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4m8-4v4M3 10h18" /><path d="M8 14h.01m4 0h.01m4 0h.01M8 18h.01m4 0h.01" />
  </svg>;
}

function StatusIcon({ status }) {
  if (status === "AVAILABLE") return <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 8 3 3 7-7" /></svg>;
  if (status === "ON_REQUEST") return <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><path d="M8 5v3l2 1" /></svg>;
  return <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="m4 4 8 8m0-8-8 8" /></svg>;
}

function CopyIcon() {
  return <svg className="size-3.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="5" width="8" height="8" rx="2" /><path d="M3 10H2V3a1 1 0 0 1 1-1h7v1" /></svg>;
}

function TrashIcon() {
  return <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h10M6 4V2.5h4V4m2 0-.6 9H4.6L4 4m3 3v3.5m2-3v3.5" /></svg>;
}

function PlusIcon() {
  return <svg className="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>;
}

export function LocationAvailabilityFields({ availability, onChange, disabled = false }) {
  const { error, errorId } = useFieldValidation("availability");
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const selectedDay = availability.days[selectedDayIndex];
  const selectedWeekday = LOCATION_WEEKDAYS[selectedDayIndex];
  const updateDay = (index, transform) => onChange({
    ...availability,
    days: availability.days.map((day, dayIndex) => dayIndex === index ? transform(day) : day),
  });
  const setStatus = (index, status) => updateDay(index, (day) => ({
    ...day,
    status,
    allDay: status === "AVAILABLE",
    timeSlots: [],
  }));
  const setAllDays = () => onChange({
    ...availability,
    days: availability.days.map((day) => ({ ...day, status: "AVAILABLE", allDay: true, timeSlots: [] })),
  });
  const copyDay = (sourceIndex) => {
    const source = availability.days[sourceIndex];
    onChange({
      ...availability,
      days: availability.days.map((day) => ({
        ...day,
        status: source.status,
        allDay: source.allDay,
        timeSlots: source.timeSlots.map((slot) => ({ ...slot })),
      })),
    });
  };
  return (
    <fieldset className="col-span-full grid gap-3" aria-describedby={error ? errorId : undefined}>
      <legend className="sr-only">Disponibilidad semanal</legend>
      <div className="flex items-center justify-between gap-2 rounded-xl bg-black/15 p-3">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-white/[0.065] text-white/70"><CalendarIcon className="size-4" /></span>
          <span className="grid gap-0.5"><strong className="text-sm text-white/85">Agenda semanal</strong><small className="hidden text-white/45 sm:block">Ecuador · {LOCATION_TIMEZONE}</small></span>
        </div>
        <Button size="compact" variant="secondary" disabled={disabled} onClick={setAllDays}><StatusIcon status="AVAILABLE" /><span className="sm:hidden">Todos</span><span className="hidden sm:inline">Disponible todos los días</span></Button>
      </div>
      <div className="rounded-xl bg-black/15 p-1.5" data-testid="availability-week-overview">
        <div className="grid grid-cols-7 gap-1">
          {availability.days.map((day, index) => {
            const weekday = LOCATION_WEEKDAYS[index];
            return <button key={day.dayOfWeek} type="button" disabled={disabled} aria-label={`Editar ${weekday.label}`}
              aria-pressed={selectedDayIndex === index} onClick={() => setSelectedDayIndex(index)}
              className="grid min-h-11 min-w-0 place-items-center rounded-lg px-1 py-1.5 text-white/30 transition-colors hover:bg-white/[0.045] hover:text-white/65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 aria-pressed:bg-white/[0.11] aria-pressed:text-white">
              <span className="text-xs font-semibold transition-colors">{weekday.shortLabel}</span>
            </button>;
          })}
        </div>
      </div>
      <section className="grid gap-3 rounded-xl bg-white/[0.035] p-3" aria-label={`Disponibilidad de ${selectedWeekday.label}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-xl bg-white/[0.065] text-xs font-semibold text-white/80" aria-hidden="true">{selectedWeekday.shortLabel}</span>
            <div><strong className="block text-sm">{selectedWeekday.label}</strong><small className="hidden text-white/40 sm:block">Define su disponibilidad</small></div>
          </div>
          <Button size="compact" variant="ghost" aria-label="Copiar al resto de la semana" title="Copiar al resto" disabled={disabled} onClick={() => copyDay(selectedDayIndex)}><CopyIcon /><span className="hidden sm:inline">Copiar al resto</span></Button>
        </div>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/25 p-1" role="group" aria-label={`Estado de ${selectedWeekday.label}`}>
          {CALENDAR_STATUSES.map((status) => {
            const selected = selectedDay.status === status.value;
            const shortLabel = status.value === "AVAILABLE" ? "Sí" : status.value === "ON_REQUEST" ? "Consulta" : "No";
            return <button key={status.value} type="button" name={selectedDayIndex === 0 && status.value === "AVAILABLE" ? "availability" : undefined}
              className="flex min-h-10 min-w-0 items-center justify-center gap-2 rounded-lg px-2 py-2 text-xs text-white/45 transition-colors hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30 aria-pressed:bg-white aria-pressed:text-black"
              aria-label={`${selectedWeekday.label}: ${status.label}`} aria-pressed={selected} disabled={disabled}
              onClick={() => setStatus(selectedDayIndex, status.value)}><StatusIcon status={status.value} /><span className="sm:hidden">{shortLabel}</span><span className="hidden sm:inline">{status.label}</span></button>;
          })}
        </div>
        {selectedDay.status === "AVAILABLE" && <div className="grid gap-2.5 rounded-xl bg-black/20 p-2.5">
          <CheckboxField checked={selectedDay.allDay} disabled={disabled}
            onChange={(event) => updateDay(selectedDayIndex, (current) => ({
              ...current,
              allDay: event.target.checked,
              timeSlots: event.target.checked ? [] : [{ startTime: "08:00", endTime: "18:00" }],
            }))}>Todo el día</CheckboxField>
          {!selectedDay.allDay && selectedDay.timeSlots.map((slot, slotIndex) => (
            <div key={`${selectedDay.dayOfWeek}-${slotIndex}`} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-end gap-2 rounded-xl bg-white/[0.035] p-2.5">
              <label className="grid gap-1 text-xs text-chris-muted">Desde
                <input className={CONTROL} type="time" aria-label={`Inicio ${selectedWeekday.label} ${slotIndex + 1}`}
                  value={slot.startTime} disabled={disabled} onChange={(event) => updateDay(selectedDayIndex, (current) => ({ ...current,
                    timeSlots: current.timeSlots.map((item, itemIndex) => itemIndex === slotIndex ? { ...item, startTime: event.target.value } : item),
                  }))} />
              </label>
              <label className="grid gap-1 text-xs text-chris-muted">Hasta
                <input className={CONTROL} type="time" aria-label={`Fin ${selectedWeekday.label} ${slotIndex + 1}`}
                  value={slot.endTime} disabled={disabled} onChange={(event) => updateDay(selectedDayIndex, (current) => ({ ...current,
                    timeSlots: current.timeSlots.map((item, itemIndex) => itemIndex === slotIndex ? { ...item, endTime: event.target.value } : item),
                  }))} />
              </label>
              <Button size="icon" variant="ghost" disabled={disabled} title="Quitar horario" aria-label={`Eliminar intervalo ${slotIndex + 1} de ${selectedWeekday.label}`}
                onClick={() => updateDay(selectedDayIndex, (current) => ({ ...current, timeSlots: current.timeSlots.filter((_, itemIndex) => itemIndex !== slotIndex) }))}><TrashIcon /></Button>
            </div>
          ))}
          {!selectedDay.allDay && selectedDay.timeSlots.length < 8 && <Button className="justify-self-start" size="compact" variant="secondary" disabled={disabled}
            aria-label="Añadir intervalo" onClick={() => updateDay(selectedDayIndex, (current) => ({ ...current, timeSlots: [...current.timeSlots, { startTime: "08:00", endTime: "18:00" }] }))}><PlusIcon /> Horario</Button>}
        </div>}
      </section>
      <label className="grid gap-2 rounded-xl bg-black/15 p-3 text-sm text-chris-muted">Nota opcional
        <textarea className={`${CONTROL} min-h-20 resize-y`} maxLength={500} value={availability.notes} disabled={disabled}
          aria-label="Nota de disponibilidad" onChange={(event) => onChange({ ...availability, notes: event.target.value })}
          placeholder="Ej.: consultar para producciones nocturnas o feriados." />
      </label>
      {error && <small id={errorId} className="text-chris-danger">{error}</small>}
    </fieldset>
  );
}
