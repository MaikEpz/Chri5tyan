import { locationQuoteRateLabel } from "../../domain/catalog/locationRates.js";
import { QuotePdfExporter } from "../../application/production/QuotePdfExporter.js";

const USD_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

const DATE_FORMATTER = new Intl.DateTimeFormat("es-EC", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

const PAGE = Object.freeze({
  width: 210,
  height: 297,
  margin: 16,
});

const COLORS = Object.freeze({
  ink: [13, 13, 13],
  paper: [250, 249, 246],
  muted: [70, 70, 66],
  line: [210, 209, 204],
  panel: [240, 239, 234],
  white: [255, 255, 255],
  headerMuted: [215, 215, 210],
});

function formatUsd(value) {
  return USD_FORMATTER.format(value);
}

function yesNo(value) {
  return value ? "Sí" : "No";
}

function slugify(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

async function drawLogo(doc, logoSvg) {
  if (!logoSvg || typeof DOMParser === "undefined") return;

  const pageNumber = doc.internal.getCurrentPageInfo().pageNumber;
  const svg2PdfModule = await import("svg2pdf.js");
  const svg2pdf = svg2PdfModule.svg2pdf
    ?? svg2PdfModule.default?.svg2pdf
    ?? svg2PdfModule["module.exports"]?.svg2pdf;
  const logoDocument = new DOMParser().parseFromString(logoSvg, "image/svg+xml");
  const logoElement = logoDocument.documentElement;

  if (typeof svg2pdf !== "function" || logoElement.nodeName.toLowerCase() !== "svg") return;

  doc.setPage(pageNumber);
  await svg2pdf(logoElement, doc, {
    x: PAGE.margin,
    y: 12,
    width: 60,
    height: 30,
  });
  doc.setPage(pageNumber);
}

async function drawHeader(doc, production, generatedAt, logoSvg) {
  doc.setFillColor(...COLORS.ink);
  doc.rect(0, 0, PAGE.width, 52, "F");

  await drawLogo(doc, logoSvg);

  doc.setTextColor(...COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setCharSpace(1.2);
  doc.text("COTIZACIÓN DE PRODUCCIÓN", PAGE.margin, 42);
  doc.setCharSpace(0);

  doc.setFontSize(10);
  doc.setFont("helvetica", "bold");
  doc.text(`${production.name} · ${production.format}`, PAGE.width - PAGE.margin, 20, {
    align: "right",
  });
  doc.setTextColor(...COLORS.headerMuted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(DATE_FORMATTER.format(generatedAt), PAGE.width - PAGE.margin, 31, {
    align: "right",
  });
}

function drawTotal(doc, total) {
  doc.setFillColor(...COLORS.panel);
  doc.roundedRect(PAGE.margin, 59, PAGE.width - (PAGE.margin * 2), 29, 4, 4, "F");

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("TOTAL ESTIMADO", PAGE.margin + 8, 71);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.text("USD", PAGE.margin + 8, 79);

  doc.setTextColor(...COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.text(formatUsd(total), PAGE.width - PAGE.margin - 8, 77, { align: "right" });
}

function drawSectionTitle(doc, title, y) {
  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setCharSpace(0.8);
  doc.text(title.toUpperCase(), PAGE.margin, y);
  doc.setCharSpace(0);
}

function drawDetail(doc, label, value, x, y, width) {
  doc.setDrawColor(...COLORS.line);
  doc.line(x, y + 8, x + width, y + 8);

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(label, x, y + 3);

  doc.setTextColor(...COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(String(value), x + width, y + 3, { align: "right", maxWidth: width * 0.58 });
}

function drawConfiguration(doc, quote, production) {
  drawSectionTitle(doc, "Configuración", 99);

  const columnGap = 12;
  const columnWidth = (PAGE.width - (PAGE.margin * 2) - columnGap) / 2;
  const rightX = PAGE.margin + columnWidth + columnGap;
  const leftDetails = [
    ["Tipo", production.name],
    ["Formato", production.format],
    ["Cámaras", quote.cameras],
    ["Luces", quote.lights],
    ["Producción", `${quote.hours} h`],
  ];
  const rightDetails = [
    ["Entregas", `${quote.videos} video${quote.videos === 1 ? "" : "s"}`],
    ["Fotografías", quote.photos],
    ["Casting", quote.castingSelections.length || "Sin casting"],
    ["Maquillaje", yesNo(quote.makeup)],
    ["Sonido profesional", yesNo(quote.professionalSound)],
  ];

  leftDetails.forEach(([label, value], index) => {
    drawDetail(doc, label, value, PAGE.margin, 105 + (index * 10.5), columnWidth);
  });
  rightDetails.forEach(([label, value], index) => {
    drawDetail(doc, label, value, rightX, 105 + (index * 10.5), columnWidth);
  });

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Extras", PAGE.margin, 164);
  doc.setTextColor(...COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.text(
    quote.extras.length > 0 ? quote.extras.join(" · ") : "Sin extras",
    PAGE.width - PAGE.margin,
    164,
    { align: "right", maxWidth: 145 },
  );
}

function drawBreakdownHeader(doc, y) {
  doc.setFillColor(...COLORS.panel);
  doc.rect(PAGE.margin, y, PAGE.width - (PAGE.margin * 2), 9.5, "F");
  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.text("CONCEPTO", PAGE.margin + 5, y + 6.5);
  doc.text("CANT.", 152, y + 6.5, { align: "right" });
  doc.text("IMPORTE", PAGE.width - PAGE.margin - 5, y + 6.5, { align: "right" });
}

function drawBreakdown(doc, pricing) {
  drawSectionTitle(doc, "Desglose", 177);
  drawBreakdownHeader(doc, 182);

  const lines = [
    {
      label: "Paquete base",
      quantity: 1,
      total: pricing.basePrice,
    },
    ...pricing.additions,
  ];
  let y = 198;
  const rowHeight = Math.min(5.5, 48 / Math.max(1, lines.length));

  lines.forEach((item) => {
    doc.setTextColor(...COLORS.ink);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(rowHeight < 4.5 ? 8 : 9);
    doc.text(item.label, PAGE.margin + 5, y, { maxWidth: 112 });
    doc.text(String(item.quantity), 152, y, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.text(formatUsd(item.total), PAGE.width - PAGE.margin - 5, y, {
      align: "right",
    });

    doc.setDrawColor(...COLORS.line);
    doc.line(PAGE.margin, y + 3, PAGE.width - PAGE.margin, y + 3);
    y += rowHeight;
  });

  const totalY = Math.min(265, Math.max(247, y + 2));
  doc.setFillColor(...COLORS.ink);
  doc.roundedRect(PAGE.margin, totalY, PAGE.width - (PAGE.margin * 2), 15, 3, 3, "F");
  doc.setTextColor(...COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("TOTAL ESTIMADO", PAGE.margin + 6, totalY + 9.5);
  doc.setFontSize(13.5);
  doc.text(formatUsd(pricing.total), PAGE.width - PAGE.margin - 6, totalY + 10, {
    align: "right",
  });
}

function drawSelectionCard(doc, { title, subtitle, availability, rateLabel, calculation, total }, y) {
  const width = PAGE.width - (PAGE.margin * 2);
  doc.setFillColor(...COLORS.panel);
  doc.roundedRect(PAGE.margin, y, width, 29, 3, 3, "F");

  doc.setTextColor(...COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(title, PAGE.margin + 6, y + 7.5, { maxWidth: 105 });

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(subtitle || "Selección de cotización", PAGE.margin + 6, y + 13.5, { maxWidth: 105 });
  if (availability) {
    doc.text(`Disponibilidad: ${availability}`, PAGE.margin + 6, y + 19.5, { maxWidth: 118 });
  }

  doc.setTextColor(...COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text(rateLabel, PAGE.width - PAGE.margin - 6, y + 8.5, { align: "right" });
  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(calculation, PAGE.width - PAGE.margin - 6, y + 15, { align: "right" });
  doc.setTextColor(...COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.text(formatUsd(total), PAGE.width - PAGE.margin - 6, y + 22.5, { align: "right" });
}

async function drawSelectionsPage(doc, pricing, production, generatedAt, logoSvg) {
  const resources = pricing.selectedResources;
  if (!resources.casting.length && !resources.location) return;

  doc.addPage();
  doc.setFillColor(...COLORS.paper);
  doc.rect(0, 0, PAGE.width, PAGE.height, "F");
  await drawHeader(doc, production, generatedAt, logoSvg);
  drawSectionTitle(doc, "Casting y locación", 65);
  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text("Selecciones temporales incluidas únicamente en esta cotización.", PAGE.margin, 72);

  let y = 80;
  resources.casting.forEach((selection) => {
    const hourly = selection.rateUnit === "HOURLY";
    const rateLabel = selection.rateUnit === "HALF_DAY" ? "Media jornada" : hourly ? "Por hora" : "Jornada completa";
    const calculationUnit = selection.rateUnit === "HALF_DAY" ? "media jornada" : "jornada";
    drawSelectionCard(doc, {
      title: selection.name,
      subtitle: selection.specialty || "Perfil de casting",
      availability: selection.availability,
      rateLabel: `${rateLabel} · ${formatUsd(selection.unitPrice)}${selection.negotiable ? " · negociable" : ""}`,
      calculation: hourly
        ? `${selection.quantity} h × ${formatUsd(selection.unitPrice)}`
        : `${selection.quantity} ${calculationUnit} × ${formatUsd(selection.unitPrice)}`,
      total: selection.total,
    }, y);
    y += 33;
  });

  if (resources.location) {
    const location = resources.location;
    drawSelectionCard(doc, {
      title: location.name,
      subtitle: [location.cityName, location.provinceName].filter(Boolean).join(", ") || "Locación",
      availability: location.availability,
      rateLabel: `Referencial por ${locationQuoteRateLabel(location.rateUnit)} · ${formatUsd(location.unitPrice)}${location.negotiable ? " · negociable" : ""}`,
      calculation: `${location.quantity} ${location.rateUnit === "HOURLY" ? "h" : "uso"} × ${formatUsd(location.unitPrice)}`,
      total: location.total,
    }, y);
    y += 33;
  }

  const totalY = Math.min(265, Math.max(y + 5, 240));
  doc.setFillColor(...COLORS.ink);
  doc.roundedRect(PAGE.margin, totalY, PAGE.width - (PAGE.margin * 2), 16, 3, 3, "F");
  doc.setTextColor(...COLORS.white);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.text("SUBTOTAL CASTING Y LOCACIÓN", PAGE.margin + 6, totalY + 10);
  doc.setFontSize(13);
  doc.text(formatUsd(resources.total), PAGE.width - PAGE.margin - 6, totalY + 10.5, { align: "right" });

  doc.setTextColor(...COLORS.muted);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text("Las tarifas marcadas como negociables utilizan el valor publicado únicamente como estimación.", PAGE.width / 2, 280, { align: "center" });
}

function drawFooter(doc) {
  const totalPages = doc.getNumberOfPages();
  const disclaimerText = "* AVISO: Los precios presentados son únicamente una estimación aproximada y referencial, por lo que no constituyen obligatoriamente el precio final de la producción. El valor definitivo se confirmará tras evaluar los requerimientos específicos y la disponibilidad del proyecto.";

  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setTextColor(...COLORS.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(
      disclaimerText,
      PAGE.width / 2,
      287,
      { align: "center", maxWidth: PAGE.width - (PAGE.margin * 2) },
    );
  }
}

function drawPageNumbers(doc) {
  const totalPages = doc.getNumberOfPages();
  if (totalPages < 2) return;
  for (let page = 1; page <= totalPages; page += 1) {
    doc.setPage(page);
    doc.setTextColor(...COLORS.muted);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.text(`Página ${page} de ${totalPages}`, PAGE.width - PAGE.margin, 278, { align: "right" });
  }
}

export async function createProductionQuotePdf({
  quote,
  production,
  pricing,
  generatedAt = new Date(),
  logoSvg = null,
}) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  doc.setFillColor(...COLORS.paper);
  doc.rect(0, 0, PAGE.width, PAGE.height, "F");
  await drawHeader(doc, production, generatedAt, logoSvg);
  drawTotal(doc, pricing.total);
  drawConfiguration(doc, quote, production);
  drawBreakdown(doc, pricing);
  await drawSelectionsPage(doc, pricing, production, generatedAt, logoSvg);
  drawFooter(doc);
  drawPageNumbers(doc);

  return doc;
}

export class JsPdfQuoteExporter extends QuotePdfExporter {
  constructor({ logoSvg = null } = {}) {
    super();
    this.logoSvg = logoSvg;
  }

  async prepare(data) {
    const generatedAt = data.generatedAt ?? new Date();
    const doc = await createProductionQuotePdf({
      ...data,
      generatedAt,
      logoSvg: this.logoSvg,
    });
    const date = generatedAt.toISOString().slice(0, 10);
    const filename = `cotizacion-Chri5tyan-${slugify(data.production.name)}-${date}.pdf`;
    return {
      bytes: new Uint8Array(doc.output("arraybuffer")),
      filename,
      mimeType: "application/pdf",
    };
  }

  download({ bytes, filename, mimeType }) {
    const url = URL.createObjectURL(new Blob([bytes], { type: mimeType }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.hidden = true;
    try {
      document.body.append(link);
      link.click();
    } finally {
      link.remove();
      // Give the browser time to consume the file before releasing its URL.
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    }
  }

  async export(data) {
    this.download(await this.prepare(data));
  }
}
