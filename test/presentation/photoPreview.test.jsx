import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PhotoPreview } from "../../src/presentation/components/forms/PhotoPreview.jsx";

afterEach(cleanup);

it("abre la miniatura cargada, contiene el foco y lo restaura al cerrar", () => {
  render(<PhotoPreview src="/photo.jpg" label="Fotografía adicional 1" />);
  const trigger = screen.getByRole("button", { name: "Ampliar Fotografía adicional 1" });
  expect(trigger.disabled).toBe(true);
  fireEvent.load(screen.getByAltText("Fotografía adicional 1"));
  expect(trigger.disabled).toBe(false);
  fireEvent.click(trigger);
  expect(screen.getByRole("dialog", { name: "Fotografía adicional 1" })).toBeTruthy();
  const close = screen.getByRole("button", { name: "Cerrar imagen" });
  expect(document.activeElement).toBe(close);
  expect(document.body.style.overflow).toBe("hidden");
  fireEvent.keyDown(close, { key: "Tab" });
  expect(document.activeElement).toBe(close);
  fireEvent.keyDown(close, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(trigger);
  expect(document.body.style.overflow).not.toBe("hidden");
  fireEvent.click(trigger);
  fireEvent.click(screen.getByRole("button", { name: "Cerrar imagen" }));
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("espera a la nueva imagen y mantiene un estado de error sin ampliación", () => {
  const { rerender } = render(<PhotoPreview src="/first.jpg" label="Foto" />);
  fireEvent.load(screen.getByAltText("Foto"));
  rerender(<PhotoPreview src="/second.jpg" label="Foto" />);
  expect(screen.getByRole("button", { name: "Ampliar Foto" }).disabled).toBe(true);
  fireEvent.error(screen.getByAltText("Foto"));
  expect(screen.getByRole("img", { name: "Sin imagen" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Ampliar Foto" }).disabled).toBe(true);
});
