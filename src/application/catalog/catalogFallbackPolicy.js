export function isRecoverableCatalogError(error) {
  return error?.code === "NETWORK_ERROR" || error?.status >= 500;
}
