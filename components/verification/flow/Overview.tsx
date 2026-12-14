import React from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CircleHelp, CloudOff, IdCard, MapPin, Smartphone } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { HeroCard } from '@/components/ui/HeroCard';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { Skeleton } from '@/components/ui/Skeleton';
import { StatusChip, type StatusChipProps } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';
import { layout, radii, spacing } from '@/constants/layout';
import { useTheme } from '@/contexts/ThemeContext';
import { useOffline } from '@/hooks/useOffline';
import { maskPhone } from './phoneNumber';
import { StepItem } from './StepItem';
import { useTierLimits } from './useTierLimits';
import { nextStep, stepsDone, type VerificationSnapshot } from './verificationState';

const DEFAULT_REFUSAL =
  'Your documents could not be confirmed. Check that the details on your ID match your account, then try again.';

export interface OverviewProps {
  /** Null while the profile has not loaded. */
  snapshot: VerificationSnapshot | null;
  /** The check was sent and the server has no result yet. */
  waiting: boolean;
  /** The widget reported a problem: the check was not finished. */
  stopped: boolean;
  refreshing: boolean;
  refreshFailed: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onSupport: () => void;
  onVerifyPhone: () => void;
  onVerifyIdentity: () => void;
  onAddress: () => void;
  onCorrectName: () => void;
}

interface Standing {
  chip?: StatusChipProps;
  title: string;
  body: string;
}

function standingOf(snapshot: VerificationSnapshot, waiting: boolean): Standing {
  if (snapshot.identity === 'verified') {
    return {
      chip: { label: 'Verified', tone: 'success' },
      title: 'Your identity is verified',
      body: snapshot.phoneVerified
        ? 'There is nothing more you need to do.'
        : 'Verify your phone number too: money can only leave your account after that.',
    };
  }
  if (snapshot.identity === 'checking') {
    return {
      chip: { label: 'Being checked', tone: 'warning' },
      title: 'Your identity is being checked',
      body: snapshot.message ?? 'We will let you know once it is complete.',
    };
  }
  if (waiting) {
    return {
      chip: { label: 'Waiting', tone: 'warning' },
      title: 'Waiting for your result',
      body: 'Your details were sent. This screen updates by itself when the result arrives.',
    };
  }
  if (!snapshot.phoneVerified) {
    return {
      title: 'Start with your phone number',
      body: 'We text you a 6-digit code to confirm it. Your identity comes next.',
    };
  }
  if (snapshot.identity === 'refused') {
    return {
      chip: { label: 'Not verified', tone: 'danger' },
      title: 'We could not verify your identity',
      body: snapshot.message ?? DEFAULT_REFUSAL,
    };
  }
  return { title: 'Verify your identity next', body: 'You need a government ID and your phone camera.' };
}

function identityChip(snapshot: VerificationSnapshot, waiting: boolean): StatusChipProps {
  if (snapshot.identity === 'verified') return { label: 'Verified', tone: 'success' };
  if (snapshot.identity === 'checking') return { label: 'Being checked', tone: 'warning' };
  if (waiting) return { label: 'Waiting', tone: 'warning' };
  if (snapshot.identity === 'refused') return { label: 'Not verified', tone: 'danger' };
  return { label: 'Not started', tone: 'neutral' };
}

export function Overview(props: OverviewProps) {
  const { snapshot, refreshing, refreshFailed, onRefresh, onBack, onSupport } = props;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const limits = useTierLimits(snapshot?.countryCode ?? '', snapshot?.currencyCode ?? '');
  const offline = useOffline(limits.error);

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <View style={styles.fill}>
        <Screen
          testID="verification-overview"
          header={
            <ScreenBar
              title="Verification"
              onBack={onBack}
              action={{ icon: CircleHelp, accessibilityLabel: 'Contact support', onPress: onSupport }}
            />
          }
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.tint} colors={[colors.tint]} />
          }
          contentStyle={styles.body}
        >
          {offline ? (
            <ErrorBanner tone="offline" message="You're offline. Your status may be out of date." />
          ) : refreshFailed && snapshot ? (
            <ErrorBanner message="We could not load your latest status. Check your connection, then try again." onRetry={onRefresh} />
          ) : null}
          {snapshot ? (
            <Loaded {...props} snapshot={snapshot} limits={limits} />
          ) : refreshFailed ? (
            <View style={styles.failed}>
              <EmptyState
                icon={CloudOff}
                title="Your status did not load"
                body="Check your connection, then try again."
                actionLabel="Try again"
                onAction={onRefresh}
              />
            </View>
          ) : (
            <LoadingSteps />
          )}
        </Screen>
      </View>
      {snapshot ? (
        <Footer {...props} snapshot={snapshot} bottom={Math.max(insets.bottom, spacing.lg)} />
      ) : null}
    </View>
  );
}

function Loaded({
  snapshot,
  waiting,
  stopped,
  onAddress,
  limits,
}: OverviewProps & { snapshot: VerificationSnapshot; limits: { phone: string | null; identity: string | null } }) {
  const standing = standingOf(snapshot, waiting);
  const done = stepsDone(snapshot);
  const { address } = snapshot;

  return (
    <>
      {stopped ? (
        <ErrorBanner message="The identity check stopped before it finished. You can start it again." />
      ) : null}
      <HeroCard style={styles.hero}>
        <View style={styles.heroCopy}>
          {standing.chip ? <StatusChip {...standing.chip} /> : null}
          <View accessibilityLiveRegion="polite" style={styles.heroText}>
            <Text variant="title" accessibilityRole="header">
              {standing.title}
            </Text>
            <Text color="textSecondary">{standing.body}</Text>
          </View>
          {snapshot.identity === 'refused' && !waiting ? (
            <InfoLine text={`Your account name is ${snapshot.fullName}. It must match the name on your ID.`} />
          ) : null}
          {snapshot.identity === 'checking' && snapshot.nameEditable ? (
            <InfoLine
              tone="warning"
              text={`Your account name is ${snapshot.fullName}. If your ID shows it differently, correct it: this check is then cleared and you can verify again.`}
            />
          ) : null}
          <ProgressBar value={done} max={3} label="Steps done" valueText={`${done} of 3`} showLabel />
        </View>
      </HeroCard>

      <View style={styles.section}>
        <SectionHeader title="Your steps" />
      </View>
      <ListGroup>
        <StepItem
          icon={Smartphone}
          title="Phone number"
          status={snapshot.phoneVerified ? { label: 'Verified', tone: 'success' } : { label: 'Not verified', tone: 'neutral' }}
          detail={snapshot.phoneVerified && snapshot.phone ? maskPhone(snapshot.phone) : null}
          body="Needed to send money to other members, send crypto out, and before you verify your identity."
          // Once the identity is verified its higher limits apply instead
          limits={snapshot.identity === 'verified' ? null : limits.phone}
        />
        <StepItem
          icon={IdCard}
          title="Identity"
          status={identityChip(snapshot, waiting)}
          body="Needed to buy and sell crypto, get an account number, and withdraw to a bank or mobile money account."
          limits={limits.identity}
        />
        <StepItem
          icon={MapPin}
          title="Home address"
          status={address ? { label: 'Saved', tone: 'success' } : { label: 'Optional', tone: 'neutral' }}
          detail={address ? [address.address, address.city, address.state].filter(Boolean).join(', ') : null}
          body="Nothing is locked without it."
          action={{
            label: address ? 'Change address' : 'Add address',
            accessibilityLabel: address ? 'Change your home address' : 'Add your home address',
            onPress: onAddress,
          }}
        />
      </ListGroup>
      {limits.phone || limits.identity ? (
        <InfoLine text="Limits cover money you send, withdraw and spend on crypto. They reset at midnight UTC, and on the first of the month." />
      ) : null}
    </>
  );
}

function Footer({
  snapshot,
  waiting,
  refreshing,
  bottom,
  onRefresh,
  onVerifyPhone,
  onVerifyIdentity,
  onCorrectName,
}: OverviewProps & { snapshot: VerificationSnapshot; bottom: number }) {
  const { colors } = useTheme();
  const step = waiting ? 'wait' : nextStep(snapshot);
  // The address is optional, so it keeps its own quiet link and is never the gold action
  if (step === 'none' || step === 'address') return null;

  return (
    <View
      style={[styles.footer, { backgroundColor: colors.background, borderTopColor: colors.border, paddingBottom: bottom }]}
    >
      {step === 'phone' ? <Button label="Verify phone number" onPress={onVerifyPhone} testID="verify-phone" /> : null}
      {step === 'identity' ? <Button label="Verify identity" onPress={onVerifyIdentity} testID="verify-identity" /> : null}
      {step === 'retry-identity' ? <Button label="Try again" onPress={onVerifyIdentity} testID="retry-identity" /> : null}
      {step === 'wait' ? (
        <>
          {snapshot.identity === 'checking' && snapshot.nameEditable ? (
            <Button label="Correct my full name" onPress={onCorrectName} testID="correct-name" />
          ) : null}
          <Button variant="secondary" label="Check again" onPress={onRefresh} loading={refreshing} testID="check-again" />
        </>
      ) : null}
    </View>
  );
}

function LoadingSteps() {
  return (
    <View accessible accessibilityLabel="Loading your verification status" style={styles.body}>
      <Skeleton height={148} radius={radii.hero} />
      <View style={styles.section}>
        <Skeleton width={96} height={20} />
      </View>
      <Skeleton height={112} />
      <Skeleton height={112} />
      <Skeleton height={112} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { gap: layout.stackGap },
  failed: { paddingTop: spacing.xxxl * 3 },
  hero: { padding: layout.heroPadding },
  heroCopy: { gap: spacing.md, alignItems: 'stretch' },
  heroText: { gap: spacing.xs },
  section: { marginTop: layout.sectionGap - layout.stackGap },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: layout.hairline,
  },
});
