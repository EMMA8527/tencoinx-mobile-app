import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { ArrowUpRight, ClipboardPaste, Network, ScanLine, TriangleAlert } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { AmountField } from '@/components/ui/AmountField';
import { Button } from '@/components/ui/Button';
import { DetailRows } from '@/components/ui/DetailRows';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconButton } from '@/components/ui/IconButton';
import { InfoLine } from '@/components/ui/InfoLine';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { TextField } from '@/components/ui/TextField';
import { showToast } from '@/components/ui/Toast';
import { CryptoLogo } from '@/utils/crypto';
import { AddressScanner } from './AddressScanner';
import { CoinMark } from './CoinMark';
import type { SendCoin } from './transferData';
import { availableText, formatCoinAmount } from './transferMath';
import type { SendFormState } from './useSendForm';

export interface SendFormProps {
  form: SendFormState;
  coins: readonly SendCoin[];
  /** Offline and stale-data banners, above the fields. */
  notice?: React.ReactNode;
  offline: boolean;
  onBack: () => void;
  onReview: () => void;
}

type Sheet = 'coin' | 'network' | 'scanner' | null;

const coinTitle = (coin: SendCoin): string => (coin.name === coin.symbol ? coin.symbol : `${coin.name} (${coin.symbol})`);

/** Coin, network, address and amount, with the server's fee and what arrives as soon as they are known. */
export function SendForm({ form, coins, notice, offline, onBack, onReview }: SendFormProps) {
  const { balanceVisible } = useTheme();
  const [sheet, setSheet] = useState<Sheet>(null);
  const { coin, network, quote } = form;
  const symbol = coin?.symbol ?? '';

  const paste = async () => {
    const text = await Clipboard.getStringAsync().catch(() => '');
    if (text.trim() === '') showToast('Copy an address first, then paste it here.');
    else form.pasteAddress(text);
  };

  const review = () => {
    if (form.details && quote && form.quoteProblem === null) onReview();
    else form.markSubmitted();
  };

  return (
    <>
      <FormScreen
        testID="send-form"
        errorFocusSignal={form.submits}
        header={<ScreenBar title="Send crypto" onBack={onBack} />}
        footer={
          <Button
            label="Review send"
            onPress={review}
            disabled={offline}
            loading={form.isQuoting}
            testID="send-review-button"
          />
        }
      >
        {notice}

        <SelectField
          label="Coin"
          value={coin ? coinTitle(coin) : undefined}
          placeholder="Choose a coin"
          leading={coin ? <CoinMark uri={CryptoLogo(coin.symbol)} name={coin.symbol} size="field" /> : undefined}
          onPress={() => setSheet('coin')}
          testID="send-coin"
        />
        <SelectField
          label="Network"
          value={network?.name}
          placeholder="Choose a network"
          icon={Network}
          helper={network ? undefined : 'Ask the recipient which network their address is on.'}
          error={form.networkError}
          onPress={() => setSheet('network')}
          testID="send-network"
        />
        <TextField
          label="Recipient's address"
          value={form.addressText}
          onChangeText={form.editAddress}
          onBlur={form.touchAddress}
          placeholder={network ? `Their ${network.name} address` : 'Their wallet address'}
          multiline
          numberOfLines={2}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="off"
          error={form.addressError}
          testID="send-address"
          trailing={
            <View style={styles.addressTools}>
              <IconButton
                icon={ClipboardPaste}
                variant="plain"
                color="textSecondary"
                accessibilityLabel="Paste address"
                onPress={() => void paste()}
                testID="send-paste"
              />
              <IconButton
                icon={ScanLine}
                variant="plain"
                color="textSecondary"
                accessibilityLabel="Scan address QR code"
                onPress={() => setSheet('scanner')}
                testID="send-scan"
              />
            </View>
          }
        />
        {form.addressWarning ? <InfoLine icon={TriangleAlert} tone="warning" text={form.addressWarning} /> : null}
        {form.mayNeedMemo ? (
          <InfoLine
            icon={TriangleAlert}
            tone="warning"
            text="A send from here can't carry a memo or tag. If the recipient needs one, ask for an address without it."
          />
        ) : null}

        <HeroCard style={styles.hero}>
          <AmountField
            label={`Amount to send, in ${symbol}`}
            currencySymbol={symbol}
            value={form.amount}
            onChangeValue={form.setAmount}
            maxDecimals={coin?.decimals ?? 0}
            // The amount on its way out has its own line below
            balance={network ? availableText({ ...network, balance: network.available }, symbol, !balanceVisible) : undefined}
            onMax={form.useMax ?? undefined}
            maxAccessibilityLabel={`Use all your ${symbol} on ${network?.name ?? 'this network'}`}
            detail={network ? (form.amountUsd ? `≈ $${form.amountUsd}` : undefined) : 'Choose a network to see your balance.'}
            error={form.amountError}
            testID="send-amount"
          />
          {form.outgoing ? (
            <View style={styles.note}>
              <InfoLine icon={ArrowUpRight} text={form.outgoing} testID="send-outgoing" />
            </View>
          ) : null}
          {quote ? (
            <View style={styles.feeRows}>
              <DetailRows
                card={false}
                rows={[
                  { label: 'Estimated fee', value: `${formatCoinAmount(quote.fee)} ${quote.feeToken}` },
                  { label: 'They get about', value: `${formatCoinAmount(quote.receives)} ${symbol}` },
                ]}
              />
            </View>
          ) : form.quoteProblem ? null : (
            <View style={styles.note}>
              <InfoLine text="The network fee comes out of the amount you send. You'll see it before you confirm." />
            </View>
          )}
        </HeroCard>

        {form.quoteProblem && form.quoteProblem !== form.amountError ? (
          <ErrorBanner message={form.quoteProblem} onRetry={form.canRetryQuote ? form.retryQuote : undefined} />
        ) : null}
        {form.feeWarning ? <InfoLine icon={TriangleAlert} tone="warning" text={form.feeWarning} /> : null}
      </FormScreen>

      <PickerSheet
        visible={sheet === 'coin'}
        onClose={() => setSheet(null)}
        title="Choose a coin"
        searchLabel="Search your coins"
        searchable={coins.length > 6}
        items={coins}
        keyOf={(item) => item.symbol}
        titleOf={(item) => item.name}
        subtitleOf={(item) => item.symbol}
        leadingOf={(item) => <CoinMark uri={CryptoLogo(item.symbol)} name={item.symbol} />}
        selectedKey={coin?.symbol}
        onSelect={form.chooseCoin}
        testID="send-coin-sheet"
      />
      <PickerSheet
        visible={sheet === 'network'}
        onClose={() => setSheet(null)}
        title={`Send ${symbol} on`}
        searchable={false}
        items={coin?.networks ?? []}
        keyOf={(item) => item.slug}
        titleOf={(item) => item.name}
        subtitleOf={(item) => availableText(item, symbol, !balanceVisible)}
        selectedKey={network?.slug}
        onSelect={form.chooseNetwork}
        testID="send-network-sheet"
      />
      <AddressScanner
        visible={sheet === 'scanner'}
        networkName={network?.name ?? 'wallet'}
        onClose={() => setSheet(null)}
        onCode={(text) => {
          const refusal = form.takeCode(text);
          if (refusal === null) setSheet(null);
          return refusal;
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  // Two 44 pt targets side by side, level with the first line of the address
  addressTools: { flexDirection: 'row', alignSelf: 'flex-start', marginRight: -spacing.sm },
  hero: { paddingVertical: layout.heroPadding, marginTop: spacing.xs },
  feeRows: { paddingHorizontal: layout.heroPadding, paddingTop: spacing.sm, marginBottom: -spacing.sm },
  note: { paddingHorizontal: layout.heroPadding, paddingTop: spacing.lg },
});
