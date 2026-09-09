export const IMAGE_UPLOAD_POLICY = Object.freeze({
  types: Object.freeze(["image/jpeg", "image/png", "image/webp"]),
  maxInputBytes: 20 * 1024 * 1024,
  maxOutputBytes: 5 * 1024 * 1024,
  maxInputPixels: 32 * 1000 * 1000,
  maxInputSide: 8192,
  maxOutputSide: 2560,
  quality: 0.85,
  minSavingsRatio: 0.05,
});

export const IMAGE_UPLOAD_ACCEPT = IMAGE_UPLOAD_POLICY.types.join(",");
export const IMAGE_UPLOAD_HINT = "JPEG, PNG o WebP · Hasta 20 MB · Se optimizan al enviar (máximo 5 MB)";

export class ImageUploadError extends Error {
  constructor(message, code = "INVALID_IMAGE") {
    super(message);
    this.name = "ImageUploadError";
    this.code = code;
  }
}

// Pure metadata validation, also used by forms; decoding belongs to infrastructure.
export function validateImageFile(file, { output = false } = {}) {
  if (!file || !IMAGE_UPLOAD_POLICY.types.includes(file.type)) {
    throw new ImageUploadError("Cada fotografía debe ser JPEG, PNG o WebP. Convierte los archivos HEIC, GIF o SVG antes de subirlos.");
  }
  if (!Number.isSafeInteger(file.size) || file.size <= 0) {
    throw new ImageUploadError("La fotografía está vacía o no es un archivo válido.");
  }
  const limit = output ? IMAGE_UPLOAD_POLICY.maxOutputBytes : IMAGE_UPLOAD_POLICY.maxInputBytes;
  if (file.size > limit) {
    throw new ImageUploadError(output
      ? "La fotografía supera 5 MB incluso después de optimizarla. Reduce sus dimensiones o expórtala como JPEG si no necesita transparencia."
      : "Cada fotografía original debe pesar máximo 20 MB.", "IMAGE_TOO_LARGE");
  }
}

export function validateImageDimensions({ width, height }) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1) {
    throw new ImageUploadError("No se pudieron leer las dimensiones de la fotografía.");
  }
  if (width > IMAGE_UPLOAD_POLICY.maxInputSide || height > IMAGE_UPLOAD_POLICY.maxInputSide
    || width * height > IMAGE_UPLOAD_POLICY.maxInputPixels) {
    throw new ImageUploadError("La fotografía supera 32 megapíxeles o 8192 píxeles por lado. Exporta una versión más pequeña para subirla.", "IMAGE_DIMENSIONS_TOO_LARGE");
  }
}
