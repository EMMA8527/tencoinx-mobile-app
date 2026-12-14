import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Ellipsis, MessageCircle, MessageSquare, QrCode as QrIcon, Send, Share, type LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { useToast } from '@/hooks/useToast';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyButton, CopyField } from '@/components/ui/CopyField';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { IconWell } from '@/components/ui/IconWell';
import { PressableScale } from '@/components/ui/PressableScale';
import { Skeleton } from '@/components/ui/Skeleton';
import { Text } from '@/components/ui/Text';
import { QrSheet } from './QrSheet';
import { shareToTarget, shareWithSystemSheet, type ShareOutcome } from './share';
import type { Invitation, ShareTarget } from './shareLinks';

export type ReferralCodeCardState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error'; readonly onRetry: () => void }
  | { readonly kind: 'ready'; readonly invitation: Invitation };

export interface ReferralCodeCardProps {
  state: ReferralCodeCardState;
  /** Why inviting is closed (programme paused, account not eligible): Share is disabled and the reason is shown by the screen. */
  sharingBlocked?: boolean;
}

interface TargetSpec {
  readonly id: ShareTarget | 'more';
  readonly label: string;
  readonly icon: LucideIcon;
  readonly accessibilityLabel: string;
}

// Neutral icons: brand logos and their colours are not part of the palette
const TARGETS: readonly TargetSpec[] = [
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, accessibilityLabel: 'Share on WhatsApp' },
  { id: 'telegram', label: 'Telegram', icon: Send, accessibilityLabel: 'Share on Telegram' },
  { id: 'sms', label: 'SMS', icon: MessageSquare, accessibilityLabel: 'Share by SMS' },
  { id: 'more', label: 'More', icon: Ellipsis, accessibilityLabel: 'More ways to share' },
];

/** The code, the link and every way to send them. One gold button: Share invitation. */
export function ReferralCodeCard({ state, sharingBlocked = false }: ReferralCodeCardProps) {
  const { colors } = useTheme();
  const toast = useToast();
  const [qrOpen, setQrOpen] = useState(false);
  const ready = state.kind === 'ready';
  const canShare = ready && !sharingBlocked;

  const report = useCallback(
    (outcome: ShareOutcome) => {
      // Closing the sheet says nothing; only a real failure does
      if (outcome === 'failed') toast("Couldn't open sharing. Copy your link and send it instead.");
    },
    [toast],
  );

  const shareAll = useCallback(() => {
    if (state.kind === 'ready') void shareWithSystemSheet(state.invitation).then(report);
  }, [report, state]);

  const shareTo = useCallback(
    (target: TargetSpec['id']) => {
      if (state.kind !== 'ready') return;
      const send = target === 'more' ? shareWithSystemSheet(state.invitation) : shareToTarget(target, state.invitation);
      void send.then(report);
    },
    [report, state],
  );

  return (
    <Card style={styles.card}>
      {state.kind === 'error' ? (
        <ErrorBanner
          message="We couldn't load your code. Check your connection and try again."
          onRetry={state.onRetry}
        />
      ) : (
        <>
          <View style={styles.codeRow}>
            <Text variant="bodyStrong" style={styles.codeLabel}>
              Your referral code
            </Text>
            {state.kind === 'ready' ? (
              <CopyField
                value={state.invitation.code}
                copyLabel="Copy referral code"
                copiedMessage="Referral code copied"
                style={styles.codeField}
              />
            ) : (
              <Skeleton width={150} height={40} radius={radii.tile} />
            )}
          </View>
          <View style={styles.linkBlock}>
            <Text variant="bodyStrong">Your referral link</Text>
            {state.kind === 'ready' ? (
              <LinkField link={state.invitation.link} />
            ) : (
              <Skeleton height={40} radius={radii.tile} />
            )}
          </View>
        </>
      )}

      <View style={styles.actions}>
        <Button label="Share invitation" icon={Share} onPress={shareAll} disabled={!canShare} style={styles.share} />
        <PressableScale
          accessibilityLabel="Show QR code"
          disabled={!canShare}
          onPress={() => setQrOpen(true)}
          style={canShare ? undefined : styles.dim}
          contentStyle={[styles.qr, { borderColor: colors.borderStrong }]}
        >
          <QrIcon size={20} color={colors.text} strokeWidth={1.75} />
        </PressableScale>
      </View>

      <View style={styles.targets}>
        {TARGETS.map((target) => (
          <PressableScale
            key={target.id}
            accessibilityLabel={target.accessibilityLabel}
            disabled={!canShare}
            onPress={() => shareTo(target.id)}
            style={[styles.target, canShare ? null : styles.dim]}
          >
            <View style={styles.targetInner}>
              <IconWell icon={target.icon} size="lg" />
              <Text variant="caption" color="textSecondary" importantForAccessibility="no">
                {target.label}
              </Text>
            </View>
          </PressableScale>
        ))}
      </View>

      {state.kind === 'ready' ? (
        <QrSheet visible={qrOpen} onClose={() => setQrOpen(false)} invitation={state.invitation} />
      ) : null}
    </Card>
  );
}

/** The link as the design shows it, without "https://"; what is copied is the whole link. Same field as CopyField. */
function LinkField({ link }: { link: string }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.link, { backgroundColor: colors.inputBg, borderColor: colors.borderStrong }]}>
      <Text variant="body" numberOfLines={1} ellipsizeMode="middle" style={styles.linkText} accessibilityLabel={link}>
        {link.replace(/^https?:\/\//, '')}
      </Text>
      <CopyButton value={link} label="Copy referral link" copiedMessage="Referral link copied" />
    </View>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 40,
    paddingLeft: layout.cardPadding,
    borderRadius: radii.tile,
    borderWidth: layout.hairline,
    minWidth: 0,
  },
  linkText: { flex: 1, minWidth: 0 },
  card: { padding: layout.cardPadding, gap: spacing.md },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  codeLabel: { flexShrink: 1 },
  codeField: { width: 152 },
  linkBlock: { gap: spacing.sm },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  share: { flex: 1 },
  qr: {
    width: 48,
    height: 48,
    borderRadius: radii.button,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  targets: { flexDirection: 'row', justifyContent: 'space-between' },
  target: { flex: 1, minHeight: layout.touchTarget },
  targetInner: { alignItems: 'center', gap: 4 },
  dim: { opacity: 0.4 },
});
