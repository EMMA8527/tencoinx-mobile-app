import { installCardsApi } from '@/components/cards/cardsApi';
import { DEV_SCENARIOS, devCardsApi, type DevScenario } from './devCardsApi';

const isScenario = (value: string): value is DevScenario => DEV_SCENARIOS.some((scenario) => scenario === value);

/** Feeds the card screens from made-up data. The scenario names a state: "frozen", "empty", "loading", "offline"... */
export function installDevCards(scenario: string): void {
  installCardsApi(devCardsApi(isScenario(scenario) ? scenario : 'default'));
}

/** Leaves the screens with no issuer, as in the app today: they show their error state. */
export function installNoCards(): void {
  installCardsApi(null);
}
