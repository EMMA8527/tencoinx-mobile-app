import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Landmark, Smartphone } from 'lucide-react-native';
import { AmountField } from '@/components/ui/AmountField';
import { Button } from '@/components/ui/Button';
import { DetailRows } from '@/components/ui/DetailRows';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { IconWell } from '@/components/ui/IconWell';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { requestErrorText } from '@/components/ui/requestError';
import { layout, spacing } from '@/constants/layout';
import { useApi } from '@/contexts/ApiContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import type { PayoutAccount, PayoutRules } from '../methods/payoutAccount';
import type { Withdrawal } from './useWithdrawal';
import type { AmountProblem } from './withdrawMath';

export type Money = (amount: string) => string;

interface WithdrawFormProps {
  withdrawal: Withdrawal;
  rules: PayoutRules | null;
  currencySymbol: string;
  currencyCode: string;
  money: Money;
  /** Above the form. */
  notice?: React.ReactNode;
  onBack: () => void;
}

const iconOf = ({ kind }: PayoutAccount) => (kind === 'bank' ? Landmark : Smartphone);
export const accountTitle = ({ providerName, maskedNumber }: PayoutAccount) => `${providerName} ${maskedNumber}`;

/** How much, and to which saved account. */
export function WithdrawForm({ withdrawal, rules, currencySymbol, currencyCode, money, notice, onBack }: WithdrawFormProps) {
  const router = useRouter();
  const { balanceVisible } = useTheme();
  const { overviewError } = useApi();
  const [picking, setPicking] = useState(false);
  const { saved, accounts, account, balance, limits, quote, problem, largest, feePercent } = withdrawal;
  const listError = saved.error;
  const offline = useOffline(overviewError ?? listError);

  const addAccount = (kind: PayoutAccount['kind']) => {
    withdrawal.rememberAccounts();
    router.push({ pathname: '/pay/payment-methods', params: { add: kind } });
  };
  const offersBank = rules?.bank ?? true;
  const offersMobile = rules?.mobileMoney ?? false;
  const noAccounts = accounts?.length === 0;

  const shownBalance = balance === null ? 'Balance unavailable' : `Balance ${balanceVisible ? money(balance) : '••••••'}`;

  return (
    <>
      <FormScreen
        header={<ScreenBar title="Withdraw" onBack={withdrawal.preparing ? undefined : onBack} />}
        contentStyle={styles.form}
        footer={
          noAccounts ? undefined : (
            <>
              {withdrawal.prepareError ? <ErrorBanner message={withdrawal.prepareError} /> : null}
              <Button
                label="Continue"
                onPress={() => void withdrawal.prepare()}
                loading={withdrawal.preparing}
                disabled={!quote || problem !== null || !account || offline}
                testID="continue"
              />
            </>
          )
        }
      >
        <OfflineBanner error={overviewError ?? listError} message="You're offline. You can withdraw when you're back online." />
        {notice}
        <AmountField
          value={withdrawal.amount}
          onChangeValue={withdrawal.changeAmount}
          maxDecimals={withdrawal.wholeUnits ? 0 : 2}
          maxIntegerDigits={12}
          currencySymbol={currencySymbol}
          label={`Amount to withdraw, in ${currencyCode}`}
          balance={shownBalance}
          onMax={largest === null ? undefined : () => withdrawal.changeAmount(trimZeros(largest))}
          maxAccessibilityLabel="Withdraw the most you can"
          detail={limitsText(limits.min, limits.max, money)}
          error={problem && quote ? problemText(problem, quote.total, limits, money, balanceVisible ? balance : null) : undefined}
          disabled={withdrawal.preparing}
          containerStyle={styles.amount}
          testID="amount"
        />
        {accounts === undefined && !listError ? <ListSkeleton variant="list" rows={1} /> : null}
        {listError ? (
          <ErrorBanner
            message={requestErrorText(listError, "We couldn't load your accounts. Check your connection.")}
            onRetry={() => void saved.refetch()}
          />
        ) : null}
        {noAccounts ? (
          <EmptyState
            icon={offersBank ? Landmark : Smartphone}
            title="Add an account to withdraw to"
            body="It must be in your own name."
            actionLabel={offersBank ? 'Add bank account' : 'Add mobile money'}
            onAction={() => addAccount(offersBank ? 'bank' : 'mobile_money')}
          />
        ) : null}
        {accounts && accounts.length > 0 ? (
          <View>
            <SelectField
              label="Withdraw to"
              icon={account ? iconOf(account) : Landmark}
              value={account ? accountTitle(account) : undefined}
              placeholder="Choose an account"
              helper={account?.holderName}
              onPress={() => setPicking(true)}
              disabled={withdrawal.preparing}
              testID="account"
            />
            <View style={styles.add}>
              {offersBank ? <Button label="Add bank account" variant="text" onPress={() => addAccount('bank')} /> : null}
              {offersMobile ? (
                <Button label="Add mobile money" variant="text" onPress={() => addAccount('mobile_money')} />
              ) : null}
            </View>
          </View>
        ) : null}
        {noAccounts ? null : (
          <DetailRows
            rows={[
              { label: 'Arrives in your account', value: quote ? money(quote.amount) : null },
              { label: feePercent === null ? 'Fee' : `Fee (${feePercent}%)`, value: quote ? money(quote.fee) : null },
              { label: 'Leaves your wallet', value: quote ? money(quote.total) : null, emphasis: true },
            ]}
            testID="figures"
          />
        )}
        {account?.kind === 'bank' ? <InfoLine text="You can only withdraw to a bank account in your verified name." /> : null}
      </FormScreen>
      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Withdraw to"
        items={accounts ?? []}
        keyOf={accountId}
        titleOf={accountTitle}
        subtitleOf={holderOf}
        leadingOf={accountIcon}
        selectedKey={account?.id ?? null}
        onSelect={withdrawal.chooseAccount}
        searchable={false}
      />
    </>
  );
}

const accountId = ({ id }: PayoutAccount) => id;
const holderOf = ({ holderName }: PayoutAccount) => holderName;
const accountIcon = (account: PayoutAccount) => <IconWell icon={iconOf(account)} />;

/** "69950.00" as "69950": what a person would type. */
function trimZeros(amount: string): string {
  return amount.endsWith('.00') ? amount.slice(0, -3) : amount;
}

function limitsText(min: string | null, max: string | null, money: Money): string | undefined {
  return min === null || max === null ? undefined : `From ${money(min)} to ${money(max)} per withdrawal`;
}

function problemText(
  problem: AmountProblem,
  total: string,
  { min, max }: Withdrawal['limits'],
  money: Money,
  shownBalance: string | null,
): string {
  switch (problem) {
    case 'below_min':
      return `The least you can withdraw is ${money(min ?? '0')}.`;
    case 'above_max':
      return `The most you can withdraw at once is ${money(max ?? '0')}.`;
    case 'not_whole':
      return 'Mobile money withdrawals must be a whole amount.';
    case 'not_enough':
      return `Not enough money. You need ${money(total)} with the fee${shownBalance ? ` and have ${money(shownBalance)}` : ''}.`;
  }
}

const styles = StyleSheet.create({
  form: { gap: layout.sectionGap },
  amount: { paddingVertical: spacing.lg },
  add: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.lg },
});
