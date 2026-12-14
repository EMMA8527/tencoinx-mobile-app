import React from 'react';
import { StyleSheet, View } from 'react-native';
import { TriangleAlert } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { CopyField } from '@/components/ui/CopyField';
import { HeroCard } from '@/components/ui/HeroCard';
import { QrCode } from '@/components/ui/QrCode';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { AddressGroups } from './AddressGroups';
import { CoinMark } from './CoinMark';
import type { CoinNetwork, DepositWallet } from './transferData';

const QR_SIZE = 208;

/** The network, as large as the address it belongs to: choosing the wrong one is how deposits get lost. */
function NetworkHeading({ symbol, network }: { symbol: string; network: CoinNetwork }) {
  return (
    <View accessible accessibilityRole="header" accessibilityLabel={`${network.name} network. Receive ${symbol} only.`} style={styles.heading}>
      <CoinMark uri={network.logo} name={network.name} />
      <View style={styles.headingCopy}>
        <Text variant="caption" color="textSecondary" importantForAccessibility="no">
          {`Your ${symbol} address on${network.isTestnet ? ' the test network' : ''}`}
        </Text>
        <Text variant="title" color="primaryLight" numberOfLines={2} importantForAccessibility="no">
          {network.name}
        </Text>
      </View>
    </View>
  );
}

export interface DepositAddressProps {
  symbol: string;
  network: CoinNetwork;
  /** Null while the address is being fetched or made. */
  wallet: DepositWallet | null;
  /** Said under the skeleton while there is no address. */
  waitingText: string;
}

/** The address on one network: the network, the code, the address in groups, and the memo when there is one. */
export function DepositAddress({ symbol, network, wallet, waitingText }: DepositAddressProps) {
  return (
    <HeroCard style={styles.hero}>
      <View style={styles.content}>
        <NetworkHeading symbol={symbol} network={network} />
        {wallet ? (
          <>
            <QrCode
              value={wallet.address}
              size={QR_SIZE}
              accessibilityLabel={`QR code for your ${symbol} address on ${network.name}`}
            />
            <AddressGroups address={wallet.address} label={`Your ${symbol} address on ${network.name}`} align="center" />
            {wallet.memo ? (
              <View style={styles.memo}>
                <Text variant="bodyStrong">Memo or tag (required)</Text>
                <CopyField value={wallet.memo} copyLabel="Copy memo or tag" copiedMessage="Memo copied" />
                <Text color="warning">The sender must add this memo as well as the address, or the deposit may be lost.</Text>
              </View>
            ) : null}
          </>
        ) : (
          <View accessible accessibilityRole="progressbar" accessibilityLabel={waitingText} style={styles.waiting}>
            <Skeleton width={QR_SIZE} height={QR_SIZE} radius={radii.card} />
            <Skeleton width="80%" height={20} />
            <Skeleton width="55%" height={20} />
            <Text color="textSecondary" align="center">
              {waitingText}
            </Text>
          </View>
        )}
      </View>
    </HeroCard>
  );
}

/** The warning that matters, in body size, next to the address. */
export function DepositWarning({ symbol, networkName }: { symbol: string; networkName: string }) {
  const { colors } = useTheme();
  const title = `Only send ${symbol} on ${networkName}`;
  const body = `Any other coin, or ${symbol} on another network, may be lost for good.`;
  return (
    <Card accessible accessibilityLabel={`Warning. ${title}. ${body}`} style={styles.warning}>
      <TriangleAlert size={20} color={colors.warning} strokeWidth={1.75} />
      <View style={styles.warningCopy}>
        <Text variant="headline" importantForAccessibility="no">
          {title}
        </Text>
        <Text color="textSecondary" importantForAccessibility="no">
          {body}
        </Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  hero: { padding: layout.heroPadding },
  content: { alignItems: 'center', gap: spacing.lg },
  heading: { alignSelf: 'stretch', flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headingCopy: { flex: 1, minWidth: 0 },
  memo: { alignSelf: 'stretch', gap: spacing.sm },
  waiting: { alignSelf: 'stretch', alignItems: 'center', gap: spacing.md },
  warning: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md, padding: layout.cardPadding },
  warningCopy: { flex: 1, gap: spacing.xs },
});
