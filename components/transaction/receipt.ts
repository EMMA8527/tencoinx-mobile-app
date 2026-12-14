/**
 * Makes a receipt a customer can keep: a PDF built from the transaction's own rows, handed to the system share sheet
 * (which also saves it to Files, prints it or sends it to WhatsApp and mail). The HTML comes from `utils/share-receipt`,
 * which escapes every value it prints.
 */
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildReceiptHtml } from '@/utils/share-receipt';
import type { ReceiptModel } from './detail';

/** `unavailable`: this device has no share sheet (a browser). `failed`: the PDF could not be made or shown. */
export type ReceiptResult = 'shared' | 'unavailable' | 'failed';

export async function shareReceipt(receipt: ReceiptModel): Promise<ReceiptResult> {
  try {
    const html = buildReceiptHtml({
      title: receipt.title,
      txId: receipt.reference,
      amount: receipt.amount,
      status: receipt.status,
      rows: receipt.rows,
    });
    if (!(await Sharing.isAvailableAsync())) return 'unavailable';
    const { uri } = await Print.printToFileAsync({ html });
    await Sharing.shareAsync(uri, { UTI: 'com.adobe.pdf', mimeType: 'application/pdf', dialogTitle: receipt.title });
    return 'shared';
  } catch {
    return 'failed';
  }
}
