import { useCallback, useEffect, useState } from "react";

export function getFullscreenApi(documentRef) {
  const root = documentRef.documentElement;

  return {
    exit: documentRef.exitFullscreen
      ? () => documentRef.exitFullscreen()
      : documentRef.webkitExitFullscreen
        ? () => documentRef.webkitExitFullscreen()
        : null,
    getElement: () => (
      documentRef.fullscreenElement
      ?? documentRef.webkitFullscreenElement
      ?? null
    ),
    request: root.requestFullscreen
      ? (options) => root.requestFullscreen(options)
      : root.webkitRequestFullscreen
        ? () => root.webkitRequestFullscreen()
        : null,
  };
}

export function useFullscreenMode(documentRef = document) {
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isFallbackFullscreen, setIsFallbackFullscreen] = useState(false);
  const [isSupported, setIsSupported] = useState(false);

  useEffect(() => {
    const api = getFullscreenApi(documentRef);
    const handleChange = () => {
      const nativeActive = Boolean(api.getElement());
      setIsNativeFullscreen(nativeActive);
      if (nativeActive) setIsFallbackFullscreen(false);
    };

    setIsSupported(Boolean(api.request && api.exit));
    handleChange();
    documentRef.addEventListener("fullscreenchange", handleChange);
    documentRef.addEventListener("webkitfullscreenchange", handleChange);

    return () => {
      documentRef.removeEventListener("fullscreenchange", handleChange);
      documentRef.removeEventListener("webkitfullscreenchange", handleChange);
    };
  }, [documentRef]);

  useEffect(() => {
    const root = documentRef.documentElement;
    root.classList.toggle("is-visual-fullscreen", isFallbackFullscreen);
    return () => root.classList.remove("is-visual-fullscreen");
  }, [documentRef, isFallbackFullscreen]);

  const toggle = useCallback(async () => {
    const api = getFullscreenApi(documentRef);

    if (isFallbackFullscreen) {
      setIsFallbackFullscreen(false);
      return true;
    }

    if (api.getElement()) {
      try {
        if (!api.exit) {
          throw new Error("Fullscreen exit is unavailable.");
        }
        await api.exit();
        return true;
      } catch (error) {
        console.warn("No se pudo salir del modo de pantalla completa.", error);
        return false;
      }
    }

    try {
        if (!api.request) {
          throw new Error("Fullscreen request is unavailable.");
        }
        await api.request({ navigationUI: "hide" });
      return true;
    } catch (error) {
      console.info("El navegador no permite pantalla completa nativa; se usará el modo inmersivo visual.", error);
      setIsFallbackFullscreen(true);
      return true;
    }
  }, [documentRef, isFallbackFullscreen]);

  return {
    isFallbackFullscreen,
    isFullscreen: isNativeFullscreen || isFallbackFullscreen,
    isNativeFullscreen,
    isSupported,
    toggle,
  };
}
