import { useMemo, useState } from 'react';
import { finalizeAmount } from '@/components/ui/amountText';
import { requestErrorText } from '@/components/ui/requestError';
import { useApi } from '@/contexts/ApiContext';
import { useRemoteConfig } from '@/contexts/RemoteConfigContext';
import { useTheme } from '@/contexts/ThemeContext';
import { checkAddress, familyOf, parseScannedAddress, type AddressNetwork } from './address';
import type { SendDetails } from './sendAttempts';
import { findCoin, findNetwork, type ReceiveCoin, type SendCoin, type SendNetwork } from './transferData';
import { amountIssue, approxUsd, compareDecimals, feeIssue, normalizeAmount, outgoingNote } from './transferMath';
import { useSendQuote } from './useTransferData';

const FEE_UNAVAILABLE = "We couldn't get the network fee. Check your connection and try again.";

export interface SendFormInput {
  coins: readonly SendCoin[];
  /** The supported list: address formats and chain ids. May still be loading, or empty. */
  supported: readonly ReceiveCoin[];
  /** The coin a link asked for. */
  initialSymbol: string | undefined;
}

/**
 * The send form's state and rules. Everything that can follow from what was typed is derived, so a change of network, a
 * refreshed balance or a new price re-checks the address and the amount by itself.
 */
export function useSendForm({ coins, supported, initialSymbol }: SendFormInput) {
  const { balanceVisible } = useTheme();
  const { overview } = useApi();
  const { platformStatus } = useRemoteConfig();

  const [symbol, setSymbol] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [addressText, setAddressText] = useState('');
  /** Why the address field was emptied or a code was refused; gone with the next edit. */
  const [addressNotice, setAddressNotice] = useState<string | null>(null);
  const [addressTouched, setAddressTouched] = useState(false);
  const [amount, setAmount] = useState('');
  const [submits, setSubmits] = useState(0);

  const coin = findCoin(coins, symbol ?? initialSymbol) ?? coins[0] ?? null;
  // Never chosen for the customer unless there is only one
  const network =
    coin?.networks.find((candidate) => candidate.slug === slug) ?? (coin?.networks.length === 1 ? coin.networks[0] : null) ?? null;

  const describe = (candidate: SendNetwork): AddressNetwork & { chainId?: number } => {
    const listed = findNetwork(supported, candidate.slug);
    return { slug: candidate.slug, name: candidate.name, protocol: listed?.protocol, chainId: listed?.chainId };
  };

  const address = addressText.trim();
  const addressNetwork = network ? describe(network) : null;
  const addressCheck = addressNetwork ? checkAddress(address, addressNetwork) : null;

  const worth = useMemo(() => {
    const asset = overview?.crypto?.assets?.find((held) => held.tokenSymbol.toUpperCase() === coin?.symbol.toUpperCase());
    return asset ? { balance: asset.balance, balanceInUsd: asset.balanceInUsd } : null;
  }, [overview, coin?.symbol]);

  const finalAmount = normalizeAmount(finalizeAmount(amount));
  const hasAmount = compareDecimals(finalAmount, '0') === 1;
  const amountProblem =
    coin && network
      ? amountIssue(finalAmount, {
          symbol: coin.symbol,
          networkName: network.name,
          available: network.available,
          worth,
          limits: { min: platformStatus.cryptoSendMin, max: platformStatus.cryptoSendMax },
          balanceHidden: !balanceVisible,
        })
      : null;

  const addressUsable = addressCheck?.kind === 'ok' || addressCheck?.kind === 'warning';
  const details: SendDetails | null =
    coin && network && addressUsable && hasAmount && !amountProblem
      ? { token: coin.symbol, chain: network.slug, address, amount: finalAmount }
      : null;

  const { quote, isQuoting, error: quoteError, retry: retryQuote } = useSendQuote(details);
  const fee =
    quote && coin && network
      ? feeIssue(quote, {
          symbol: coin.symbol,
          networkName: network.name,
          feeTokenAvailable:
            findCoin(coins, quote.feeToken)?.networks.find((candidate) => candidate.slug === network.slug)?.available ?? '0',
        })
      : null;
  const quoteFailure = quoteError ? requestErrorText(quoteError, FEE_UNAVAILABLE) : null;

  const chooseCoin = (next: SendCoin) => {
    if (next.symbol === coin?.symbol) return;
    setSymbol(next.symbol);
    setSlug(null);
    setAmount('');
    // A coin with one network selects it at once, so the address is held to it at once
    if (next.networks.length === 1 && next.networks[0]) recheckAddress(next.networks[0]);
  };

  const chooseNetwork = (next: SendNetwork) => {
    if (next.slug === network?.slug) return;
    setSlug(next.slug);
    recheckAddress(next);
  };

  /** Keeps the address only when its format is known and fits the new network; otherwise empties the field and says so. */
  const recheckAddress = (next: SendNetwork) => {
    if (address === '') return;
    const target = describe(next);
    if (familyOf(target) !== null && checkAddress(address, target).kind === 'ok') return;
    setAddressText('');
    setAddressTouched(false);
    setAddressNotice(`We cleared the address because you changed the network. Enter a ${next.name} address.`);
  };

  const editAddress = (text: string) => {
    setAddressText(text.replace(/[\r\n]+/g, ''));
    setAddressNotice(null);
  };

  /** Takes a scanned or pasted text. Returns why a payment code cannot be used; null when an address was taken. */
  const takeCode = (text: string): string | null => {
    const code = parseScannedAddress(text);
    switch (code.kind) {
      case 'needs-memo':
        return "This code asks for a memo or tag, and a send from here can't carry one. Ask for an address without one.";
      case 'unreadable':
        return "There's no wallet address in this code. Try another one.";
      case 'address':
        if (code.chainId !== null && addressNetwork?.chainId !== undefined && code.chainId !== addressNetwork.chainId) {
          return `This code is for another network, not ${addressNetwork.name}. Check the network with the recipient.`;
        }
        editAddress(code.address);
        setAddressTouched(true);
        return null;
      default: {
        const unreachable: never = code;
        return unreachable;
      }
    }
  };

  const pasteAddress = (text: string) => {
    const refusal = takeCode(text);
    if (refusal === null) return;
    if (parseScannedAddress(text).kind === 'unreadable') {
      // Not a payment code: keep what was pasted, so the person sees it and the check explains it
      editAddress(text.trim().slice(0, 300));
      setAddressTouched(true);
    } else {
      setAddressNotice(refusal);
    }
  };

  const submitted = submits > 0;
  const addressError =
    addressNotice ??
    (addressCheck?.kind === 'error' && (addressTouched || submitted)
      ? addressCheck.message
      : address === '' && submitted
        ? "Enter the recipient's address."
        : undefined);

  return {
    coin,
    network,
    chooseCoin,
    chooseNetwork,
    networkError: !network && submitted ? 'Choose a network.' : undefined,

    addressText,
    address,
    editAddress,
    pasteAddress,
    takeCode,
    touchAddress: () => setAddressTouched(address !== ''),
    addressError,
    addressWarning: addressCheck?.kind === 'warning' && (addressTouched || submitted) ? addressCheck.message : null,
    /** The format is unknown here, which includes every network that uses memos or tags. */
    mayNeedMemo: addressNetwork !== null && familyOf(addressNetwork) === null,

    amount,
    setAmount,
    /** Null while there is nothing to fill in. */
    useMax:
      network && compareDecimals(network.available, '0') === 1 ? () => setAmount(normalizeAmount(network.available)) : null,
    /** Part of the balance is already leaving. */
    outgoing:
      coin && network
        ? outgoingNote(network, { symbol: coin.symbol, networkName: network.name, balanceHidden: !balanceVisible })
        : null,
    amountError: amountProblem ?? (!hasAmount && submitted ? 'Enter an amount.' : undefined),
    amountUsd: worth && hasAmount ? approxUsd(finalAmount, worth) : null,
    receivesUsd: worth && quote ? approxUsd(quote.receives, worth) : null,

    details,
    quote,
    isQuoting,
    feeWarning: fee?.kind === 'warning' ? fee.message : null,
    /** Blocks the send: the amount, a fee that eats it, or no estimate. */
    quoteProblem: amountProblem ?? (fee?.kind === 'error' ? fee.message : quoteFailure),
    canRetryQuote: quoteFailure !== null,
    retryQuote,

    submits,
    /** Shows every missing field and moves to the first. */
    markSubmitted: () => setSubmits((count) => count + 1),
  };
}

export type SendFormState = ReturnType<typeof useSendForm>;
