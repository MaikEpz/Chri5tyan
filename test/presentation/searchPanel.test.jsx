import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SearchPanel } from "../../src/presentation/components/catalog/SearchPanel.jsx";
import { CollapsibleFilters } from "../../src/presentation/components/ui/CollapsibleFilters.jsx";

afterEach(cleanup);

it("comparte la fila de escritorio y expande filtros a todo el ancho", () => {
  const onQueryChange = vi.fn();
  render(<SearchPanel placeholder="Buscar actores" query="Ana" onQueryChange={onQueryChange} activeFilterCount={1} filterContent={<label>Ciudad<input /></label>}><p>Resultados</p></SearchPanel>);
  const search = screen.getByRole("searchbox", { name: "Buscar actores" });
  const button = screen.getByRole("button", { name: /Filtros/ });
  expect(search.closest("label").parentElement).toBe(button.parentElement);
  expect(button.parentElement.className).toContain("lg:grid-cols-[minmax(0,1fr)_auto]");
  const panel = document.getElementById(button.getAttribute("aria-controls"));
  expect(panel.className).toContain("col-span-full");
  expect(panel.getAttribute("aria-hidden")).toBe("true");
  expect(panel.hasAttribute("inert")).toBe(true);
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
  expect(panel.hasAttribute("inert")).toBe(false);
  expect(screen.getByLabelText("Ciudad")).toBeTruthy();
  fireEvent.change(search, { target: { value: "María" } });
  expect(onQueryChange).toHaveBeenCalledWith("María");
  fireEvent.click(button);
  expect(panel.hasAttribute("inert")).toBe(true);
  expect(screen.getByText("Resultados")).toBeTruthy();
});

it("conserva la búsqueda cuando no hay filtros", () => {
  render(<SearchPanel placeholder="Buscar" emptyMessage="Sin resultados" />);
  expect(screen.getByRole("searchbox", { name: "Buscar" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Filtros/ })).toBeNull();
});

it("no altera el contenedor de filtros independiente de administración y cotizaciones", () => {
  render(<CollapsibleFilters><p>Opciones</p></CollapsibleFilters>);
  const button = screen.getByRole("button", { name: /Filtros/ });
  expect(button.parentElement.className).not.toContain("lg:grid-cols");
  fireEvent.click(button);
  expect(button.getAttribute("aria-expanded")).toBe("true");
});
