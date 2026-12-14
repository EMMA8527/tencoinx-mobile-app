import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Landmark } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { CopyButton } from '@/components/ui/CopyField';
import { DetailRows } from '@/components/ui/DetailRows';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconWell } from '@/components/ui/IconWell';
import { InfoLine } from '@/components/ui/InfoLine';
import { StepFlow } from '@/components/ui/StepFlow';
import { Text } from '@/components/ui/Text';
import { groupAccountNumber, type BankAccount } from './depositAccount';

export interface DepositAccountPanelProps {
  account: BankAccount;
  /** "Nigerian Naira". */
  currencyName: string;
  /** Already formatted; null when the server publishes none. */
  largest: string | null;
  /** Already formatted or masked; null hides the row. */
  balance: string | null;
}

/** The customer's account to pay into: the number is the screen's hero, then how it works, then the rules. */
export function DepositAccountPanel({ account, currencyName, largest, balance }: DepositAccountPanelProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.stack}>
      <HeroCard testID="deposit-account">
        <View style={styles.number}>
          <View style={styles.bank}>
            <IconWell icon={Landmark} tone="gold" />
            <View style={styles.bankCopy}>
              <Text variant="headline">{account.bankName ?? 'Your bank account'}</Text>
              <Text variant="caption" color="textSecondary">
                {`${currencyName} transfers only`}
              </Text>
            </View>
          </View>
          <View style={styles.numberRow}>
            <View
              accessible
              accessibilityLabel={`Account number, ${Array.from(account.accountNumber).join(' ')}`}
              style={styles.numberCopy}
            >
              <Text variant="caption" color="textSecondary" importantForAccessibility="no">
                Account number
              </Text>
              <Text
                variant="display"
                color="primaryLight"
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.6}
                importantForAccessibility="no"
              >
                {groupAccountNumber(account.accountNumber)}
              </Text>
            </View>
            <View style={styles.copy}>
              <CopyButton
                value={account.accountNumber}
                label="Copy account number"
                copiedMessage="Account number copied"
                testID="deposit-copy-number"
              />
            </View>
          </View>
        </View>
        <View style={[styles.name, { borderTopColor: colors.border }]}>
          <DetailRows card={false} rows={[{ label: 'Account name', value: account.accountName }]} />
        </View>
      </HeroCard>

      <View style={styles.steps}>
        <StepFlow
          accessibilityLabel="How to add money"
          steps={[
            { title: 'Copy the account number', description: 'It belongs to you. Use it as often as you like.' },
            { title: 'Send a bank transfer', description: 'From any bank app. Check that the name matches the one above.' },
            { title: 'Your balance updates', description: 'As soon as our payment partner confirms the transfer.' },
          ]}
        />
      </View>

      <DetailRows
        rows={[
          ...(balance ? [{ label: 'Balance now', value: balance }] : []),
          ...(largest ? [{ label: 'Largest deposit', value: largest }] : []),
          { label: 'Fee', value: 'Shown on your receipt' },
        ]}
      />
      <InfoLine text="Our payment partner may take a fee from the transfer. The rest is added to your balance." />
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  number: { padding: layout.heroPadding, gap: spacing.lg },
  bank: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  bankCopy: { flex: 1, gap: 2 },
  numberRow: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  numberCopy: { flex: 1, minWidth: 0, gap: 2 },
  // The 44 pt target runs into the padding, so the icon itself lines up with the card's edge
  copy: { marginRight: -spacing.md },
  name: { borderTopWidth: layout.hairline, paddingHorizontal: layout.heroPadding },
  steps: { paddingVertical: spacing.md },
});
