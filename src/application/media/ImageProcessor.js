// Port: implementations accept a local image file and return a validated upload file.
export class ImageProcessor {
  async optimize() {
    throw new Error("ImageProcessor.optimize must be implemented by an adapter.");
  }
}
