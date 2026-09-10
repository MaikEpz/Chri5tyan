import { CatalogAdministrationService } from "./CatalogAdministrationService.js";
import { CatalogModerationService } from "./CatalogModerationService.js";
import { CatalogSubmissionService } from "./CatalogSubmissionService.js";
import { PublicCatalogService } from "./PublicCatalogService.js";
import { PrepareUploadImagesUseCase } from "../media/PrepareUploadImagesUseCase.js";

export class CatalogService {
  constructor({ catalogGateway, imageProcessor }) {
    this.catalogGateway = catalogGateway;
    const prepareImages = new PrepareUploadImagesUseCase({ imageProcessor });
    this.publicCatalog = new PublicCatalogService({ catalogGateway });
    this.submissions = new CatalogSubmissionService({ catalogGateway, prepareImages });
    this.administration = new CatalogAdministrationService({ catalogGateway, prepareImages });
    this.moderation = new CatalogModerationService({ catalogGateway });
  }

  listCasting(parameters, signal) { return this.publicCatalog.listCasting(parameters, signal); }
  getCasting(id, signal) { return this.publicCatalog.getCasting(id, signal); }
  getCastingCatalogs(signal) { return this.publicCatalog.getCastingCatalogs(signal); }
  getManagedCatalogs(signal) { return this.publicCatalog.getManagedCatalogs(signal); }
  listLocations(parameters, signal) { return this.publicCatalog.listLocations(parameters, signal); }
  getLocation(id, signal) { return this.publicCatalog.getLocation(id, signal); }
  listEquipment(parameters, signal) { return this.publicCatalog.listEquipment(parameters, signal); }
  listPortfolio(parameters, signal) { return this.publicCatalog.listPortfolio(parameters, signal); }
  getPortfolioBySlug(slug, signal) { return this.publicCatalog.getPortfolioBySlug(slug, signal); }
  getProvinces(signal) { return this.publicCatalog.getProvinces(signal); }
  getCities(provinceId, signal) { return this.publicCatalog.getCities(provinceId, signal); }
  getProductionQuoteConfiguration(signal) { return this.catalogGateway.getProductionQuoteConfiguration(signal); }

  createCasting(data, media) { return this.submissions.createCasting(data, media); }
  updateCasting(id, data, media) { return this.submissions.updateCasting(id, data, media); }
  createLocation(data, images) { return this.submissions.createLocation(data, images); }
  updateLocation(id, data, images) { return this.submissions.updateLocation(id, data, images); }
  resolveLocationMapLink(url) { return this.submissions.resolveLocationMapLink(url); }
  getMyCasting(signal) { return this.submissions.getMyCasting(signal); }
  listMyCastings(parameters, signal) { return this.submissions.listMyCastings(parameters, signal); }
  listMyLocations(parameters, signal) { return this.submissions.listMyLocations(parameters, signal); }
  createEquipmentOrder(equipmentId, data) { return this.submissions.createEquipmentOrder(equipmentId, data); }

  listEquipmentAdmin(parameters, signal) { return this.administration.listEquipmentAdmin(parameters, signal); }
  listPortfolioAdmin(parameters, signal) { return this.administration.listPortfolioAdmin(parameters, signal); }
  listPortfolioLocations(signal) { return this.administration.listPortfolioLocations(signal); }
  listPortfolioCastings(signal) { return this.administration.listPortfolioCastings(signal); }
  getCastingCatalogsAdmin(signal) { return this.administration.getCastingCatalogsAdmin(signal); }
  getManagedCatalogsAdmin(signal) { return this.administration.getManagedCatalogsAdmin(signal); }
  getQuoteCatalogAdmin(signal) { return this.catalogGateway.getQuoteCatalogAdmin(signal); }
  createQuoteCatalogDraft() { return this.catalogGateway.createQuoteCatalogDraft(); }
  saveQuoteCatalogDraft(id, data) { return this.catalogGateway.saveQuoteCatalogDraft(id, data); }
  publishQuoteCatalogDraft(id, revision) { return this.catalogGateway.publishQuoteCatalogDraft(id, revision); }
  discardQuoteCatalogDraft(id, revision) { return this.catalogGateway.discardQuoteCatalogDraft(id, revision); }
  createManagedCatalogOption(type, data) { return this.administration.createManagedCatalogOption(type, data); }
  updateManagedCatalogOption(type, id, data) { return this.administration.updateManagedCatalogOption(type, id, data); }
  deleteManagedCatalogOption(type, id) { return this.administration.deleteManagedCatalogOption(type, id); }
  createCastingCatalogOption(type, data) { return this.administration.createCastingCatalogOption(type, data); }
  updateCastingCatalogOption(type, id, data) { return this.administration.updateCastingCatalogOption(type, id, data); }
  deleteCastingCatalogOption(type, id) { return this.administration.deleteCastingCatalogOption(type, id); }
  createEquipment(data, images) { return this.administration.createEquipment(data, images); }
  updateEquipment(id, data, images) { return this.administration.updateEquipment(id, data, images); }
  deleteEquipment(id) { return this.administration.deleteEquipment(id); }
  createPortfolioItem(data, mediaFiles) { return this.administration.createPortfolioItem(data, mediaFiles); }
  updatePortfolioItem(id, data, mediaFiles) { return this.administration.updatePortfolioItem(id, data, mediaFiles); }
  deletePortfolioItem(id) { return this.administration.deletePortfolioItem(id); }
  reorderPortfolioItems(data) { return this.administration.reorderPortfolioItems(data); }

  listCastingModeration(parameters, signal) { return this.moderation.listCastingModeration(parameters, signal); }
  listLocationsModeration(parameters, signal) { return this.moderation.listLocationsModeration(parameters, signal); }
  moderateCasting(id, decision) { return this.moderation.moderateCasting(id, decision); }
  updateLocationProductionDetails(id, details) { return this.moderation.updateLocationProductionDetails(id, details); }
  updateLocationRates(id, rates) { return this.moderation.updateLocationRates(id, rates); }
  moderateLocation(id, decision) { return this.moderation.moderateLocation(id, decision); }

  listMyPrivacyRequests(parameters, signal) { return this.catalogGateway.listMyPrivacyRequests(parameters, signal); }
  createPrivacyRequest(data) { return this.catalogGateway.createPrivacyRequest(data); }
  listPrivacyRequestsAdmin(parameters, signal) { return this.catalogGateway.listPrivacyRequestsAdmin(parameters, signal); }
  createPrivacyRequestManual(data) { return this.catalogGateway.createPrivacyRequestManual(data); }
  updatePrivacyRequestStatus(id, data) { return this.catalogGateway.updatePrivacyRequestStatus(id, data); }
}
