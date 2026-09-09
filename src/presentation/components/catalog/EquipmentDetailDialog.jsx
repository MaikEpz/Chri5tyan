import { useEffect, useMemo, useRef, useState } from "react";
import { Dialog } from "../ui/Dialog.jsx";
import { Button } from "../ui/Button.jsx";
import { ImageCarousel } from "./ImageCarousel.jsx";
import { getCatalogImage } from "./catalogImages.js";
import { calculateEquipmentRentalEstimate, EQUIPMENT_FULFILLMENT_METHOD } from "../../../domain/catalog/equipmentRental.js";
import { requestErrorMessage } from "../forms/requestErrorMessage.js";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const localDateValue = () => {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
};

export function EquipmentDetailDialog({ record, onClose, onOrder }) {
  const dialog = useRef(null);
  const titleId = `equipment-detail-${record.id || "item"}`;
  const images = useMemo(() => record.images?.length ? record.images : [record.imageUrl || getCatalogImage(record.imageId)].filter(Boolean), [record]);
  const specifications = record.summary || record.specifications || record.details?.join(" · ");
  const fulfillment = record.fulfillment || { studioPickupAvailable: true, deliveryAvailable: false, deliveryFee: null };
  const defaultMethod = fulfillment.studioPickupAvailable
    ? EQUIPMENT_FULFILLMENT_METHOD.STUDIO_PICKUP
    : EQUIPMENT_FULFILLMENT_METHOD.DELIVERY;
  const [today] = useState(localDateValue);
  const [fulfillmentMethod, setFulfillmentMethod] = useState(defaultMethod);
  const [rentalDays, setRentalDays] = useState("1");
  const [startDate, setStartDate] = useState(today);
  const [orderState, setOrderState] = useState({ busy: false, error: "", success: "" });
  const parsedDays = Number(rentalDays);
  const validDays = Number.isInteger(parsedDays) && parsedDays >= 1 && parsedDays <= 365;
  const validStartDate = /^\d{4}-\d{2}-\d{2}$/.test(startDate) && startDate >= today;
  const hasValidDailyRate = Number.isFinite(Number(record.dailyRate)) && Number(record.dailyRate) >= 0;
  const estimate = validDays && hasValidDailyRate
    ? calculateEquipmentRentalEstimate({ ...record, fulfillment }, parsedDays, fulfillmentMethod)
    : null;
  const deliveryFee = Number(fulfillment.deliveryFee || 0);

  useEffect(() => {
    setFulfillmentMethod(defaultMethod);
    setRentalDays("1");
    setStartDate(today);
    setOrderState({ busy: false, error: "", success: "" });
  }, [record.id, defaultMethod, today]);

  const submitOrder = async () => {
    if (!estimate || !validStartDate) return;
    setOrderState({ busy: true, error: "", success: "" });
    try {
      const order = await onOrder({ startDate, days: estimate.days, fulfillmentMethod });
      setOrderState({ busy: false, error: "", success: `Pedido registrado${order?.id ? ` · ${order.id}` : ""}.` });
    } catch (error) {
      setOrderState({ busy: false, error: requestErrorMessage(error, "No se pudo registrar el pedido.", {
        startDate: "Fecha de inicio", days: "Días de alquiler", fulfillmentMethod: "Modalidad de entrega",
      }), success: "" });
    }
  };

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.();
    };
  }, []);

  const handleKeyDown = (event) => {
    if (event.key === "Escape") onClose();
    if (event.key !== "Tab") return;
    const controls = [...dialog.current.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')];
    if (!controls.length) return;
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  };

  return <Dialog ref={dialog} tabIndex={-1} onKeyDown={handleKeyDown} labelledBy={titleId} className="max-w-5xl overflow-x-hidden p-0">
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-white/8 bg-chris-panel/95 px-4 py-3 backdrop-blur-xl sm:px-6">
      <span className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">Ficha de equipo</span>
      <Button size="icon" variant="ghost" aria-label="Cerrar detalles" onClick={onClose}>×</Button>
    </header>
    <div className="grid gap-7 p-4 sm:p-6 lg:grid-cols-[minmax(19rem,1fr)_minmax(0,0.85fr)] lg:gap-9">
      <div className="grid content-start">
        {images.length ? <ImageCarousel className="!m-0 !aspect-[4/3] !w-full rounded-2xl" images={images} alt={`Galería de ${record.name}`} /> : <div className="grid aspect-[4/3] place-items-center rounded-2xl bg-white/5 text-4xl font-semibold text-white/30">{record.initials}</div>}
      </div>
      <div className="grid content-start gap-6">
        <section className="grid gap-3">
          <div className="flex flex-wrap gap-2"><span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/60">{record.specialty || "Equipo audiovisual"}</span>{record.code && <span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/60">Código {record.code}</span>}{record.isSample && <span className="rounded-full bg-white/7 px-3 py-1.5 text-xs text-white/45">Ejemplo</span>}</div>
          <h2 id={titleId} className="m-0 text-3xl leading-tight font-semibold sm:text-4xl">{record.name}</h2>
          {specifications && <p className="m-0 whitespace-pre-line text-sm leading-7 text-white/58">{specifications}</p>}
        </section>
        <dl className="m-0 grid gap-2 sm:grid-cols-2">
          <div className="grid gap-1 rounded-xl bg-white/[0.045] p-3"><dt className="text-[0.65rem] tracking-wide text-white/35 uppercase">Disponibilidad</dt><dd className="m-0 text-sm text-white/85">{record.availability || "Por confirmar"}</dd></div>
          <div className="grid gap-1 rounded-xl bg-white/[0.045] p-3"><dt className="text-[0.65rem] tracking-wide text-white/35 uppercase">Tarifa diaria</dt><dd className="m-0 text-sm font-semibold text-white">{Number.isFinite(record.dailyRate) ? usd.format(record.dailyRate) : record.budget || "Por confirmar"}</dd></div>
        </dl>
        <fieldset className="grid gap-3 rounded-2xl border border-white/10 bg-white/[0.025] p-4">
          <legend className="px-2 text-sm font-semibold text-white/80">¿Cómo quieres recibirlo?</legend>
          <label className="grid gap-1.5 text-sm text-white/70">Días de alquiler<input className="min-h-11 rounded-xl border border-white/10 bg-black/20 px-3 text-white outline-none focus:border-white/30" type="number" min="1" max="365" step="1" required value={rentalDays} onChange={(event) => setRentalDays(event.target.value)} /></label>
          <label className="grid gap-1.5 text-sm text-white/70">Fecha de inicio<input className="min-h-11 rounded-xl border border-white/10 bg-black/20 px-3 text-white outline-none focus:border-white/30" type="date" min={today} required value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label>
          {!validStartDate && <p className="m-0 text-xs text-red-300" role="alert">Selecciona una fecha de hoy en adelante.</p>}
          {!validDays && <p className="m-0 text-xs text-red-300" role="alert">Ingresa entre 1 y 365 días completos.</p>}
          {fulfillment.studioPickupAvailable && <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-white/[0.045] p-3 text-sm text-white/75"><input type="radio" name={`equipment-fulfillment-${record.id}`} value={EQUIPMENT_FULFILLMENT_METHOD.STUDIO_PICKUP} checked={fulfillmentMethod === EQUIPMENT_FULFILLMENT_METHOD.STUDIO_PICKUP} onChange={() => setFulfillmentMethod(EQUIPMENT_FULFILLMENT_METHOD.STUDIO_PICKUP)} />Retirar en el estudio <span className="ml-auto text-xs text-white/45">Sin recargo</span></label>}
          {fulfillment.deliveryAvailable && <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-white/[0.045] p-3 text-sm text-white/75"><input type="radio" name={`equipment-fulfillment-${record.id}`} value={EQUIPMENT_FULFILLMENT_METHOD.DELIVERY} checked={fulfillmentMethod === EQUIPMENT_FULFILLMENT_METHOD.DELIVERY} onChange={() => setFulfillmentMethod(EQUIPMENT_FULFILLMENT_METHOD.DELIVERY)} />Solicitar envío <span className="ml-auto text-xs text-white/55">+{usd.format(deliveryFee)} por alquiler</span></label>}
          {estimate && <div className="grid gap-1 border-t border-white/8 pt-3 text-sm text-white/60"><p className="m-0 flex items-center justify-between gap-3"><span>{usd.format(estimate.dailyRate)} × {estimate.days} {estimate.days === 1 ? "día" : "días"}</span><span>{usd.format(estimate.rentalSubtotal)}</span></p>{estimate.deliveryFee > 0 && <p className="m-0 flex items-center justify-between gap-3"><span>Envío</span><span>{usd.format(estimate.deliveryFee)}</span></p>}<p className="m-0 mt-1 flex items-center justify-between gap-3 border-t border-white/8 pt-2"><span>Total estimado</span><strong className="text-base text-white">{usd.format(estimate.total)}</strong></p></div>}
          {orderState.error && <p className="m-0 text-sm text-red-300" role="alert">{orderState.error}</p>}
          {orderState.success && <p className="m-0 rounded-xl bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status">{orderState.success}</p>}
          {onOrder && <Button type="button" disabled={orderState.busy || !estimate || !validStartDate || Boolean(orderState.success)} onClick={submitOrder}>{orderState.busy ? "Registrando pedido…" : orderState.success ? "Pedido registrado" : "Solicitar alquiler"}</Button>}
        </fieldset>
        {record.details?.length > 0 && <section className="grid gap-3"><h3 className="m-0 text-sm font-semibold text-white/75">Características principales</h3><ul className="m-0 flex list-none flex-wrap gap-2 p-0">{record.details.map((detail) => <li key={detail} className="rounded-full bg-white/[0.065] px-3 py-1.5 text-xs text-white/70">{detail}</li>)}</ul></section>}
      </div>
    </div>
  </Dialog>;
}
