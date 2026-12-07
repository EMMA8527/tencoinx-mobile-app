import React from 'react';
import ReviewModal from '@/components/ReviewModal';
import { PayoutRecipientInfo } from '@/types/pay.types';
import { formatUserName } from '@/utils';

interface Props {
  visible: boolean;
  isLoading: boolean;
  onClose: () => void;
  onConfirm: () => void;
  recipient: PayoutRecipientInfo | null;
  numAmount: number;
  isCrossBorder: boolean;
  recipientAmount: number;
  recipientCurrency: any;
  senderCurrency: any;
  exchangeRate: number;
  currency: any;
  usdEquivalent: number;
  formatLocal: (val: number, cur?: any) => string;
}

export default function SendReviewModal({
  visible,
  isLoading,
  onClose,
  onConfirm,
  recipient,
  numAmount,
  isCrossBorder,
  recipientAmount,
  recipientCurrency,
  senderCurrency,
  exchangeRate,
  currency,
  usdEquivalent,
  formatLocal,
}: Props) {
  return (
    <ReviewModal
      visible={visible}
      isLoading={isLoading}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Confirm Transfer"
      items={[
        {
          label: "To",
          value: recipient ? `${formatUserName(recipient)} (@${recipient.username})` : "",
          highlight: true,
        },
        { label: "You Send", value: formatLocal(numAmount), highlight: true },
        ...(isCrossBorder && recipient
          ? [
              {
                label: "They Receive",
                value: formatLocal(recipientAmount, recipientCurrency),
                highlight: true,
              },
              {
                label: "Exchange Rate",
                value: `1 ${senderCurrency.code} = ${exchangeRate.toFixed(4)} ${recipientCurrency.code}`,
              },
            ]
          : []),
        { label: "Transfer Fee", value: "Free" },
        { label: "FX Margin", value: "Free" },
        { label: "Total Debit", value: formatLocal(numAmount) },
        { label: "Currency", value: `${currency.flag} ${currency.code}` },
        { label: "Method", value: "TENCOINX Internal Transfer" },
        ...(currency.code !== "USD"
          ? [
              {
                label: "USD Equivalent",
                value: `$${usdEquivalent.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
              },
            ]
          : []),
      ]}
      warning={`Send ${formatLocal(numAmount)} to ${recipient ? formatUserName(recipient) : "recipient"}? This transfer is instant and irreversible.`}
      confirmText="Confirm Send"
    />
  );
}
