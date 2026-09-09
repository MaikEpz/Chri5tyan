import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { useLegalAcceptance } from "../../src/presentation/features/auth/useLegalAcceptance.js";
import { legalDocuments, legalAcceptance } from "./legalFixtures.js";

afterEach(cleanup);

it("liga la casilla al hash y la versión recibidos, sin aceptar automáticamente otro texto", () => {
  const { result, rerender } = renderHook(({ documents }) => useLegalAcceptance(documents), { initialProps: { documents: legalDocuments } });
  act(() => { result.current.setConfirmed(true); });
  expect(result.current.acceptance).toEqual(legalAcceptance);
  rerender({ documents: { ...legalDocuments, contentHash: "b".repeat(64) } });
  expect(result.current.confirmed).toBe(false);
  expect(result.current.acceptance).toBeNull();
  act(() => { result.current.setConfirmed(true); });
  expect(result.current.acceptance.contentHash).toBe("b".repeat(64));
  rerender({ documents: { ...legalDocuments, version: "v2", contentHash: "b".repeat(64) } });
  expect(result.current.acceptance).toBeNull();
});

it("no permite confirmar durante carga y limpia las selecciones al reiniciar", () => {
  const { result, rerender } = renderHook(({ documents }) => useLegalAcceptance(documents), { initialProps: { documents: null } });
  act(() => { result.current.setConfirmed(true); });
  rerender({ documents: legalDocuments });
  expect(result.current.acceptance).toBeNull();
  act(() => { result.current.setConfirmed(true); });
  expect(result.current.acceptance).toEqual(legalAcceptance);
  act(() => result.current.resetAcceptance());
  expect(result.current.acceptance).toBeNull();
});
