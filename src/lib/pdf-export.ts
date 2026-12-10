import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export type PdfPaperSize = 'f4' | 'a4';

const PAPER_DIMENSIONS_MM: Record<PdfPaperSize, [number, number]> = {
  f4: [215, 330],
  a4: [210, 297],
};

export async function exportElementsToPdf(
  elements: HTMLElement[],
  filename: string,
  paperSize: PdfPaperSize = 'f4'
): Promise<void> {
  if (elements.length === 0) {
    throw new Error('Tidak ada dokumen yang siap diekspor ke PDF.');
  }

  const format = PAPER_DIMENSIONS_MM[paperSize];
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format,
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  const marginXMm = 8;
  const marginYMm = 8;
  const usableWidthMm = pageWidthMm - marginXMm * 2;
  const usableHeightMm = pageHeightMm - marginYMm * 2;

  let isFirstPage = true;

  for (const el of elements) {
    const captureWidth = Math.max(el.scrollWidth, el.offsetWidth, 800);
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
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.96);
    const imgRatio = canvas.height / canvas.width;

    let renderWidth = usableWidthMm;
    let renderHeight = renderWidth * imgRatio;

    // Pastikan muat utuh dalam 1 lembar F4 tanpa terpotong
    if (renderHeight > usableHeightMm) {
      renderHeight = usableHeightMm;
      renderWidth = renderHeight / imgRatio;
    }

    const xOffset = (pageWidthMm - renderWidth) / 2;

    if (!isFirstPage) {
      pdf.addPage(format, 'portrait');
    }
    pdf.addImage(imgData, 'JPEG', xOffset, marginYMm, renderWidth, renderHeight);
    isFirstPage = false;
  }

  pdf.save(filename);
}

