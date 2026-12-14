/**
 * Development only: a CardsApi that answers from made-up data, so the card screens can be looked at before an issuer
 * exists. Never imported by the app's own code (only by the preview route in `dev/ui/routes`).
 * Nothing here is a real card, price, fee or limit.
 */
import type { CardsApi } from '@/components/cards/cardsApi';
import type {
  CardActivityItem,
  CardFigures,
  CardQuote,
  CardRequest,
  CardRequestDraft,
  CardRequestOptions,
  CardSummary,
  DeliveryOptions,
  Money,
} from '@/components/cards/types';

export type DevScenario =
  | 'default'
  | 'frozen'
  | 'empty'
  | 'loading'
  | 'offline'
  | 'failed'
  | 'partial'
  | 'unverified'
  | 'no-requests'
  | 'save-fails'
  | 'unknown-outcome';

export const DEV_SCENARIOS: readonly DevScenario[] = [
  'default',
  'frozen',
  'empty',
  'loading',
  'offline',
  'failed',
  'partial',
  'unverified',
  'no-requests',
  'save-fails',
  'unknown-outcome',
];

const usd = (amount: string): Money => ({ amount, currency: 'USD' });
const never = <T,>(): Promise<T> => new Promise<T>(() => undefined);
const later = async <T,>(value: T, ms = 250): Promise<T> => {
  await new Promise((done) => setTimeout(done, ms));
  return value;
};

class DevHttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const VIRTUAL: CardSummary = { id: 'dev-card-1', kind: 'virtual', network: 'Visa', last4: '6789', holderName: 'Emma Paul', status: 'active' };
const PHYSICAL: CardSummary = { id: 'dev-card-2', kind: 'physical', network: 'Mastercard', last4: '3456', holderName: 'Emma Paul', status: 'active' };

const FIGURES: Record<string, CardFigures> = {
  'dev-card-1': { balance: usd('1250.00'), dailyLimit: usd('2000.00'), monthlyLimit: usd('10000.00') },
  'dev-card-2': { balance: usd('420.00'), dailyLimit: usd('2000.00'), monthlyLimit: usd('10000.00') },
};

const ACTIVITY: readonly CardActivityItem[] = [
  { id: 'a1', title: 'Sample store', direction: 'out', amount: usd('15.99'), status: 'completed', occurredAt: '2026-12-12T14:12:00Z' },
  { id: 'a2', title: 'Card funding', direction: 'in', amount: usd('500.00'), status: 'completed', occurredAt: '2026-12-11T09:30:00Z' },
  { id: 'a3', title: 'Sample service', direction: 'out', amount: usd('24.30'), status: 'declined', occurredAt: '2026-12-10T18:45:00Z' },
];

const REQUESTS: readonly CardRequest[] = [
  { id: 'r1', kind: 'physical', network: 'Visa', status: 'under_review', requestedAt: '2026-12-14T08:00:00Z', arrivalEstimate: null, declineReason: null },
  { id: 'r2', kind: 'physical', network: 'Mastercard', status: 'on_its_way', requestedAt: '2026-12-11T08:00:00Z', arrivalEstimate: '2 to 5 business days', declineReason: null },
  {
    id: 'r3',
    kind: 'physical',
    network: 'Visa',
    status: 'declined',
    requestedAt: '2026-12-08T08:00:00Z',
    arrivalEstimate: null,
    declineReason: "The issuer couldn't confirm your delivery address. Check it and request again.",
  },
];

const OPTIONS: CardRequestOptions = {
  fees: [
    { value: '$3.00', label: 'Card creation' },
    { value: '1%', label: 'Funding fee, above $100' },
    { value: '$1.00', label: 'Declined payment' },
  ],
  feeNotes: ['The declined payment fee applies when a payment is declined because the card has too little money.'],
  verified: true,
  countries: [
    {
      code: 'US',
      name: 'United States',
      currencies: [
        {
          code: 'USD',
          name: 'US dollar',
          networks: [
            { id: 'visa', name: 'Visa', unavailableReason: null },
            { id: 'mastercard', name: 'Mastercard', unavailableReason: null },
            { id: 'verve', name: 'Verve', unavailableReason: 'Not available for USD cards' },
            { id: 'afrigo', name: 'AfriGO', unavailableReason: null },
          ],
          kinds: [
            { kind: 'virtual', unavailableReason: null },
            { kind: 'physical', unavailableReason: null },
          ],
        },
      ],
    },
  ],
  availableBalance: usd('1250.00'),
  funding: { min: usd('5.00'), max: usd('2000.00'), quickAmounts: ['50', '100', '200', '500'], defaultAmount: '100.00', note: 'A 1% funding fee applies to amounts above $100.' },
  terms: { version: 'dev-1', url: 'https://example.com/card-terms' },
};

const DELIVERY: DeliveryOptions = {
  countries: [
    {
      code: 'NG',
      name: 'Nigeria',
      dialCode: '+234',
      flag: '🇳🇬',
      nationalNumberLength: 10,
      deliveryTime: '2 to 5 business days within Nigeria.',
      unavailableReason: null,
      states: [
        { name: 'Lagos', cities: ['Ikeja', 'Lekki', 'Surulere', 'Yaba'] },
        { name: 'Abuja', cities: ['Garki', 'Maitama', 'Wuse'] },
      ],
    },
  ],
};

/** A made-up price: the same sums a server would do, on integer cents. */
function quoteFor(draft: CardRequestDraft): CardQuote {
  const [whole = '0', fraction = ''] = draft.fundingAmount.split('.');
  const cents = BigInt(whole + fraction.padEnd(2, '0').slice(0, 2));
  const creation = BigInt(300);
  const fee = cents > BigInt(10000) ? cents / BigInt(100) : BigInt(0);
  const money = (value: bigint): Money => usd(`${value / BigInt(100)}.${String(value % BigInt(100)).padStart(2, '0')}`);
  return {
    lines: [
      { label: 'Card creation', amount: money(creation) },
      { label: 'Card funding', amount: money(cents) },
      { label: 'Funding fee', amount: money(fee) },
    ],
    total: money(creation + cents + fee),
    note: null,
  };
}

/** The scenario decides what answers, what fails and what never finishes. */
export function devCardsApi(scenario: DevScenario): CardsApi {
  const frozen = new Set<string>(scenario === 'frozen' ? [PHYSICAL.id] : []);
  const guard = <T,>(value: T, ms?: number): Promise<T> => {
    if (scenario === 'loading') return never<T>();
    if (scenario === 'offline') return Promise.reject(new TypeError('Network request failed'));
    if (scenario === 'failed') return Promise.reject(new DevHttpError(500, 'Request failed: 500'));
    return later(value, ms);
  };
  const withStatus = (card: CardSummary): CardSummary => ({ ...card, status: frozen.has(card.id) ? 'frozen' : 'active' });

  return {
    listCards: () => guard(scenario === 'empty' ? [] : [VIRTUAL, PHYSICAL].map(withStatus)),
    getFigures: (cardId) =>
      scenario === 'partial' ? Promise.reject(new DevHttpError(500, 'Request failed: 500')) : guard(FIGURES[cardId] ?? FIGURES['dev-card-1']!),
    listActivity: () => guard(ACTIVITY),
    listRequests: () => guard(scenario === 'no-requests' ? [] : REQUESTS),
    setFrozen: async (cardId, next) => {
      await guard(null, 600);
      if (next) frozen.add(cardId);
      else frozen.delete(cardId);
      return withStatus([VIRTUAL, PHYSICAL].find((card) => card.id === cardId) ?? VIRTUAL);
    },
    getRequestOptions: () => guard(scenario === 'unverified' ? { ...OPTIONS, verified: false } : OPTIONS),
    quoteRequest: (draft) => guard(quoteFor(draft), 200),
    getDeliveryOptions: () => guard(DELIVERY),
    saveDeliveryAddress: () =>
      scenario === 'save-fails' ? Promise.reject(new TypeError('Network request failed')) : guard(undefined),
    submitRequest: async (submission) => {
      await guard(null, 800);
      if (scenario === 'unknown-outcome') throw new TypeError('Network request failed');
      return { id: 'dev-new', kind: submission.draft.kind };
    },
  };
}
