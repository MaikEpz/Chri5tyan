import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PhonePortfolioWorkspace } from "../../src/presentation/features/portfolio/PhonePortfolioWorkspace.jsx";

const PORTFOLIO_FIXTURES = [
  {
    id: "portfolio-movement", publicSlug: "movimiento", title: "Movimiento", category: "Reel",
    description: "Proyecto publicado.",
    mediaItems: [
      { id: "movement-video", url: "https://example.com/movement.mp4", contentType: "video/mp4" },
      { id: "movement-photo", url: "https://example.com/movement.jpg", contentType: "image/jpeg" },
    ],
    location: { id: "location-loft-urdesa", name: "Loft Centro Histórico", cityName: "Cuenca" },
    castingProfiles: [{ id: "casting-ana-torres", name: "Ana T.", fullName: "Ana Torres" }],
  },
  {
    id: "portfolio-cinema", publicSlug: "cine", title: "Última luz", category: "Cine",
    mediaItems: [{ id: "cinema-video", url: "https://example.com/cinema.mp4", contentType: "video/mp4" }],
  },
];

function portfolioService(records = PORTFOLIO_FIXTURES, additions = {}) {
  return {
    listPortfolio: vi.fn(async () => ({ records, hasMore: false })),
    ...additions,
  };
}

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("PhonePortfolioWorkspace", () => {
  it("abre por slug una ficha pública y vuelve al portafolio al cerrarla", async () => {
    const onProjectChange = vi.fn();
    const catalogService = {
      listPortfolio: vi.fn(async () => ({ records: [], hasMore: false })),
      getPortfolioBySlug: vi.fn(async () => ({
        id: "linked-project",
        publicSlug: "historia-cuenca",
        title: "Historia Cuenca",
        category: "Documental",
        description: "Proyecto publicado.",
        mediaItems: [{ id: "cover", url: "https://example.com/cover.jpg", contentType: "image/jpeg" }],
      })),
    };

    render(<PhonePortfolioWorkspace
      catalogService={catalogService}
      requestedProjectSlug="historia-cuenca"
      routeSource="external"
      onBack={vi.fn()}
      onProjectChange={onProjectChange}
    />);

    expect(screen.getByText("Abriendo proyecto…")).toBeTruthy();
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Historia Cuenca" })).toBeTruthy();
    expect(catalogService.getPortfolioBySlug).toHaveBeenCalledWith("historia-cuenca", expect.any(AbortSignal));
    fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar proyecto" }));
    expect(onProjectChange).toHaveBeenCalledWith(null);
  });

  it("mantiene el portafolio explorable cuando el slug no está disponible", async () => {
    const catalogService = {
      listPortfolio: vi.fn(async () => ({ records: [], hasMore: false })),
      getPortfolioBySlug: vi.fn(async () => { throw Object.assign(new Error("No encontrado"), { status: 404 }); }),
    };

    render(<PhonePortfolioWorkspace
      catalogService={catalogService}
      requestedProjectSlug="proyecto-inexistente"
      routeSource="external"
      onBack={vi.fn()}
    />);

    expect(await screen.findByText("Este proyecto no está disponible.")).toBeTruthy();
    expect(screen.getByRole("main", { name: /Portafolio/ })).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("prepara solo el video activo y espera sus datos antes de quedar listo", async () => {
    const onReady = vi.fn();
    render(
      <PhonePortfolioWorkspace catalogService={portfolioService()} interactive onBack={vi.fn()} onReady={onReady} />,
    );
    const videos = await waitFor(() => {
      const elements = [...document.querySelectorAll("video")];
      expect(elements).toHaveLength(1);
      return elements;
    });

    expect(videos[0].getAttribute("src")).toBeTruthy();
    expect(onReady).not.toHaveBeenCalled();

    fireEvent.loadedData(videos[0]);
    expect(onReady).toHaveBeenCalledOnce();
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
  });

  it("el logo lleva a la pantalla inicial", async () => {
    const onBack = vi.fn();
    render(<PhonePortfolioWorkspace catalogService={portfolioService()} onBack={onBack} />);
    fireEvent.click(await screen.findByRole("button", { name: "Chri5tyan, ir a la pantalla inicial" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("filtra proyectos por categoría sin separar fotos y videos", async () => {
    render(<PhonePortfolioWorkspace catalogService={portfolioService()} onBack={vi.fn()} />);

    expect((await screen.findByRole("combobox", { name: "Categoría del portafolio" })).textContent).toContain("Todo");
    expect(screen.getByRole("main", { name: "Portafolio" })).toBeTruthy();
    expect(document.querySelectorAll(".phone-video-slide").length).toBeGreaterThan(1);

    fireEvent.click(await screen.findByRole("combobox", { name: "Categoría del portafolio" }));
    expect(screen.getByRole("option", { name: "Todo" })).toBeTruthy();
    fireEvent.click(screen.getByRole("option", { name: "Cine" }));
    expect(screen.getByRole("main", { name: "Portafolio · Cine" })).toBeTruthy();
    expect(document.querySelectorAll("video")).toHaveLength(1);
    expect(document.querySelector(".phone-video-feed")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Activar sonido" })).toBeTruthy();
  });

  it("muestra las relaciones de los proyectos publicados", async () => {
    render(<PhonePortfolioWorkspace catalogService={portfolioService()} onBack={vi.fn()} />);

    fireEvent.click((await screen.findAllByRole("button", { name: "Ver proyecto" }))[0]);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText("Loft Centro Histórico")).toBeTruthy();
    expect(within(dialog).getByText("Cuenca")).toBeTruthy();
    expect(within(dialog).getByText("Ana T.")).toBeTruthy();
  });

  it("abre el proyecto con un deslizamiento táctil de derecha a izquierda sin confundir el desplazamiento vertical", async () => {
    render(<PhonePortfolioWorkspace catalogService={portfolioService()} onBack={vi.fn()} />);
    const slide = await screen.findByLabelText("Movimiento, Reel");

    fireEvent.pointerDown(slide, { pointerId: 1, pointerType: "touch", button: 0, clientX: 240, clientY: 180 });
    fireEvent.pointerUp(slide, { pointerId: 1, pointerType: "touch", button: 0, clientX: 225, clientY: 80 });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.pointerDown(slide, { pointerId: 2, pointerType: "touch", button: 0, clientX: 260, clientY: 180 });
    fireEvent.pointerUp(slide, { pointerId: 2, pointerType: "touch", button: 0, clientX: 170, clientY: 175 });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("abre la ficha relacionada y vuelve al mismo contenido del proyecto", async () => {
    const catalogService = portfolioService(PORTFOLIO_FIXTURES, {
      getLocation: vi.fn(async () => ({
        id: "location-loft-urdesa", name: "Loft Centro Histórico", cityName: "Cuenca", provinceName: "Azuay",
        summary: "Loft con luz natural.", address: "Francisco Cueto y De las Luces",
        mapLocation: { latitude: -2.874701, longitude: -78.9857254 },
        productionFeatures: { maxPeople: 18, areaSqm: 120 }, rates: {}, images: [],
      })),
      getCasting: vi.fn(async () => ({
        id: "casting-ana-torres", name: "Ana T.", fullName: "Ana Torres", artisticProfiles: [{ name: "Actor / actriz" }], rates: {}, images: [],
      })),
    });
    render(<PhonePortfolioWorkspace catalogService={catalogService} onBack={vi.fn()} />);

    fireEvent.click((await screen.findAllByRole("button", { name: "Ver proyecto" }))[0]);
    let dialog = screen.getByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Ver imagen 2" }));
    fireEvent.click(within(dialog).getByRole("button", { name: /Loft Centro Histórico/ }));

    expect(await screen.findByRole("heading", { name: "Loft Centro Histórico" })).toBeTruthy();
    expect(catalogService.getLocation).toHaveBeenCalledWith("location-loft-urdesa", expect.any(AbortSignal));
    expect(screen.getByText("Francisco Cueto y De las Luces")).toBeTruthy();
    expect(screen.getByText("Hasta 18 personas")).toBeTruthy();
    const mapsLink = screen.getByRole("link", { name: "Abrir ubicación en Google Maps" });
    expect(mapsLink.getAttribute("href")).toContain("-2.874701");
    expect(mapsLink.getAttribute("target")).toBe("_blank");
    fireEvent.click(screen.getByRole("button", { name: "Volver al proyecto" }));
    dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Movimiento" })).toBeTruthy();
    expect(within(dialog).getByAltText("Movimiento · fotografía seleccionada")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: /Ana T\./ }));
    expect(await screen.findByRole("heading", { name: "Ana T." })).toBeTruthy();
    expect(catalogService.getCasting).toHaveBeenCalledWith("casting-ana-torres", expect.any(AbortSignal));
  });

  it("muestra exclusivamente el contenido recibido desde el backend", async () => {
    const catalogService = {
      listPortfolio: vi.fn(async () => ({
        records: [
          {
            id: "photo-1",
            type: "PHOTO",
            title: "Foto dinámica",
            category: "Editorial",
            client: "Cliente foto",
            media: { url: "https://example.com/photo.jpg" },
            cover: null,
          },
          {
            id: "video-1",
            type: "VIDEO",
            title: "Video dinámico",
            category: "Campaña",
            client: "Cliente video",
            media: { url: "https://example.com/video.mp4" },
            cover: { url: "https://example.com/cover.jpg" },
          },
        ],
        hasMore: false,
      })),
    };

    render(<PhonePortfolioWorkspace catalogService={catalogService} onBack={vi.fn()} />);

    await waitFor(() => expect(catalogService.listPortfolio).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("combobox", { name: "Categoría del portafolio" }));
    fireEvent.click(await screen.findByRole("option", { name: "Campaña" }));
    expect(screen.getByLabelText("Video dinámico, Campaña")).toBeTruthy();
    expect(document.querySelectorAll("video")).toHaveLength(1);
    expect(document.querySelector(".phone-video-slide img")).toBeNull();
    expect(document.querySelector(".phone-video-slide video")?.hasAttribute("poster")).toBe(false);

    fireEvent.click(screen.getByRole("combobox", { name: "Categoría del portafolio" }));
    fireEvent.click(screen.getByRole("option", { name: "Editorial" }));
    await waitFor(() => expect(screen.getByRole("main", { name: "Portafolio · Editorial" })).toBeTruthy());
    expect(screen.getByLabelText("Foto dinámica, Editorial")).toBeTruthy();
    const animatedPhoto = document.querySelector(".is-animated-photo");
    expect(animatedPhoto).toBeTruthy();
    expect(animatedPhoto.classList.contains("phone-feed-media-contain")).toBe(true);
    expect(animatedPhoto.className).toMatch(/photo-motion-[1-5]/);
    expect(animatedPhoto.classList.contains("is-motion-active")).toBe(true);
    expect(document.querySelector("video.is-animated-photo")).toBeNull();
    fireEvent.click(screen.getByRole("combobox", { name: "Categoría del portafolio" }));
    expect(screen.queryByRole("option", { name: "Documental" })).toBeNull();
  });

  it("muestra exclusivamente el primer archivo ordenado cuando la portada es un video", async () => {
    const catalogService = {
      listPortfolio: vi.fn(async () => ({ records: [{
        id: "video-cover-project", title: "Video de portada", category: "Comercial",
        description: "Proyecto con video prioritario.",
        mediaItems: [
          { id: "video-cover", url: "https://example.com/priority.mp4", contentType: "video/mp4" },
          { id: "secondary-photo", url: "https://example.com/secondary.jpg", contentType: "image/jpeg" },
        ],
      }], hasMore: false })),
    };

    render(<PhonePortfolioWorkspace catalogService={catalogService} onBack={vi.fn()} />);
    await waitFor(() => expect(catalogService.listPortfolio).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("combobox", { name: "Categoría del portafolio" }));
    fireEvent.click(await screen.findByRole("option", { name: "Comercial" }));

    const slide = await screen.findByLabelText("Video de portada, Comercial");
    const video = slide.querySelector("video");
    expect(video?.getAttribute("src")).toBe("https://example.com/priority.mp4");
    expect(video?.classList.contains("phone-feed-media-contain")).toBe(true);
    expect(slide.querySelector("img")).toBeNull();
    expect(video?.hasAttribute("poster")).toBe(false);
    expect(slide.querySelector(".async-image-skeleton")).toBeTruthy();

    fireEvent.loadedData(video);
    expect(slide.querySelector(".async-image-skeleton")).toBeNull();
  });

  it("abre la ficha respetando la portada y el orden multimedia guardados", async () => {
    const catalogService = {
      getManagedCatalogs: vi.fn(async () => ({ portfolioCategories: [{ name: "Comercial", active: true }] })),
      listPortfolio: vi.fn(async () => ({ records: [{
        id: "project-1", title: "Campaña viva", category: "Comercial", client: "Marca",
        description: "Una historia audiovisual completa.",
        location: { id: "location-1", name: "Casa Río", cityName: "Cuenca" },
        castingProfiles: [{ id: "casting-1", name: "Ana T.", fullName: "Ana Torres" }],
        mediaItems: [
          { id: "photo-1", url: "https://example.com/photo.jpg", contentType: "image/jpeg" },
          { id: "video-1", url: "https://example.com/video.mp4", contentType: "video/mp4" },
        ],
      }], hasMore: false })),
    };
    render(<PhonePortfolioWorkspace catalogService={catalogService} onBack={vi.fn()} />);
    await waitFor(() => expect(catalogService.listPortfolio).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("combobox", { name: "Categoría del portafolio" }));
    fireEvent.click(screen.getByRole("option", { name: "Comercial" }));
    const project = await screen.findByLabelText("Campaña viva, Comercial");
    fireEvent.click(within(project).getByRole("button", { name: "Ver proyecto" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByRole("heading", { name: "Campaña viva" })).toBeTruthy();
    expect(within(dialog).getByText("Una historia audiovisual completa.")).toBeTruthy();
    expect(within(dialog).getByText("Casa Río")).toBeTruthy();
    expect(within(dialog).getByText("Cuenca")).toBeTruthy();
    expect(within(dialog).getByText("Ana T.")).toBeTruthy();
    expect(within(dialog).getByAltText("Campaña viva · fotografía seleccionada")).toBeTruthy();
    const videoThumbnail = within(dialog).getByRole("button", { name: "Ver video 2" });
    expect(videoThumbnail).toBeTruthy();
    expect(within(dialog).queryByText("1 / 2")).toBeNull();
    fireEvent.click(videoThumbnail);
    const projectVideo = within(dialog).getByLabelText("Video de Campaña viva");
    expect(projectVideo.getAttribute("controlslist")).toContain("nofullscreen");

    fireEvent.click(projectVideo);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled();
    vi.spyOn(projectVideo, "paused", "get").mockReturnValue(false);
    fireEvent.click(projectVideo);
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Ver en pantalla completa" }));
    expect(document.querySelector(".portfolio-project-stage.is-fullscreen")).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Salir de pantalla completa" })).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Contenido siguiente" }));
    expect(within(dialog).getByAltText("Campaña viva · fotografía seleccionada")).toBeTruthy();

    fireEvent.click(within(dialog).getByRole("button", { name: "Salir de pantalla completa" }));
    expect(document.querySelector(".portfolio-project-stage.is-fullscreen")).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Contenido siguiente" }));
    expect(within(dialog).getByLabelText("Video de Campaña viva")).toBeTruthy();
  });

  it("registra en el observador las piezas que llegan desde el backend", async () => {
    const observers = [];
    class IntersectionObserverMock {
      constructor() {
        this.observe = vi.fn();
        this.disconnect = vi.fn();
        observers.push(this);
      }
    }
    vi.stubGlobal("IntersectionObserver", IntersectionObserverMock);
    const catalogService = {
      listPortfolio: vi.fn(async () => ({
        records: [{
          id: "dynamic-video",
          type: "VIDEO",
          title: "Video observado",
          category: "Comercial",
          client: "Cliente",
          media: { url: "https://example.com/video.mp4" },
          cover: { url: "https://example.com/cover.jpg" },
        }],
        hasMore: false,
      })),
    };

    render(<PhonePortfolioWorkspace catalogService={catalogService} onBack={vi.fn()} />);

    fireEvent.click(await screen.findByRole("combobox", { name: "Categoría del portafolio" }));
    fireEvent.click(screen.getByRole("option", { name: "Comercial" }));
    const dynamicSlide = await screen.findByLabelText("Video observado, Comercial");
    await waitFor(() => {
      expect(observers.at(-1).observe).toHaveBeenCalledWith(dynamicSlide);
    });
  });
});
