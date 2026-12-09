import QRCode from "npm:qrcode@1.5.4";

/**
 * Draws a "scan to review" QR block into a jsPDF doc.
 * Returns the new y position below the block. Does nothing if reviewUrl is empty.
 * `doc` is a jsPDF instance (typed loosely to match however send-invoice imports it).
 */
export async function drawReviewQr(
  // deno-lint-ignore no-explicit-any
  doc: any,
  reviewUrl: string | null | undefined,
  x: number,
  y: number,
  size = 22, // mm, assuming the doc uses mm units
): Promise<number> {
  if (!reviewUrl) return y;

  const dataUrl: string = await QRCode.toDataURL(reviewUrl, {
    margin: 1,
    width: 300,
    errorCorrectionLevel: "M",
  });

  doc.addImage(dataUrl, "PNG", x, y, size, size);
  doc.setFontSize(9);
  doc.text("Happy with our service?", x + size + 4, y + 8);
  doc.text("Scan to leave a Google review.", x + size + 4, y + 13);
  return y + size + 4;
}