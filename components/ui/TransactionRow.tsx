import React from 'react';
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, type LucideIcon } from 'lucide-react-native';
import { ListRow, type ListRowValueTone } from './ListRow';
import type { StatusChipProps } from './StatusChip';

/** `in`: money arrives (receive, deposit, sell proceeds). `out`: money leaves (send, withdraw, buy). `exchange`: one asset for another. */
export type TransactionDirection = 'in' | 'out' | 'exchange';

export interface TransactionRowProps {
  direction: TransactionDirection;
  /** "Sent to Emma Paul", "Bought Bitcoin". */
  title: string;
  /** Already formatted: "Today, 2:12 PM". */
  time: string;
  /** Already formatted with sign and currency: "+₦5,000.00", "-$12.50". The server's figure, never computed here. */
  amount: string;
  /** The status word and its tone. A failed or cancelled row (`danger`) greys its amount: nothing moved. */
  status?: StatusChipProps;
  /** Opens the detail. No chevron: the amount sits where it would be. */
  onPress?: () => void;
  testID?: string;
}

const ICONS: Record<TransactionDirection, LucideIcon> = {
  in: ArrowDownLeft,
  out: ArrowUpRight,
  exchange: ArrowLeftRight,
};

const DIRECTION_WORD: Record<TransactionDirection, string> = {
  in: 'money in',
  out: 'money out',
  exchange: 'exchange',
};

function amountTone(direction: TransactionDirection, status: StatusChipProps | undefined): ListRowValueTone {
  // A failed credit never arrived, so it must not read as green money
  if (status?.tone === 'danger') return 'muted';
  return direction === 'in' ? 'success' : 'default';
}

/**
 * A transaction in a list: direction icon, title, time, the amount (credits in `success`) and the status under it.
 * Presentational only. Place it inside a `ListGroup`.
 */
export function TransactionRow({ direction, title, time, amount, status, onPress, testID }: TransactionRowProps) {
  const spoken = [title, DIRECTION_WORD[direction], amount, time, status?.label].filter(Boolean).join(', ');

  return (
    <ListRow
      testID={testID}
      icon={ICONS[direction]}
      title={title}
      subtitle={time}
      value={amount}
      valueTone={amountTone(direction, status)}
      status={status}
      onPress={onPress}
      chevron={false}
      accessibilityLabel={spoken}
    />
  );
}
