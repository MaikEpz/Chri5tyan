import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PortfolioProjectDialog } from "../../src/presentation/components/catalog/PortfolioProjectDialog.jsx";
import { PortfolioProjectsSection } from "../../src/presentation/components/catalog/PortfolioProjectsSection.jsx";

afterEach(cleanup);

describe("relaciones públicas del portafolio", () => {
  it("consulta y muestra los proyectos asociados a una locación", async () => {
    const catalogService = {
      listPortfolio: vi.fn(async () => ({ records: [{
        id: "project-1", title: "Campaña Río", category: "Comercial",
        description: "Rodaje en locación", mediaItems: [], castingProfiles: [],
      }] })),
    };

    render(<PortfolioProjectsSection catalogService={catalogService} locationId="location-1" />);

    expect(await screen.findByRole("heading", { name: "Proyectos del portafolio" })).toBeTruthy();
    expect(screen.getByRole("button", { name: /Campaña Río/ })).toBeTruthy();
    expect(catalogService.listPortfolio).toHaveBeenCalledWith(
      expect.objectContaining({ locationId: "location-1", castingProfileId: undefined }),
      expect.any(AbortSignal),
    );
    fireEvent.click(screen.getByRole("button", { name: /Campaña Río/ }));
    await waitFor(() => expect(screen.getByRole("dialog")).toBeTruthy());
  });

  it("oculta el contenido anterior y muestra un esqueleto hasta que el video puede reproducirse", () => {
    render(<PortfolioProjectDialog project={{
      id: "project-video",
      title: "Proyecto audiovisual",
      category: "Reel",
      description: "Descripción",
      mediaItems: [{ id: "video-1", url: "/reel.mp4", contentType: "video/mp4" }],
      castingProfiles: [],
    }} onClose={() => {}} />);

    const video = screen.getByLabelText("Video de Proyecto audiovisual");
    const frame = video.closest(".async-image-frame");
    expect(frame?.dataset.imageState).toBe("loading");
    expect(frame?.querySelector(".async-image-skeleton")).toBeTruthy();

    fireEvent.loadedData(video);

    expect(frame?.dataset.imageState).toBe("loaded");
    expect(frame?.querySelector(".async-image-skeleton")).toBeNull();
  });
});
