import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CastingView } from "../../src/presentation/features/casting/CastingView.jsx";
import { LocationsView } from "../../src/presentation/features/locations/LocationsView.jsx";

afterEach(cleanup);

function catalogService() {
  return {
    getCastingCatalogs: vi.fn().mockResolvedValue({
      genders: [],
      skinTones: [],
      cultures: [],
      shirtSizes: [],
      hairColors: [],
      eyeColors: [],
      artisticProfiles: [],
      languages: [],
      experienceLevels: [],
    }),
    getProvinces: vi.fn().mockResolvedValue([]),
    getManagedCatalogs: vi.fn().mockResolvedValue({ locationCategories: [] }),
    listCasting: vi.fn().mockResolvedValue({ records: [], hasMore: false }),
    listLocations: vi.fn().mockResolvedValue({ records: [], hasMore: false }),
  };
}

describe("autenticación previa al registro público", () => {
  it.each([
    [CastingView, "Encuentra el talento correcto", "Explora la base de actores o crea un nuevo perfil."],
    [LocationsView, "Espacios para cada historia", "Busca espacios disponibles o registra una nueva locación."],
  ])("mantiene un encabezado compacto y neutro en %s", async (View, title, copy) => {
    render(<View catalogService={catalogService()} runProtected={vi.fn().mockResolvedValue(undefined)} />);
    const heading = await screen.findByRole("heading", { name: title, level: 1 });
    const intro = heading.closest(".view-intro-compact");
    expect(intro).not.toBeNull();
    expect(intro.querySelector(".text-chris-accent")).toBeNull();
    expect(screen.getByText(copy)).toBeTruthy();
  });

  it("oculta completamente el formulario de casting y solicita iniciar sesión", () => {
    const runProtected = vi.fn().mockResolvedValue(undefined);
    render(
      <CastingView
        catalogService={catalogService()}
        runProtected={runProtected}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Registrar actor" }));

    expect(runProtected).toHaveBeenCalledOnce();
    expect(screen.getByRole("heading", { name: "Inicia sesión para registrar un actor" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Guardar perfil" })).toBeNull();
    expect(screen.queryByLabelText("Nombre completo")).toBeNull();
  });

  it("oculta completamente el formulario de locaciones y solicita iniciar sesión", () => {
    const runProtected = vi.fn().mockResolvedValue(undefined);
    render(
      <LocationsView
        catalogService={catalogService()}
        runProtected={runProtected}
      />,
    );

    fireEvent.click(screen.getByRole("tab", { name: "Mis locaciones" }));

    expect(runProtected).toHaveBeenCalledOnce();
    expect(screen.getByRole("heading", { name: "Inicia sesión para gestionar tus locaciones" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Enviar registro" })).toBeNull();
    expect(screen.queryByLabelText("Nombre de la locación")).toBeNull();
  });
});
