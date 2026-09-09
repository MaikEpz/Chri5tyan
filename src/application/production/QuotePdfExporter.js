export class QuotePdfExporter {
  /** Returns { bytes: Uint8Array, filename: string, mimeType: string }, without downloading. */
  async prepare() {
    throw new Error("QuotePdfExporter.prepare must be implemented by an adapter.");
  }

  /** Starts a download synchronously, preserving the browser's user activation. */
  download() {
    throw new Error("QuotePdfExporter.download must be implemented by an adapter.");
  }

  async export() {
    throw new Error("QuotePdfExporter.export must be implemented by an adapter.");
  }
}
