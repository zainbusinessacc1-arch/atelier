declare module "pdf-parse" {
  interface PDFInfo {
    numpages: number;
    numrender: number;
    info: Record<string, unknown>;
    metadata: unknown;
    version: string;
    text: string;
  }
  function pdf(
    dataBuffer: Buffer | Uint8Array,
    options?: { max?: number; version?: string },
  ): Promise<PDFInfo>;
  export default pdf;
}
