import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';

export async function exportElementsToPdf(
  elements: HTMLElement[],
  filename: string
): Promise<void> {
  if (elements.length === 0) {
    throw new Error('Tidak ada dokumen yang siap diekspor ke PDF.');
  }

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidthMm = pdf.internal.pageSize.getWidth();
  const pageHeightMm = pdf.internal.pageSize.getHeight();
  const marginMm = 10;
  const usableWidthMm = pageWidthMm - marginMm * 2;
  const usableHeightMm = pageHeightMm - marginMm * 2;

  let isFirstPage = true;

  for (const el of elements) {
    const canvas = await html2canvas(el, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: 840,
    });

    const imgData = canvas.toDataURL('image/jpeg', 0.95);
    const imgRatio = canvas.height / canvas.width;

    let renderWidth = usableWidthMm;
    let renderHeight = renderWidth * imgRatio;

    // Fit cleanly on a single A4 page if slightly taller than 1 page
    if (renderHeight > usableHeightMm) {
      renderHeight = usableHeightMm;
      renderWidth = renderHeight / imgRatio;
    }

    const xOffset = (pageWidthMm - renderWidth) / 2;

    if (!isFirstPage) {
      pdf.addPage();
    }
    pdf.addImage(imgData, 'JPEG', xOffset, marginMm, renderWidth, renderHeight);
    isFirstPage = false;
  }

  pdf.save(filename);
}
