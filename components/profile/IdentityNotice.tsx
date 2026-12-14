import React from 'react';
import { Clock, ShieldAlert, ShieldCheck } from 'lucide-react-native';
import { NoticeCard } from '@/components/ui/NoticeCard';
import type { IdentityState } from './profileModel';

interface IdentityNoticeProps {
  identity: IdentityState;
  /** The server's own words about the last attempt. */
  message: string | null;
  onVerify: () => void;
}

/** What identity verification needs next. Nothing once it is done. */
export function IdentityNotice({ identity, message, onVerify }: IdentityNoticeProps) {
  switch (identity) {
    case 'verified':
      return null;
    case 'review':
      return (
        <NoticeCard
          icon={Clock}
          title="We're checking your identity"
          body={message ?? 'You can keep using your account while this is in progress.'}
          onPress={onVerify}
        />
      );
    case 'failed':
      return (
        <NoticeCard
          icon={ShieldAlert}
          title="Verify your identity again"
          body={message ?? "Your last attempt didn't go through."}
          onPress={onVerify}
        />
      );
    case 'none':
      return (
        <NoticeCard
          icon={ShieldCheck}
          title="Verify your identity"
          body="You need this to buy crypto and to withdraw to a bank or mobile money."
          onPress={onVerify}
        />
      );
  }
}
