// src/utils/reviewQr.js
//
// Browser-side twin of supabase/functions/_shared/reviewQr.ts — keep in sync
// by hand. Draws a "scan to leave a Google review" block (QR + two lines of
// text) into a jsPDF doc and returns the new y cursor below it.
//
// - No-ops (returns y unchanged) when reviewUrl is empty or not https://.
// - Never throws: a QR failure must not stop an invoice export.
//
// Install:  npm install qrcode
import QRCode from 'qrcode'

export async function drawReviewQr(doc, reviewUrl, x, y, size = 22) {
  const url = (reviewUrl || '').trim()
  if (!/^https:\/\//i.test(url)) return y

  try {
    const dataUrl = await QRCode.toDataURL(url, {
      margin: 1,
      width: 300,
      errorCorrectionLevel: 'M',
    })

    doc.addImage(dataUrl, 'PNG', x, y, size, size)
    doc.link(x, y, size, size, { url })

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(30, 41, 59)
    doc.text('Happy with our service?', x + size + 4, y + 9)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8.5)
    doc.setTextColor(100, 116, 139)
    doc.text('Scan to leave us a Google review.', x + size + 4, y + 14)

    return y + size + 4
  } catch (err) {
    console.error('drawReviewQr: failed, skipping QR', err)
    return y
  }
}