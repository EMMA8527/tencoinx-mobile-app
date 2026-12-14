import React, { useCallback, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import { AttemptsPending } from '@/components/attempts/AttemptsPending';
import { useAttempts } from '@/components/attempts/useAttempts';
import { FormScreen } from '@/components/ui/FormScreen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SaleChecking } from '@/components/crypto/sell/SaleChecking';
import { SaleProgress } from '@/components/crypto/sell/SaleProgress';
import { SellFlow } from '@/components/crypto/sell/SellFlow';
import { SellGate, useSellBlock } from '@/components/crypto/sell/SellGate';
import type { SaleAttempt } from '@/components/crypto/sell/saleAttempt';
import { usePlaceSale } from '@/components/crypto/sell/usePlaceSale';
import { saleShelf, saleSlot } from '@/components/crypto/sell/saleShelf';

/**
 * Sells crypto for money in the customer's own bank account (D-011).
 * `?coinId=USDT` opens on that coin. `?reference=...` opens one of the customer's sales.
 */
export default function SellScreen() {
  const params = useLocalSearchParams<{ coinId?: string; reference?: string }>();
  const { user, userProfile } = useAuth();
  const userId = user?.id ?? userProfile?.id ?? null;
  const slot = userId === null ? null : saleSlot(userId);
  const { status, open, retry } = useAttempts(saleShelf, slot);
  const leave = useLeaveSell();

  // Until this phone's record is read, a sale from before may still be unanswered
  if (status !== 'ready') {
    return <AttemptsPending status={status} title="Sell crypto" noun="sale" onRetry={retry} onBack={leave} />;
  }
  return <SellSteps key={slot} slot={slot} open={open} coinId={params.coinId} openReference={params.reference ?? null} onLeave={leave} />;
}

function useLeaveSell(): () => void {
  const router = useRouter();
  return useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)');
  }, [router]);
}

interface SellStepsProps {
  slot: string | null;
  /** The sales of this customer that have no answer. */
  open: readonly SaleAttempt[];
  coinId?: string;
  openReference: string | null;
  onLeave: () => void;
}

function SellSteps({ slot, open, coinId, openReference, onLeave }: SellStepsProps) {
  const router = useRouter();
  const [reference, setReference] = useState(openReference);
  // A copy: the stored attempt is removed as soon as the server settles it, while its message is still on screen
  const [checking, setChecking] = useState<SaleAttempt | null>(open[0] ?? null);
  const place = usePlaceSale(slot);
  const block = useSellBlock();

  const seeTransactions = useCallback(
    () => router.replace({ pathname: '/transaction/transactions', params: { category: 'trade' } }),
    [router],
  );
  const showSale = useCallback(
    (found: string) => {
      const key = checking?.key;
      // Found in the server's list. If this cannot be stored, the next visit finds it there again
      if (slot !== null && key !== undefined) {
        saleShelf.change(slot, (sales) => sales.filter((sale) => sale.key !== key)).catch(() => undefined);
      }
      setChecking(null);
      setReference(found);
    },
    [slot, checking],
  );

  if (reference !== null) {
    return <SaleProgress reference={reference} onDone={onLeave} onSeeTransactions={seeTransactions} />;
  }
  // Before any gate: a sale already sent is followed even when selling is paused
  if (checking) {
    return (
      <SaleChecking
        attempt={checking}
        over={!open.some(({ key }) => key === checking.key)}
        onOver={() => setChecking(null)}
        onFound={showSale}
        onRetry={(pin) => place(checking, pin, checking)}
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
      onUnknown={setChecking}
      onLeave={onLeave}
    />
  );
}
