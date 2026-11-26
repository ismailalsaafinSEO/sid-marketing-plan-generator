// Renders each A4 page node (browser-shaped Arabic text) to an image and assembles a PDF.
export async function generatePdf(
  root: HTMLElement,
  onProgress: (done: number, total: number) => void,
): Promise<{ blob: Blob; images: string[] }> {
  const [{ toJpeg, getFontEmbedCSS }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);
  const pages = Array.from(root.querySelectorAll<HTMLElement>("[data-report-page]"));
  if (pages.length === 0) throw new Error("no pages");
  await document.fonts.ready;
  const fontEmbedCSS = await getFontEmbedCSS(pages[0]!);
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });
  const images: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    const img = await toJpeg(pages[i]!, { pixelRatio: 1.8, quality: 0.9, backgroundColor: "#ffffff", fontEmbedCSS, width: 794, height: 1122 });
    images.push(img);
    if (i > 0) pdf.addPage("a4", "portrait");
    pdf.addImage(img, "JPEG", 0, 0, 210, 297, undefined, "FAST");
    onProgress(i + 1, pages.length);
    await new Promise((r) => setTimeout(r, 0));
  }
  return { blob: pdf.output("blob"), images };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function pdfFilename(name: string, date: string) {
  const safe = name.replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-").slice(0, 60) || "plan";
  return `SID-Marketing-Plan-${safe}-${date}.pdf`;
}
