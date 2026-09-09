import assert from "node:assert/strict";
import test from "node:test";
import { buildCastingSubmissionCommand, validateCastingData } from "../../src/application/catalog/castingSubmission.js";

test("reúne campos obligatorios, rangos, precisión, tarifas y redes inválidas", () => {
  const errors = validateCastingData({ artisticName: "   ", age: 17, heightCm: 168.5, pantsSize: 32.3, shoeSize: 56,
    availability: "x".repeat(2001), rates: { hourly: { value: 12.345 } }, socialLinks: [{ platform: "Web", url: "https://?" }] });
  for (const field of ["artisticName", "contactEmail", "age", "heightCm", "pantsSize", "shoeSize", "genderId", "cultureId", "artisticProfileIds", "languageIds", "availability", "hourlyRate", "socialLinks[0].url"]) assert.ok(errors[field], field);
});

test("conserva catálogos inactivos solo si el perfil ya los usa", () => {
  const data = { genderId: "old" };
  assert.ok(validateCastingData(data, { genders: [{ id: "old", active: false }] }).genderId);
  assert.equal(validateCastingData(data, {}, { gender: { id: "old" } }).genderId, undefined);
});

test("construye el comando de casting sin exponer el contrato en la vista", () => {
  const retained = { photo: { id: "saved-photo" } };
  const upload = { name: "cover.webp" };
  const command = buildCastingSubmissionCommand({
    fields: {
      artisticName: "  Luna  ", contactEmail: "luna@example.com", age: "24", genderId: "gender",
      heightCm: "168", shirtSizeId: "shirt", pantsSize: "30", shoeSize: "38.5",
      hairColorId: "hair", eyeColorId: "eyes", skinToneId: "skin", cultureId: "culture",
      artisticProfileIds: ["actor"], languageIds: ["es"], experienceLevelId: "advanced",
      aboutMe: "Perfil", availability: "Tardes", hourlyRate: "25.50", hourlyNegotiable: "on",
      dailyRate: "150", publicationAuthorized: "on", sensitiveDataAuthorized: "on", mediaRightsConfirmed: "on",
    },
    socialLinks: [{ platform: " Instagram ", url: " https://example.com/luna " }],
    additionalPhotoSlots: [retained, { file: upload }],
    additionalPhotoUploads: [upload],
    coverPhotoIndex: 1,
    retainReel: true,
    currentReelId: "saved-reel",
    ratesEnabled: { hourly: true, halfDay: false, daily: true },
  });

  assert.equal(command.age, 24);
  assert.equal(command.shoeSize, 38.5);
  assert.deepEqual(command.socialLinks, [{ platform: "Instagram", url: "https://example.com/luna" }]);
  assert.deepEqual(command.retainedAdditionalPhotoIds, ["saved-photo"]);
  assert.equal(command.coverPhotoId, null);
  assert.equal(command.coverPhotoUploadIndex, 0);
  assert.equal(command.retainedReelId, "saved-reel");
  assert.equal(command.publicationAuthorized, true);
  assert.equal(command.sensitiveDataAuthorized, true);
  assert.equal(command.mediaRightsConfirmed, true);
  assert.deepEqual(command.rates, {
    hourly: { value: 25.5, negotiable: true },
    halfDay: null,
    daily: { value: 150, negotiable: false },
  });
});

test("conserva como portada una fotografía existente", () => {
  const command = buildCastingSubmissionCommand({
    fields: {},
    additionalPhotoSlots: [{ photo: { id: "cover-id" } }],
    coverPhotoIndex: 0,
  });

  assert.equal(command.coverPhotoId, "cover-id");
  assert.equal(command.coverPhotoUploadIndex, null);
  assert.equal(command.retainedReelId, null);
});
