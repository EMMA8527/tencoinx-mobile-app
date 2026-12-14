import React from 'react';
import { Redirect } from 'expo-router';
import { RequestCardScreen } from '@/components/cards/RequestCardScreen';
import { CARDS_COMING_SOON } from '@/constants/cards';

/** Request a card. Until a card issuing partner is live the flag sends anyone who lands here to the Card tab. */
export default function RequestCardRoute() {
  return CARDS_COMING_SOON ? <Redirect href="/cards" /> : <RequestCardScreen />;
}
