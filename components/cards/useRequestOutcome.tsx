import React, { useState } from 'react';
import { useRouter } from 'expo-router';
import { ResultState } from '@/components/ui/ResultState';
import { showToast } from '@/components/ui/Toast';
import { useRefreshAfterRequest } from './useCards';
import type { CardSubmissionReceipt } from './types';

export interface RequestOutcome {
  onSubmitted: (receipt: CardSubmissionReceipt) => void;
  onUnknownOutcome: () => void;
  /** The screen to show instead of the form once an answer never came; null otherwise. */
  pendingView: React.ReactElement | null;
}

/**
 * What happens after the PIN: a taken request goes back to the Cards tab with a word of confirmation; a request whose
 * answer was lost is never called failed. It says it is being checked, and where to look before trying again.
 */
export function useRequestOutcome(): RequestOutcome {
  const router = useRouter();
  const refreshCards = useRefreshAfterRequest();
  const [unknown, setUnknown] = useState(false);

  const toCards = (segment: 'cards' | 'requests') => router.replace({ pathname: '/cards', params: { segment } } as never);

  return {
    onSubmitted: (receipt) => {
      refreshCards();
      showToast(receipt.kind === 'virtual' ? 'Your virtual card is created.' : 'Your card request is in.', { tone: 'success' });
      toCards(receipt.kind === 'virtual' ? 'cards' : 'requests');
    },
    onUnknownOutcome: () => setUnknown(true),
    pendingView: unknown ? (
      <ResultState
        status="pending"
        title="We're checking your request"
        body="We didn't get an answer, so we don't know yet if it went through. Look in Requests on the Cards tab before you try again."
        primary={{ label: 'View requests', onPress: () => toCards('requests') }}
      />
    ) : null,
  };
}
