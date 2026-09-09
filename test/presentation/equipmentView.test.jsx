import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { EquipmentView } from "../../src/presentation/features/equipment/EquipmentView.jsx";

afterEach(cleanup);

it("usa la misma introducción compacta y neutral que los otros catálogos públicos", async () => {
  const catalogService = {
    getManagedCatalogs: vi.fn(async () => ({ equipmentCategories: [] })),
    listEquipment: vi.fn(async () => ({ records: [], hasMore: false })),
  };

  render(<EquipmentView catalogService={catalogService} />);

  const heading = screen.getByRole("heading", { name: "Todo lo necesario, en un solo lugar" });
  const intro = heading.closest(".view-intro-compact");
  expect(intro).not.toBeNull();
  expect(intro.querySelector(".text-chris-accent")).toBeNull();
  expect(screen.getByText("Equipos")).toBeTruthy();
  expect(await screen.findByText("No encontramos equipos con esos filtros.")).toBeTruthy();
});
