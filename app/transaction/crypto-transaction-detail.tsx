import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { DetailScreen } from '@/components/transaction/DetailScreen';
import { referenceFromParams } from '@/components/transaction/links';

/** A crypto deposit or withdrawal. Reads `reference`, or the older `refId` and `id`. */
export default function CryptoTransactionDetailScreen() {
  const params = useLocalSearchParams<{ reference?: string; refId?: string; id?: string }>();
  return <DetailScreen kind="crypto" reference={referenceFromParams(params)} />;
}
