import React, { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Landmark } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { layout, spacing } from '@/constants/layout';
import { typography } from '@/constants/typography';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { parseBanks, parseResolvedName, type Bank } from './payoutAccount';

const ACCOUNT_NUMBER_LENGTH = 10;
const BANKS_STALE_MS = 60 * 60 * 1000;

interface AddBankAccountProps {
  /** The currency the account is saved with. */
  currencyCode: string;
  /** The first account becomes the default. */
  isFirst: boolean;
  onBack: () => void;
  onSaved: (message: string) => void;
  /** The save got no clear answer, so the account may be in the list: read it again. */
  onUncertain: () => void;
}

/** Bank, number, then the holder's name from the bank before anything is saved. The server decides whether it matches. */
export function AddBankAccount({ currencyCode, isFirst, onBack, onSaved, onUncertain }: AddBankAccountProps) {
  const { getBanksList, banksResolve, addBank } = usePayApi();
  const [bank, setBank] = useState<Bank | null>(null);
  const [picking, setPicking] = useState(false);
  const [number, setNumber] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  // State lags a fast double tap by a render; the ref does not
  const inFlight = useRef(false);

  const banks = useQuery({
    queryKey: ['api', 'banks', currencyCode],
    queryFn: async () => parseBanks(await getBanksList()),
    staleTime: BANKS_STALE_MS,
    retry: 1,
  });

  const complete = bank !== null && number.length === ACCOUNT_NUMBER_LENGTH;
  // Keyed by what was typed, so a slow answer for an earlier number can never name this one
  const holder = useQuery({
    queryKey: ['api', 'bank-holder', bank?.code, number],
    queryFn: async () =>
      parseResolvedName(await banksResolve.mutateAsync({ accountNumber: number, bankCode: bank?.code ?? '' })),
    enabled: complete,
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  const holderName = complete ? holder.data : undefined;
  const lookupRefused = complete && holder.error !== null && requestOutcome(holder.error) === 'rejected';
  const lookupFailed = complete && holder.error !== null && !lookupRefused;

  const save = async () => {
    if (inFlight.current || !bank || !holderName) return;
    inFlight.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await addBank({
        accountNumber: number,
        bankCode: bank.code,
        bankName: bank.name,
        accountName: holderName,
        currency: currencyCode,
        isDefault: isFirst,
      });
      onSaved('Bank account added');
    } catch (error) {
      if (requestOutcome(error) === 'unknown') onUncertain();
      setSaveError(
        requestErrorText(error, "We couldn't confirm this account was saved. Check your payment methods before you try again."),
      );
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <>
      <FormScreen
        header={<ScreenBar title="Add bank account" onBack={saving ? undefined : onBack} />}
        contentStyle={styles.form}
        footer={
          <>
            {saveError ? <ErrorBanner message={saveError} /> : null}
            <Button label="Save account" onPress={() => void save()} loading={saving} disabled={!holderName} testID="save-bank" />
          </>
        }
      >
        <SelectField
          label="Bank"
          icon={Landmark}
          value={bank?.name}
          placeholder="Choose your bank"
          onPress={() => setPicking(true)}
          disabled={saving}
          testID="bank"
        />
        <TextField
          label="Account number"
          value={number}
          onChangeText={(next) => {
            setNumber(next.replace(/\D/g, '').slice(0, ACCOUNT_NUMBER_LENGTH));
            setSaveError(null);
          }}
          keyboardType="number-pad"
          readOnly={saving}
          helper={`${ACCOUNT_NUMBER_LENGTH} digits`}
          error={lookupRefused ? requestErrorText(holder.error, "We couldn't find this account. Check the bank and the number.") : undefined}
          testID="account-number"
        />
        {lookupFailed ? (
          <ErrorBanner
            message="We couldn't check this account. Try again."
            onRetry={() => void holder.refetch()}
          />
        ) : null}
        {complete && (holder.isFetching || holderName) ? <HolderCard name={holder.isFetching ? undefined : holderName} /> : null}
        <InfoLine text="The account must be in your verified name." />
      </FormScreen>
      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Choose your bank"
        items={banks.data ?? []}
        keyOf={bankKey}
        titleOf={bankName}
        selectedKey={bank ? bankKey(bank) : null}
        onSelect={(next) => {
          setBank(next);
          setSaveError(null);
        }}
        searchLabel="Search banks"
        loading={banks.isFetching}
        error={banks.error && !banks.isFetching ? requestErrorText(banks.error, "We couldn't load the banks. Check your connection.") : null}
        onRetry={() => void banks.refetch()}
        emptyTitle="No banks available"
        emptyBody="Try again later."
      />
    </>
  );
}

const bankKey = ({ code, name }: Bank) => `${code}:${name}`;
const bankName = ({ name }: Bank) => name;

/** The name the bank has for the number: read it before saving. Undefined while it is being looked up. */
function HolderCard({ name }: { name: string | undefined }) {
  return (
    <Card style={styles.holder}>
      <View accessibilityLiveRegion="polite" style={styles.holderCopy}>
        <Text variant="caption" color="textSecondary">
          {name ? 'Account name' : 'Checking the account name'}
        </Text>
        {name ? <Text variant="headline">{name}</Text> : <Skeleton width="60%" height={typography.headline.lineHeight} />}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.lg },
  holder: { padding: layout.cardPadding },
  holderCopy: { gap: spacing.xs },
});
