import { ImageUploadError, validateImageDimensions } from "../../domain/media/imageUploadPolicy.js";

function invalidImage() {
  throw new ImageUploadError("El contenido de la fotografía no es un JPEG, PNG o WebP válido.");
}

function rejectAnimation() {
  throw new ImageUploadError("Las imágenes animadas no se comprimen como fotografías. Exporta una imagen estática.", "ANIMATED_IMAGE");
}

const textAt = (bytes, offset, length) => String.fromCharCode(...bytes.subarray(offset, offset + length));
const isJpegFrame = (marker) => [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf].includes(marker);

function jpegDimensions(bytes, view) {
  let offset = 2;
  while (offset + 4 <= bytes.length) {
    if (bytes[offset++] !== 0xff) invalidImage();
    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset++];
    if (marker === 0xda || marker === 0xd9 || offset + 2 > bytes.length) invalidImage();
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > bytes.length) invalidImage();
    if (isJpegFrame(marker)) {
      if (length < 8) invalidImage();
      return { width: view.getUint16(offset + 5), height: view.getUint16(offset + 3) };
    }
    offset += length;
  }
  return invalidImage();
}

function pngDimensions(bytes, view) {
  if (bytes.length < 33 || view.getUint32(8) !== 13 || textAt(bytes, 12, 4) !== "IHDR") invalidImage();
  const dimensions = { width: view.getUint32(16), height: view.getUint32(20) };
  let offset = 8;
  let hasPixels = false;
  while (offset + 12 <= bytes.length) {
    const length = view.getUint32(offset);
    if (length > bytes.length - offset - 12) invalidImage();
    const type = textAt(bytes, offset + 4, 4);
    if (type === "acTL") rejectAnimation();
    if (type === "IDAT") hasPixels = true;
    if (type === "IEND") return hasPixels && length === 0 ? dimensions : invalidImage();
    offset += length + 12;
  }
  return invalidImage();
}

function webpDimensions(bytes, view) {
  const end = view.getUint32(4, true) + 8;
  if (end !== bytes.length) invalidImage();
  let dimensions;
  let hasPixels = false;
  let offset = 12;
  const uint24 = (position) => bytes[position] + bytes[position + 1] * 256 + bytes[position + 2] * 65536;
  while (offset + 8 <= end) {
    const type = textAt(bytes, offset, 4);
    const length = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (length > end - start) invalidImage();
    if (type === "ANIM" || type === "ANMF") rejectAnimation();
    if (type === "VP8X") {
      if (length !== 10) invalidImage();
      if (bytes[start] & 2) rejectAnimation();
      dimensions = { width: uint24(start + 4) + 1, height: uint24(start + 7) + 1 };
      validateImageDimensions(dimensions);
    }
    if (type === "VP8 ") {
      if (length < 10 || textAt(bytes, start + 3, 3) !== "\x9d\x01\x2a") invalidImage();
      const frame = { width: view.getUint16(start + 6, true) & 0x3fff, height: view.getUint16(start + 8, true) & 0x3fff };
      validateImageDimensions(frame);
      dimensions ??= frame;
      hasPixels = true;
    }
    if (type === "VP8L") {
      if (length < 5 || bytes[start] !== 0x2f) invalidImage();
      const bits = view.getUint32(start + 1, true);
      const frame = { width: (bits & 0x3fff) + 1, height: ((bits >>> 14) & 0x3fff) + 1 };
      validateImageDimensions(frame);
      dimensions ??= frame;
      hasPixels = true;
    }
    offset = start + length + (length % 2);
  }
  return hasPixels && dimensions && offset === end ? dimensions : invalidImage();
}

// Parse dimensions before asking the browser to allocate a decoded bitmap.
// This is a bounded preflight, not a replacement for server-side file validation.
export function inspectImageHeader(buffer, declaredType) {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let type;
  let dimensions;
  if (bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    type = "image/jpeg";
    dimensions = jpegDimensions(bytes, view);
  } else if (bytes.length >= 8 && textAt(bytes, 0, 8) === "\x89PNG\r\n\x1a\n") {
    type = "image/png";
    dimensions = pngDimensions(bytes, view);
  } else if (bytes.length >= 20 && textAt(bytes, 0, 4) === "RIFF" && textAt(bytes, 8, 4) === "WEBP") {
    type = "image/webp";
    dimensions = webpDimensions(bytes, view);
  } else invalidImage();
  if (type !== declaredType) throw new ImageUploadError("El formato real de la fotografía no coincide con su tipo de archivo.");
  validateImageDimensions(dimensions);
  return { type, ...dimensions };
}
