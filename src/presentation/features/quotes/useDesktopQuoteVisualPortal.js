import { useEffect, useLayoutEffect, useRef, useState } from "react";

export function useDesktopQuoteVisualPortal(visualRef) {
  const [isDesktop, setIsDesktop] = useState(() => window.innerWidth > 900);
  const [portalTarget, setPortalTarget] = useState(null);
  const placeholderRef = useRef(null);

  useEffect(() => {
    if (typeof window.matchMedia !== "function") {
      const updateDesktopMode = () => setIsDesktop(window.innerWidth > 900);
      window.addEventListener("resize", updateDesktopMode);
      updateDesktopMode();
      return () => window.removeEventListener("resize", updateDesktopMode);
    }

    const mediaQuery = window.matchMedia("(min-width: 901px)");
    const updateDesktopMode = () => setIsDesktop(mediaQuery.matches);
    mediaQuery.addEventListener("change", updateDesktopMode);
    updateDesktopMode();
    return () => mediaQuery.removeEventListener("change", updateDesktopMode);
  }, []);

  useLayoutEffect(() => {
    setPortalTarget(
      isDesktop ? document.querySelector(".monitor-immersive-shell") : null,
    );
  }, [isDesktop]);

  useLayoutEffect(() => {
    if (!portalTarget) return undefined;
    const placeholder = placeholderRef.current;
    const visual = visualRef.current;
    if (!placeholder || !visual) return undefined;

    const updatePlacement = () => {
      const rect = placeholder.getBoundingClientRect();
      visual.style.setProperty("--quote-desktop-left", `${rect.left}px`);
      visual.style.setProperty("--quote-desktop-width", `${rect.width}px`);
    };

    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(updatePlacement);
    resizeObserver?.observe(placeholder);
    window.addEventListener("resize", updatePlacement);
    portalTarget.addEventListener("animationend", updatePlacement);
    portalTarget.addEventListener("transitionend", updatePlacement);
    updatePlacement();

    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updatePlacement);
      portalTarget.removeEventListener("animationend", updatePlacement);
      portalTarget.removeEventListener("transitionend", updatePlacement);
      visual.style.removeProperty("--quote-desktop-left");
      visual.style.removeProperty("--quote-desktop-width");
    };
  }, [portalTarget, visualRef]);

  return { isDesktop, placeholderRef, portalTarget };
}
