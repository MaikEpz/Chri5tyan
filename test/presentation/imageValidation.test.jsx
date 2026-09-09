import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fillCastingRequiredFields } from "./fillCastingForm.js";
import { CastingView } from "../../src/presentation/features/casting/CastingView.jsx";
import { LocationsView } from "../../src/presentation/features/locations/LocationsView.jsx";
import { AdminEquipmentView } from "../../src/presentation/features/admin/AdminEquipmentView.jsx";
import { ApiError } from "../../src/infrastructure/http/ApiClient.js";

function dummyFile(name = "test.jpg") {
  return new File(["content"], name, { type: "image/jpeg", lastModified: 1 });
}

function mockCatalogService() {
  return {
    getCastingCatalogs: vi.fn().mockResolvedValue({
      genders: [{ id: "gender-f", name: "Femenino", active: true, displayOrder: 10 }],
      skinTones: [{ id: "skin-1", name: "Medio", active: true, displayOrder: 10 }],
      cultures: [{ id: "culture-1", name: "Mestiza", active: true, displayOrder: 10 }],
      shirtSizes: [{ id: "shirt-m", name: "M", active: true, displayOrder: 10 }],
      hairColors: [{ id: "hair-1", name: "Castaño", active: true, displayOrder: 10 }],
      eyeColors: [{ id: "eye-1", name: "Marrón", active: true, displayOrder: 10 }],
      artisticProfiles: [{ id: "art-1", name: "Actor / actriz", active: true, displayOrder: 10 }],
      languages: [{ id: "language-es", name: "Español", active: true, displayOrder: 10 }],
      experienceLevels: [{ id: "experience-1", name: "Principiante", active: true, displayOrder: 10 }],
    }),
    getMyCasting: vi.fn().mockResolvedValue(null),
    getManagedCatalogs: vi.fn().mockResolvedValue({ locationCategories: [{ id: "cat-house", name: "Casa", active: true }] }),
    listCasting: vi.fn().mockResolvedValue({ records: [], hasMore: false, fallback: false }),
    listLocations: vi.fn().mockResolvedValue({ records: [], hasMore: false, fallback: false }),
    listEquipmentAdmin: vi.fn().mockResolvedValue({ records: [], hasMore: false, fallback: false }),
    createCasting: vi.fn().mockResolvedValue({ id: "casting-1" }),
    createLocation: vi.fn().mockResolvedValue({ id: "loc-1" }),
    createEquipment: vi.fn().mockResolvedValue({ id: "eq-1" }),
    updateEquipment: vi.fn().mockResolvedValue({ id: "eq-1" }),
    getProvinces: vi.fn().mockReturnValue([{ id: "p1", name: "Pichincha" }]),
    getCities: vi.fn().mockReturnValue([{ id: "c1", name: "Quito" }]),
  };
}

beforeEach(() => {
  let counter = 0;
  vi.stubGlobal("URL", Object.assign(class extends URL {}, {
    ...URL,
    createObjectURL: vi.fn(() => `blob:test-${counter += 1}`),
    revokeObjectURL: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function attachRequiredCastingPhotos() {
  fireEvent.change(screen.getByLabelText("Foto principal / headshot"), { target: { files: [dummyFile("headshot.jpg")] } });
  fireEvent.change(screen.getByLabelText("Foto de cuerpo completo"), { target: { files: [dummyFile("cuerpo.jpg")] } });
  fireEvent.change(screen.getByLabelText("Foto de perfil"), { target: { files: [dummyFile("perfil.jpg")] } });
}

describe("Validación del material audiovisual en Casting", () => {
  it("explica visualmente las tres fotografías obligatorias y la galería opcional", async () => {
    const service = mockCatalogService();
    render(<CastingView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));

    expect(await screen.findByRole("heading", { name: "Primer plano / headshot" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Cuerpo completo" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Perfil lateral" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Galería adicional" })).toBeTruthy();
    expect(screen.getAllByText("Obligatoria")).toHaveLength(3);
    expect(screen.getByText("Opcional")).toBeTruthy();
  });

  it("exige al menos una modalidad de tarifa aproximada", async () => {
    const service = mockCatalogService();
    render(<CastingView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    fireEvent.click(await screen.findByRole("checkbox", { name: "Tarifa por jornada completa" }));
    fireEvent.submit(screen.getByRole("button", { name: "Guardar perfil" }).closest("form"));

    expect((await screen.findByRole("alert")).textContent)
      .toContain("al menos una tarifa por hora, media jornada o jornada completa");
    expect(service.createCasting).not.toHaveBeenCalled();
  });

  it("muestra error si se intenta registrar sin adjuntar fotos", async () => {
    const service = mockCatalogService();
    render(<CastingView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    fireEvent.change(await screen.findByLabelText("Cultura"), { target: { value: "culture-1" } });
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actor / actriz"));
    fireEvent.click(screen.getByLabelText("Español"));
    const submitBtn = screen.getByRole("button", { name: "Guardar perfil" });
    fireEvent.submit(submitBtn.closest("form"));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Debe subir la foto principal / headshot");
    expect(service.createCasting).not.toHaveBeenCalled();
  });

  it("permite el envío cuando se incluyen las tres fotos obligatorias", async () => {
    const service = mockCatalogService();
    render(<CastingView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    fireEvent.change(await screen.findByLabelText("Cultura"), { target: { value: "culture-1" } });
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actor / actriz"));
    fireEvent.click(screen.getByLabelText("Español"));
    attachRequiredCastingPhotos();

    const submitBtn = screen.getByRole("button", { name: "Guardar perfil" });
    fireEvent.submit(submitBtn.closest("form"));

    await waitFor(() => expect(service.createCasting).toHaveBeenCalledOnce());
  });

  it("despliega el error retornado por el backend ante fallo de almacenamiento HTTP", async () => {
    const service = mockCatalogService();
    service.createCasting.mockRejectedValue(
      new ApiError("Debe subir al menos 1 foto y máximo 5 fotos", { status: 422, code: "STORAGE_ERROR" })
    );
    render(<CastingView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    fireEvent.change(await screen.findByLabelText("Cultura"), { target: { value: "culture-1" } });
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actor / actriz"));
    fireEvent.click(screen.getByLabelText("Español"));
    attachRequiredCastingPhotos();

    const submitBtn = screen.getByRole("button", { name: "Guardar perfil" });
    fireEvent.submit(submitBtn.closest("form"));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Debe subir al menos 1 foto y máximo 5 fotos");
  });

  it("rechaza en el frontend un reel MP4 menor de 1 MB", async () => {
    const service = mockCatalogService();
    render(<CastingView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    fireEvent.change(await screen.findByLabelText("Cultura"), { target: { value: "culture-1" } });
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actor / actriz"));
    fireEvent.click(screen.getByLabelText("Español"));
    attachRequiredCastingPhotos();
    fireEvent.change(screen.getByLabelText("Seleccionar reel o videobook"), {
      target: { files: [new File(["small"], "reel.mp4", { type: "video/mp4" })] },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Guardar perfil" }).closest("form"));

    expect((await screen.findByRole("alert")).textContent).toContain("entre 1 MB y 40 MB");
    expect(service.createCasting).not.toHaveBeenCalled();
  });
});

describe("Validación de 1 a 5 fotos en Locaciones", () => {
  it("muestra error en cliente al enviar formulario sin fotos de la locación", async () => {
    const service = mockCatalogService();
    render(<LocationsView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
    fireEvent.click(screen.getByRole("button", { name: "Nueva locación" }));
    const submitBtn = screen.getByRole("button", { name: "Enviar registro" });
    fireEvent.submit(submitBtn.closest("form"));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Debe subir al menos 1 foto y máximo 5 fotos");
    expect(service.createLocation).not.toHaveBeenCalled();
  });

  it("envía si la tarifa por hora es negociable", async () => {
    const service = mockCatalogService();
    render(<LocationsView catalogService={service} runProtected={(fn) => fn()} user={{ id: "user-1" }} />);

    fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));
    fireEvent.click(screen.getByRole("button", { name: "Nueva locación" }));
    fireEvent.change(await screen.findByLabelText("Tipo de locación"), { target: { value: "cat-house" } });
    fireEvent.change(screen.getByLabelText("Nombre de la locación"), { target: { value: "Casa prueba" } });
    fireEvent.change(screen.getByLabelText("Dirección"), { target: { value: "Calle 1" } });
    fireEvent.change(screen.getByLabelText("Descripción"), { target: { value: "Casa con jardín" } });
    fireEvent.click(screen.getByRole("button", { name: "Lunes: Disponible" }));
    fireEvent.click(screen.getByLabelText("Por jornada"));
    fireEvent.change(screen.getByLabelText("Tarifa por jornada"), { target: { value: "30" } });
    fireEvent.change(screen.getByLabelText("Provincia"), { target: { value: "p1" } });
    await screen.findByRole("option", { name: "Quito" });
    fireEvent.change(screen.getByLabelText("Ciudad"), { target: { value: "c1" } });
    fireEvent.click(screen.getByLabelText("Negociable por jornada"));
    fireEvent.change(screen.getByLabelText("Seleccionar imágenes"), {
      target: { files: [dummyFile("locacion.jpg")] },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /Autorizo la publicación de la ficha/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Confirmo que tengo derechos o autorización suficiente/ }));
    fireEvent.submit(screen.getByRole("button", { name: "Enviar registro" }).closest("form"));

    await waitFor(() => expect(service.createLocation).toHaveBeenCalledWith(
      expect.objectContaining({ rates: { workday: { value: 30, negotiable: true }, daily: null, halfDay: null } }),
      expect.any(Array),
    ));
  });
});

describe("Validación de 1 a 5 fotos en Administración de Equipos", () => {
  it("bloquea creación de equipo si no se incluye al menos 1 foto", async () => {
    const service = mockCatalogService();
    render(<AdminEquipmentView catalogService={service} />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo equipo/ }));
    const submitBtn = screen.getByRole("button", { name: "Guardar equipo" });
    fireEvent.submit(submitBtn.closest("form"));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toContain("Debe subir al menos 1 foto y máximo 5 fotos");
    expect(service.createEquipment).not.toHaveBeenCalled();
  });

  it("normaliza y envía el código interno junto con el equipo", async () => {
    const service = mockCatalogService();
    render(<AdminEquipmentView catalogService={service} />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo equipo/ }));
    fireEvent.change(screen.getByLabelText("Código del equipo (opcional)"), {
      target: { value: "cam-001" },
    });
    fireEvent.change(screen.getByLabelText("Nuevas imágenes"), {
      target: { files: [dummyFile("equipo.jpg")] },
    });
    fireEvent.submit(screen.getByRole("button", { name: "Guardar equipo" }).closest("form"));

    await waitFor(() => expect(service.createEquipment).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "CAM-001",
        fulfillment: { studioPickupAvailable: true, deliveryAvailable: false, deliveryFee: null },
      }),
      expect.any(Array),
    ));
  });

  it("exige una modalidad y un recargo válido cuando se habilita envío", async () => {
    const service = mockCatalogService();
    render(<AdminEquipmentView catalogService={service} />);

    fireEvent.click(screen.getByRole("button", { name: /Nuevo equipo/ }));
    fireEvent.change(screen.getByLabelText("Nuevas imágenes"), {
      target: { files: [dummyFile("equipo.jpg")] },
    });
    fireEvent.click(screen.getByLabelText("Retiro en el estudio"));
    fireEvent.submit(screen.getByRole("button", { name: "Guardar equipo" }).closest("form"));
    expect((await screen.findByRole("alert")).textContent).toContain("Debe habilitar retiro en estudio, envío o ambas modalidades");

    fireEvent.click(screen.getByLabelText("Envío disponible"));
    fireEvent.submit(screen.getByRole("button", { name: "Guardar equipo" }).closest("form"));
    expect(screen.getByRole("alert").textContent).toContain("recargo de envío mayor que cero");
    expect(service.createEquipment).not.toHaveBeenCalled();
  });
});
