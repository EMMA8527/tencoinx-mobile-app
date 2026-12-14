import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AlertTriangle, Clock, RefreshCw, ShieldAlert, type LucideIcon } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CopyButton } from '@/components/ui/CopyField';
import { DetailRows } from '@/components/ui/DetailRows';
import { FormScreen } from '@/components/ui/FormScreen';
import { HeroCard } from '@/components/ui/HeroCard';
import { IconWell } from '@/components/ui/IconWell';
import { InfoLine } from '@/components/ui/InfoLine';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { ResultState } from '@/components/ui/ResultState';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { StepFlow, type Step } from '@/components/ui/StepFlow';
import { Text } from '@/components/ui/Text';
import { layout, spacing } from '@/constants/layout';
import {
  addedCharges,
  formatCountdown,
  formatCrypto,
  formatFiat,
  orderPhase,
  priceChange,
  secondsLeft,
  trimZeros,
  type OrderPhase,
  type PaymentStep,
  type SavedOrder,
} from './order';
import { PaymentStepView } from './PaymentStepView';
import { useNow } from './useNow';

export interface OrderViewProps {
  saved: SavedOrder;
  currencySymbol: string;
  /** The last status check failed: the order shown may be behind. */
  checkError: unknown;
  checking: boolean;
  onCheck: () => void;
  onMarkSent: () => void;
  onBack: () => void;
  onBuyAgain: () => void;
  onSupport: () => void;
}

/** An order from its payment details to its outcome. Everything shown comes from the server's order. */
export function OrderView(props: OrderViewProps) {
  const { saved, currencySymbol, onBack, onBuyAgain, onSupport } = props;
  const { order } = saved;
  const now = useNow(order.status === 'pending' && order.payment !== null && order.payment.expiresAt !== null);
  const phase = orderPhase(saved, now);
  const crypto = formatCrypto(order.cryptoAmount, order.cryptoCurrency);

  switch (phase) {
    case 'completed':
      return (
        <ResultState
          testID="buy-completed"
          status="success"
          title={`Bought ${order.cryptoCurrency}`}
          amount={crypto}
          body="It was sent to your TENCOINX wallet."
          primary={{ label: 'Done', onPress: onBack }}
          secondary={{ label: 'Buy more', onPress: onBuyAgain }}
        >
          <OrderRows saved={saved} symbol={currencySymbol} />
        </ResultState>
      );
    case 'expired':
      return (
        <ResultState
          testID="buy-expired"
          status="failed"
          title="Order expired"
          body="We received no payment for it. Don't send money to its account now. If you already did, contact support with the order reference."
          primary={{ label: 'Start a new order', onPress: onBuyAgain }}
          secondary={{ label: 'Contact support', onPress: onSupport }}
        >
          <OrderRows saved={saved} symbol={currencySymbol} />
        </ResultState>
      );
    case 'failed':
      return (
        <ResultState
          testID="buy-failed"
          status="failed"
          title="Order not completed"
          body="If you paid, the payment will be returned. Contact support with the order reference if you need help."
          primary={{ label: 'Start a new order', onPress: onBuyAgain }}
          secondary={{ label: 'Contact support', onPress: onSupport }}
        >
          <OrderRows saved={saved} symbol={currencySymbol} />
        </ResultState>
      );
    case 'pay':
    case 'sent':
    case 'closed':
    case 'confirming':
      return <OpenOrder {...props} phase={phase} now={now} />;
  }
}

type OpenPhase = Extract<OrderPhase, 'pay' | 'sent' | 'closed' | 'confirming'>;

const TITLES: Record<OpenPhase, string> = {
  pay: 'Pay for your order',
  sent: 'Waiting for your transfer',
  closed: 'Time is up',
  confirming: 'Payment received',
};

function OpenOrder({ phase, now, ...props }: OrderViewProps & { phase: OpenPhase; now: number }) {
  const { saved, currencySymbol, checkError, checking } = props;
  const { order } = saved;
  const { payment } = order;
  const payable = phase === 'pay' || phase === 'sent';

  return (
    <FormScreen
      testID={`buy-order-${phase}`}
      header={
        <>
          <ScreenBar title={TITLES[phase]} subtitle={`Order ${order.reference}`} onBack={props.onBack} />
          <OfflineBanner error={checkError} message="You're offline. This order may have moved on." style={styles.banner} />
        </>
      }
      footer={
        <>
          {phase === 'pay' && payment ? (
            <Button label="I've sent the money" onPress={props.onMarkSent} testID="buy-mark-sent" />
          ) : (
            <Button label="Check now" onPress={props.onCheck} loading={checking} testID="buy-check" />
          )}
          <Button label="Start another order" variant="text" onPress={props.onBuyAgain} style={styles.another} />
        </>
      }
      contentStyle={styles.content}
    >
      {payable && payment ? (
        <>
          <PriceNotice saved={saved} />
          <AmountDue payment={payment} symbol={currencySymbol} now={now} />
          <PaymentNotice
            icon={ShieldAlert}
            title="Exact amount, from your own account"
            body="A transfer of any other amount is rejected. The bank account you pay from must be in your verified name: money from someone else's account is refused and returned."
          />
          <PaymentStepView payment={payment} />
        </>
      ) : null}
      {payable && !payment ? (
        <PaymentNotice
          icon={AlertTriangle}
          title="We can't show how to pay this order"
          body="Don't send any money for it. Leave it to expire, then start a new order."
        />
      ) : null}
      {phase === 'closed' ? (
        <PaymentNotice
          icon={Clock}
          title="Don't send money to this account now"
          body="The time to pay has passed. If you already paid, keep this order: we are still checking for your transfer."
        />
      ) : null}
      {phase === 'pay' ? null : (
        <View style={styles.section}>
          <SectionHeader title="Progress" />
          <Card style={styles.card}>
            <StepFlow accessibilityLabel="Order progress" steps={progress(phase, order.cryptoCurrency)} />
          </Card>
          <InfoLine text="This page updates by itself. You can leave it and come back." />
        </View>
      )}
      <View style={styles.section}>
        <SectionHeader title="Your order" />
        <OrderRows saved={saved} symbol={currencySymbol} />
      </View>
    </FormScreen>
  );
}

function progress(phase: Exclude<OpenPhase, 'pay'>, ticker: string): Step[] {
  const arrived = phase === 'confirming';
  return [
    { title: 'Order placed', state: 'done' },
    {
      title: arrived ? 'Transfer received' : 'Waiting for your transfer',
      description: arrived ? undefined : 'We have not seen it yet.',
      state: arrived ? 'done' : 'current',
    },
    {
      title: `${ticker} to your wallet`,
      description: arrived ? 'Being sent to your TENCOINX wallet.' : undefined,
      state: arrived ? 'current' : 'waiting',
    },
  ];
}

/** The screen's one figure: what to send, to the last kobo, and how long is left. */
function AmountDue({ payment, symbol, now }: { payment: PaymentStep; symbol: string; now: number }) {
  const left = secondsLeft(payment.expiresAt, now);
  return (
    <HeroCard style={styles.hero} testID="buy-amount-due">
      <Text variant="body" color="textSecondary">
        Send exactly
      </Text>
      <View style={styles.due}>
        <Text
          variant="display"
          color="primaryLight"
          tabular
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={styles.figure}
        >
          {formatFiat(payment.amount, symbol)}
        </Text>
        <CopyButton value={trimZeros(payment.amount)} label="Copy amount" copiedMessage="Amount copied" testID="buy-copy-amount" />
      </View>
      {left === null ? (
        <InfoLine icon={Clock} text="Pay soon: this account closes after a limited time." />
      ) : (
        <View
          accessible
          accessibilityRole="timer"
          accessibilityLabel={`Time left to pay, ${Math.ceil(left / 60)} minutes`}
          style={styles.timer}
        >
          <Text variant="caption" color="textSecondary">
            Time left to pay
          </Text>
          <Text variant="figure" color={left <= 300 ? 'warning' : 'text'}>
            {formatCountdown(left)}
          </Text>
        </View>
      )}
    </HeroCard>
  );
}

/** The price can move between the review and the order. Nothing is paid yet, so the customer can still say no. */
function PriceNotice({ saved }: { saved: SavedOrder }) {
  const change = priceChange(saved);
  if (change === null) return null;
  const ticker = saved.order.cryptoCurrency;
  return (
    <PaymentNotice
      icon={RefreshCw}
      title={change === 'less' ? 'You get less than you reviewed' : 'You get more than you reviewed'}
      body={`The price changed when the order was placed. You now get ${formatCrypto(saved.order.cryptoAmount, ticker)}, not ${formatCrypto(saved.quotedCrypto, ticker)}. If you don't want that, don't pay: the order will expire.`}
    />
  );
}

/** What must be read before money is sent: body size, where NoticeCard's 11 pt is for secondary text (DESIGN.md 3). */
function PaymentNotice({ icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <Card accessible accessibilityLabel={`${title}. ${body}`} style={styles.notice}>
      <IconWell icon={icon} tone="gold" />
      <View style={styles.noticeCopy}>
        <Text variant="headline">{title}</Text>
        <Text color="textSecondary">{body}</Text>
      </View>
    </Card>
  );
}

function OrderRows({ saved, symbol }: { saved: SavedOrder; symbol: string }) {
  const { order, networkName } = saved;
  const charges = addedCharges(order);
  return (
    <DetailRows
      rows={[
        { label: 'You get', value: formatCrypto(order.cryptoAmount, order.cryptoCurrency) },
        { label: 'Network', value: networkName },
        { label: 'Amount', value: formatFiat(order.fiatAmount, symbol) },
        { label: 'Fee and VAT', value: charges === null ? null : formatFiat(charges, symbol) },
        {
          label: 'Order reference',
          value: order.reference,
          copyLabel: 'Copy order reference',
          copiedMessage: 'Order reference copied',
          overflow: 'middle',
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  banner: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.sm },
  content: { paddingTop: spacing.sm },
  section: { gap: spacing.xs },
  notice: { flexDirection: 'row', gap: spacing.md, padding: layout.cardPadding },
  noticeCopy: { flex: 1, gap: spacing.xs },
  card: { padding: layout.cardPadding },
  hero: { padding: layout.heroPadding, gap: spacing.xs },
  due: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  figure: { flex: 1 },
  timer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  another: { alignSelf: 'center' },
});
