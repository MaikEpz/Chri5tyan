import { StrictMode, useState } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ImageSlotsField } from "../../src/presentation/components/forms/ImageSlotsField.jsx";

function Harness({ initialSlots = Array(4).fill(null), onChange = () => {} }) {
  const [slots, setSlots] = useState(initialSlots);
  const [coverIndex, setCoverIndex] = useState(initialSlots.findIndex(Boolean) >= 0 ? initialSlots.findIndex(Boolean) : null);
  return <ImageSlotsField slots={slots} coverIndex={coverIndex} onCoverChange={setCoverIndex} onChange={(next) => { setSlots(next); onChange(next); }} />;
}
const photo = (name, type = "image/jpeg") => new File(["photo"], name, { type, lastModified: 1 });
const select = (index, file) => fireEvent.change(screen.getByLabelText(`Fotografía adicional ${index}`), { target: { files: file ? [file] : [] } });
beforeEach(() => {
  let id = 0;
  vi.stubGlobal("URL", { createObjectURL: vi.fn(() => `blob:image-${++id}`), revokeObjectURL: vi.fn() });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it("muestra cuatro espacios y cada uno abre su propio selector de una foto", () => {
  render(<Harness />);
  expect(screen.getAllByRole("group")).toHaveLength(4);
  expect(screen.getAllByRole("button", { name: /Añadir fotografía adicional/ })).toHaveLength(4);
  expect(screen.queryByText("Seleccionar imágenes")).toBeNull();
  for (let index = 1; index <= 4; index += 1) {
    const input = screen.getByLabelText(`Fotografía adicional ${index}`);
    expect(input.multiple).toBe(false);
    const picker = vi.spyOn(input, "click").mockImplementation(() => {});
    fireEvent.click(screen.getByRole("button", { name: `Añadir fotografía adicional ${index}` }));
    expect(picker).toHaveBeenCalledOnce();
  }
});

it("conserva el espacio elegido, permite cambiar y quitar sin mover las demás fotos", () => {
  const onChange = vi.fn();
  render(<Harness onChange={onChange} />);
  const fourth = photo("cuarta.jpg");
  select(4, fourth);
  expect(onChange.mock.lastCall[0]).toEqual([null, null, null, { file: fourth }]);
  select(1, photo("primera.jpg"));
  const replacement = photo("reemplazo.jpg");
  select(1, replacement);
  expect(onChange.mock.lastCall[0][0].file).toBe(replacement);
  expect(onChange.mock.lastCall[0][3].file).toBe(fourth);
  fireEvent.click(screen.getByRole("button", { name: "Eliminar fotografía adicional 1" }));
  expect(screen.getByRole("button", { name: "Añadir fotografía adicional 1" })).toBeTruthy();
  expect(onChange.mock.lastCall[0][3].file).toBe(fourth);
  expect(screen.getByText("1/4 seleccionadas")).toBeTruthy();
});

it("mantiene la selección al cancelar o elegir una foto inválida y rechaza duplicados", () => {
  const onChange = vi.fn();
  render(<Harness onChange={onChange} />);
  const file = photo("uno.jpg");
  select(1, file);
  select(1, null);
  select(1, photo("invalid.svg", "image/svg+xml"));
  expect(screen.getByRole("alert").textContent).toContain("JPEG, PNG o WebP");
  expect(onChange).toHaveBeenCalledTimes(1);
  select(2, file);
  expect(screen.getByText("Esta foto ya está en otro espacio.")).toBeTruthy();
  expect(onChange).toHaveBeenCalledTimes(1);
});

it("reemplaza una foto guardada sin conservar su identificador anterior", () => {
  const onChange = vi.fn();
  render(<Harness initialSlots={[{ photo: { id: "old", url: "/old.jpg" } }, null, null, null]} onChange={onChange} />);
  expect(screen.getByRole("button", { name: "Ampliar Fotografía adicional 1" })).toBeTruthy();
  select(1, photo("nueva.jpg"));
  expect(onChange.mock.lastCall[0][0].photo).toBeUndefined();
  expect(onChange.mock.lastCall[0][0].file.name).toBe("nueva.jpg");
});

it("permite elegir una sola portada y reasigna la selección al eliminarla", () => {
  render(<Harness initialSlots={[{ photo: { id: "one", url: "/one.jpg" } }, { photo: { id: "two", url: "/two.jpg" } }, null, null]} />);
  expect(screen.getByText("Portada")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Usar fotografía adicional 2 como portada" }));
  expect(screen.getAllByText("Portada")).toHaveLength(1);
  expect(screen.getByRole("group", { name: "Espacio para fotografía adicional 2" }).textContent).toContain("Portada");
  fireEvent.click(screen.getByRole("button", { name: "Eliminar fotografía adicional 2" }));
  expect(screen.getByRole("group", { name: "Espacio para fotografía adicional 1" }).textContent).toContain("Portada");
});

it("libera todas las previsualizaciones al reemplazar, eliminar y desmontar", () => {
  const view = render(<StrictMode><Harness /></StrictMode>);
  select(1, photo("primera.jpg"));
  select(1, photo("segunda.jpg"));
  select(4, photo("cuarta.jpg"));
  fireEvent.click(screen.getByRole("button", { name: "Eliminar fotografía adicional 1" }));
  view.unmount();
  for (const result of URL.createObjectURL.mock.results) {
    expect(URL.revokeObjectURL).toHaveBeenCalledWith(result.value);
  }
});
