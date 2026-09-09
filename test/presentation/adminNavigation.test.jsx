import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminNavigation } from "../../src/presentation/components/admin/AdminNavigation.jsx";
import { AdminCatalogsView } from "../../src/presentation/features/admin/AdminCatalogsView.jsx";
import { AdminView } from "../../src/presentation/features/admin/AdminView.jsx";

afterEach(cleanup);

describe("navegación administrativa", () => {
  it("abre en el resumen sin consultar catálogos y muestra los seis accesos", () => {
    const service = { getCastingCatalogsAdmin: vi.fn(), getManagedCatalogsAdmin: vi.fn() };
    render(<AdminView catalogService={service} />);

    expect(screen.getByRole("heading", { name: "Centro de control" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /Casting/ }).length).toBeGreaterThan(0);
    for (const name of ["Locaciones", "Equipos", "Portafolio", "Catálogos", "Cotizaciones"]) {
      expect(screen.getAllByRole("button", { name: new RegExp(name) }).length).toBeGreaterThan(0);
    }
    expect(service.getCastingCatalogsAdmin).not.toHaveBeenCalled();
    expect(service.getManagedCatalogsAdmin).not.toHaveBeenCalled();
  });

  it("cierra el panel móvil con Escape y devuelve el foco al selector", () => {
    render(<AdminNavigation value="overview" onChange={vi.fn()} />);
    const trigger = screen.getByRole("button", { name: /AdministraciónResumen/ });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Ir a una sección" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Ir a una sección" })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });
});

describe("centro de catálogos", () => {
  it("carga cada familia al solicitarla y conserva las operaciones existentes", async () => {
    const service = {
      getCastingCatalogsAdmin: vi.fn(async () => ({ genders: [{ id: "g1", name: "Femenino", active: true, displayOrder: 1 }] })),
      getManagedCatalogsAdmin: vi.fn(async () => ({ locationCategories: [], equipmentCategories: [], portfolioCategories: [] })),
      createCastingCatalogOption: vi.fn(async () => ({})),
      updateCastingCatalogOption: vi.fn(async () => ({})),
      deleteCastingCatalogOption: vi.fn(async () => ({})),
      createManagedCatalogOption: vi.fn(async () => ({})),
      updateManagedCatalogOption: vi.fn(async () => ({})),
      deleteManagedCatalogOption: vi.fn(async () => ({})),
    };
    render(<AdminCatalogsView catalogService={service} />);

    expect(await screen.findByLabelText("Nombre de Femenino")).toBeTruthy();
    expect(service.getManagedCatalogsAdmin).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("tab", { name: "Equipos" }));
    await waitFor(() => expect(service.getManagedCatalogsAdmin).toHaveBeenCalledOnce());
    fireEvent.change(screen.getByLabelText("Nombre de la opción"), { target: { value: "Cámaras" } });
    fireEvent.change(screen.getByLabelText("Orden"), { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "Crear" }));
    await waitFor(() => expect(service.createManagedCatalogOption).toHaveBeenCalledWith("EQUIPMENT_CATEGORY", { name: "Cámaras", displayOrder: 10, active: true }));
  });
});
