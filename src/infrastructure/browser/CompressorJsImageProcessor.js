import { ImageProcessor } from "../../application/media/ImageProcessor.js";
import { IMAGE_UPLOAD_POLICY, ImageUploadError, validateImageFile } from "../../domain/media/imageUploadPolicy.js";
import { inspectImageHeader } from "./imageFileHeader.js";

function readFileBytes(file) {
  if (typeof file.arrayBuffer === "function") return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new ImageUploadError("No se pudo leer la fotografía. Vuelve a seleccionarla."));
    reader.onabort = reader.onerror;
    reader.readAsArrayBuffer(file);
  });
}

export class CompressorJsImageProcessor extends ImageProcessor {
  constructor({ loadCompressor = () => import("compressorjs").then((module) => module.default), timeoutMs = 45000 } = {}) {
    super();
    this.loadCompressor = loadCompressor;
    this.timeoutMs = timeoutMs;
    this.pending = Promise.resolve();
  }

  optimize(file) {
    // One bitmap at a time, even if two forms request processing concurrently.
    const job = this.pending.then(() => this.process(file));
    this.pending = job.catch(() => undefined);
    return job;
  }

  async process(file) {
    validateImageFile(file);
    if (typeof file.slice !== "function") throw new ImageUploadError("Selecciona una fotografía local válida.");
    await this.inspect(file);
    const result = await this.compress(file);
    // CompressorJS can fall back to PNG for WebP encoding on Safari.
    // Do not degrade an already valid image for a negligible saving or larger output.
    const chosen = result?.size < file.size * (1 - IMAGE_UPLOAD_POLICY.minSavingsRatio)
      || file.size > IMAGE_UPLOAD_POLICY.maxOutputBytes ? result : file;
    validateImageFile(chosen, { output: true });
    if (chosen !== file) await this.inspect(chosen);
    return chosen;
  }

  async inspect(file) {
    return inspectImageHeader(await readFileBytes(file), file.type);
  }

  compress(file) {
    return new Promise((resolve, reject) => {
      let compressor;
      let canvas;
      let settled = false;
      const finish = (error, result, instance = compressor) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (error) {
          try { instance?.abort(); } catch { /* Some browsers have already stopped decoding. */ }
        }
        // The pinned library releases URLs on success, but not on every error path.
        const image = instance?.image;
        if (image) {
          image.onload = null;
          image.onerror = null;
          image.onabort = null;
          if (image.src?.startsWith("blob:")) URL.revokeObjectURL(image.src);
          image.removeAttribute("src");
        }
        if (canvas) { canvas.width = 1; canvas.height = 1; }
        compressor = null;
        canvas = null;
        if (error) reject(error);
        else resolve(result);
      };
      const timer = setTimeout(() => {
        finish(new ImageUploadError("La optimización tardó demasiado. Intenta subir una fotografía más pequeña.", "IMAGE_PROCESSING_TIMEOUT"));
      }, this.timeoutMs);

      Promise.resolve().then(() => this.loadCompressor()).then((Compressor) => {
        if (settled) return;
        compressor = new Compressor(file, {
          quality: IMAGE_UPLOAD_POLICY.quality,
          maxWidth: IMAGE_UPLOAD_POLICY.maxOutputSide,
          maxHeight: IMAGE_UPLOAD_POLICY.maxOutputSide,
          mimeType: file.type,
          checkOrientation: true,
          retainExif: false,
          // Never flatten transparent PNGs into JPEG automatically.
          convertTypes: [],
          convertSize: Infinity,
          // Compare sizes ourselves; the library's strict option has exceptions.
          strict: false,
          beforeDraw(_context, target) { canvas = target; },
          success(result) { finish(null, result, this); },
          error() { finish(new ImageUploadError("No se pudo procesar la fotografía. Comprueba que se puede abrir o expórtala como JPEG o PNG.", "IMAGE_PROCESSING_FAILED"), null, this); },
        });
      }).catch(() => finish(new ImageUploadError("No se pudo iniciar la optimización de imágenes. Vuelve a intentarlo.", "IMAGE_PROCESSING_FAILED")));
    });
  }
}
