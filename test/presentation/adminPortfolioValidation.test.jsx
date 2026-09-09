import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminPortfolioView } from "../../src/presentation/features/admin/AdminPortfolioView.jsx";

afterEach(cleanup);

describe("validación del portafolio administrativo", () => {
  it("exige conservar o añadir al menos un archivo al proyecto", async () => {
    const catalogService = {
      listPortfolioAdmin: vi.fn(async () => ({
        records: [{
          id: "portfolio-1",
          type: "PHOTO",
          title: "Pieza editorial",
          category: "Editorial",
          client: "Cliente",
          active: true,
          displayOrder: 0,
          description: "Descripción",
          mediaItems: [{ id: "media-1", url: "https://example.com/photo.jpg", contentType: "image/jpeg" }],
        }],
        hasMore: false,
        fallback: false,
      })),
      updatePortfolioItem: vi.fn(),
    };

    render(<AdminPortfolioView catalogService={catalogService} />);
    await screen.findByRole("heading", { name: "Pieza editorial" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.queryByLabelText("Orden")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar Archivo actual" }));
    fireEvent.submit(screen.getByRole("button", { name: "Guardar proyecto" }).closest("form"));

    expect((await screen.findByRole("alert")).textContent).toContain("Añade al menos una imagen o un video.");
    await waitFor(() => expect(catalogService.updatePortfolioItem).not.toHaveBeenCalled());
  });

  it("guarda la locación y el reparto seleccionados entre todos los registros administrativos", async () => {
    const catalogService = {
      getManagedCatalogsAdmin: vi.fn(async () => ({ portfolioCategories: [{ id: "category-1", name: "Cine", active: true }] })),
      listPortfolioLocations: vi.fn(async () => [{ id: "location-1", name: "Casa Río", cityName: "Cuenca", status: "PENDING" }]),
      listPortfolioCastings: vi.fn(async () => [{ id: "casting-1", artisticName: "Ana T.", fullName: "Ana Torres", status: "APPROVED" }]),
      listPortfolioAdmin: vi.fn(async () => ({ records: [{
        id: "portfolio-1", title: "Cortometraje", category: "Cine", categoryId: "category-1",
        client: "", active: true, displayOrder: 0, description: "Descripción",
        mediaItems: [{ id: "media-1", url: "https://example.com/photo.jpg", contentType: "image/jpeg" }],
      }], hasMore: false })),
      updatePortfolioItem: vi.fn(async () => ({})),
    };

    render(<AdminPortfolioView catalogService={catalogService} />);
    await screen.findByRole("heading", { name: "Cortometraje" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByRole("option", { name: "Casa Río · Cuenca · Pendiente" })).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Locación del proyecto (opcional)"), { target: { value: "location-1" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Ana T." }));
    expect(screen.queryByRole("checkbox", { name: "Pendiente" })).toBeNull();
    fireEvent.submit(screen.getByRole("button", { name: "Guardar proyecto" }).closest("form"));

    await waitFor(() => expect(catalogService.updatePortfolioItem).toHaveBeenCalledWith(
      "portfolio-1",
      expect.objectContaining({ locationId: "location-1", castingProfileIds: ["casting-1"] }),
      [],
    ));
  });

  it("guarda un orden mixto y usa el primer archivo como portada", async () => {
    const catalogService = {
      listPortfolioAdmin: vi.fn(async () => ({ records: [{
        id: "portfolio-1", title: "Campaña", category: "Cine", categoryId: "category-1",
        client: "", active: true, displayOrder: 0, description: "Descripción",
        mediaItems: [
          { id: "photo-1", url: "https://example.com/photo.jpg", contentType: "image/jpeg" },
          { id: "video-1", url: "https://example.com/video.mp4", contentType: "video/mp4" },
        ],
      }], hasMore: false })),
      updatePortfolioItem: vi.fn(async () => ({})),
    };
    render(<AdminPortfolioView catalogService={catalogService} />);
    await screen.findByRole("heading", { name: "Campaña" });
    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    fireEvent.click(screen.getByRole("button", { name: "Bajar Archivo actual 1" }));
    fireEvent.submit(screen.getByRole("button", { name: "Guardar proyecto" }).closest("form"));

    await waitFor(() => expect(catalogService.updatePortfolioItem).toHaveBeenCalledWith(
      "portfolio-1",
      expect.objectContaining({
        retainedMediaIds: ["video-1", "photo-1"],
        mediaOrder: [
          { mediaId: "video-1", uploadIndex: null },
          { mediaId: "photo-1", uploadIndex: null },
        ],
      }),
      [],
    ));
  });

  it("reordena todos los proyectos de la categoría y guarda el lote", async () => {
    const records = [
      { id: "one", title: "Uno", category: "Cine", categoryId: "category-1", active: true, displayOrder: 0, description: "Uno", mediaItems: [] },
      { id: "two", title: "Dos", category: "Cine", categoryId: "category-1", active: false, displayOrder: 1, description: "Dos", mediaItems: [] },
    ];
    const catalogService = {
      getManagedCatalogsAdmin: vi.fn(async () => ({ portfolioCategories: [{ id: "category-1", name: "Cine", active: true }] })),
      listPortfolioAdmin: vi.fn(async () => ({ records, hasMore: false })),
      reorderPortfolioItems: vi.fn(async () => ({})),
    };
    render(<AdminPortfolioView catalogService={catalogService} />);
    await screen.findByRole("heading", { name: "Uno" });
    fireEvent.change(screen.getByLabelText("Categoría"), { target: { value: "category-1" } });
    const orderedList = await screen.findByRole("list", { name: "Orden público de los proyectos" });
    const [first, second] = within(orderedList).getAllByRole("listitem");
    fireEvent.dragStart(first);
    fireEvent.dragOver(second);
    fireEvent.drop(second);
    expect(screen.getByText("Posición 1").closest("li").textContent).toContain("Dos");
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios de orden" }));

    await waitFor(() => expect(catalogService.reorderPortfolioItems).toHaveBeenCalledWith({
      categoryId: "category-1", itemIds: ["two", "one"],
    }));
  });
});
