import { ImageUploadError, validateImageFile } from "../../domain/media/imageUploadPolicy.js";
import { ImageProcessor } from "./ImageProcessor.js";

export class PrepareUploadImagesUseCase {
  constructor({ imageProcessor = new ImageProcessor() } = {}) {
    this.imageProcessor = imageProcessor;
  }

  async execute(images = [], { maxFiles = 5 } = {}) {
    if (!Array.isArray(images) || images.length > maxFiles) {
      throw new ImageUploadError(`Se permiten máximo ${maxFiles} fotografías nuevas.`);
    }
    const originals = [...images];
    originals.forEach((image) => validateImageFile(image));
    const prepared = [];
    // Bound peak memory and preserve the order used by the multipart API.
    for (const image of originals) {
      const result = await this.imageProcessor.optimize(image);
      validateImageFile(result, { output: true });
      prepared.push(result);
    }
    return prepared;
  }

  async casting(media = {}) {
    const fields = ["headshot", "fullBodyPhoto", "profilePhoto"].filter((field) => media[field] != null);
    const additional = media.additionalPhotos ?? [];
    if (!Array.isArray(additional) || additional.length > 4) {
      throw new ImageUploadError("Se permiten máximo 4 fotografías adicionales.");
    }
    const files = await this.execute([...fields.map((field) => media[field]), ...additional], { maxFiles: 7 });
    return {
      ...media,
      ...Object.fromEntries(fields.map((field, index) => [field, files[index]])),
      additionalPhotos: files.slice(fields.length),
    };
  }

  async portfolio(mediaFiles = []) {
    if (!Array.isArray(mediaFiles) || mediaFiles.length > 20) {
      throw new ImageUploadError("Se permiten máximo 20 archivos por proyecto.");
    }
    const videoTypes = ["video/mp4", "video/webm", "video/quicktime"];
    const videos = mediaFiles.filter((file) => videoTypes.includes(file?.type));
    if (videos.length > 5) throw new ImageUploadError("Se permiten máximo 5 videos por proyecto.");
    const invalid = mediaFiles.find((file) => !file?.type?.startsWith("image/") && !videoTypes.includes(file?.type));
    if (invalid) throw new ImageUploadError("Selecciona imágenes o videos MP4, WebM o MOV.");
    const images = mediaFiles.filter((file) => file.type.startsWith("image/"));
    images.forEach((image) => validateImageFile(image));
    const optimized = new Map();
    for (const image of images) {
      const result = await this.imageProcessor.optimize(image);
      validateImageFile(result, { output: true });
      optimized.set(image, result);
    }
    return mediaFiles.map((file) => optimized.get(file) || file);
  }
}
