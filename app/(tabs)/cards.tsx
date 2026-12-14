import React from 'react';
import CardsComingSoon from '@/components/CardsComingSoon';
import { CardsScreen } from '@/components/cards/CardsScreen';
import { CARDS_COMING_SOON } from '@/constants/cards';

/** The Card tab. Until a card issuing partner is live the flag keeps it on the coming soon screen. */
export default function CardsTab() {
  return CARDS_COMING_SOON ? <CardsComingSoon /> : <CardsScreen />;
}
