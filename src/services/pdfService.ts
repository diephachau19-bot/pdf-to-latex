import * as pdfjsLib from 'pdfjs-dist';
import { PdfPage } from '../types';

if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.mjs',
    import.meta.url
  ).toString();
}

/**
 * Render all pages of a PDF File into an array of PdfPage with high-resolution image dataUrls
 */
export async function loadPdfPagesFromFile(
  file: File,
  onProgress?: (current: number, total: number) => void
): Promise<PdfPage[]> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({
    data: arrayBuffer,
    cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/',
    cMapPacked: true,
  });
  
  const pdf = await loadingTask.promise;
  const totalPages = pdf.numPages;
  const pages: PdfPage[] = [];

  for (let i = 1; i <= totalPages; i++) {
    const page = await pdf.getPage(i);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    // Scale to max width 900px for optimal speed, minimal token consumption, and crystal-clear math OCR
    const optimalScale = Math.min(1.4, Math.max(0.9, 900 / (unscaledViewport.width || 600)));
    const viewport = page.getViewport({ scale: optimalScale });
    
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    
    if (context) {
      canvas.height = viewport.height;
      canvas.width = viewport.width;

      // Fill white background before rendering
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, canvas.width, canvas.height);

      const renderContext = {
        canvasContext: context,
        viewport: viewport,
      };

      await page.render(renderContext as any).promise;

      const dataUrl = canvas.toDataURL('image/jpeg', 0.80);
      pages.push({
        pageNumber: i,
        dataUrl,
        width: viewport.width,
        height: viewport.height,
        selected: true,
      });
    }

    if (onProgress) {
      onProgress(i, totalPages);
    }
  }

  return pages;
}

/**
 * Handle Image files (PNG, JPG, WEBP) directly as single pages
 */
export async function loadImageAsPage(file: File): Promise<PdfPage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1100;
        let w = img.width;
        let h = img.height;

        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);

          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            const optimizedUrl = canvas.toDataURL('image/jpeg', 0.85);
            return resolve({
              pageNumber: 1,
              dataUrl: optimizedUrl,
              width: w,
              height: h,
              selected: true,
            });
          }
        }

        resolve({
          pageNumber: 1,
          dataUrl,
          width: img.width,
          height: img.height,
          selected: true,
        });
      };
      img.onerror = () => reject(new Error('Không thể tải ảnh.'));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error('Lỗi đọc file ảnh.'));
    reader.readAsDataURL(file);
  });
}

/**
 * Crop a specific area from a page dataUrl
 */
export function cropImageArea(
  pageDataUrl: string,
  cropRect: { x: number; y: number; width: number; height: number; containerWidth: number; containerHeight: number }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const scaleX = img.width / cropRect.containerWidth;
      const scaleY = img.height / cropRect.containerHeight;

      const sourceX = cropRect.x * scaleX;
      const sourceY = cropRect.y * scaleY;
      const sourceWidth = cropRect.width * scaleX;
      const sourceHeight = cropRect.height * scaleY;

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(sourceWidth, 10);
      canvas.height = Math.max(sourceHeight, 10);

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        return reject(new Error('Canvas context not available'));
      }

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.drawImage(
        img,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height
      );

      resolve(canvas.toDataURL('image/png', 0.98));
    };
    img.onerror = () => reject(new Error('Lỗi tải hình ảnh để cắt'));
    img.src = pageDataUrl;
  });
}
