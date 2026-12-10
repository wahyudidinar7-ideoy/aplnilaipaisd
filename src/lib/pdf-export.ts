import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export type PdfPaperSize = 'f4' | 'a4';
export type PdfOrientation = 'portrait' | 'landscape';

const PAPER_DIMENSIONS_MM: Record<PdfPaperSize, [number, number]> = {
  f4: [215, 330],
  a4: [210, 297],
};

export async function exportElementsToPdf(
  elements: HTMLElement[],
  filename: string,
  paperSize: PdfPaperSize = 'f4',
  orientation: PdfOrientation = 'portrait',
  marginMm: { x: number; y: number } = { x: 8, y: 8 }
): Promise<void> {
  if (elements.length === 0) {
    throw new Error('Tidak ada dokumen yang siap diekspor ke PDF.');
  }

  const format = PAPER_DIMENSIONS_MM[paperSize];
  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format,
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  const marginXMm = marginMm.x;
  const marginYMm = marginMm.y;
  const usableWidthMm = pageWidthMm - marginXMm * 2;
  const usableHeightMm = pageHeightMm - marginYMm * 2;

  let isFirstPage = true;

  for (const el of elements) {
    const captureWidth = Math.max(el.scrollWidth, el.offsetWidth, orientation === 'landscape' ? 1160 : 800);
    const captureHeight = Math.max(el.scrollHeight, el.offsetHeight);

    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      width: captureWidth,
      height: captureHeight,
      windowWidth: captureWidth,
      windowHeight: captureHeight,
      scrollX: 0,
      scrollY: 0,
      onclone: (_clonedDoc, clonedEl) => {
        const offscreen = clonedEl.closest<HTMLElement>('[data-pdf-offscreen="true"]');
        if (offscreen) {
          offscreen.style.position = 'fixed';
          offscreen.style.left = '0px';
          offscreen.style.top = '0px';
          offscreen.style.zIndex = '99999';
          Array.from(offscreen.children).forEach((child) => {
            if (child !== clonedEl && !child.contains(clonedEl)) {
              (child as HTMLElement).style.display = 'none';
            }
          });
        }
        clonedEl.style.transform = 'none';
      },
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.96);
    const imgRatio = canvas.height / canvas.width;

    let renderWidth = usableWidthMm;
    let renderHeight = renderWidth * imgRatio;

    if (renderHeight > usableHeightMm) {
      renderHeight = usableHeightMm;
      renderWidth = renderHeight / imgRatio;
    }

    const xOffset = (pageWidthMm - renderWidth) / 2;

    if (!isFirstPage) {
      pdf.addPage(format, orientation);
    }
    pdf.addImage(imgData, 'JPEG', xOffset, marginYMm, renderWidth, renderHeight);
    isFirstPage = false;
  }

  pdf.save(filename);
}
