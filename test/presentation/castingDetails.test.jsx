import { useState } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CatalogGrid } from "../../src/presentation/components/catalog/CatalogGrid.jsx";
import { CastingDetailDialog } from "../../src/presentation/components/catalog/CastingDetailDialog.jsx";
import { EquipmentDetailDialog } from "../../src/presentation/components/catalog/EquipmentDetailDialog.jsx";

const actor = {
  id: "actor-1",
  kind: "casting",
  initials: "AL",
  name: "Alex Luna",
  fullName: "Alejandro Luna",
  artisticName: "Alex Luna",
  specialty: "Talento audiovisual",
  age: 29,
  heightCm: 178,
  experienceLevel: { name: "Avanzado" },
  artisticProfiles: [{ name: "Actor" }, { name: "Modelo" }],
  languages: [{ name: "Español" }, { name: "Inglés" }],
  hairColor: { name: "Castaño" },
  eyeColor: { name: "Café" },
  shirtSize: { name: "M" },
  pantsSize: 32,
  shoeSize: 42,
  aboutMe: "Actor con experiencia en comerciales y ficción.",
  availability: "Entre semana",
  rates: { hourly: { value: 30, negotiable: true }, daily: { value: 180, negotiable: false } },
  socialLinks: [{ platform: "Instagram", url: "https://example.com/alex" }],
  contactEmail: "alex@example.com",
  images: [],
};

afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

function CastingCatalog() {
  const [selected, setSelected] = useState(null);
  return <><CatalogGrid records={[actor]} emptyMessage="Sin perfiles" onViewDetails={setSelected} />{selected && <CastingDetailDialog record={selected} onClose={() => setSelected(null)} />}</>;
}

it("abre desde la tarjeta una ficha comercial completa y permite cerrarla", () => {
  render(<CastingCatalog />);
  expect(screen.getByText("Alejandro Luna (Alex Luna)")).toBeTruthy();
  const rates = screen.getByRole("group", { name: "Tarifas del talento" });
  expect(within(rates).getByText("Hora")).toBeTruthy();
  expect(within(rates).getByText("Jornada")).toBeTruthy();
  expect(within(rates).getByText("$30")).toBeTruthy();
  expect(within(rates).getByText("$180")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ver detalles" }));
  const dialog = screen.getByRole("dialog");
  expect(within(dialog).getByRole("heading", { name: "Alex Luna" })).toBeTruthy();
  expect(within(dialog).getByText("Actor con experiencia en comerciales y ficción.")).toBeTruthy();
  expect(within(dialog).getByText("Avanzado")).toBeTruthy();
  expect(within(dialog).getByText(/\$30/)).toBeTruthy();
  expect(within(dialog).queryByRole("link", { name: "Contactar al talento" })).toBeNull();
  fireEvent.click(within(dialog).getByRole("button", { name: "Cerrar detalles" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("cierra la ficha con Escape", () => {
  render(<CastingDetailDialog record={actor} onClose={() => cleanup()} />);
  fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("organiza fotos de perfil, adicionales y video en una sola zona seleccionable", () => {
  const record = {
    ...actor,
    headshot: { id: "headshot", url: "/headshot.jpg" },
    fullBodyPhoto: { id: "body", url: "/body.jpg" },
    profilePhoto: { id: "profile", url: "/profile.jpg" },
    additionalPhotos: [{ id: "extra", url: "/extra.jpg" }],
    reel: { id: "reel", url: "/reel.mp4" },
  };
  render(<CastingDetailDialog record={record} onClose={() => {}} />);

  const tabs = screen.getByRole("tablist", { name: "Contenido audiovisual del perfil" });
  expect(within(tabs).getByRole("tab", { name: "Fotos de perfil" }).getAttribute("aria-selected")).toBe("true");
  expect(document.querySelector(".media-carousel-image").getAttribute("src")).toBe("/headshot.jpg");

  fireEvent.click(within(tabs).getByRole("tab", { name: "Adicionales" }));
  expect(document.querySelector(".media-carousel-image").getAttribute("src")).toBe("/extra.jpg");

  fireEvent.click(within(tabs).getByRole("tab", { name: "Video" }));
  expect(screen.getByLabelText("Reel de Alex Luna").getAttribute("src")).toBe("/reel.mp4");
  expect(screen.queryByText("Reel audiovisual")).toBeNull();
});

it("elige uno de cinco patrones bento y lo conserva durante la sesión del catálogo", () => {
  vi.spyOn(Math, "random").mockReturnValue(0.61);
  const records = Array.from({ length: 4 }, (_, index) => ({ ...actor, id: `actor-${index}` }));
  const view = render(<CatalogGrid records={records} emptyMessage="Sin perfiles" onViewDetails={() => {}} />);
  const grid = view.container.querySelector(".casting-bento-grid");
  expect(grid.classList.contains("is-pattern-4")).toBe(true);
  Math.random.mockReturnValue(0);
  view.rerender(<CatalogGrid records={[...records, { ...actor, id: "actor-extra" }]} emptyMessage="Sin perfiles" onViewDetails={() => {}} />);
  expect(view.container.querySelector(".casting-bento-grid").classList.contains("is-pattern-4")).toBe(true);
});

it("presenta las locaciones con la misma cuadrícula bento y sus propios datos", () => {
  const view = render(<CatalogGrid records={[{
    id: "location-1",
    kind: "location",
    name: "Casa del Río",
    initials: "CR",
    cityName: "Cuenca",
    provinceName: "Azuay",
    category: { name: "Casa" },
    productionFeatures: { maxPeople: 18 },
    summary: "Espacio amplio con iluminación natural.",
    availability: "Lunes a viernes",
    rates: { workday: { value: 180, negotiable: false }, halfDay: { value: 110, negotiable: true } },
    images: [],
  }]} emptyMessage="Sin locaciones" />);

  expect(view.container.querySelector(".casting-bento-grid").classList.contains("is-location")).toBe(true);
  expect(view.container.querySelector(".location-bento-card")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Casa del Río" })).toBeTruthy();
  expect(screen.getByText("Cuenca, Azuay")).toBeTruthy();
  expect(screen.getByText("Hasta 18 personas")).toBeTruthy();
  const rates = screen.getByRole("group", { name: "Tarifas de la locación" });
  expect(within(rates).getByText("$180")).toBeTruthy();
  expect(within(rates).getByText("$110")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Imagen siguiente/ })).toBeNull();
});

it("presenta los equipos como bento y abre una ficha de consulta sin acciones de edición", () => {
  const equipment = {
    id: "equipment-1",
    kind: "equipment",
    name: "Sony FX3",
    initials: "FX3",
    specialty: "Cámara",
    availability: "Disponible",
    dailyRate: 85,
    fulfillment: { studioPickupAvailable: true, deliveryAvailable: true, deliveryFee: 12.5 },
    details: ["Full Frame 4K", "Montura E"],
    images: [],
  };
  const onViewDetails = vi.fn();
  const view = render(<CatalogGrid records={[equipment]} emptyMessage="Sin equipos" onViewDetails={onViewDetails} />);
  expect(view.container.querySelector(".casting-bento-grid").classList.contains("is-equipment")).toBe(true);
  expect(view.container.querySelector(".equipment-bento-card")).toBeTruthy();
  expect(screen.getByText("$85")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Ver detalles" }));
  expect(onViewDetails).toHaveBeenCalledWith(equipment);

  cleanup();
  render(<EquipmentDetailDialog record={equipment} onClose={() => {}} />);
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(screen.getByRole("heading", { name: "Sony FX3" })).toBeTruthy();
  const fulfillment = screen.getByRole("group", { name: "¿Cómo quieres recibirlo?" });
  expect(within(fulfillment).getByText("Sin recargo")).toBeTruthy();
  fireEvent.click(within(fulfillment).getByRole("radio", { name: /Solicitar envío/ }));
  expect(within(fulfillment).getByText("$97.50")).toBeTruthy();
  fireEvent.change(within(fulfillment).getByLabelText("Días de alquiler"), { target: { value: "3" } });
  expect(within(fulfillment).getByText("$267.50")).toBeTruthy();
  expect(within(fulfillment).getByText("$85.00 × 3 días")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Editar|Guardar|Eliminar/ })).toBeNull();
});

it("registra un pedido de equipo con fecha, duración y modalidad seleccionadas", async () => {
  const equipment = {
    id: "equipment-1",
    name: "Sony FX3",
    availabilityStatus: "AVAILABLE",
    dailyRate: 85,
    fulfillment: { studioPickupAvailable: true, deliveryAvailable: true, deliveryFee: 12.5 },
    images: [],
  };
  const onOrder = vi.fn(async () => ({ id: "order-1" }));
  render(<EquipmentDetailDialog record={equipment} onClose={() => {}} onOrder={onOrder} />);
  const fulfillment = screen.getByRole("group", { name: "¿Cómo quieres recibirlo?" });
  fireEvent.change(within(fulfillment).getByLabelText("Fecha de inicio"), { target: { value: "2099-05-10" } });
  fireEvent.change(within(fulfillment).getByLabelText("Días de alquiler"), { target: { value: "3" } });
  fireEvent.click(within(fulfillment).getByRole("radio", { name: /Solicitar envío/ }));
  fireEvent.click(within(fulfillment).getByRole("button", { name: "Solicitar alquiler" }));

  await waitFor(() => expect(onOrder).toHaveBeenCalledWith({
    startDate: "2099-05-10", days: 3, fulfillmentMethod: "DELIVERY",
  }));
  expect(within(fulfillment).getByRole("status").textContent).toContain("Pedido registrado");
  expect(within(fulfillment).getByRole("button", { name: "Pedido registrado" }).disabled).toBe(true);
});

it("activa en pantallas táctiles una sola tarjeta al acercarse al centro vertical", () => {
  const pendingFrames = [];
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    matches: true,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })));
  vi.stubGlobal("requestAnimationFrame", vi.fn((callback) => {
    pendingFrames.push(callback);
    return pendingFrames.length;
  }));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.stubGlobal("innerHeight", 800);

  const records = [{ ...actor, id: "actor-top" }, { ...actor, id: "actor-center" }];
  const view = render(<CatalogGrid records={records} emptyMessage="Sin perfiles" onViewDetails={() => {}} />);
  const cards = view.container.querySelectorAll(".casting-bento-card");
  cards[0].getBoundingClientRect = () => ({ top: -220, bottom: 80, height: 300 });
  cards[1].getBoundingClientRect = () => ({ top: 250, bottom: 550, height: 300 });

  act(() => pendingFrames.shift()?.());
  expect(cards[0].classList.contains("is-scroll-active")).toBe(false);
  expect(cards[1].classList.contains("is-scroll-active")).toBe(true);

  cards[0].getBoundingClientRect = () => ({ top: 240, bottom: 540, height: 300 });
  cards[1].getBoundingClientRect = () => ({ top: 620, bottom: 920, height: 300 });
  fireEvent.scroll(window);
  act(() => pendingFrames.shift()?.());
  expect(cards[0].classList.contains("is-scroll-active")).toBe(true);
  expect(cards[1].classList.contains("is-scroll-active")).toBe(false);
});
