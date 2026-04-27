/// <reference types="vite/client" />

declare module 'tesseract.js' {
  interface RecognizeResult {
    data: { text: string };
  }
  interface Worker {
    recognize(image: string | File | Blob): Promise<RecognizeResult>;
    terminate(): Promise<void>;
  }
  interface Tesseract {
    createWorker(lang: string): Promise<Worker>;
  }
  const tesseract: Tesseract;
  export default tesseract;
}

declare module 'pdfjs-dist' {
  interface TextItem {
    str: string;
  }
  interface TextContent {
    items: TextItem[];
  }
  interface PDFPageProxy {
    getTextContent(): Promise<TextContent>;
    getViewport(params: { scale: number }): { width: number; height: number };
    render(params: { canvasContext: CanvasRenderingContext2D; viewport: { width: number; height: number } }): { promise: Promise<void> };
  }
  interface PDFDocumentProxy {
    numPages: number;
    getPage(pageNumber: number): Promise<PDFPageProxy>;
  }
  interface PDFDocumentLoadingTask {
    promise: Promise<PDFDocumentProxy>;
  }
  interface GlobalWorkerOptions {
    workerSrc: string;
  }
  export const GlobalWorkerOptions: GlobalWorkerOptions;
  export function getDocument(data: { data: ArrayBuffer }): PDFDocumentLoadingTask;
}
