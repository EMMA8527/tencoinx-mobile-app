import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { DetailScreen } from '@/components/transaction/DetailScreen';
import { referenceFromParams } from '@/components/transaction/links';

/** A crypto buy or sale. Reads `reference`, or the older `refId` and `id`. */
export default function TradeTransactionDetailScreen() {
  const params = useLocalSearchParams<{ reference?: string; refId?: string; id?: string }>();
  return <DetailScreen kind="trade" reference={referenceFromParams(params)} />;
}
