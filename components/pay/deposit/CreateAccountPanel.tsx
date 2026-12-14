import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Clock, Landmark, ShieldCheck } from 'lucide-react-native';
import { layout, spacing } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { Text } from '@/components/ui/Text';
import type { CreateAccountState } from './useDepositAccount';

export interface CreateAccountPanelProps {
  state: CreateAccountState;
  phoneVerified: boolean;
  /** Nigeria's accounts are bound to the BVN or NIN the customer verified with. */
  sharesIdNumber: boolean;
}

/** No account yet: what it is, what is shared to open it, and how the last attempt went. The button is the screen's footer. */
export function CreateAccountPanel({ state, phoneVerified, sharesIdNumber }: CreateAccountPanelProps) {
  return (
    <View style={styles.stack}>
      {state.kind === 'refused' ? <ErrorBanner message={state.message} /> : null}
      {state.kind === 'unconfirmed' ? (
        <NoticeCard
          icon={Clock}
          title="We're still checking"
          body="We couldn't confirm that your account was opened. Wait a moment, then check again."
        />
      ) : null}
      <Card>
        <EmptyState
          icon={Landmark}
          title="Get your own account number"
          body="Transfer to it from any bank and the money lands in your TENCOINX wallet."
        />
      </Card>
      <Card style={styles.consent}>
        <Text variant="bodyStrong">What we share to open it</Text>
        <Text color="textSecondary">
          {`Your verified name, email, phone number${sharesIdNumber ? ' and your BVN or NIN' : ''} go to Flutterwave, our payment partner. The account opens in your verified name.`}
        </Text>
        <InfoLine
          icon={ShieldCheck}
          text={
            phoneVerified
              ? 'You already gave us these details when you verified. There is nothing to type.'
              : 'Verify your phone number first. It takes one code.'
          }
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  consent: { padding: layout.cardPadding, gap: spacing.sm },
});
