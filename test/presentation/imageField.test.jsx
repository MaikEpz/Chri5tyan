import { useState } from "react";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fillCastingRequiredFields } from "./fillCastingForm.js";
import { CastingView } from "../../src/presentation/features/casting/CastingView.jsx";
import { ImageField } from "../../src/presentation/components/forms/ImageField.jsx";

function file(name, options = {}) {
  return new File([options.content || name], name, {
    type: options.type || "image/jpeg",
    lastModified: options.lastModified || 1,
  });
}

function ImageFieldHarness(props = {}) {
  const [files, setFiles] = useState([]);
  return (
    <ImageField
      label="Fotos"
      hint="Máximo 5 imágenes"
      files={files}
      onFilesChange={setFiles}
      {...props}
    />
  );
}

beforeEach(() => {
  let previewNumber = 0;
  vi.stubGlobal("URL", Object.assign(class extends URL {}, {
    ...URL,
    createObjectURL: vi.fn(() => `blob:preview-${previewNumber += 1}`),
    revokeObjectURL: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ImageField", () => {
  it("admite originales mayores de 5 MB y rechaza SVG sin perder la selección", () => {
    render(<ImageFieldHarness compact maxFiles={1} />);
    const input = screen.getByLabelText("Fotos");
    expect(input.accept).toBe("image/jpeg,image/png,image/webp");
    const large = new File([new Uint8Array(6 * 1024 * 1024)], "camera.jpg", { type: "image/jpeg" });
    fireEvent.change(input, { target: { files: [large] } });
    expect(screen.getByAltText("Previsualización de camera.jpg")).toBeTruthy();
    fireEvent.change(input, { target: { files: [file("script.svg", { type: "image/svg+xml" })] } });
    expect(screen.getByRole("alert").textContent).toContain("JPEG, PNG o WebP");
    expect(screen.getByAltText("Previsualización de camera.jpg")).toBeTruthy();
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("sustituye la única foto, conserva la selección al cancelar y permite deshacer", () => {
    render(<ImageFieldHarness compact maxFiles={1} currentImageUrl="/actual.jpg" currentImageLabel="Foto actual" />);
    const input = screen.getByLabelText("Fotos");
    expect(input.multiple).toBe(false);
    expect(screen.getByAltText("Foto actual")).toBeTruthy();
    const openPicker = vi.spyOn(input, "click");
    fireEvent.click(screen.getByRole("button", { name: "Cambiar imagen" }));
    expect(openPicker).toHaveBeenCalledOnce();
    fireEvent.change(input, { target: { files: [file("primera.jpg")] } });
    expect(screen.queryByAltText("Foto actual")).toBeNull();
    expect(screen.getByAltText("Previsualización de primera.jpg")).toBeTruthy();
    fireEvent.change(input, { target: { files: [file("segunda.jpg"), file("ignorada.jpg")] } });
    expect(screen.queryByAltText("Previsualización de primera.jpg")).toBeNull();
    expect(screen.queryByAltText("Previsualización de ignorada.jpg")).toBeNull();
    expect(screen.getByAltText("Previsualización de segunda.jpg")).toBeTruthy();
    fireEvent.change(input, { target: { files: [] } });
    expect(screen.getByAltText("Previsualización de segunda.jpg")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Eliminar segunda.jpg" }));
    expect(screen.getByAltText("Foto actual")).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });

  it("acumula selecciones, evita duplicados y respeta el máximo", () => {
    render(<ImageFieldHarness />);
    const input = screen.getByLabelText("Seleccionar imágenes");
    const first = file("actor-1.jpg");
    const duplicate = file("actor-1.jpg");

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, {
      target: {
        files: [
          duplicate,
          file("actor-2.jpg"),
          file("actor-3.jpg"),
          file("actor-4.jpg"),
          file("actor-5.jpg"),
          file("actor-6.jpg"),
        ],
      },
    });

    expect(screen.getByText("5 archivos")).toBeTruthy();
    expect(screen.getAllByRole("img")).toHaveLength(5);
    expect(screen.queryByAltText("Previsualización de actor-6.jpg")).toBeNull();
  });

  it("permite eliminar una imagen con un botón accesible", () => {
    render(<ImageFieldHarness />);
    const input = screen.getByLabelText("Seleccionar imágenes");

    fireEvent.change(input, {
      target: { files: [file("frontal.jpg"), file("perfil.jpg")] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Eliminar frontal.jpg" }));

    expect(screen.queryByAltText("Previsualización de frontal.jpg")).toBeNull();
    expect(screen.getByAltText("Previsualización de perfil.jpg")).toBeTruthy();
    expect(screen.getByText("1 archivo")).toBeTruthy();
    expect(URL.revokeObjectURL).toHaveBeenCalled();
  });
});

describe("registro de casting", () => {
  it("conserva las imágenes si falla el envío y las limpia al completarse", async () => {
    const uploadError = new Error("No se pudo guardar");
    const catalogService = {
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
      listCasting: vi.fn().mockResolvedValue({
        records: [],
        hasMore: false,
        fallback: false,
      }),
      getMyCasting: vi.fn().mockResolvedValue(null),
      createCasting: vi.fn()
        .mockRejectedValueOnce(uploadError)
        .mockResolvedValueOnce({ id: "actor-1" }),
    };
    const runProtected = vi.fn((operation) => operation());

    render(<CastingView catalogService={catalogService} runProtected={runProtected} user={{ id: "user-1" }} />);
    fireEvent.click(screen.getByRole("tab", { name: "Mi perfil" }));
    fireEvent.change(await screen.findByLabelText("Cultura"), { target: { value: "culture-1" } });
    fillCastingRequiredFields();
    fireEvent.click(screen.getByLabelText("Actor / actriz"));
    fireEvent.click(screen.getByLabelText("Español"));

    const selectedImage = file("retrato.jpg");
    const fullBody = file("cuerpo.jpg");
    const profilePhoto = file("perfil.jpg");
    fireEvent.change(screen.getByLabelText("Foto principal / headshot"), { target: { files: [selectedImage] } });
    fireEvent.change(screen.getByLabelText("Foto de cuerpo completo"), { target: { files: [fullBody] } });
    fireEvent.change(screen.getByLabelText("Foto de perfil"), { target: { files: [profilePhoto] } });

    const submitButton = screen.getByRole("button", { name: "Guardar perfil" });
    fireEvent.submit(submitButton.closest("form"));

    expect((await screen.findByRole("alert")).textContent).toContain("No se pudo guardar");
    expect(screen.getByAltText("Previsualización de retrato.jpg")).toBeTruthy();
    expect(catalogService.createCasting).toHaveBeenLastCalledWith(
      expect.any(Object),
      expect.objectContaining({
        headshot: selectedImage,
        fullBodyPhoto: fullBody,
        profilePhoto,
        additionalPhotos: [],
        reel: null,
      }),
    );

    fireEvent.submit(submitButton.closest("form"));

    await waitFor(() => {
      expect(screen.queryByAltText("Previsualización de retrato.jpg")).toBeNull();
      expect(screen.queryByAltText("Previsualización de cuerpo.jpg")).toBeNull();
      expect(screen.queryByAltText("Previsualización de perfil.jpg")).toBeNull();
    });
    expect(await screen.findByText(/Perfil enviado/)).toBeTruthy();
    expect(catalogService.createCasting).toHaveBeenCalledTimes(2);
  });
});
