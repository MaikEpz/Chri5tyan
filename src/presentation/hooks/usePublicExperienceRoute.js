import { useCallback, useEffect, useState } from "react";
import {
  buildPublicExperienceHash,
  HOME_EXPERIENCE_ROUTE,
  parsePublicExperienceRoute,
} from "../../application/navigation/publicExperienceRoute.js";

function readRoute(browserWindow) {
  const parsed = parsePublicExperienceRoute(browserWindow.location.hash);
  return {
    route: parsed || HOME_EXPERIENCE_ROUTE,
    source: "external",
    valid: Boolean(parsed),
  };
}

export function usePublicExperienceRoute(browserWindow = window) {
  const [entry, setEntry] = useState(() => readRoute(browserWindow));

  useEffect(() => {
    const handleRouteChange = () => setEntry(readRoute(browserWindow));
    browserWindow.addEventListener("hashchange", handleRouteChange);
    browserWindow.addEventListener("popstate", handleRouteChange);
    return () => {
      browserWindow.removeEventListener("hashchange", handleRouteChange);
      browserWindow.removeEventListener("popstate", handleRouteChange);
    };
  }, [browserWindow]);

  const navigate = useCallback((route, { replace = false } = {}) => {
    const hash = buildPublicExperienceHash(route);
    const url = `${browserWindow.location.pathname}${browserWindow.location.search}${hash}`;
    browserWindow.history[replace ? "replaceState" : "pushState"](null, "", url);
    setEntry({ route, source: "internal", valid: true });
  }, [browserWindow]);

  return { ...entry, navigate };
}
