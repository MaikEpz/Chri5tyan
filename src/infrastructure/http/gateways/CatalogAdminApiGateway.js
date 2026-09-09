import { imageMultipart, portfolioMultipart, queryString } from "../httpPayloads.js";

export class CatalogAdminApiGateway {
  constructor({ apiClient }) { this.apiClient = apiClient; }
  listEquipmentAdmin(parameters, signal) { return this.apiClient.request(`/api/v1/equipment/admin${queryString(parameters)}`, { authenticated: true, signal }); }
  listPortfolioAdmin(parameters, signal) { return this.apiClient.request(`/api/v1/portfolio/admin${queryString(parameters)}`, { authenticated: true, signal }); }
  listCastingAdmin(parameters, signal) { return this.apiClient.request(`/api/v1/casting/admin${queryString(parameters)}`, { authenticated: true, signal }); }
  getCastingCatalogsAdmin(signal) { return this.apiClient.request("/api/v1/casting/catalogs/admin", { authenticated: true, signal }); }
  getManagedCatalogsAdmin(signal) { return this.apiClient.request("/api/v1/catalogs/admin", { authenticated: true, signal }); }
  getQuoteCatalogAdmin(signal) { return this.apiClient.request("/api/v1/production-catalog/admin", { authenticated: true, signal }); }
  createQuoteCatalogDraft() { return this.apiClient.request("/api/v1/production-catalog/admin/drafts", { method: "POST", authenticated: true }); }
  saveQuoteCatalogDraft(id, data) { return this.apiClient.request(`/api/v1/production-catalog/admin/drafts/${id}`, { method: "PUT", body: data, authenticated: true }); }
  publishQuoteCatalogDraft(id, revision) { return this.apiClient.request(`/api/v1/production-catalog/admin/drafts/${id}/publish?revision=${encodeURIComponent(revision)}`, { method: "POST", authenticated: true }); }
  discardQuoteCatalogDraft(id, revision) { return this.apiClient.request(`/api/v1/production-catalog/admin/drafts/${id}?revision=${encodeURIComponent(revision)}`, { method: "DELETE", authenticated: true }); }
  createManagedCatalogOption(type, data) { return this.apiClient.request(`/api/v1/catalogs/${type}`, { method: "POST", body: data, authenticated: true }); }
  updateManagedCatalogOption(type, id, data) { return this.apiClient.request(`/api/v1/catalogs/${type}/${id}`, { method: "PUT", body: data, authenticated: true }); }
  deleteManagedCatalogOption(type, id) { return this.apiClient.request(`/api/v1/catalogs/${type}/${id}`, { method: "DELETE", authenticated: true }); }
  createCastingCatalogOption(type, data) { return this.apiClient.request(`/api/v1/casting/catalogs/${type}`, { method: "POST", body: data, authenticated: true }); }
  updateCastingCatalogOption(type, id, data) { return this.apiClient.request(`/api/v1/casting/catalogs/${type}/${id}`, { method: "PUT", body: data, authenticated: true }); }
  deleteCastingCatalogOption(type, id) { return this.apiClient.request(`/api/v1/casting/catalogs/${type}/${id}`, { method: "DELETE", authenticated: true }); }
  listLocationsAdmin(parameters, signal) { return this.apiClient.request(`/api/v1/locations/admin${queryString(parameters)}`, { authenticated: true, signal }); }
  createEquipment(data, images) { return this.apiClient.request("/api/v1/equipment", { method: "POST", body: imageMultipart(data, images), authenticated: true }); }
  updateEquipment(id, data, images) { return this.apiClient.request(`/api/v1/equipment/${id}`, { method: "PUT", body: imageMultipart(data, images), authenticated: true }); }
  deleteEquipment(id) { return this.apiClient.request(`/api/v1/equipment/${id}`, { method: "DELETE", authenticated: true }); }
  createPortfolioItem(data, mediaFiles) { return this.apiClient.request("/api/v1/portfolio", { method: "POST", body: portfolioMultipart(data, mediaFiles), authenticated: true }); }
  updatePortfolioItem(id, data, mediaFiles) { return this.apiClient.request(`/api/v1/portfolio/${id}`, { method: "PUT", body: portfolioMultipart(data, mediaFiles), authenticated: true }); }
  deletePortfolioItem(id) { return this.apiClient.request(`/api/v1/portfolio/${id}`, { method: "DELETE", authenticated: true }); }
  reorderPortfolioItems(data) { return this.apiClient.request("/api/v1/portfolio/order", { method: "PUT", body: data, authenticated: true }); }
  moderateCasting(id, decision) { return this.apiClient.request(`/api/v1/casting/${id}/status`, { method: "PATCH", body: decision, authenticated: true }); }
  updateLocationProductionDetails(id, details) { return this.apiClient.request(`/api/v1/locations/${id}/production-details`, { method: "PATCH", body: details, authenticated: true }); }
  updateLocationRates(id, rates) { return this.apiClient.request(`/api/v1/locations/${id}/rates`, { method: "PATCH", body: rates, authenticated: true }); }
  moderateLocation(id, decision) { return this.apiClient.request(`/api/v1/locations/${id}/status`, { method: "PATCH", body: decision, authenticated: true }); }
}
