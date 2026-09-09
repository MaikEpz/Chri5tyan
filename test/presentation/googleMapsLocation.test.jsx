import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MapLocationField } from "../../src/presentation/components/forms/MapLocationField.jsx";

afterEach(cleanup);

describe("ubicación con OpenStreetMap", () => {
  it("mantiene la dirección manual disponible y limpia coordenadas si se edita", () => {
    const onAddressChange = vi.fn();
    const onChange = vi.fn();
    render(
      <MapLocationField
        address="Calle 1"
        value={{ latitude: -2.9, longitude: -79, placeId: "place" }}
        onAddressChange={onAddressChange}
        onChange={onChange}
      />,
    );

    expect(screen.getByText(/no requiere una clave API/i)).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Dirección"), { target: { value: "Calle 2" } });
    expect(onAddressChange).toHaveBeenCalledWith("Calle 2");
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("ubica un enlace y exige confirmar con Guardar ubicación", async () => {
    const point = { latitude: -2.9001285, longitude: -79.0058965, placeId: null };
    const resolveMapLink = vi.fn(async () => point);
    const onChange = vi.fn();
    render(<MapLocationField address="Cuenca" value={null} onAddressChange={vi.fn()} onChange={onChange} resolveMapLink={resolveMapLink} />);

    fireEvent.change(screen.getByLabelText("Enlace de Google Maps"), { target: { value: "https://maps.app.goo.gl/test" } });
    fireEvent.click(screen.getByRole("button", { name: "Ubicar enlace" }));
    await screen.findByText(/El marcador cambió/i);
    expect(onChange).not.toHaveBeenCalled();
    const googleLink = screen.getByRole("link", { name: /Ver en Google Maps/i });
    expect(new URL(googleLink.getAttribute("href")).searchParams.get("query")).toBe("-2.9001285,-79.0058965");
    expect(googleLink.getAttribute("target")).toBe("_blank");
    expect(googleLink.getAttribute("rel")).toContain("noopener");
    fireEvent.click(screen.getByRole("button", { name: "Guardar ubicación" }));
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(point));
    expect(screen.getByRole("button", { name: "Guardar ubicación" }).disabled).toBe(true);
  });
});
