import React from 'react';
import { Redirect } from 'expo-router';
import { DeliveryAddressScreen } from '@/components/cards/DeliveryAddressScreen';
import { CARDS_COMING_SOON } from '@/constants/cards';

/** Where to deliver a physical card. Until a card issuing partner is live the flag sends anyone who lands here to the Card tab. */
export default function DeliveryAddressRoute() {
  return CARDS_COMING_SOON ? <Redirect href="/cards" /> : <DeliveryAddressScreen />;
}
