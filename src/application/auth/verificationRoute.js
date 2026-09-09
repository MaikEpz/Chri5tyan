export function parseAuthRoute(hash) {
  const value = String(hash || "").replace(/^#/, "");
  const [path, query = ""] = value.split("?", 2);
  const type = {
    "/verify-email": "verify-email",
    "/reset-password": "reset-password",
  }[path];
  if (!type) return null;
  const token = type === "reset-password" ? new URLSearchParams(query).get("token") || "" : "";
  return { type, token };
}

export function consumeAuthRoute(browserWindow = window) {
  const route = parseAuthRoute(browserWindow.location.hash);
  if (!route) return null;
  browserWindow.history.replaceState(
    null,
    "",
    `${browserWindow.location.pathname}${browserWindow.location.search}#/${route.type}`,
  );
  return route;
}

export function parseVerificationRoute(hash) {
  const route = parseAuthRoute(hash);
  return route?.type === "verify-email" ? route : null;
}

export function consumeVerificationRoute(browserWindow = window) {
  const route = parseVerificationRoute(browserWindow.location.hash);
  if (!route) return null;
  browserWindow.history.replaceState(
    null,
    "",
    `${browserWindow.location.pathname}${browserWindow.location.search}#/verify-email`,
  );
  return route;
}
