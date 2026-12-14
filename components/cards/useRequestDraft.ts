import { useMemo, useState } from 'react';
import { compareAmounts, editAmountText, finalizeAmount } from '@/components/ui/amountText';
import { checkFundingAmount, draftSignature, reconcileNetwork, type FundingProblem } from './cardRules';
import type {
  CardKind,
  CardRequestDraft,
  CardRequestOptions,
  CountryOption,
  CurrencyOption,
  KindOption,
  NetworkOption,
} from './types';

const AMOUNT_FORMAT = { maxDecimals: 2 } as const;

interface ChosenNetwork {
  id: string;
  name: string;
}

export interface RequestDraftState {
  country: CountryOption | null;
  currency: CurrencyOption | null;
  networks: readonly NetworkOption[];
  networkId: string | null;
  /** "Visa isn't available for NGN cards, so we selected Mastercard." Present while the earlier choice cannot be used. */
  networkNotice: string | null;
  kinds: readonly KindOption[];
  kind: CardKind | null;
  /** Canonical decimal string as typed: "100", "100.5", "". */
  amount: string;
  fundingProblem: FundingProblem | null;
  /** Set once all choices are made and the amount passes the rules: what the server is asked to price. */
  draft: CardRequestDraft | null;
  /** Same string for the same draft, so a quote and an idempotency key can be tied to it. */
  signature: string;
  chooseCountry: (code: string) => void;
  chooseCurrency: (code: string) => void;
  chooseNetwork: (network: NetworkOption) => void;
  chooseKind: (kind: CardKind) => void;
  typeAmount: (raw: string) => void;
  setAmount: (canonical: string) => void;
}

/**
 * The request form's choices. The user's picks are stored as made; what the screen shows is derived from the server's
 * options each render, so a currency change that makes a network unavailable moves the selection by itself and says so.
 * O(countries + currencies + networks) per render, all tiny lists.
 */
export function useRequestDraft(options: CardRequestOptions | undefined): RequestDraftState {
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [currencyCode, setCurrencyCode] = useState<string | null>(null);
  const [network, setNetwork] = useState<ChosenNetwork | null>(null);
  const [chosenKind, setChosenKind] = useState<CardKind | null>(null);
  // null until the user types or taps a quick amount: the field then shows the server's starting amount
  const [typed, setTyped] = useState<string | null>(null);
  const amount = typed ?? options?.funding.defaultAmount ?? '';

  const country = useMemo(
    () => options?.countries.find((entry) => entry.code === countryCode) ?? options?.countries[0] ?? null,
    [options, countryCode],
  );
  const currency = useMemo(
    () => country?.currencies.find((entry) => entry.code === currencyCode) ?? country?.currencies[0] ?? null,
    [country, currencyCode],
  );
  const networks = useMemo(() => currency?.networks ?? [], [currency]);
  const kinds = useMemo(() => currency?.kinds ?? [], [currency]);

  const choice = useMemo(() => reconcileNetwork(networks, network?.id ?? null), [networks, network]);
  const networkNotice = useMemo(() => {
    const selected = networks.find((entry) => entry.id === choice.id);
    if (!choice.moved || !network || !selected || !currency) return null;
    return `${network.name} isn't available for ${currency.code} cards, so we selected ${selected.name}.`;
  }, [choice, network, networks, currency]);

  const kind = useMemo(() => {
    const open = kinds.filter((entry) => entry.unavailableReason === null);
    return open.find((entry) => entry.kind === chosenKind)?.kind ?? open[0]?.kind ?? null;
  }, [kinds, chosenKind]);

  const fundingProblem = useMemo(
    () =>
      options && currency
        ? checkFundingAmount(
            finalizeAmount(amount),
            options.funding.min.currency,
            { min: options.funding.min, max: options.funding.max, available: options.availableBalance },
            compareAmounts,
          )
        : { kind: 'empty' as const },
    [options, currency, amount],
  );

  const draft = useMemo<CardRequestDraft | null>(() => {
    if (!country || !currency || choice.id === null || kind === null || fundingProblem !== null) return null;
    return { country: country.code, currency: currency.code, network: choice.id, kind, fundingAmount: finalizeAmount(amount) };
  }, [country, currency, choice.id, kind, fundingProblem, amount]);

  const signature = draft
    ? draftSignature([draft.country, draft.currency, draft.network, draft.kind, draft.fundingAmount])
    : '';

  return {
    country,
    currency,
    networks,
    networkId: choice.id,
    networkNotice,
    kinds,
    kind,
    amount,
    fundingProblem,
    draft,
    signature,
    chooseCountry: (code) => {
      setCountryCode(code);
      // The currency list belongs to the country: start from its first
      setCurrencyCode(null);
    },
    chooseCurrency: setCurrencyCode,
    chooseNetwork: (picked) => setNetwork({ id: picked.id, name: picked.name }),
    chooseKind: setChosenKind,
    typeAmount: (raw) => setTyped(editAmountText(amount, raw, AMOUNT_FORMAT)),
    setAmount: setTyped,
  };
}
