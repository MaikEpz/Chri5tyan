import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AdminQuoteCatalogView } from "../../src/presentation/features/admin/AdminQuoteCatalogView.jsx";
import { DEMO_QUOTE_CONFIGURATION } from "../../src/infrastructure/demo/DemoGateway.js";

afterEach(cleanup);

it("mantiene el borrador privado y guarda cambios pendientes antes de publicarlos", async () => {
  const published = structuredClone(DEMO_QUOTE_CONFIGURATION);
  const draft = { ...structuredClone(published), id: "draft-2", version: 2, revision: 0, status: "DRAFT", publishedAt: null };
  const saved = { ...structuredClone(draft), revision: 1, cinema: { ...draft.cinema, title: "Cine a medida" } };
  const service = {
    getQuoteCatalogAdmin: vi.fn().mockResolvedValue({ published, draft: null }),
    createQuoteCatalogDraft: vi.fn().mockResolvedValue(draft),
    saveQuoteCatalogDraft: vi.fn().mockResolvedValue(saved),
    publishQuoteCatalogDraft: vi.fn().mockResolvedValue({ ...saved, status: "PUBLISHED" }),
    discardQuoteCatalogDraft: vi.fn(),
  };
  render(<AdminQuoteCatalogView catalogService={service} />);
  fireEvent.click(await screen.findByRole("button", { name: "Crear borrador" }));
  const title = await screen.findByLabelText("Título");
  fireEvent.change(title, { target: { value: "Cine a medida" } });
  fireEvent.click(screen.getByRole("button", { name: "Publicar versión 2" }));
  await waitFor(() => expect(service.saveQuoteCatalogDraft).toHaveBeenCalledTimes(1));
  expect(service.publishQuoteCatalogDraft).toHaveBeenCalledWith("draft-2", 1);
  expect(service.getQuoteCatalogAdmin).toHaveBeenCalledTimes(1);
});
