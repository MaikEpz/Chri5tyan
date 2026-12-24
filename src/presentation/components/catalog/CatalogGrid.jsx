import { useEffect, useRef, useState } from "react";
import { EmptyState } from "../ui/EmptyState.jsx";
import { LoadingSkeletons } from "../ui/LoadingSkeletons.jsx";
import { CatalogCard } from "./CatalogCard.jsx";

// La version publicada sin servidor no tiene fichas que mostrar.
const STATIC_PREVIEW = import.meta.env?.VITE_STATIC_PREVIEW === "true";
const TOUCH_POINTER_QUERY = "(hover: none), (pointer: coarse)";

export function useCenteredBentoCard(enabled, recordKeys) {
  const gridRef = useRef(null);
  const [centeredKey, setCenteredKey] = useState(null);
  const recordSignature = recordKeys.join("|");

  useEffect(() => {
    if (!enabled || !gridRef.current || typeof window.matchMedia !== "function") {
      setCenteredKey(null);
      return undefined;
    }

    const pointerQuery = window.matchMedia(TOUCH_POINTER_QUERY);
    let animationFrame = 0;

    const updateCenteredCard = () => {
      animationFrame = 0;
      if (!pointerQuery.matches || !gridRef.current) {
        setCenteredKey(null);
        return;
      }

      const viewportTop = window.visualViewport?.offsetTop || 0;
      const viewportHeight = window.visualViewport?.height || window.innerHeight;
      const viewportBottom = viewportTop + viewportHeight;
      const viewportCenter = viewportTop + viewportHeight / 2;
      let closestKey = null;
      let closestDistance = Number.POSITIVE_INFINITY;

      gridRef.current.querySelectorAll("[data-bento-card-key]").forEach((card) => {
        const bounds = card.getBoundingClientRect();
        const visibleHeight = Math.max(0, Math.min(bounds.bottom, viewportBottom) - Math.max(bounds.top, viewportTop));
        const comparableHeight = Math.min(bounds.height, viewportHeight);
        if (!comparableHeight || visibleHeight / comparableHeight < 0.4) return;

        const cardCenter = bounds.top + bounds.height / 2;
        const distance = Math.abs(cardCenter - viewportCenter);
        if (distance < closestDistance) {
          closestDistance = distance;
          closestKey = card.dataset.bentoCardKey;
        }
      });

      setCenteredKey((currentKey) => currentKey === closestKey ? currentKey : closestKey);
    };

    const scheduleUpdate = () => {
      if (animationFrame) return;
      animationFrame = window.requestAnimationFrame(updateCenteredCard);
    };

    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, true);
    window.addEventListener("resize", scheduleUpdate);
    window.visualViewport?.addEventListener("resize", scheduleUpdate);
    if (pointerQuery.addEventListener) pointerQuery.addEventListener("change", scheduleUpdate);
    else pointerQuery.addListener?.(scheduleUpdate);

    return () => {
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("scroll", scheduleUpdate, true);
      window.removeEventListener("resize", scheduleUpdate);
      window.visualViewport?.removeEventListener("resize", scheduleUpdate);
      if (pointerQuery.removeEventListener) pointerQuery.removeEventListener("change", scheduleUpdate);
      else pointerQuery.removeListener?.(scheduleUpdate);
    };
  }, [enabled, recordSignature]);

  return { gridRef, centeredKey };
}

export function CatalogGrid({ records, emptyMessage, error = "", loading = false, loadingMore = false, onViewDetails }) {
  const [bentoPattern] = useState(() => Math.floor(Math.random() * 5) + 1);
  const catalogKind = records[0]?.kind;
  const isBento = catalogKind === "casting" || catalogKind === "location" || catalogKind === "equipment";
  const recordKeys = records.map((record) => String(record.id));
  const { gridRef, centeredKey } = useCenteredBentoCard(isBento, recordKeys);
  if (loading) return <LoadingSkeletons label="Cargando catálogo" variant="catalog" />;
  if (error && !records.length) return null;
  if (!records.length) return <EmptyState icon={STATIC_PREVIEW ? "" : "⌕"} message={STATIC_PREVIEW ? "Muy pronto podrás ver esta sección aquí." : emptyMessage} />;
  const bentoLayout = records.length === 1 ? "is-single" : records.length === 2 ? "is-pair" : records.length === 3 ? "is-trio" : `is-pattern-${bentoPattern}`;
  return (
    <div ref={gridRef} className={isBento ? `casting-bento-grid is-${catalogKind} ${bentoLayout}` : "grid grid-cols-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-3"} aria-busy={loadingMore || undefined}>
      {records.map((record) => {
        const recordKey = String(record.id);
        return <CatalogCard key={record.id} record={record} onViewDetails={onViewDetails} scrollActive={isBento && centeredKey === recordKey} cardKey={recordKey} />;
      })}
      {loadingMore && <LoadingSkeletons className="is-inline" count={3} label="Cargando más resultados" variant="catalog" />}
    </div>
  );
}
