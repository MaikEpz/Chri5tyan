import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { acceptCastingAuthorizations, fillCastingRequiredFields } from "./fillCastingForm.js";
import { CastingView } from "../../src/presentation/features/casting/CastingView.jsx";

const USER = {
  id: "user-1",
  givenNames: "Ana María",
  familyNames: "Torres Paz",
  fullName: "Cuenta Cliente",
  email: "cuenta@example.com",
  role: "CLIENT",
};
const CASTING_CATALOGS = {
  genders: [{ id: "gender-f", name: "Femenino", active: true, displayOrder: 10 }, { id: "gender-m", name: "Masculino", active: true, displayOrder: 20 }, { id: "gender-private", name: "Prefiero no contestar", active: true, displayOrder: 30 }],
  skinTones: [{ id: "skin-1", name: "Trigueño", active: true, displayOrder: 10 }],
  cultures: [{ id: "culture-1", name: "Mestiza", active: true, displayOrder: 10 }],
  shirtSizes: [{ id: "shirt-m", name: "M", active: true, displayOrder: 10 }],
  hairColors: [{ id: "hair-1", name: "Castaño", active: true, displayOrder: 10 }],
  eyeColors: [{ id: "eye-1", name: "Marrón", active: true, displayOrder: 10 }],
  artisticProfiles: [{ id: "art-1", name: "Actriz", active: true, displayOrder: 10 }],
  languages: [{ id: "language-es", name: "Español", active: true, displayOrder: 10 }],
  experienceLevels: [{ id: "experience-intermediate", name: "Intermedio", active: true, displayOrder: 10 }],
};

const OWN_PROFILE = {
  id: "casting-own",
  kind: "casting",
  fullName: "Ana Torres",
  artisticName: "Ana Luz",
  contactEmail: "booking@example.com",
  socialLinks: [{ id: "social-1", platform: "Instagram", url: "https://instagram.com/analuz", displayOrder: 0 }],
  age: 28,
  gender: CASTING_CATALOGS.genders[0],
  heightCm: 168,
  shirtSize: CASTING_CATALOGS.shirtSizes[0],
  pantsSize: 28.5,
  shoeSize: 37.5,
  hairColor: CASTING_CATALOGS.hairColors[0],
  eyeColor: CASTING_CATALOGS.eyeColors[0],
  skinTone: CASTING_CATALOGS.skinTones[0],
  culture: CASTING_CATALOGS.cultures[0],
  artisticProfiles: CASTING_CATALOGS.artisticProfiles,
  languages: CASTING_CATALOGS.languages,
  experienceLevel: CASTING_CATALOGS.experienceLevels[0],
  aboutMe: "Publicidad",
  availability: "Fines de semana",
  rates: { currency: "USD", hourly: null, halfDay: { value: 55, negotiable: true }, daily: { value: 125, negotiable: false } },
  status: "APPROVED",
  rejectionReason: null,
  headshot: { id: "media-1", url: "https://api.example.com/media/1", contentType: "image/jpeg", sortOrder: 0 },
  fullBodyPhoto: { id: "media-2", url: "https://api.example.com/media/2", contentType: "image/jpeg", sortOrder: 0 },
  profilePhoto: { id: "media-3", url: "https://api.example.com/media/3", contentType: "image/jpeg", sortOrder: 0 },
  additionalPhotos: [],
  reel: null,
  media: [
    { id: "media-1", url: "https://api.example.com/media/1", contentType: "image/jpeg", sortOrder: 0 },
    { id: "media-2", url: "https://api.example.com/media/2", contentType: "image/jpeg", sortOrder: 0 },
    { id: "media-3", url: "https://api.example.com/media/3", contentType: "image/jpeg", sortOrder: 0 },
  ],
};

function emptyCatalog() {
  return { records: [], hasMore: false, fallback: false };
}

function serviceWithProfile(profile = OWN_PROFILE) {
  return {
    listCasting: vi.fn(async () => emptyCatalog()),
    getCastingCatalogs: vi.fn(async () => CASTING_CATALOGS),
    getMyCasting: vi.fn(async () => profile),
    createCasting: vi.fn().mockResolvedValue({}),
    updateCasting: vi.fn().mockResolvedValue({}),
  };
}

beforeEach(() => {
  let preview = 0;
  vi.stubGlobal("URL", Object.assign(class extends URL {}, {
    ...URL,
    createObjectURL: vi.fn(() => `blob:casting-${preview += 1}`),
    revokeObjectURL: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("perfil de casting propio", () => {
  it("permite al administrador listar varios castings y editar el seleccionado", async () => {
    const catalogService = serviceWithProfile();
    const second = { ...OWN_PROFILE, id: "casting-second", artisticName: "Segundo talento" };
    catalogService.listMyCastings = vi.fn(async () => ({ records: [OWN_PROFILE, second], hasMore: false }));
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={{ ...USER, role: "ADMIN" }} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mis castings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Editar Segundo talento" }));
    expect(screen.getByLabelText("Nombre artístico").value).toBe("Segundo talento");
    acceptCastingAuthorizations();
    fireEvent.submit(screen.getByRole("button", { name: "Actualizar perfil" }).closest("form"));
    await waitFor(() => expect(catalogService.updateCasting).toHaveBeenCalledWith("casting-second", expect.any(Object), expect.any(Object)));
    expect(catalogService.getMyCasting).not.toHaveBeenCalled();
    expect(catalogService.createCasting).not.toHaveBeenCalled();
    expect(await screen.findByRole("heading", { name: "Mis castings" })).toBeTruthy();
  });

  it("permite crear otro casting al administrador sin reutilizar los datos del anterior", async () => {
    const catalogService = serviceWithProfile();
    catalogService.listMyCastings = vi.fn(async () => ({ records: [OWN_PROFILE], hasMore: false }));
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={{ ...USER, role: "ADMIN" }} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mis castings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Editar Ana Luz" }));
    fireEvent.click(screen.getByRole("button", { name: "Volver a mis castings" }));
    fireEvent.click(await screen.findByRole("button", { name: "Crear casting" }));
    expect(screen.getByLabelText("Nombre artístico").value).toBe("");
    expect(screen.getByLabelText("Correo de contacto").value).toBe(USER.email);
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actriz"));
    fireEvent.click(screen.getByLabelText("Español"));
    for (const label of ["Foto principal / headshot", "Foto de cuerpo completo", "Foto de perfil"]) {
      fireEvent.change(screen.getByLabelText(label), { target: { files: [new File(["photo"], "photo.jpg", { type: "image/jpeg" })] } });
    }
    fireEvent.submit(screen.getByRole("button", { name: "Guardar perfil" }).closest("form"));
    await waitFor(() => expect(catalogService.createCasting).toHaveBeenCalledOnce());
    expect(catalogService.updateCasting).not.toHaveBeenCalled();
  });

  it("mantiene el acceso de clientes limitado a Mi perfil", async () => {
    render(<CastingView catalogService={serviceWithProfile()} runProtected={(fn) => fn()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    expect(await screen.findByRole("button", { name: "Actualizar perfil" })).toBeTruthy();
    expect(screen.queryByRole("tab", { name: "Nuevo casting" })).toBeNull();
    expect(screen.queryByRole("tab", { name: "Mis castings" })).toBeNull();
  });

  it.each([0, 2])("limita la selección nueva a cuatro adicionales incluyendo %s conservadas", async (retainedCount) => {
    const additionalPhotos = Array.from({ length: retainedCount }, (_, i) => ({ id: `extra-${i}`, url: `/extra-${i}.jpg` }));
    const catalogService = serviceWithProfile({ ...OWN_PROFILE, additionalPhotos });
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    const files = Array.from({ length: 5 }, (_, i) => new File(["photo"], `extra-${i}.jpg`, { type: "image/jpeg" }));
    await screen.findByText(`${retainedCount}/4 seleccionadas`);
    expect(screen.queryByLabelText("Fotografías adicionales")).toBeNull();
    for (let index = retainedCount; index < 4; index += 1) {
      const input = screen.getByLabelText(`Fotografía adicional ${index + 1}`);
      expect(input.multiple).toBe(false);
      fireEvent.change(input, { target: { files: [files[index]] } });
    }
    expect(screen.getByText("4/4 seleccionadas")).toBeTruthy();
    acceptCastingAuthorizations();
    fireEvent.submit(submit.closest("form"));
    await waitFor(() => expect(catalogService.updateCasting).toHaveBeenCalled());
    expect(catalogService.updateCasting.mock.calls[0][2].additionalPhotos).toHaveLength(4 - retainedCount);
  });

  it("conserva las cinco fotos históricas y exige quitar una antes de actualizar", async () => {
    const additionalPhotos = Array.from({ length: 5 }, (_, i) => ({ id: `extra-${i}`, url: `/extra-${i}.jpg` }));
    const catalogService = serviceWithProfile({ ...OWN_PROFILE, additionalPhotos });
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    expect(await screen.findByText("5/4 seleccionadas")).toBeTruthy();
    acceptCastingAuthorizations();
    fireEvent.submit(submit.closest("form"));
    expect((await screen.findByRole("alert")).textContent).toContain("máximo 4 fotografías adicionales");
    expect(catalogService.updateCasting).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Ampliar Fotografía adicional 5" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar fotografía adicional 5" }));
    fireEvent.submit(submit.closest("form"));
    await waitFor(() => expect(catalogService.updateCasting).toHaveBeenCalled());
    expect(catalogService.updateCasting.mock.calls[0][1].retainedAdditionalPhotoIds).toHaveLength(4);
  });

  it("muestra las fotos adicionales junto a su nombre y conserva su eliminación al guardar", async () => {
    const extra = { id: "extra-1", url: "https://api.example.com/media/extra" };
    const catalogService = serviceWithProfile({ ...OWN_PROFILE, additionalPhotos: [extra] });
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    const thumbnail = await screen.findByRole("button", { name: "Ampliar Fotografía adicional 1" });
    const gallery = screen.getByRole("heading", { name: "Galería adicional" }).closest("section");
    expect(gallery.contains(thumbnail)).toBe(true);
    expect(screen.getByRole("button", { name: "Cambiar fotografía adicional 1" }).className).toContain("border-white/18");
    expect(screen.getByRole("button", { name: "Eliminar fotografía adicional 1" }).className).toContain("border-red-300/20");
    expect(screen.getByText("1/4 seleccionadas")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar fotografía adicional 1" }));
    expect(screen.queryByRole("button", { name: "Ampliar Fotografía adicional 1" })).toBeNull();
    expect(screen.getByText("0/4 seleccionadas")).toBeTruthy();
    acceptCastingAuthorizations();
    fireEvent.submit(submit.closest("form"));
    await waitFor(() => expect(catalogService.updateCasting).toHaveBeenCalled());
    expect(catalogService.updateCasting.mock.calls[0][1].retainedAdditionalPhotoIds).toEqual([]);
  });

  it("permite previsualizar privadamente un perfil pendiente", async () => {
    const catalogService = serviceWithProfile({ ...OWN_PROFILE, status: "PENDING" });
    render(<CastingView catalogService={catalogService} runProtected={(operation) => operation()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));

    fireEvent.click(await screen.findByRole("button", { name: "Previsualizar perfil" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Vista previa privada");
    expect(dialog.textContent).toContain("Pendiente");
    expect(screen.getByRole("heading", { name: "Ana Luz" })).toBeTruthy();
  });

  it("muestra errores del servidor por campo, enfoca el control y conserva los datos", async () => {
    const catalogService = serviceWithProfile();
    catalogService.updateCasting.mockRejectedValue(Object.assign(new Error("La solicitud contiene datos inválidos"), {
      details: { "rates.halfDay.value": "Máximo dos decimales", "socialLinks[0].url": "URL no válida" },
    }));
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    fireEvent.change(screen.getByLabelText("Nombre artístico"), { target: { value: "Nombre conservado" } });
    acceptCastingAuthorizations();
    fireEvent.submit(submit.closest("form"));
    const summary = await screen.findByRole("alert");
    expect(summary.textContent).toContain("Valor por media jornada: Máximo dos decimales");
    expect(summary.textContent).toContain("URL de red social 1: URL no válida");
    expect(screen.getByLabelText("Valor por media jornada").getAttribute("aria-invalid")).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Valor por media jornada: Máximo dos decimales" }));
    expect(document.activeElement).toBe(screen.getByLabelText("Valor por media jornada"));
    expect(screen.getByLabelText("Nombre artístico").value).toBe("Nombre conservado");
  });

  it("bloquea todos los campos inválidos sin llamar al servidor", async () => {
    const catalogService = serviceWithProfile();
    render(<CastingView catalogService={catalogService} runProtected={(fn) => fn()} user={USER} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    fireEvent.change(screen.getByLabelText("Edad"), { target: { value: "17" } });
    fireEvent.change(screen.getByLabelText("Talla de pantalón"), { target: { value: "32.3" } });
    fireEvent.submit(submit.closest("form"));
    expect((await screen.findByRole("alert")).textContent).toContain("Edad:");
    expect(screen.getByRole("alert").textContent).toContain("Talla de pantalón:");
    expect(catalogService.updateCasting).not.toHaveBeenCalled();
  });
  it("muestra el perfil existente precargado y no ofrece registrarlo de nuevo", async () => {
    const catalogService = serviceWithProfile();
    render(
      <CastingView
        catalogService={catalogService}
        runProtected={(operation) => operation()}
        user={USER}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));

    expect(await screen.findByRole("button", { name: "Actualizar perfil" })).toBeTruthy();
    expect(screen.getByLabelText("Nombres de la cuenta").value).toBe("Ana María");
    expect(screen.getByLabelText("Nombres de la cuenta").disabled).toBe(true);
    expect(screen.getByLabelText("Apellidos de la cuenta").value).toBe("Torres Paz");
    expect(screen.getByLabelText("Apellidos de la cuenta").disabled).toBe(true);
    expect(screen.queryByLabelText("Nombre completo")).toBeNull();
    expect(screen.getByLabelText("Nombre artístico").value).toBe("Ana Luz");
    expect(screen.getByLabelText("Correo de contacto").value).toBe("booking@example.com");
    expect((await screen.findByLabelText("Red social 1")).value).toBe("Instagram");
    expect(screen.getByLabelText("Edad").value).toBe("28");
    expect(screen.getByRole("option", { name: "Prefiero no contestar" })).toBeTruthy();
    expect(screen.getByLabelText("Valor por media jornada").value).toBe("55");
    expect(screen.getByLabelText("Tarifa por media jornada negociable").checked).toBe(true);
    expect(screen.getByText("Aprobado")).toBeTruthy();
    const photo = screen.getByAltText("Primer plano");
    expect(photo.closest("form")).not.toBeNull();
    expect(photo.closest("fieldset").querySelector("legend").textContent).toBe("Material audiovisual");
    expect(screen.getByRole("heading", { name: "Galería adicional" }).closest("section").contains(photo)).toBe(false);
    for (const [alt, title] of [["Primer plano", "Primer plano / headshot"], ["Cuerpo completo", "Cuerpo completo"], ["Perfil lateral", "Perfil lateral"]]) {
      const card = screen.getByRole("heading", { name: title }).closest("section");
      expect(card.contains(screen.getByAltText(alt))).toBe(true);
      expect(card.textContent).toContain("Cambiar imagen");
    }
    expect(screen.queryByText(/^Fotos actuales/)).toBeNull();
    expect(screen.getByRole("button", { name: "Ampliar Primer plano" }).className).toContain("size-20");
    expect(screen.queryByRole("button", { name: "Guardar perfil" })).toBeNull();
    expect(screen.getByRole("button", { name: "Elegir archivo de video" })).toBeTruthy();
  });

  it("actualiza el perfil y sólo reemplaza fotos cuando se seleccionan nuevas", async () => {
    const catalogService = serviceWithProfile();
    render(
      <CastingView
        catalogService={catalogService}
        runProtected={(operation) => operation()}
        user={USER}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    const replacement = new File(["new"], "nueva.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Foto principal / headshot"), {
      target: { files: [replacement] },
    });
    acceptCastingAuthorizations();
    fireEvent.submit(submit.closest("form"));

    await waitFor(() => expect(catalogService.updateCasting).toHaveBeenCalledWith(
      "casting-own",
      expect.objectContaining({
        artisticName: "Ana Luz",
        contactEmail: "booking@example.com",
        socialLinks: [{ platform: "Instagram", url: "https://instagram.com/analuz" }],
        genderId: "gender-f",
        skinToneId: "skin-1",
        cultureId: "culture-1",
        shirtSizeId: "shirt-m",
        pantsSize: 28.5,
        shoeSize: 37.5,
        hairColorId: "hair-1",
        eyeColorId: "eye-1",
        artisticProfileIds: ["art-1"],
        languageIds: ["language-es"],
        experienceLevelId: "experience-intermediate",
        aboutMe: "Publicidad",
        rates: { hourly: null, halfDay: { value: 55, negotiable: true }, daily: { value: 125, negotiable: false } },
      }),
      expect.objectContaining({
        headshot: replacement,
        fullBodyPhoto: null,
        profilePhoto: null,
        additionalPhotos: [],
        reel: null,
      }),
    ));
    expect(catalogService.updateCasting.mock.calls[0][1]).not.toHaveProperty("fullName");
    expect(catalogService.createCasting).not.toHaveBeenCalled();
    expect(await screen.findByText(/Perfil actualizado/)).toBeTruthy();
  });

  it("precarga el correo de la cuenta y permite añadir varias redes al perfil nuevo", async () => {
    const catalogService = serviceWithProfile(null);
    render(
      <CastingView
        catalogService={catalogService}
        runProtected={(operation) => operation()}
        user={USER}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));

    expect((await screen.findByLabelText("Correo de contacto")).value).toBe("cuenta@example.com");
    fireEvent.click(screen.getByRole("button", { name: "Añadir red social" }));
    fireEvent.click(screen.getByRole("button", { name: "Añadir red social" }));
    fireEvent.change(screen.getByLabelText("Red social 1"), { target: { value: "Instagram" } });
    fireEvent.change(screen.getByLabelText("URL de red social 1"), { target: { value: "https://instagram.com/nuevo" } });
    fireEvent.change(screen.getByLabelText("Red social 2"), { target: { value: "TikTok" } });
    fireEvent.change(screen.getByLabelText("URL de red social 2"), { target: { value: "https://tiktok.com/@nuevo" } });

    expect(screen.getAllByRole("button", { name: /Eliminar red social/ })).toHaveLength(2);
  });

  it("conserva las fotos actuales al actualizar sin archivos nuevos", async () => {
    const catalogService = serviceWithProfile();
    render(
      <CastingView
        catalogService={catalogService}
        runProtected={(operation) => operation()}
        user={USER}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Actualizar perfil" });
    acceptCastingAuthorizations();
    fireEvent.submit(submit.closest("form"));

    await waitFor(() => expect(catalogService.updateCasting).toHaveBeenCalledWith(
      "casting-own",
      expect.any(Object),
      expect.objectContaining({
        headshot: null,
        fullBodyPhoto: null,
        profilePhoto: null,
        additionalPhotos: [],
        reel: null,
      }),
    ));
  });

  it("permite crear el primer perfil cuando la cuenta todavía no tiene uno", async () => {
    const catalogService = serviceWithProfile(null);
    render(
      <CastingView
        catalogService={catalogService}
        runProtected={(operation) => operation()}
        user={USER}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    const submit = await screen.findByRole("button", { name: "Guardar perfil" });
    const headshot = new File(["photo"], "headshot.jpg", { type: "image/jpeg" });
    const fullBody = new File(["photo"], "cuerpo.jpg", { type: "image/jpeg" });
    const profilePhoto = new File(["photo"], "perfil.jpg", { type: "image/jpeg" });
    fireEvent.change(screen.getByLabelText("Cultura"), { target: { value: "culture-1" } });
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actriz"));
    fireEvent.click(screen.getByLabelText("Español"));
    fireEvent.change(screen.getByLabelText("Foto principal / headshot"), { target: { files: [headshot] } });
    fireEvent.change(screen.getByLabelText("Foto de cuerpo completo"), { target: { files: [fullBody] } });
    fireEvent.change(screen.getByLabelText("Foto de perfil"), { target: { files: [profilePhoto] } });
    fireEvent.submit(submit.closest("form"));

    await waitFor(() => expect(catalogService.createCasting).toHaveBeenCalledOnce());
    expect(catalogService.updateCasting).not.toHaveBeenCalled();
  });

  it("no muestra el formulario si no pudo comprobar si ya existe un perfil", async () => {
    const catalogService = serviceWithProfile();
    catalogService.getMyCasting.mockRejectedValue(new Error("No se pudo consultar el perfil."));
    render(
      <CastingView
        catalogService={catalogService}
        runProtected={(operation) => operation()}
        user={USER}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Guardar perfil" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Actualizar perfil" })).toBeNull();
  });
});
