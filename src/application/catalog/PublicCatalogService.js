import { getCitiesByProvince, getProvinces } from "../../domain/catalog/locationCatalogs.js";
import { isRecoverableCatalogError } from "./catalogFallbackPolicy.js";
import { mapCasting, mapEquipment, mapLocation, mapPage, mapPortfolio } from "./catalogMappers.js";

export class PublicCatalogService {
  constructor({ catalogGateway }) {
    this.gateway = catalogGateway;
  }

  async listCasting(parameters, signal) {
    return mapPage(await this.gateway.listCasting(parameters, signal), mapCasting, this.gateway);
  }

  async getCasting(id, signal) {
    return mapCasting(await this.gateway.getCasting(id, signal), this.gateway);
  }

  getCastingCatalogs(signal) {
    return this.gateway.getCastingCatalogs(signal);
  }

  getManagedCatalogs(signal) {
    return this.gateway.getManagedCatalogs(signal);
  }

  async listLocations(parameters, signal) {
    return mapPage(await this.gateway.listLocations(parameters, signal), mapLocation, this.gateway);
  }

  async getLocation(id, signal) {
    return mapLocation(await this.gateway.getLocation(id, signal), this.gateway);
  }

  async listEquipment(parameters, signal) {
    return mapPage(await this.gateway.listEquipment(parameters, signal), mapEquipment, this.gateway);
  }

  async listPortfolio(parameters, signal) {
    return mapPage(await this.gateway.listPortfolio(parameters, signal), mapPortfolio, this.gateway);
  }

  async getPortfolioBySlug(slug, signal) {
    return mapPortfolio(await this.gateway.getPortfolioBySlug(slug, signal), this.gateway);
  }

  async getProvinces(signal) {
    try {
      return await this.gateway.getProvinces(signal);
    } catch (error) {
      if (!isRecoverableCatalogError(error)) throw error;
      return getProvinces();
    }
  }

  async getCities(provinceId, signal) {
    if (!provinceId) return [];
    try {
      return await this.gateway.getCities(provinceId, signal);
    } catch (error) {
      if (!isRecoverableCatalogError(error)) throw error;
      return getCitiesByProvince(provinceId);
    }
  }

}
