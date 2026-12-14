import React, { useState } from 'react';
import { Share, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Coins, Network } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useOffline } from '@/hooks/useOffline';
import { spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { useCopyFeedback } from '@/components/ui/CopyField';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { FormScreen } from '@/components/ui/FormScreen';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { requestErrorText } from '@/components/ui/requestError';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SelectField } from '@/components/ui/SelectField';
import { Text } from '@/components/ui/Text';
import { showToast } from '@/components/ui/Toast';
import { CoinMark } from '@/components/crypto/transfer/CoinMark';
import { DepositAddress, DepositWarning } from '@/components/crypto/transfer/DepositAddress';
import { TransferGate, useTransferBlock } from '@/components/crypto/transfer/TransferGate';
import { findCoin, type CoinNetwork, type DepositWallet } from '@/components/crypto/transfer/transferData';
import { needsIdentity } from '@/services/apiError';
import { isWalletBeingMade, useDepositWallet, useReceiveCoins } from '@/components/crypto/transfer/useTransferData';

const networkLabel = (network: CoinNetwork): string => (network.isTestnet ? `${network.name} (test network)` : network.name);

export default function ReceiveScreen() {
  const router = useRouter();
  const { coinId, symbol: linkedSymbol } = useLocalSearchParams<{ coinId?: string; symbol?: string }>();
  const accountBlock = useTransferBlock('receive');
  const supported = useReceiveCoins();
  const { coins } = supported;

  const [symbol, setSymbol] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [sheet, setSheet] = useState<'coin' | 'network' | null>(null);

  const coin = findCoin(coins, symbol ?? coinId ?? linkedSymbol) ?? coins[0] ?? null;
  // Never chosen for the customer unless there is only one: the sender's network decides it
  const network =
    coin?.networks.find((candidate) => candidate.slug === slug) ?? (coin?.networks.length === 1 ? coin.networks[0] : null) ?? null;

  const deposit = useDepositWallet(network?.slug ?? null, accountBlock === null);
  // The server's word on the identity wins over a profile read earlier
  const block = accountBlock ?? (needsIdentity(deposit.error) ? 'unverified' : null);
  const wallet = deposit.data ?? null;
  const offline = useOffline(supported.error ?? deposit.error);

  const listError = supported.error && !supported.isFetching ? supported.error : null;
  const addressError = deposit.error && !wallet && !deposit.isFetching ? deposit.error : null;
  const beingMade = isWalletBeingMade(deposit.failureReason);

  let body: React.ReactNode;
  if (block) {
    body = <TransferGate kind="receive" block={block} />;
  } else if (!coin) {
    body = listError ? (
      <ErrorBanner
        message={requestErrorText(listError, "We couldn't load the coins. Check your connection and try again.")}
        onRetry={() => void supported.refetch()}
      />
    ) : supported.isPending || supported.isEmptyLoad ? (
      <ListSkeleton variant="list" rows={4} />
    ) : (
      <Card>
        <EmptyState
          icon={Coins}
          title="No coins to receive right now"
          body="The list of coins is empty. Try again in a moment."
          actionLabel="Try again"
          onAction={() => void supported.refetch()}
        />
      </Card>
    );
  } else {
    body = (
      <>
        {offline ? (
          <OfflineBanner error={supported.error ?? deposit.error} message="You're offline. An address already on screen still works." />
        ) : null}
        <SelectField
          label="Coin"
          value={coin.name === coin.symbol ? coin.symbol : `${coin.name} (${coin.symbol})`}
          leading={<CoinMark uri={coin.logo} name={coin.symbol} size="field" />}
          onPress={() => setSheet('coin')}
          testID="receive-coin"
        />
        {network ? (
          <>
            <SelectField
              label="Network"
              value={networkLabel(network)}
              icon={Network}
              onPress={() => setSheet('network')}
              disabled={coin.networks.length === 1}
              disabledReason={`${coin.symbol} comes in on ${network.name} only.`}
              testID="receive-network"
            />
            {addressError ? (
              <ErrorBanner
                message={
                  isWalletBeingMade(addressError)
                    ? `Your ${network.name} wallet is still being set up. Try again in a moment.`
                    : requestErrorText(addressError, `We couldn't get your ${network.name} address. Check your connection and try again.`)
                }
                onRetry={() => void deposit.refetch()}
              />
            ) : (
              <>
                <DepositAddress
                  symbol={coin.symbol}
                  network={network}
                  wallet={wallet}
                  waitingText={
                    beingMade
                      ? `Your ${network.name} wallet is being set up. This can take a minute.`
                      : `Getting your ${network.name} address`
                  }
                />
                <DepositWarning symbol={coin.symbol} networkName={network.name} />
              </>
            )}
          </>
        ) : (
          <View style={styles.choose}>
            <Text variant="section" accessibilityRole="header">
              Which network is it coming from?
            </Text>
            <Text color="textSecondary">
              {`Pick the network the sender will use. ${coin.symbol} sent on a different one may be lost.`}
            </Text>
            <ListGroup>
              {coin.networks.map((option) => (
                <ListRow
                  key={option.slug}
                  title={option.name}
                  subtitle={option.isTestnet ? 'Test network' : undefined}
                  leading={<CoinMark uri={option.logo} name={option.name} />}
                  chevron
                  onPress={() => setSlug(option.slug)}
                  testID={`receive-network-${option.slug}`}
                />
              ))}
            </ListGroup>
          </View>
        )}
      </>
    );
  }

  return (
    <>
      <FormScreen
        testID="receive-screen"
        header={
          <ScreenBar title="Receive crypto" onBack={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))} />
        }
        footer={
          block === null && coin && network && wallet ? (
            // Remounted per address, so "Copied" never carries over to another network's address
            <AddressActions key={`${coin.symbol}-${network.slug}`} symbol={coin.symbol} networkName={network.name} wallet={wallet} />
          ) : undefined
        }
      >
        {body}
      </FormScreen>

      <PickerSheet
        visible={sheet === 'coin'}
        onClose={() => setSheet(null)}
        title="Choose a coin"
        searchLabel="Search coins"
        items={coins}
        keyOf={(item) => item.symbol}
        titleOf={(item) => item.name}
        subtitleOf={(item) => item.symbol}
        leadingOf={(item) => <CoinMark uri={item.logo} name={item.symbol} />}
        selectedKey={coin?.symbol}
        onSelect={(item) => {
          if (item.symbol === coin?.symbol) return;
          setSymbol(item.symbol);
          setSlug(null);
        }}
        testID="receive-coin-sheet"
      />
      <PickerSheet
        visible={sheet === 'network'}
        onClose={() => setSheet(null)}
        title={`Receive ${coin?.symbol ?? ''} on`}
        searchable={false}
        items={coin?.networks ?? []}
        keyOf={(item) => item.slug}
        titleOf={networkLabel}
        leadingOf={(item) => <CoinMark uri={item.logo} name={item.name} />}
        selectedKey={network?.slug}
        onSelect={(item) => setSlug(item.slug)}
        testID="receive-network-sheet"
      />
    </>
  );
}

interface AddressActionsProps {
  symbol: string;
  networkName: string;
  wallet: DepositWallet;
}

/** Copy is the one gold action. What is shared names the coin and the network, so the sender cannot miss them. */
function AddressActions({ symbol, networkName, wallet }: AddressActionsProps) {
  const { copied, copy } = useCopyFeedback(wallet.address, `${symbol} address on ${networkName} copied`);

  const copyAddress = async () => {
    if (await copy()) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    else showToast("Couldn't copy the address. Try again.", { tone: 'error' });
  };

  const shareAddress = async () => {
    const lines = [`My ${symbol} address on ${networkName}:`, wallet.address];
    if (wallet.memo) lines.push(`Memo or tag (required): ${wallet.memo}`);
    lines.push(`Send only ${symbol}, and only on ${networkName}.`);
    try {
      await Share.share({ message: lines.join('\n') });
    } catch {
      showToast("Couldn't open sharing. Copy the address instead.", { tone: 'error' });
    }
  };

  return (
    <View style={styles.actions}>
      <Button label={copied ? 'Address copied' : 'Copy address'} onPress={() => void copyAddress()} testID="receive-copy" />
      <Button label="Share address" variant="secondary" onPress={() => void shareAddress()} testID="receive-share" />
    </View>
  );
}

const styles = StyleSheet.create({
  choose: { gap: spacing.sm, marginTop: spacing.sm },
  actions: { gap: spacing.sm },
});
