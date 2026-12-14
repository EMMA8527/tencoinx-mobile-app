import { Alert } from 'react-native';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

/**
 * Build a rich, professionally styled HTML receipt for a single transaction.
 */
export function buildReceiptHtml(opts: {
  title: string;
  txId: string;
  rows: { label: string; value: string }[];
  amount: string;
  status: string;
  brand?: string;
}): string {
  const { title, txId, rows, amount, status, brand = 'TENCOINX' } = opts;
  const rowsHtml = rows
    .map((r) => {
      const v = r.value || '';
      const isUrl = /^https?:\/\//i.test(v);
      const isHashLike = !isUrl && v.length >= 24 && /^[A-Za-z0-9_-]+$/.test(v);
      const valHtml = isUrl
        ? `<a href="${escapeHtml(v)}">${escapeHtml(v)}</a>`
        : escapeHtml(v);
      const cls = isUrl || isHashLike ? 'val mono' : 'val';
      return `<tr><td class="lbl">${escapeHtml(r.label)}</td><td class="${cls}">${valHtml}</td></tr>`;
    })
    .join('');

  const generated = new Date().toLocaleString();
  const year = new Date().getFullYear();
  const verificationCode = txId.slice(-8).toUpperCase();

  return `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  html, body { margin: 0; padding: 0; background: #f3f4f6; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif; color: #0f172a; }
  .page { background: #ffffff; max-width: 720px; margin: 0 auto; padding: 0; position: relative; overflow: hidden; }
  .watermark { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; pointer-events: none; }
  .watermark span { font-size: 140px; font-weight: 900; color: rgba(197,160,40,0.05); letter-spacing: 14px; transform: rotate(-28deg); }
  .header { background: linear-gradient(135deg, #1a1408 0%, #2a1f0a 50%, #0f0a02 100%); color: #fff; padding: 36px 40px 28px; position: relative; }
  .header::after { content: ''; position: absolute; left: 0; right: 0; bottom: 0; height: 3px; background: linear-gradient(90deg, transparent, #C5A028, transparent); }
  .hRow { display: flex; align-items: center; justify-content: space-between; }
  .brand { font-size: 24px; font-weight: 900; color: #E8C766; letter-spacing: 4px; }
  .tag { font-size: 10px; color: #C5A028; letter-spacing: 2px; margin-top: 4px; opacity: 0.85; }
  .docMeta { text-align: right; font-size: 10px; color: rgba(255,255,255,0.6); letter-spacing: 1px; }
  .docMeta b { color: #E8C766; font-weight: 700; display: block; font-size: 11px; letter-spacing: 1.2px; margin-bottom: 2px; }
  .heroSection { padding: 36px 40px 28px; text-align: center; border-bottom: 1px dashed #e5e7eb; position: relative; z-index: 1; }
  .receiptTag { display: inline-block; font-size: 10px; font-weight: 700; letter-spacing: 3px; color: #C5A028; background: rgba(197,160,40,0.08); border: 1px solid rgba(197,160,40,0.2); padding: 6px 14px; border-radius: 999px; text-transform: uppercase; }
  .amount { font-size: 44px; font-weight: 800; margin: 18px 0 8px; color: #0f172a; letter-spacing: -1px; }
  .statusPill { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; color: #047857; font-weight: 700; background: #d1fae5; padding: 6px 14px; border-radius: 999px; letter-spacing: 0.5px; }
  .statusPill.pending { color: #b45309; background: #fef3c7; }
  .statusPill.failed { color: #b91c1c; background: #fee2e2; }
  .statusDot { width: 7px; height: 7px; border-radius: 999px; background: currentColor; }
  .txIdBlock { margin-top: 18px; font-size: 11px; color: #64748b; letter-spacing: 1px; }
  .txIdBlock b { color: #C5A028; font-family: 'SF Mono', Menlo, monospace; font-size: 13px; letter-spacing: 1px; }
  .detailsCard { margin: 24px 40px; background: #fafafa; border: 1px solid #e5e7eb; border-radius: 14px; overflow: hidden; position: relative; z-index: 1; }
  .detailsHeader { padding: 12px 18px; background: #f3f4f6; font-size: 10px; letter-spacing: 2px; color: #475569; font-weight: 700; text-transform: uppercase; border-bottom: 1px solid #e5e7eb; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 13px 18px; border-bottom: 1px solid #eef0f2; font-size: 12.5px; vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  td.lbl { color: #64748b; width: 38%; font-weight: 500; }
  td.val { text-align: right; font-weight: 600; color: #0f172a; word-break: break-word; line-height: 1.5; }
  td.val.mono { font-family: 'SF Mono', Menlo, monospace; font-size: 11px; color: #1e293b; }
  td.val a { color: #C5A028; text-decoration: none; word-break: break-all; }
  .verifyRow { margin: 8px 40px 24px; display: flex; gap: 16px; align-items: stretch; position: relative; z-index: 1; }
  .verifyBox { flex: 1; background: #fffbeb; border: 1px solid rgba(197,160,40,0.3); border-radius: 12px; padding: 14px 16px; }
  .vLbl { font-size: 9px; letter-spacing: 1.5px; color: #92400e; font-weight: 700; text-transform: uppercase; }
  .vVal { font-size: 14px; font-weight: 800; color: #78350f; margin-top: 4px; font-family: 'SF Mono', Menlo, monospace; letter-spacing: 1px; }
  .sealBox { width: 110px; display: flex; flex-direction: column; align-items: center; justify-content: center; border: 2px solid #C5A028; border-radius: 12px; padding: 10px; text-align: center; transform: rotate(-4deg); background: rgba(197,160,40,0.04); }
  .sealTop { font-size: 9px; letter-spacing: 1.5px; color: #C5A028; font-weight: 700; }
  .sealMid { font-size: 14px; font-weight: 900; color: #C5A028; letter-spacing: 1px; margin: 2px 0; }
  .sealBot { font-size: 8px; letter-spacing: 1px; color: #C5A028; opacity: 0.7; }
  .secureBar { margin: 0 40px 18px; padding: 12px 16px; background: #ecfdf5; border-left: 3px solid #10b981; border-radius: 6px; font-size: 11.5px; color: #047857; font-weight: 600; position: relative; z-index: 1; }
  .footer { margin: 0; padding: 24px 40px 32px; border-top: 1px solid #e5e7eb; background: #fafafa; text-align: center; font-size: 10px; color: #94a3b8; line-height: 1.7; letter-spacing: 0.3px; position: relative; z-index: 1; }
  .footer b { color: #C5A028; letter-spacing: 1.5px; }
  .footer .disc { font-size: 9.5px; color: #94a3b8; margin-top: 6px; max-width: 540px; margin-left: auto; margin-right: auto; }
</style>
</head>
<body>
  <div class="page">
    <div class="watermark"><span>${escapeHtml(brand)}</span></div>
    <div class="header">
      <div class="hRow">
        <div>
          <div class="brand">${escapeHtml(brand)}</div>
          <div class="tag">SECURE • TRANSPARENT • GLOBAL</div>
        </div>
        <div class="docMeta">
          <b>OFFICIAL RECEIPT</b>
          ${escapeHtml(generated)}
        </div>
      </div>
    </div>
    <div class="heroSection">
      <div class="receiptTag">${escapeHtml(title)}</div>
      <div class="amount">${escapeHtml(amount)}</div>
      <div class="statusPill ${statusClass(status)}"><span class="statusDot"></span>${escapeHtml(status)}</div>
      <div class="txIdBlock">TRANSACTION ID · <b>${escapeHtml(txId)}</b></div>
    </div>
    <div class="detailsCard">
      <div class="detailsHeader">Transaction Details</div>
      <table>${rowsHtml}</table>
    </div>
    <div class="verifyRow">
      <div class="verifyBox">
        <div class="vLbl">Verification Code</div>
        <div class="vVal">${escapeHtml(verificationCode)}</div>
      </div>
      <div class="sealBox">
        <div class="sealTop">VERIFIED</div>
        <div class="sealMid">${escapeHtml(brand)}</div>
        <div class="sealBot">${year}</div>
      </div>
    </div>
    <div class="secureBar">🔒 Securely processed and recorded on ${escapeHtml(brand)}.</div>
    <div class="footer">
      <div>This is an official electronic receipt issued by <b>${escapeHtml(brand)}</b>. No signature required.</div>
      <div class="disc">Keep this document for your records. To verify authenticity, contact support with the verification code above. Any alteration to this document will invalidate it.</div>
      <div style="margin-top:10px;">© ${year} ${escapeHtml(brand)}. All rights reserved.</div>
    </div>
  </div>
</body>
</html>`;
}

function statusClass(status: string): string {
  const s = status.toLowerCase();
  if (s.includes('pend') || s.includes('process')) return 'pending';
  if (s.includes('fail') || s.includes('reject') || s.includes('cancel')) return 'failed';
  return '';
}

/**
 * Generate PDF and open the native share sheet so the user can pick WhatsApp,
 * Mail, Files, Drive, etc. Returns the local PDF uri.
 */
export async function shareAsPdf(html: string, fileName: string = 'tencoinx-receipt'): Promise<string | null> {
  try {
    const { uri } = await Print.printToFileAsync({ html });
    const available = await Sharing.isAvailableAsync();
    if (available) {
      await Sharing.shareAsync(uri, {
        UTI: 'com.adobe.pdf',
        mimeType: 'application/pdf',
        dialogTitle: fileName,
      });
    } else {
      Alert.alert('PDF Saved', `Saved to: ${uri}`);
    }
    return uri;
  } catch (e) {
    console.log('shareAsPdf error:', e);
    Alert.alert('Export Failed', 'Could not generate PDF. Please try again.');
    return null;
  }
}

function escapeHtml(s: string): string {
  if (!s) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
