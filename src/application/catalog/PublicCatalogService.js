import { getCitiesByProvince, getProvinces } from "../../domain/catalog/locationCatalogs.js";
import { castingFallback, equipmentFallback, isRecoverableCatalogError, locationFallback } from "./catalogFallbackPolicy.js";
import { mapCasting, mapEquipment, mapLocation, mapPage, mapPortfolio } from "./catalogMappers.js";
import { SAMPLE_CASTING, SAMPLE_LOCATIONS } from "./sampleRecords.js";

export class PublicCatalogService {
  constructor({ catalogGateway }) {
    this.gateway = catalogGateway;
  }

  listCasting(parameters, signal) {
    return this.load(() => this.gateway.listCasting(parameters, signal), mapCasting, () => castingFallback(parameters), parameters.page);
  }

  async getCasting(id, signal) {
    const sample = SAMPLE_CASTING.find((record) => record.id === id);
    if (sample) return { ...sample, sampleKey: sample.id, isSample: true };
    return mapCasting(await this.gateway.getCasting(id, signal), this.gateway);
  }

  getCastingCatalogs(signal) {
    return this.gateway.getCastingCatalogs(signal);
  }

  getManagedCatalogs(signal) {
    return this.gateway.getManagedCatalogs(signal);
  }

  listLocations(parameters, signal) {
    return this.load(() => this.gateway.listLocations(parameters, signal), mapLocation, () => locationFallback(parameters), parameters.page);
  }

  async getLocation(id, signal) {
    const sample = SAMPLE_LOCATIONS.find((record) => record.id === id);
    if (sample) return { ...sample, sampleKey: sample.id, isSample: true };
    return mapLocation(await this.gateway.getLocation(id, signal), this.gateway);
  }

  listEquipment(parameters, signal) {
    return this.load(() => this.gateway.listEquipment(parameters, signal), mapEquipment, () => equipmentFallback(parameters), parameters.page);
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

  async load(request, mapper, fallback, page = 0) {
    try {
      const response = await request();
      return { records: response.content.map((record) => mapper(record, this.gateway)), hasMore: !response.last, fallback: false };
    } catch (error) {
      if (!isRecoverableCatalogError(error)) throw error;
      return { records: page === 0 ? fallback() : [], hasMore: false, fallback: true };
    }
  }
}
