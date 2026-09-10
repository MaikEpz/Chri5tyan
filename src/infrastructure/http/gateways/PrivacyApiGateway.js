import { queryString } from "../httpPayloads.js";

export class PrivacyApiGateway {
  constructor({ apiClient }) { this.apiClient = apiClient; }

  listMine(parameters, signal) {
    return this.apiClient.request(`/api/v1/privacy-requests${queryString(parameters)}`, {
      authenticated: true,
      signal,
    });
  }

  create(data) {
    return this.apiClient.request("/api/v1/privacy-requests", {
      method: "POST",
      body: data,
      authenticated: true,
    });
  }

  listAdmin(parameters, signal) {
    return this.apiClient.request(`/api/v1/privacy-requests/admin${queryString(parameters)}`, {
      authenticated: true,
      signal,
    });
  }

  createManual(data) {
    return this.apiClient.request("/api/v1/privacy-requests/admin/manual", {
      method: "POST",
      body: data,
      authenticated: true,
    });
  }

  updateStatus(id, data) {
    return this.apiClient.request(`/api/v1/privacy-requests/${id}/status`, {
      method: "PATCH",
      body: data,
      authenticated: true,
    });
  }
}
