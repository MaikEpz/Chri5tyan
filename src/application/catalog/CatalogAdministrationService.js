import { mapEquipmentAdmin, mapModerationRecord, mapPage, mapPortfolio } from "./catalogMappers.js";

export class CatalogAdministrationService {
  constructor({ catalogGateway, prepareImages }) {
    this.gateway = catalogGateway;
    this.prepareImages = prepareImages;
  }
  async listEquipmentAdmin(parameters, signal) { return mapPage(await this.gateway.listEquipmentAdmin(parameters, signal), mapEquipmentAdmin, this.gateway); }
  async listPortfolioAdmin(parameters, signal) { return mapPage(await this.gateway.listPortfolioAdmin(parameters, signal), mapPortfolio, this.gateway); }
  listPortfolioLocations(signal) { return this.listPortfolioRelations("listLocationsAdmin", "location", signal); }
  listPortfolioCastings(signal) { return this.listPortfolioRelations("listCastingAdmin", "casting", signal); }
  getCastingCatalogsAdmin(signal) { return this.gateway.getCastingCatalogsAdmin(signal); }
  getManagedCatalogsAdmin(signal) { return this.gateway.getManagedCatalogsAdmin(signal); }
  createManagedCatalogOption(type, data) { return this.gateway.createManagedCatalogOption(type, data); }
  updateManagedCatalogOption(type, id, data) { return this.gateway.updateManagedCatalogOption(type, id, data); }
  deleteManagedCatalogOption(type, id) { return this.gateway.deleteManagedCatalogOption(type, id); }
  createCastingCatalogOption(type, data) { return this.gateway.createCastingCatalogOption(type, data); }
  updateCastingCatalogOption(type, id, data) { return this.gateway.updateCastingCatalogOption(type, id, data); }
  deleteCastingCatalogOption(type, id) { return this.gateway.deleteCastingCatalogOption(type, id); }
  async createEquipment(data, images) { return this.gateway.createEquipment(data, await this.prepareImages.execute(images)); }
  async updateEquipment(id, data, images) { return this.gateway.updateEquipment(id, data, await this.prepareImages.execute(images)); }
  deleteEquipment(id) { return this.gateway.deleteEquipment(id); }
  async createPortfolioItem(data, mediaFiles) {
    return this.gateway.createPortfolioItem(data, await this.prepareImages.portfolio(mediaFiles));
  }
  async updatePortfolioItem(id, data, mediaFiles) {
    return this.gateway.updatePortfolioItem(id, data, await this.prepareImages.portfolio(mediaFiles));
  }
  deletePortfolioItem(id) { return this.gateway.deletePortfolioItem(id); }
  reorderPortfolioItems(data) { return this.gateway.reorderPortfolioItems(data); }

  async listPortfolioRelations(method, kind, signal) {
    const records = [];
    let page = 0;
    let hasMore = true;
    while (hasMore) {
      const response = await this.gateway[method]({ page, size: 100, sort: "createdAt,asc" }, signal);
      const mapped = mapPage(response, (record, gateway) => mapModerationRecord(record, kind, gateway), this.gateway);
      records.push(...mapped.records);
      hasMore = mapped.hasMore;
      page += 1;
    }
    return records;
  }
}
