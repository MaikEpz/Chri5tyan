import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LocationProductionSummary } from "../../src/presentation/components/catalog/LocationProductionSummary.jsx";
import { AdminModerationView } from "../../src/presentation/features/admin/AdminModerationView.jsx";

afterEach(cleanup);

it("muestra cero, permisos denegados y datos desconocidos sin confundirlos", () => {
  render(<LocationProductionSummary record={{ productionFeatures: { roomCount: 0, wifiAvailable: false }, restrictions: { photographyAllowed: true, petsAllowed: false } }} />);
  fireEvent.click(screen.getByText("Características de producción y restricciones"));
  expect(within(screen.getByText("Número de habitaciones").parentElement).getByText("0")).toBeTruthy();
  expect(within(screen.getByText("Internet / Wi-Fi").parentElement).getByText("No")).toBeTruthy();
  expect(within(screen.getByText("Se permiten mascotas").parentElement).getByText("No permitido")).toBeTruthy();
  expect(within(screen.getByText("Se permite fotografía").parentElement).getByText("Permitido")).toBeTruthy();
  expect(within(screen.getByText("Se permite música").parentElement).getByText("Permitido")).toBeTruthy();
});

it("el administrador precarga y modifica datos sin alterar tarifas ni imágenes", async () => {
  const record = { id: "loc-1", kind: "location", name: "Estudio", status: "PENDING", media: [], productionFeatures: { maxPeople: 20, wifiAvailable: false }, restrictions: { petsAllowed: false }, rates: { daily: { value: 100, negotiable: true } } };
  const catalogService = {
    listLocationsModeration: vi.fn(async () => ({ records: [record], hasMore: false })),
    updateLocationProductionDetails: vi.fn().mockRejectedValueOnce(Object.assign(new Error("Datos incorrectos"), { details: { "productionFeatures.maxPeople": "Capacidad no válida" } })).mockResolvedValue({}),
  };
  render(<AdminModerationView initialResource="location" catalogService={catalogService} />);
  fireEvent.click(await screen.findByRole("button", { name: "Editar producción" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByLabelText("Capacidad máxima de personas").value).toBe("20");
  expect(within(dialog).getByLabelText("Internet / Wi-Fi").value).toBe("false");
  fireEvent.change(within(dialog).getByLabelText("Capacidad máxima de personas"), { target: { value: "0" } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar características" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Capacidad máxima");
  expect(catalogService.updateLocationProductionDetails).not.toHaveBeenCalled();
  fireEvent.change(within(dialog).getByLabelText("Capacidad máxima de personas"), { target: { value: "30" } });
  fireEvent.click(within(dialog).getByLabelText("Se permiten mascotas"));
  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar características" }));
  expect((await screen.findByRole("alert")).textContent).toContain("Capacidad no válida");
  expect(within(dialog).getByLabelText("Capacidad máxima de personas").value).toBe("30");
  fireEvent.click(within(dialog).getByRole("button", { name: "Guardar características" }));
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const [id, payload] = catalogService.updateLocationProductionDetails.mock.calls.at(-1);
  expect(id).toBe("loc-1");
  expect(payload.productionFeatures).toMatchObject({ maxPeople: 30, wifiAvailable: false });
  expect(payload.restrictions.petsAllowed).toBe(true);
  expect(Object.keys(payload)).toEqual(["productionFeatures", "restrictions"]);
});
