import React from 'react';
import { Headset, ReceiptText } from 'lucide-react-native';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';

export interface DepositHelpProps {
  onOpenHistory: () => void;
  onOpenSupport: () => void;
}

/** What to do when a transfer has left the bank and the balance has not moved. */
export function DepositHelp({ onOpenHistory, onOpenSupport }: DepositHelpProps) {
  return (
    <ListGroup
      header="Money not arrived?"
      footer="First check with your bank that the transfer went through. Then send support the amount, the time and the bank's transfer reference."
    >
      <ListRow icon={ReceiptText} title="Check your transactions" onPress={onOpenHistory} testID="deposit-history" />
      <ListRow icon={Headset} title="Contact support" onPress={onOpenSupport} testID="deposit-support" />
    </ListGroup>
  );
}
