import { queryString } from "../httpPayloads.js";

export class PublicCatalogApiGateway {
  constructor({ apiClient }) { this.apiClient = apiClient; }
  listCasting(parameters, signal) { return this.apiClient.request(`/api/v1/casting${queryString(parameters)}`, { signal }); }
  getCasting(id, signal) { return this.apiClient.request(`/api/v1/casting/${id}`, { signal }); }
  getCastingCatalogs(signal) { return this.apiClient.request("/api/v1/casting/catalogs", { signal }); }
  getManagedCatalogs(signal) { return this.apiClient.request("/api/v1/catalogs", { signal }); }
  listLocations(parameters, signal) { return this.apiClient.request(`/api/v1/locations${queryString(parameters)}`, { signal }); }
  getLocation(id, signal) { return this.apiClient.request(`/api/v1/locations/${id}`, { signal }); }
  listEquipment(parameters, signal) { return this.apiClient.request(`/api/v1/equipment${queryString(parameters)}`, { signal }); }
  listPortfolio(parameters, signal) { return this.apiClient.request(`/api/v1/portfolio${queryString(parameters)}`, { signal }); }
  getPortfolioBySlug(slug, signal) { return this.apiClient.request(`/api/v1/portfolio/by-slug/${encodeURIComponent(slug)}`, { signal }); }
  getProvinces(signal) { return this.apiClient.request("/api/v1/provinces", { signal }); }
  getCities(provinceId, signal) { return this.apiClient.request(`/api/v1/provinces/${provinceId}/cities`, { signal }); }
  getProductionQuoteConfiguration(signal) { return this.apiClient.request("/api/v1/production-catalog/configuration", { signal }); }
}
