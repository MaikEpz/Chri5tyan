import { AuthApiGateway } from "./gateways/AuthApiGateway.js";
import { CatalogAdminApiGateway } from "./gateways/CatalogAdminApiGateway.js";
import { CatalogSubmissionApiGateway } from "./gateways/CatalogSubmissionApiGateway.js";
import { CinemaApiGateway } from "./gateways/CinemaApiGateway.js";
import { PublicCatalogApiGateway } from "./gateways/PublicCatalogApiGateway.js";
import { PrivacyApiGateway } from "./gateways/PrivacyApiGateway.js";

export class ChrisApiGateway {
  constructor({ apiClient }) {
    this.apiClient = apiClient;
    this.auth = new AuthApiGateway({ apiClient });
    this.publicCatalog = new PublicCatalogApiGateway({ apiClient });
    this.submissions = new CatalogSubmissionApiGateway({ apiClient });
    this.admin = new CatalogAdminApiGateway({ apiClient });
    this.cinema = new CinemaApiGateway({ apiClient });
    this.privacy = new PrivacyApiGateway({ apiClient });
  }

  login(credentials) { return this.auth.login(credentials); }
  register(account) { return this.auth.register(account); }
  verifyEmail(email, code) { return this.auth.verifyEmail(email, code); }
  resendVerification(email) { return this.auth.resendVerification(email); }
  forgotPassword(email) { return this.auth.forgotPassword(email); }
  resetPassword(token, newPassword) { return this.auth.resetPassword(token, newPassword); }
  logout() { return this.auth.logout(); }
  me() { return this.auth.me(); }
  getLegalDocuments(signal) { return this.auth.getLegalDocuments(signal); }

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
  getProductionQuoteConfiguration(signal) { return this.publicCatalog.getProductionQuoteConfiguration(signal); }

  listMyCasting(parameters, signal) { return this.submissions.listMyCasting(parameters, signal); }
  listMyLocations(parameters, signal) { return this.submissions.listMyLocations(parameters, signal); }
  createCasting(data, images) { return this.submissions.createCasting(data, images); }
  updateCasting(id, data, images) { return this.submissions.updateCasting(id, data, images); }
  createLocation(data, images) { return this.submissions.createLocation(data, images); }
  updateLocation(id, data, images) { return this.submissions.updateLocation(id, data, images); }
  resolveLocationMapLink(url) { return this.submissions.resolveLocationMapLink(url); }
  createEquipmentOrder(equipmentId, data) { return this.submissions.createEquipmentOrder(equipmentId, data); }

  listEquipmentAdmin(parameters, signal) { return this.admin.listEquipmentAdmin(parameters, signal); }
  listPortfolioAdmin(parameters, signal) { return this.admin.listPortfolioAdmin(parameters, signal); }
  listCastingAdmin(parameters, signal) { return this.admin.listCastingAdmin(parameters, signal); }
  getCastingCatalogsAdmin(signal) { return this.admin.getCastingCatalogsAdmin(signal); }
  getManagedCatalogsAdmin(signal) { return this.admin.getManagedCatalogsAdmin(signal); }
  getQuoteCatalogAdmin(signal) { return this.admin.getQuoteCatalogAdmin(signal); }
  createQuoteCatalogDraft() { return this.admin.createQuoteCatalogDraft(); }
  saveQuoteCatalogDraft(id, data) { return this.admin.saveQuoteCatalogDraft(id, data); }
  publishQuoteCatalogDraft(id, revision) { return this.admin.publishQuoteCatalogDraft(id, revision); }
  discardQuoteCatalogDraft(id, revision) { return this.admin.discardQuoteCatalogDraft(id, revision); }
  createManagedCatalogOption(type, data) { return this.admin.createManagedCatalogOption(type, data); }
  updateManagedCatalogOption(type, id, data) { return this.admin.updateManagedCatalogOption(type, id, data); }
  deleteManagedCatalogOption(type, id) { return this.admin.deleteManagedCatalogOption(type, id); }
  createCastingCatalogOption(type, data) { return this.admin.createCastingCatalogOption(type, data); }
  updateCastingCatalogOption(type, id, data) { return this.admin.updateCastingCatalogOption(type, id, data); }
  deleteCastingCatalogOption(type, id) { return this.admin.deleteCastingCatalogOption(type, id); }
  listLocationsAdmin(parameters, signal) { return this.admin.listLocationsAdmin(parameters, signal); }
  createEquipment(data, images) { return this.admin.createEquipment(data, images); }
  updateEquipment(id, data, images) { return this.admin.updateEquipment(id, data, images); }
  deleteEquipment(id) { return this.admin.deleteEquipment(id); }
  createPortfolioItem(data, mediaFiles) { return this.admin.createPortfolioItem(data, mediaFiles); }
  updatePortfolioItem(id, data, mediaFiles) { return this.admin.updatePortfolioItem(id, data, mediaFiles); }
  deletePortfolioItem(id) { return this.admin.deletePortfolioItem(id); }
  reorderPortfolioItems(data) { return this.admin.reorderPortfolioItems(data); }
  moderateCasting(id, decision) { return this.admin.moderateCasting(id, decision); }
  updateLocationProductionDetails(id, details) { return this.admin.updateLocationProductionDetails(id, details); }
  updateLocationRates(id, rates) { return this.admin.updateLocationRates(id, rates); }
  moderateLocation(id, decision) { return this.admin.moderateLocation(id, decision); }

  createCinemaRequest(data) { return this.cinema.createCinemaRequest(data); }
  listMyPrivacyRequests(parameters, signal) { return this.privacy.listMine(parameters, signal); }
  createPrivacyRequest(data) { return this.privacy.create(data); }
  listPrivacyRequestsAdmin(parameters, signal) { return this.privacy.listAdmin(parameters, signal); }
  createPrivacyRequestManual(data) { return this.privacy.createManual(data); }
  updatePrivacyRequestStatus(id, data) { return this.privacy.updateStatus(id, data); }
  resolveMediaUrl(path) { return this.apiClient.resolveUrl(path); }
}
