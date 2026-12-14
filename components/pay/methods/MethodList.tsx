import React, { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { CreditCard, Landmark, ShieldCheck, Smartphone } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { DetailRows } from '@/components/ui/DetailRows';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { requestErrorText } from '@/components/ui/requestError';
import { useToast } from '@/hooks/useToast';
import { layout, spacing } from '@/constants/layout';
import { usePayApi } from '@/contexts/app/PayApiContext';
import type { PayoutAccount, PayoutKind, PayoutRules } from './payoutAccount';
import type { IdentityGate, usePayoutAccounts } from './usePayout';

interface MethodListProps {
  saved: ReturnType<typeof usePayoutAccounts>;
  rules: PayoutRules | null;
  gate: IdentityGate;
  onBack: () => void;
  onAdd: (kind: PayoutKind) => void;
}

const GATE_NOTICE: Record<Exclude<IdentityGate, null>, { title: string; body: string }> = {
  identity: { title: 'Verify your identity', body: 'You can add an account once your name is verified.' },
  identity_pending: { title: 'Your identity is being reviewed', body: 'You can add an account once the review is finished.' },
  phone: { title: 'Verify your phone number', body: 'You can add an account once your number is verified.' },
};

/** The saved accounts money can be withdrawn to. Tapping one shows it, with the way to remove it. */
export function MethodList({ saved, rules, gate, onBack, onAdd }: MethodListProps) {
  const router = useRouter();
  const { accounts, error } = saved;
  const [open, setOpen] = useState<PayoutAccount | null>(null);
  const banks = accounts?.filter(({ kind }) => kind === 'bank') ?? [];
  const mobile = accounts?.filter(({ kind }) => kind === 'mobile_money') ?? [];
  // Until the country's settings load, offer a bank account: the server refuses it where there are none
  const canAddBank = rules?.bank ?? true;
  const canAddMobile = rules?.mobileMoney ?? false;

  const openGate = () =>
    gate === 'phone'
      ? router.push({ pathname: '/profile/verify-phone', params: { isEmail: 'phone' } })
      : router.push('/kyc-verification/verification');

  return (
    <>
      <FormScreen
        header={<ScreenBar title="Payment methods" onBack={onBack} />}
        contentStyle={styles.body}
        footer={
          gate ? undefined : (
            <>
              {canAddBank ? <Button label="Add bank account" onPress={() => onAdd('bank')} testID="add-bank" /> : null}
              {canAddMobile ? (
                <Button
                  label="Add mobile money"
                  variant={canAddBank ? 'secondary' : 'primary'}
                  onPress={() => onAdd('mobile_money')}
                  testID="add-mobile"
                />
              ) : null}
            </>
          )
        }
      >
        <OfflineBanner error={error} message="You're offline. This list may be out of date." />
        {error ? (
          <ErrorBanner
            message={requestErrorText(error, "We couldn't load your payment methods. Check your connection.")}
            onRetry={() => void saved.refetch()}
          />
        ) : null}
        {gate ? <NoticeCard icon={ShieldCheck} {...GATE_NOTICE[gate]} onPress={openGate} testID="gate" /> : null}
        {accounts === undefined && !error ? <ListSkeleton variant="list" rows={3} /> : null}
        {accounts?.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="No payment methods yet"
            body="Add an account in your own name to withdraw money from your wallet."
          />
        ) : null}
        {banks.length > 0 ? (
          <ListGroup header="Bank accounts">{banks.map((account) => accountRow(account, setOpen))}</ListGroup>
        ) : null}
        {mobile.length > 0 ? (
          <ListGroup header="Mobile money">{mobile.map((account) => accountRow(account, setOpen))}</ListGroup>
        ) : null}
      </FormScreen>
      <AccountSheets account={open} onDone={() => setOpen(null)} onRemoved={saved.refresh} />
    </>
  );
}

function accountRow(account: PayoutAccount, onOpen: (account: PayoutAccount) => void) {
  return (
    <ListRow
      key={account.id}
      icon={account.kind === 'bank' ? Landmark : Smartphone}
      title={account.providerName}
      subtitle={`${account.maskedNumber} · ${account.holderName}`}
      accessibilityLabel={`${account.providerName}, ending ${account.maskedNumber.slice(-4)}, ${account.holderName}`}
      onPress={() => onOpen(account)}
      testID={`account-${account.id}`}
    />
  );
}

type SheetStep = 'details' | 'to_confirm' | 'confirm' | 'closing';

interface AccountSheetsProps {
  account: PayoutAccount | null;
  onDone: () => void;
  onRemoved: () => Promise<void>;
}

/** The account's details, then "are you sure". One sheet at a time: iOS cannot show the second before the first is gone. */
function AccountSheets({ account, onDone, onRemoved }: AccountSheetsProps) {
  const { deleteBank } = usePayApi();
  const toast = useToast();
  const [step, setStep] = useState<SheetStep>('details');
  const removed = useRef(false);

  // A sheet can report its end twice (on web), so each step here is safe to run again
  const sheetClosed = () => {
    if (step === 'to_confirm') setStep('confirm');
    if (step !== 'closing') return;
    setStep('details');
    onDone();
    if (removed.current) toast('Account removed', { tone: 'success' });
    removed.current = false;
  };

  const remove = async () => {
    if (!account) return;
    await deleteBank.mutateAsync(account.id);
    await onRemoved();
    removed.current = true;
    setStep('closing');
  };

  const provider = account?.providerName ?? '';
  return (
    <>
      <BottomSheet
        visible={account !== null && step === 'details'}
        onClose={() => setStep('closing')}
        onClosed={sheetClosed}
        title={provider}
        contentStyle={styles.sheet}
        footer={<Button label="Remove account" variant="secondary" onPress={() => setStep('to_confirm')} testID="remove" />}
      >
        {account ? (
          <DetailRows
            rows={[
              { label: 'Account name', value: account.holderName || null },
              { label: account.kind === 'bank' ? 'Account number' : 'Phone number', value: account.maskedNumber },
            ]}
          />
        ) : null}
      </BottomSheet>
      <ConfirmSheet
        visible={account !== null && step === 'confirm'}
        onClose={() => setStep('closing')}
        onClosed={sheetClosed}
        title="Remove this account?"
        body={`You won't be able to withdraw to ${provider} ${account?.maskedNumber ?? ''} unless you add it again.`}
        confirmLabel="Remove account"
        cancelLabel="Keep it"
        destructive
        onConfirm={remove}
        testID="confirm-remove"
      />
    </>
  );
}

const styles = StyleSheet.create({
  body: { gap: layout.sectionGap },
  sheet: { gap: spacing.md },
});
