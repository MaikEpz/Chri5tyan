import { mapModerationRecord, mapPage } from "./catalogMappers.js";

export class CatalogSubmissionService {
  constructor({ catalogGateway, prepareImages }) {
    this.gateway = catalogGateway;
    this.prepareImages = prepareImages;
  }

  async createCasting(data, media) { return this.gateway.createCasting(data, await this.prepareImages.casting(media)); }
  async updateCasting(id, data, media) { return this.gateway.updateCasting(id, data, await this.prepareImages.casting(media)); }
  async createLocation(data, images) { return this.gateway.createLocation(data, await this.prepareImages.execute(images)); }
  async updateLocation(id, data, images) { return this.gateway.updateLocation(id, data, await this.prepareImages.execute(images)); }
  resolveLocationMapLink(url) { return this.gateway.resolveLocationMapLink(url); }
  createEquipmentOrder(equipmentId, data) { return this.gateway.createEquipmentOrder(equipmentId, data); }
  async listMyLocations(parameters, signal) {
    return mapPage(await this.gateway.listMyLocations(parameters, signal), (record, gateway) => mapModerationRecord(record, "location", gateway), this.gateway);
  }
  async listMyCastings(parameters, signal) {
    return mapPage(await this.gateway.listMyCasting(parameters, signal), (record, gateway) => mapModerationRecord(record, "casting", gateway), this.gateway);
  }

  async getMyCasting(signal) {
    const response = await this.gateway.listMyCasting({ page: 0, size: 1, sort: "createdAt,desc" }, signal);
    return response.content[0] ? mapModerationRecord(response.content[0], "casting", this.gateway) : null;
  }
}
