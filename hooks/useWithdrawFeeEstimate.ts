import { useEffect, useRef, useState } from "react";
import { useCryptoApi } from "@/contexts/app/CryptoApiContext";
import { CryptoWithdrawFeeEstimate } from "@/types/crypto";

/** How long the inputs must stay unchanged before the network fee is estimated. */
const ESTIMATE_DELAY_MS = 800;

export interface WithdrawFeeRequest {
  token: string;
  chain: string;
  address: string;
  amount: string;
}

/**
 * Estimates the network fee of a crypto withdrawal once the user stops editing.
 * Any change clears the previous estimate. Pass `null` while there is nothing to estimate.
 */
export function useWithdrawFeeEstimate(request: WithdrawFeeRequest | null) {
  const { estimateWithdrawFee } = useCryptoApi();
  const estimateRef = useRef(estimateWithdrawFee);
  estimateRef.current = estimateWithdrawFee;

  const [estimate, setEstimate] = useState<CryptoWithdrawFeeEstimate | null>(null);
  const [isEstimating, setIsEstimating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const enabled = request !== null;
  const { token, chain, address, amount } = request ?? {};

  useEffect(() => {
    setEstimate(null);
    setError(null);
    if (!enabled) {
      setIsEstimating(false);
      return;
    }

    let cancelled = false;
    setIsEstimating(true);
    const timer = setTimeout(async () => {
      try {
        const res = await estimateRef.current({
          token: token!,
          chain: chain!,
          address: address!,
          amount: amount!,
        });
        if (!cancelled) setEstimate(res);
      } catch (err: any) {
        if (!cancelled) setError(err?.message || "Unable to estimate the network fee");
      } finally {
        if (!cancelled) setIsEstimating(false);
      }
    }, ESTIMATE_DELAY_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, token, chain, address, amount]);

  return { estimate, isEstimating, error };
}
