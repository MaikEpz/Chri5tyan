import assert from "node:assert/strict";
import test from "node:test";
import { calculateEquipmentRentalEstimate, EQUIPMENT_FULFILLMENT_METHOD } from "../../src/domain/catalog/equipmentRental.js";

const equipment = {
  dailyRate: 85,
  fulfillment: { studioPickupAvailable: true, deliveryAvailable: true, deliveryFee: 12.5 },
};

test("multiplica la tarifa por los días y cobra el envío una sola vez", () => {
  assert.deepEqual(
    calculateEquipmentRentalEstimate(equipment, 3, EQUIPMENT_FULFILLMENT_METHOD.DELIVERY),
    { days: 3, dailyRate: 85, rentalSubtotal: 255, deliveryFee: 12.5, total: 267.5 },
  );
});

test("valida días enteros y modalidades realmente disponibles", () => {
  for (const days of [0, 1.5, 366]) {
    assert.throws(
      () => calculateEquipmentRentalEstimate(equipment, days, EQUIPMENT_FULFILLMENT_METHOD.STUDIO_PICKUP),
      /entre 1 y 365/,
    );
  }
  assert.throws(
    () => calculateEquipmentRentalEstimate(
      { ...equipment, fulfillment: { ...equipment.fulfillment, deliveryAvailable: false } },
      1,
      EQUIPMENT_FULFILLMENT_METHOD.DELIVERY,
    ),
    /no admite envío/,
  );
});
