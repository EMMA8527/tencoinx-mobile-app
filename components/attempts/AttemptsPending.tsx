import React from 'react';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { ListSkeleton } from '@/components/ui/ListSkeleton';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';

export interface AttemptsPendingProps {
  status: 'loading' | 'unreadable';
  /** The screen's own title. */
  title: string;
  /** "send", "withdrawal" */
  noun: string;
  onRetry: () => void;
  onBack: () => void;
}

/** In place of the form until this phone's record has been read: something sent before may still have no answer. */
export function AttemptsPending({ status, title, noun, onRetry, onBack }: AttemptsPendingProps) {
  return (
    <Screen header={<ScreenBar title={title} onBack={onBack} />} testID={`attempts-${status}`}>
      {status === 'unreadable' ? (
        <ErrorBanner
          message={`This phone couldn't check for a ${noun} that is still waiting for an answer. Nothing new can be sent until it can.`}
          onRetry={onRetry}
        />
      ) : (
        <ListSkeleton variant="list" rows={3} />
      )}
    </Screen>
  );
}
