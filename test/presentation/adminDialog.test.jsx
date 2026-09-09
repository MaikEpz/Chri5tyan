import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { AdminDialog } from "../../src/presentation/components/admin/AdminDialog.jsx";

afterEach(cleanup);

describe("diálogos de edición administrativa", () => {
  it("ofrece cierre visible, responde a Escape y restaura el foco", () => {
    function Harness() {
      const [open, setOpen] = useState(false);
      return <><button type="button" onClick={() => setOpen(true)}>Editar proyecto</button>{open && <AdminDialog title="Editar Movimiento" onClose={() => setOpen(false)}><input aria-label="Título" /></AdminDialog>}</>;
    }
    render(<Harness />);
    const opener = screen.getByRole("button", { name: "Editar proyecto" });
    opener.focus();
    fireEvent.click(opener);
    const close = screen.getByRole("button", { name: "Cerrar Editar Movimiento" });
    expect(close).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it("impide cerrar mientras se está guardando", () => {
    const onClose = vi.fn();
    render(<AdminDialog title="Editar proyecto" onClose={onClose} closeDisabled><input aria-label="Título" /></AdminDialog>);
    expect(screen.getByRole("button", { name: "Cerrar Editar proyecto" }).hasAttribute("disabled")).toBe(true);
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});
