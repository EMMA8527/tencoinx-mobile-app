import React, { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { FormScreen } from '@/components/ui/FormScreen';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SaleChecking } from '@/components/crypto/sell/SaleChecking';
import { SaleProgress } from '@/components/crypto/sell/SaleProgress';
import { SellFlow } from '@/components/crypto/sell/SellFlow';
import { SellGate, useSellBlock } from '@/components/crypto/sell/SellGate';
import type { SaleAttempt } from '@/components/crypto/sell/saleAttempt';
import { usePlaceSale } from '@/components/crypto/sell/usePlaceSale';
import { useSaleAttempt, type SaleAttemptStore } from '@/components/crypto/sell/useSaleAttempt';

/**
 * Sells crypto for money in the customer's own bank account (D-011).
 * `?coinId=USDT` opens on that coin. `?reference=...` opens one of the customer's sales.
 */
export default function SellScreen() {
  const params = useLocalSearchParams<{ coinId?: string; reference?: string }>();
  const { user, userProfile } = useAuth();
  const store = useSaleAttempt(user?.id ?? userProfile?.id ?? null);
  const leave = useLeaveSell();

  // Until this phone's record is read, a sale from before may still be unanswered
  if (!store.loaded) {
    return (
      <FormScreen header={<ScreenBar title="Sell crypto" onBack={leave} />} testID="sell-loading">
        <ListSkeleton variant="list" rows={3} />
      </FormScreen>
    );
  }
  return <SellSteps store={store} coinId={params.coinId} openReference={params.reference ?? null} onLeave={leave} />;
}

function useLeaveSell(): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, [router]);
}

interface SellStepsProps {
  store: SaleAttemptStore;
  coinId?: string;
  openReference: string | null;
  onLeave: () => void;
}

function SellSteps({ store, coinId, openReference, onLeave }: SellStepsProps) {
  const router = useRouter();
  const { attempt, clear } = store;
  const [reference, setReference] = useState(openReference);
  // A copy: the stored attempt is cleared as soon as the server settles it, while its message is still on screen
  const [checking, setChecking] = useState<SaleAttempt | null>(attempt?.uncertain ? attempt : null);
  const place = usePlaceSale(store);
  const block = useSellBlock();

  const seeTransactions = useCallback(
    () => router.replace({ pathname: '/transaction/transactions', params: { category: 'trade' } }),
    [router],
  );
  const showSale = useCallback(
    (found: string) => {
      clear();
      setChecking(null);
      setReference(found);
    },
    [clear],
  );

  if (reference !== null) {
    return <SaleProgress reference={reference} onDone={onLeave} onSeeTransactions={seeTransactions} />;
  }
  // Before any gate: a sale already sent is followed even when selling is paused
  if (checking) {
    return (
      <SaleChecking
        attempt={checking}
        over={attempt === null}
        onOver={() => setChecking(null)}
        onFound={showSale}
        onRetry={async (pin) => {
          // The server has settled it: another PIN here would start a new sale at an old price
          if (attempt === null) throw new Error('That sale has ended. Go back to start a new one.');
          return place(attempt, pin);
        }}
        onForgotPin={() => router.push('/profile/reset-pin')}
        onSeeTransactions={seeTransactions}
      />
    );
  }
  if (block) {
    return (
      <FormScreen header={<ScreenBar title="Sell crypto" onBack={onLeave} />} testID="sell-blocked">
        <SellGate block={block} />
      </FormScreen>
    );
  }
  return (
    <SellFlow
      wantedSymbol={coinId}
      place={place}
      onPlaced={showSale}
      onUnknown={() => setChecking(attempt)}
      onLeave={onLeave}
    />
  );
}
