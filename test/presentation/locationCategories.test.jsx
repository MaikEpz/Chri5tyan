import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { LocationsView } from "../../src/presentation/features/locations/LocationsView.jsx";
import { AdminManagedCatalogsView } from "../../src/presentation/features/admin/AdminManagedCatalogsView.jsx";
import { CatalogService } from "../../src/application/catalog/CatalogService.js";

const categories = [{ id: "house", name: "Casa", active: true }, { id: "garden", name: "Jardín", active: true }];
beforeEach(() => {
  vi.stubGlobal("URL", Object.assign(class extends URL {}, { createObjectURL: () => "blob:photo", revokeObjectURL: vi.fn() }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
function setup(processor = { optimize: vi.fn(async (file) => file) }) {
  const gateway = {
    listLocations: vi.fn(async () => ({ content: [], last: true })),
    getManagedCatalogs: vi.fn(async () => ({ locationCategories: categories })),
    getProvinces: vi.fn(async () => [{ id: "p1", name: "Guayas" }]),
    getCities: vi.fn(async () => [{ id: "c1", name: "Guayaquil" }]),
    createLocation: vi.fn(async () => ({})),
  };
  const catalogService = new CatalogService({ catalogGateway: gateway, imageProcessor: processor });
  render(<LocationsView catalogService={catalogService} runProtected={(fn) => fn()} user={{ id: "user" }} />);
  fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
  fireEvent.click(screen.getByRole("button", { name: "Nueva locación" }));
  return gateway;
}

it("organiza el registro en una secuencia compacta de siete secciones", async () => {
  setup();
  await screen.findByLabelText("Tipo de locación");
  expect(screen.getAllByRole("tab")).toHaveLength(2);
  expect(screen.queryByRole("tab", { name: "Registrar locación" })).toBeNull();
  expect(screen.getByRole("combobox", { name: "Opciones de locaciones" }).value).toBe("mine");
  const names = ["Datos del espacio", "Ubicación", "Producción y restricciones", "Tarifas", "Disponibilidad", "Galería", "Autorización de publicación"];
  const regions = names.map((name) => screen.getByRole("region", { name }));
  expect(regions.map((region) => region.querySelector("h3").textContent)).toEqual(names);
  expect(within(regions[0]).getByLabelText("Nombre de la locación")).toBeTruthy();
  expect(within(regions[1]).getByLabelText("Dirección")).toBeTruthy();
  expect(within(regions[2]).getByLabelText("Capacidad máxima de personas")).toBeTruthy();
  expect(within(regions[3]).getByLabelText("Por jornada")).toBeTruthy();
  expect(within(regions[4]).getByRole("group", { name: "Estado de Lunes" })).toBeTruthy();
  expect(within(regions[5]).getByLabelText("Imágenes de la locación")).toBeTruthy();
  expect(within(regions[4]).getByTestId("availability-week-overview")).toBeTruthy();
  expect(screen.getByText("01")).toBeTruthy();
  expect(screen.getByText("07")).toBeTruthy();
});
async function fill() {
  fireEvent.change(await screen.findByLabelText("Tipo de locación"), { target: { value: "garden" } });
  fireEvent.click(screen.getByLabelText("Por jornada"));
  for (const [label, value] of [["Nombre de la locación", "Mi casa"], ["Dirección", "Calle 123"], ["Descripción", "Jardín grande"], ["Tarifa por jornada", "25.50"]]) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole("button", { name: "Lunes: Disponible" }));
  fireEvent.change(screen.getByLabelText("Provincia"), { target: { value: "p1" } });
  await screen.findByRole("option", { name: "Guayaquil" });
  fireEvent.change(screen.getByLabelText("Ciudad"), { target: { value: "c1" } });
  fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), { target: { files: [new File(["original image"], "photo.jpg", { type: "image/jpeg" })] } });
  fireEvent.click(screen.getByRole("checkbox", { name: /Autorizo la publicación de la ficha/ }));
  fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que tengo derechos o autorización suficiente/ }));
}
const submit = () => fireEvent.submit(screen.getByRole("button", { name: "Enviar registro" }).closest("form"));

it("envía una sola categoría y la foto optimizada, y limpia únicamente tras guardar", async () => {
  const optimized = new File(["small"], "photo.jpg", { type: "image/jpeg" });
  const processor = { optimize: vi.fn(async () => optimized) };
  const gateway = setup(processor);
  await fill();
  submit();
  await waitFor(() => expect(gateway.createLocation).toHaveBeenCalledWith(expect.objectContaining({ categoryId: "garden", availability: expect.objectContaining({ timezone: "America/Guayaquil", days: expect.arrayContaining([expect.objectContaining({ dayOfWeek: "MONDAY", status: "AVAILABLE", allDay: true })]) }), rates: { workday: { value: 25.5, negotiable: false }, daily: null, halfDay: null } }), [optimized]));
  await waitFor(() => expect(screen.getByLabelText("Tipo de locación").value).toBe(""));
});

it("bloquea el registro sin categoría y enfoca la selección desde el resumen", async () => {
  const gateway = setup();
  await fill();
  fireEvent.change(screen.getByLabelText("Tipo de locación"), { target: { value: "" } });
  submit();
  fireEvent.click(await screen.findByRole("button", { name: "Tipo de locación: Selecciona un tipo de locación" }));
  expect(document.activeElement).toBe(screen.getByLabelText("Tipo de locación"));
  expect(gateway.createLocation).not.toHaveBeenCalled();
});

it("conserva campos y categorías cuando el compresor falla", async () => {
  const gateway = setup({ optimize: vi.fn(async () => { throw Object.assign(new Error("No se pudo optimizar la fotografía"), { code: "IMAGE_PROCESSING_FAILED" }); }) });
  await fill();
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("No se pudo optimizar");
  expect(gateway.createLocation).not.toHaveBeenCalled();
  expect(screen.getByLabelText("Tipo de locación").value).toBe("garden");
  expect(screen.getByLabelText("Nombre de la locación").value).toBe("Mi casa");
});

it("muestra errores del backend sin perder la selección", async () => {
  const gateway = setup();
  gateway.createLocation.mockRejectedValue(Object.assign(new Error("Datos inválidos"), { details: { categoryId: "La categoría fue desactivada" } }));
  await fill();
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("La categoría fue desactivada");
  expect(screen.getByLabelText("Tipo de locación").value).toBe("garden");
});

it("ofrece los tipos de locación en la administración reutilizada", async () => {
  const catalogService = {
    getManagedCatalogsAdmin: vi.fn(async () => ({ equipmentCategories: [], portfolioCategories: [], locationCategories: categories })),
    createManagedCatalogOption: vi.fn(async () => ({})),
  };
  render(<AdminManagedCatalogsView catalogService={catalogService} />);
  fireEvent.click(screen.getByRole("tab", { name: "Locaciones" }));
  expect(await screen.findByLabelText("Nombre de Casa")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Nombre de la opción"), { target: { value: "Playa" } });
  fireEvent.click(screen.getByRole("button", { name: "Crear" }));
  await waitFor(() => expect(catalogService.createManagedCatalogOption).toHaveBeenCalledWith("LOCATION_CATEGORY", expect.objectContaining({ name: "Playa" })));
});

it("exige una modalidad, valida cada importe y envía las tres sin perder decimales", async () => {
  const gateway = setup();
  await fill();
  fireEvent.click(screen.getByLabelText("Por jornada"));
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("Selecciona al menos una tarifa");
  expect(gateway.createLocation).not.toHaveBeenCalled();
  for (const label of ["jornada", "día", "media jornada"]) fireEvent.click(screen.getByLabelText(`Por ${label}`));
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("Tarifa por día");
  for (const label of ["jornada", "día", "media jornada"]) fireEvent.change(screen.getByLabelText(`Tarifa por ${label}`), { target: { value: "25.50" } });
  fireEvent.click(screen.getByLabelText("Negociable por día"));
  submit();
  await waitFor(() => expect(gateway.createLocation).toHaveBeenCalledWith(expect.objectContaining({ rates: {
    workday: { value: 25.5, negotiable: false }, daily: { value: 25.5, negotiable: true }, halfDay: { value: 25.5, negotiable: false },
  } }), expect.any(Array)));
});

it("asocia errores de importes del servidor con el campo y conserva los datos", async () => {
  const gateway = setup();
  gateway.createLocation.mockRejectedValue(Object.assign(new Error("Datos inválidos"), { details: { "rates.workday.value": "Revisa este importe" } }));
  await fill(); submit();
  fireEvent.click(await screen.findByRole("button", { name: "Tarifa por jornada: Revisa este importe" }));
  expect(document.activeElement).toBe(screen.getByLabelText("Tarifa por jornada"));
  expect(screen.getByLabelText("Tarifa por jornada").value).toBe("25.50");
});

it("filtra presupuestos con una modalidad explícita sin mezclar unidades", async () => {
  const gateway = setup();
  fireEvent.click(screen.getByRole("tab", { name: "Buscar locaciones" }));
  fireEvent.click(screen.getByRole("button", { name: /Filtros/ }));
  expect(screen.getByLabelText("Presupuesto máximo").disabled).toBe(true);
  fireEvent.change(screen.getByLabelText("Modalidad de tarifa"), { target: { value: "DAILY" } });
  fireEvent.change(screen.getByLabelText("Presupuesto máximo"), { target: { value: "150.50" } });
  await waitFor(() => expect(gateway.listLocations).toHaveBeenCalledWith(expect.objectContaining({ rateUnit: "DAILY", maxBudget: "150.50" }), expect.any(AbortSignal)));
  fireEvent.change(screen.getByLabelText("Modalidad de tarifa"), { target: { value: "WORKDAY" } });
  expect(screen.getByLabelText("Presupuesto máximo").value).toBe("");
  fireEvent.change(screen.getByLabelText("Día disponible"), { target: { value: "MONDAY" } });
  fireEvent.change(screen.getByLabelText("Disponible desde"), { target: { value: "09:00" } });
  fireEvent.change(screen.getByLabelText("Disponible hasta"), { target: { value: "12:00" } });
  await waitFor(() => expect(gateway.listLocations).toHaveBeenCalledWith(expect.objectContaining({
    availableDay: "MONDAY", availableFrom: "09:00", availableTo: "12:00",
  }), expect.any(AbortSignal)));
});

it("permite varios intervalos y bloquea los que se solapan", async () => {
  const gateway = setup(); await fill();
  fireEvent.click(screen.getByLabelText("Todo el día"));
  fireEvent.click(screen.getByRole("button", { name: "Añadir intervalo" }));
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("no pueden solaparse");
  expect(gateway.createLocation).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Fin Lunes 1"), { target: { value: "10:00" } });
  fireEvent.change(screen.getByLabelText("Inicio Lunes 2"), { target: { value: "10:00" } });
  fireEvent.change(screen.getByLabelText("Fin Lunes 2"), { target: { value: "12:00" } });
  submit();
  await waitFor(() => expect(gateway.createLocation).toHaveBeenCalledWith(expect.objectContaining({
    availability: expect.objectContaining({ days: expect.arrayContaining([expect.objectContaining({
      dayOfWeek: "MONDAY", allDay: false,
      timeSlots: [{ startTime: "08:00", endTime: "10:00" }, { startTime: "10:00", endTime: "12:00" }],
    })]) }),
  }), expect.any(Array)));
});

it("envía características numéricas, permisos explícitos y negociabilidad al crear", async () => {
  const gateway = setup(); await fill();
  expect(screen.getByLabelText("Se permite fotografía").closest("label").querySelector(".location-restriction-icon svg")).toBeTruthy();
  expect(screen.getByLabelText("Se permiten mascotas").closest("label").querySelector(".location-restriction-icon svg")).toBeTruthy();
  fireEvent.change(screen.getByLabelText("Capacidad máxima de personas"), { target: { value: "25" } });
  fireEvent.change(screen.getByLabelText("Metros cuadrados aproximados (m²)"), { target: { value: "150.50" } });
  fireEvent.change(screen.getByLabelText("Número de habitaciones"), { target: { value: "0" } });
  fireEvent.change(screen.getByLabelText("Número de baños"), { target: { value: "-1" } });
  fireEvent.change(screen.getByLabelText("Altura de techos (m)"), { target: { value: "3.25" } });
  fireEvent.change(screen.getByLabelText("Espacio exterior"), { target: { value: "true" } });
  fireEvent.click(screen.getByLabelText("Se permiten mascotas"));
  fireEvent.click(screen.getByLabelText("Negociable por jornada"));
  submit();
  expect((await screen.findByRole("alert")).textContent).toContain("Número de baños");
  expect(gateway.createLocation).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText("Número de baños"), { target: { value: "2" } });
  submit();
  await waitFor(() => expect(gateway.createLocation).toHaveBeenCalledWith(expect.objectContaining({
    productionFeatures: expect.objectContaining({ maxPeople: 25, areaSqm: 150.5, roomCount: 0, bathroomCount: 2, ceilingHeightM: 3.25, hasOutdoorSpace: true, wifiAvailable: null }),
    restrictions: expect.objectContaining({ petsAllowed: false, videoAllowed: true }),
    rates: expect.objectContaining({ workday: { value: 25.5, negotiable: true } }),
  }), expect.any(Array)));
  await waitFor(() => expect(screen.getByLabelText("Capacidad máxima de personas").value).toBe(""));
  expect(screen.getByLabelText("Se permiten mascotas").checked).toBe(true);
});

it("muestra el error de producción del backend junto al campo y conserva datos", async () => {
  const gateway = setup(); await fill();
  gateway.createLocation.mockRejectedValue(Object.assign(new Error("Datos inválidos"), { details: { "productionFeatures.ceilingHeightM": "Altura no válida" } }));
  fireEvent.change(screen.getByLabelText("Altura de techos (m)"), { target: { value: "3.5" } });
  submit();
  fireEvent.click(await screen.findByRole("button", { name: "Altura de techos (m): Altura no válida" }));
  expect(document.activeElement).toBe(screen.getByLabelText("Altura de techos (m)"));
  expect(screen.getByLabelText("Altura de techos (m)").value).toBe("3.5");
});
