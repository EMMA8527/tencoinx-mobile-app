// TEMPORARY, never committed: shows the behind-the-flag card screens from dev/ui/cards while they are checked. Deleted by the Lead.
import React from 'react';
import { useLocalSearchParams } from 'expo-router';
import { CardsScreen } from '@/components/cards/CardsScreen';
import { DeliveryAddressScreen } from '@/components/cards/DeliveryAddressScreen';
import { RequestCardScreen } from '@/components/cards/RequestCardScreen';
import { installDevCards, installNoCards } from '@/dev/ui/cards/install';

/** /cards/zz-preview?screen=cards|request|delivery&scenario=default|frozen|empty|loading|offline|failed|none ... */
export default function CardsPreview() {
  const { screen, scenario } = useLocalSearchParams<{ screen?: string; scenario?: string }>();
  // Installed during the first render, before any screen asks for data
  const installed = React.useRef(false);
  if (!installed.current) {
    installed.current = true;
    if (scenario === 'none') installNoCards();
    else installDevCards(scenario ?? 'default');
  }
  if (screen === 'request') return <RequestCardScreen />;
  if (screen === 'delivery') return <DeliveryAddressScreen />;
  return <CardsScreen />;
}
