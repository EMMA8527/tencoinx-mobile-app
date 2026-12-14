import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { DetailScreen } from '@/components/transaction/DetailScreen';
import { referenceFromParams } from '@/components/transaction/links';

/** A money transaction (deposit, withdrawal, transfer). Reads `reference`, or the older `txId` the Pay tab still sends. */
export default function FiatReceiptScreen() {
  const params = useLocalSearchParams<{ reference?: string; txId?: string }>();
  return <DetailScreen kind="money" reference={referenceFromParams(params)} />;
}
