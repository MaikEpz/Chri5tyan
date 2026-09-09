export const EQUIPMENT_FULFILLMENT_METHOD = Object.freeze({
  STUDIO_PICKUP: "STUDIO_PICKUP",
  DELIVERY: "DELIVERY",
});

export function calculateEquipmentRentalEstimate(record, requestedDays, fulfillmentMethod) {
  const days = Number(requestedDays);
  if (!Number.isInteger(days) || days < 1 || days > 365) {
    throw new RangeError("Los días de alquiler deben estar entre 1 y 365.");
  }
  const dailyRate = Number(record?.dailyRate);
  if (!Number.isFinite(dailyRate) || dailyRate < 0) {
    throw new TypeError("La tarifa diaria del equipo no es válida.");
  }
  const fulfillment = record?.fulfillment || {};
  if (fulfillmentMethod === EQUIPMENT_FULFILLMENT_METHOD.STUDIO_PICKUP && !fulfillment.studioPickupAvailable) {
    throw new RangeError("Este equipo no admite retiro en estudio.");
  }
  if (fulfillmentMethod === EQUIPMENT_FULFILLMENT_METHOD.DELIVERY && !fulfillment.deliveryAvailable) {
    throw new RangeError("Este equipo no admite envío.");
  }
  if (!Object.values(EQUIPMENT_FULFILLMENT_METHOD).includes(fulfillmentMethod)) {
    throw new TypeError("La modalidad de entrega no es válida.");
  }
  const rentalSubtotal = dailyRate * days;
  const deliveryFee = fulfillmentMethod === EQUIPMENT_FULFILLMENT_METHOD.DELIVERY
    ? Number(fulfillment.deliveryFee)
    : 0;
  if (!Number.isFinite(deliveryFee) || deliveryFee < 0) {
    throw new TypeError("El recargo de envío no es válido.");
  }
  return { days, dailyRate, rentalSubtotal, deliveryFee, total: rentalSubtotal + deliveryFee };
}
