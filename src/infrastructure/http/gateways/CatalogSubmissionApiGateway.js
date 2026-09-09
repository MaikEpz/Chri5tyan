import { castingMultipart, imageMultipart, queryString } from "../httpPayloads.js";

export class CatalogSubmissionApiGateway {
  constructor({ apiClient }) { this.apiClient = apiClient; }
  listMyCasting(parameters, signal) { return this.apiClient.request(`/api/v1/casting/mine${queryString(parameters)}`, { authenticated: true, signal }); }
  listMyLocations(parameters, signal) { return this.apiClient.request(`/api/v1/locations/mine${queryString(parameters)}`, { authenticated: true, signal }); }
  createCasting(data, media) { return this.apiClient.request("/api/v1/casting", { method: "POST", body: castingMultipart(data, media), authenticated: true }); }
  updateCasting(id, data, media) { return this.apiClient.request(`/api/v1/casting/${id}`, { method: "PUT", body: castingMultipart(data, media), authenticated: true }); }
  createLocation(data, images) { return this.apiClient.request("/api/v1/locations", { method: "POST", body: imageMultipart(data, images), authenticated: true }); }
  updateLocation(id, data, images) { return this.apiClient.request(`/api/v1/locations/${id}`, { method: "PUT", body: imageMultipart(data, images), authenticated: true }); }
  resolveLocationMapLink(url) { return this.apiClient.request("/api/v1/locations/map-link/resolve", { method: "POST", body: { url }, authenticated: true }); }
  createEquipmentOrder(equipmentId, data) { return this.apiClient.request(`/api/v1/equipment/${equipmentId}/orders`, { method: "POST", body: data, authenticated: true }); }
}
