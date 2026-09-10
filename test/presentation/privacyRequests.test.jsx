import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { WorkspaceAccountMenu } from "../../src/presentation/features/workspace/WorkspaceAccountMenu.jsx";
import { AdminPrivacyRequestsView } from "../../src/presentation/features/admin/AdminPrivacyRequestsView.jsx";

afterEach(cleanup);

const USER = { fullName: "Ana Pérez", email: "ana@example.com" };
const REQUEST = {
  id: "request-1",
  requestType: "ACCESS",
  status: "IDENTITY_VERIFIED",
  details: "Quiero una copia de mis datos",
  requesterName: "Ana Pérez",
  requesterEmail: "ana@example.com",
  dueAt: "2026-09-24T12:00:00Z",
  resolution: null,
};

describe("solicitudes de privacidad del titular", () => {
  it("abre desde la cuenta, lista solicitudes y registra una nueva", async () => {
    const service = {
      listMyPrivacyRequests: vi.fn(async () => ({ content: [REQUEST] })),
      createPrivacyRequest: vi.fn(async (data) => ({
        ...REQUEST, id: "request-2", requestType: data.requestType, details: data.details,
      })),
    };
    render(<WorkspaceAccountMenu user={USER} navigationKey="quotes" onLogin={vi.fn()} onLogout={vi.fn()} privacyService={service} />);

    fireEvent.click(screen.getByRole("button", { name: "Abrir cuenta de Ana Pérez" }));
    fireEvent.click(screen.getByRole("button", { name: "Privacidad y mis datos" }));
    expect(await screen.findByRole("dialog", { name: "Mis datos personales" })).toBeTruthy();
    expect(await screen.findByText("Quiero una copia de mis datos")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Derecho que deseas ejercer"), { target: { value: "DELETION" } });
    fireEvent.change(screen.getByLabelText("Describe tu solicitud"), { target: { value: "Eliminar mi perfil" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar solicitud" }));

    await waitFor(() => expect(service.createPrivacyRequest).toHaveBeenCalledWith({
      requestType: "DELETION", details: "Eliminar mi perfil",
    }));
    expect(screen.getByText("Eliminar mi perfil")).toBeTruthy();
  });
});

describe("bandeja administrativa de privacidad", () => {
  it("carga la cola y exige una resolución al cerrarla", async () => {
    const service = {
      listPrivacyRequestsAdmin: vi.fn(async () => ({ content: [REQUEST] })),
      updatePrivacyRequestStatus: vi.fn(async (id, data) => ({
        ...REQUEST, id, status: data.status, resolution: data.resolution,
      })),
    };
    render(<AdminPrivacyRequestsView catalogService={service} />);
    expect(await screen.findByText("ana@example.com")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Estado de solicitud"), { target: { value: "COMPLETED" } });
    fireEvent.change(screen.getByLabelText("Información solicitada o resolución"), { target: { value: "Copia entregada por canal seguro" } });
    fireEvent.click(screen.getByRole("button", { name: "Guardar gestión" }));

    await waitFor(() => expect(service.updatePrivacyRequestStatus).toHaveBeenCalledWith(
      "request-1", { status: "COMPLETED", resolution: "Copia entregada por canal seguro" },
    ));
    expect(await screen.findByDisplayValue("Copia entregada por canal seguro")).toBeTruthy();
  });

  it("registra solicitudes recibidas por correo para verificar identidad", async () => {
    const service = {
      listPrivacyRequestsAdmin: vi.fn(async () => ({ content: [] })),
      createPrivacyRequestManual: vi.fn(async (data) => ({
        ...REQUEST, ...data, id: "request-email", status: "RECEIVED",
      })),
    };
    render(<AdminPrivacyRequestsView catalogService={service} />);
    await screen.findByText("No hay solicitudes para este filtro.");

    fireEvent.change(screen.getByLabelText("Nombre del solicitante"), { target: { value: "Luis Torres" } });
    fireEvent.change(screen.getByLabelText("Correo del solicitante"), { target: { value: "luis@example.com" } });
    fireEvent.change(screen.getByLabelText("Derecho solicitado"), { target: { value: "RECTIFICATION" } });
    fireEvent.change(screen.getByLabelText("Detalle de la solicitud"), { target: { value: "Corregir mi teléfono" } });
    fireEvent.click(screen.getByRole("button", { name: "Registrar solicitud externa" }));

    await waitFor(() => expect(service.createPrivacyRequestManual).toHaveBeenCalledWith({
      requesterName: "Luis Torres",
      requesterEmail: "luis@example.com",
      requestType: "RECTIFICATION",
      details: "Corregir mi teléfono",
    }));
    expect(await screen.findByText("luis@example.com")).toBeTruthy();
  });
});
