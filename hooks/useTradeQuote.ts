import { useEffect, useRef, useState } from "react";
import { useCryptoApi } from "@/contexts/app/CryptoApiContext";

/** How long the inputs must stay unchanged before a quote (and its rate) is requested. */
const QUOTE_DELAY_MS = 2000;

export interface TradeQuoteRequest {
  action: "buy" | "sell";
  token: string;
  amount: number;
  network?: string;
  amountType: "fiat" | "crypto";
  currency: string;
}

/**
 * Fetches a trade quote once the user stops editing for `QUOTE_DELAY_MS`.
 * Any change clears the previous quote, and responses for outdated inputs are dropped.
 * Pass `null` while there is nothing to quote.
 */
export function useTradeQuote(request: TradeQuoteRequest | null) {
  const { getTradeQuote } = useCryptoApi();
  const getTradeQuoteRef = useRef(getTradeQuote);
  getTradeQuoteRef.current = getTradeQuote;

  const [quote, setQuote] = useState<any>(null);
  const [isQuoting, setIsQuoting] = useState(false);

  const enabled = request !== null;
  const { action, token, amount, network, amountType, currency } = request ?? {};

  useEffect(() => {
    setQuote(null);
    if (!enabled) {
      setIsQuoting(false);
      return;
    }

    let cancelled = false;
    setIsQuoting(true);
    const timer = setTimeout(async () => {
      try {
        const res = await getTradeQuoteRef.current({
          action: action!,
          token: token!,
          amount: amount!,
          network,
          amountType,
          currency,
        });
        if (!cancelled) setQuote(res ?? null);
      } catch (err) {
        console.warn("Trade quote fetch failed, using local estimate:", err);
      } finally {
        if (!cancelled) setIsQuoting(false);
      }
    }, QUOTE_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, action, token, amount, network, amountType, currency]);

  return { quote, isQuoting };
}
