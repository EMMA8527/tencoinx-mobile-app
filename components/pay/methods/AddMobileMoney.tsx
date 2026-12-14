import React, { useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Smartphone } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { InfoLine } from '@/components/ui/InfoLine';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { spacing } from '@/constants/layout';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { parseNetworks, type MobileNetwork } from './payoutAccount';

/** The server takes 1 to 14 digits; no network in a country we serve uses fewer than 7. */
const MIN_DIGITS = 7;
const MAX_DIGITS = 14;
const NETWORKS_STALE_MS = 60 * 60 * 1000;

interface AddMobileMoneyProps {
  phonePrefix: string | null;
  currencyCode: string;
  /** The first account becomes the default. */
  isFirst: boolean;
  onBack: () => void;
  onSaved: (message: string) => void;
  /** The save got no clear answer, so the account may be in the list: read it again. */
  onUncertain: () => void;
}

/** Network and number. Nothing can name the number's owner yet (B115), so the form says so instead of "verified". */
export function AddMobileMoney({ phonePrefix, currencyCode, isFirst, onBack, onSaved, onUncertain }: AddMobileMoneyProps) {
  const { getMobileMoneyList, addMobileMoney } = usePayApi();
  const [network, setNetwork] = useState<MobileNetwork | null>(null);
  const [picking, setPicking] = useState(false);
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const networks = useQuery({
    queryKey: ['api', 'mobile-money-networks', currencyCode],
    queryFn: async () => parseNetworks(await getMobileMoneyList()),
    staleTime: NETWORKS_STALE_MS,
    retry: 1,
  });

  const save = async () => {
    if (inFlight.current || !network || phone.length < MIN_DIGITS) return;
    inFlight.current = true;
    setSaving(true);
    setSaveError(null);
    try {
      await addMobileMoney({ network: network.network, phoneNumber: phone, isDefault: isFirst });
      onSaved('Mobile money added');
    } catch (error) {
      if (requestOutcome(error) === 'unknown') onUncertain();
      setSaveError(
        requestErrorText(error, "We couldn't confirm this number was saved. Check your payment methods before you try again."),
      );
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  };

  return (
    <>
      <FormScreen
        header={<ScreenBar title="Add mobile money" onBack={saving ? undefined : onBack} />}
        contentStyle={styles.form}
        footer={
          <>
            {saveError ? <ErrorBanner message={saveError} /> : null}
            <Button
              label="Save mobile money"
              onPress={() => void save()}
              loading={saving}
              disabled={!network || phone.length < MIN_DIGITS}
              testID="save-mobile"
            />
          </>
        }
      >
        <SelectField
          label="Network"
          icon={Smartphone}
          value={network?.name}
          placeholder="Choose your network"
          onPress={() => setPicking(true)}
          disabled={saving}
          testID="network"
        />
        <TextField
          label="Phone number"
          prefix={phonePrefix ?? undefined}
          value={phone}
          onChangeText={(next) => {
            setPhone(next.replace(/\D/g, '').slice(0, MAX_DIGITS));
            setSaveError(null);
          }}
          keyboardType="number-pad"
          autoComplete="tel-national"
          textContentType="telephoneNumber"
          readOnly={saving}
          testID="phone"
        />
        <InfoLine
          tone="warning"
          text="We can't check who owns a mobile money number. Make sure this one is yours: money sent to it can't be taken back."
        />
      </FormScreen>
      <PickerSheet
        visible={picking}
        onClose={() => setPicking(false)}
        title="Choose your network"
        items={networks.data ?? []}
        keyOf={networkKey}
        titleOf={networkName}
        selectedKey={network?.network ?? null}
        onSelect={(next) => {
          setNetwork(next);
          setSaveError(null);
        }}
        searchable={false}
        loading={networks.isFetching}
        error={
          networks.error && !networks.isFetching
            ? requestErrorText(networks.error, "We couldn't load the networks. Check your connection.")
            : null
        }
        onRetry={() => void networks.refetch()}
        emptyTitle="No networks available"
        emptyBody="Try again later."
      />
    </>
  );
}

const networkKey = ({ network }: MobileNetwork) => network;
const networkName = ({ name }: MobileNetwork) => name;

const styles = StyleSheet.create({ form: { gap: spacing.lg } });
