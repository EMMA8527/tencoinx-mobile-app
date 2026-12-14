import React from 'react';
import { DetailRows } from '@/components/ui/DetailRows';
import { InfoLine } from '@/components/ui/InfoLine';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { View, StyleSheet } from 'react-native';
import { spacing } from '@/constants/layout';
import type { BankTransferStep, PaymentStep } from './order';

/** Where and how to pay. One case per payment method; a new method fails to compile here until it has a view. */
export function PaymentStepView({ payment }: { payment: PaymentStep }) {
  switch (payment.kind) {
    case 'bank_transfer':
      return <BankTransferView payment={payment} />;
  }
}

function BankTransferView({ payment }: { payment: BankTransferStep }) {
  return (
    <View style={styles.block}>
      <SectionHeader title="Transfer to this account" />
      <DetailRows
        testID="buy-account"
        rows={[
          { label: 'Bank', value: payment.bankName, copyLabel: 'Copy bank name', copiedMessage: 'Bank name copied' },
          {
            label: 'Account number',
            value: payment.accountNumber,
            copyLabel: 'Copy account number',
            copiedMessage: 'Account number copied',
          },
          {
            label: 'Account name',
            value: payment.accountName,
            copyLabel: 'Copy account name',
            copiedMessage: 'Account name copied',
          },
          ...(payment.reference
            ? [
                {
                  label: 'Payment reference',
                  value: payment.reference,
                  copyLabel: 'Copy payment reference',
                  copiedMessage: 'Payment reference copied',
                },
              ]
            : []),
        ]}
      />
      <InfoLine text="This account is for this order only. Don't save it or use it again." />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.xs },
});
