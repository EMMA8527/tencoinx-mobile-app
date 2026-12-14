import React, { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { MessagesSquare } from 'lucide-react-native';
import { Button } from '@/components/ui/Button';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { AuthScreen } from './AuthScreen';
import { FailureBanner, RequestStatus } from './RequestNotes';
import { useAuthRequest, type AuthReply } from './useAuthRequest';

export interface RestrictedStepProps {
  /** Asks for the code of a support-only sign-in, with the password typed a moment ago. */
  onContinue: () => Promise<AuthReply>;
  onBack: () => void;
}

/**
 * The password was right and the account is restricted (D-039). It says no reason and no more than that, and opens the
 * way to support.
 */
export function RestrictedStep({ onContinue, onBack }: RestrictedStepProps) {
  const request = useAuthRequest();
  const { busy } = request;

  // Android's back button goes to the password step, like the arrow
  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!busy) onBack();
      return true;
    });
    return () => subscription.remove();
  }, [busy, onBack]);

  return (
    <AuthScreen
      title="Your account is restricted"
      body="Our support team can help. We can't say more on this screen."
      onBack={onBack}
      busy={busy}
      testID="login-restricted"
    >
      <FailureBanner message={request.failure?.message} />
      <NoticeCard
        icon={MessagesSquare}
        title="You can still talk to us"
        body="Sign in to support to read our answers and write to us. We'll email you a code first."
      />
      <RequestStatus request={request} />
      <Button
        label="Sign in to support"
        onPress={() => void request.run(onContinue)}
        loading={busy}
        disabled={request.waitSeconds > 0}
        testID="login-restricted-continue"
      />
    </AuthScreen>
  );
}
