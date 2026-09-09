import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LocationsView } from "../../src/presentation/features/locations/LocationsView.jsx";

const category = { id: "house", name: "Casa", active: true };
const availability = { timezone: "America/Guayaquil", notes: "Feriados bajo consulta", days: [
  { dayOfWeek: "MONDAY", status: "AVAILABLE", allDay: false, timeSlots: [{ startTime: "08:00", endTime: "18:00" }] },
  ...["TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"].map((dayOfWeek) => ({ dayOfWeek, status: "UNAVAILABLE", allDay: false, timeSlots: [] })),
] };
const first = { id: "loc-1", kind: "location", name: "Casa del Río", cityId: "city", cityName: "Guayaquil", provinceId: "province", provinceName: "Guayas",
  address: "Calle 1", description: "Jardín", availability, rates: { workday: { value: 25, negotiable: true }, daily: { value: 90, negotiable: false } }, category, status: "PENDING",
  productionFeatures: { maxPeople: 25, roomCount: 0, wifiAvailable: false }, restrictions: { petsAllowed: false, foodAllowed: true },
  media: [{ id: "photo-1", url: "/photo.jpg" }] };
const second = { ...first, id: "loc-2", name: "Estudio central", status: "REJECTED", rejectionReason: "Completar dirección" };
function service() {
  return {
    listLocations: vi.fn(async () => ({ records: [], hasMore: false })),
    listMyLocations: vi.fn(async ({ page }) => ({ records: page === 0 ? [first] : [second], hasMore: page === 0 })),
    getManagedCatalogs: vi.fn(async () => ({ locationCategories: [category] })),
    getProvinces: vi.fn(async () => [{ id: "province", name: "Guayas" }]),
    getCities: vi.fn(async () => [{ id: "city", name: "Guayaquil" }]),
    updateLocation: vi.fn(async () => ({})),
    createLocation: vi.fn(async () => ({})),
  };
}
afterEach(cleanup);

it.each(["CLIENT", "ADMIN"])("lista y edita varias locaciones para %s conservando las fotos existentes", async (role) => {
  const catalogService = service();
  render(<LocationsView catalogService={catalogService} user={{ id: "owner", role }} runProtected={(fn) => fn()} />);
  fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
  expect(await screen.findByRole("button", { name: "Editar Casa del Río" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ver más" }));
  fireEvent.click(await screen.findByRole("button", { name: "Editar Estudio central" }));
  expect(screen.getByLabelText("Nombre de la locación").value).toBe(second.name);
  expect(screen.getByLabelText("Tipo de locación").value).toBe("house");
  expect(screen.getByRole("button", { name: "Lunes: Disponible" }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByLabelText("Inicio Lunes 1").value).toBe("08:00");
  expect(screen.getByLabelText("Capacidad máxima de personas").value).toBe("25");
  expect(screen.getByLabelText("Número de habitaciones").value).toBe("0");
  expect(screen.getByLabelText("Internet / Wi-Fi").value).toBe("false");
  expect(screen.getByLabelText("Se permiten mascotas").checked).toBe(false);
  fireEvent.click(screen.getByLabelText("Se permiten mascotas"));
  expect(screen.getByLabelText("Tarifa por jornada").value).toBe("25");
  expect(screen.getByLabelText("Negociable por jornada").checked).toBe(true);
  fireEvent.click(screen.getByLabelText("Por día"));
  fireEvent.change(screen.getByLabelText("Dirección"), { target: { value: "Dirección corregida" } });
  fireEvent.click(screen.getByRole("checkbox", { name: /Autorizo la publicación de la ficha/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que tengo derechos o autorización suficiente/ }));
  fireEvent.submit(screen.getByRole("button", { name: "Guardar cambios" }).closest("form"));
  await waitFor(() => expect(catalogService.updateLocation).toHaveBeenCalledWith(second.id, expect.objectContaining({
    restrictions: expect.objectContaining({ petsAllowed: true, foodAllowed: true }), productionFeatures: expect.objectContaining({ maxPeople: 25, roomCount: 0, wifiAvailable: false }),
    address: "Dirección corregida", categoryId: "house", rates: { workday: { value: 25, negotiable: true }, daily: null, halfDay: null },
  }), []));
  expect(catalogService.createLocation).not.toHaveBeenCalled();
  expect(await screen.findByRole("heading", { name: "Mis locaciones" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Nueva locación" }));
  expect(screen.getByLabelText("Nombre de la locación").value).toBe("");
  expect(screen.getByLabelText("Tipo de locación").value).toBe("");
});

it("no muestra datos de la cuenta anterior al cambiar de sesión", async () => {
  const catalogService = service();
  const props = { catalogService, runProtected: (fn) => fn() };
  const view = render(<LocationsView {...props} user={{ id: "one", role: "CLIENT" }} />);
  fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
  fireEvent.click(await screen.findByRole("button", { name: "Editar Casa del Río" }));
  view.rerender(<LocationsView {...props} user={{ id: "two", role: "CLIENT" }} />);
  expect(screen.queryByDisplayValue("Casa del Río")).toBeNull();
  fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
  fireEvent.click(screen.getByRole("button", { name: "Nueva locación" }));
  expect(screen.getByLabelText("Nombre de la locación").value).toBe("");
});

it("permite reintentar errores de carga sin usar locaciones públicas como respaldo", async () => {
  const catalogService = service();
  catalogService.listMyLocations.mockRejectedValueOnce(new Error("Sin conexión"));
  render(<LocationsView catalogService={catalogService} user={{ id: "owner", role: "CLIENT" }} runProtected={(fn) => fn()} />);
  fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Sin conexión");
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  expect(await screen.findByRole("button", { name: "Editar Casa del Río" })).toBeTruthy();
});
