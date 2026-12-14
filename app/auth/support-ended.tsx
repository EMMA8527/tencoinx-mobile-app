import React, { useEffect } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { PencilLine } from 'lucide-react-native';
import { AuthScreen } from '@/components/auth/login/AuthScreen';
import { Button } from '@/components/ui/Button';
import { InfoLine } from '@/components/ui/InfoLine';
import { supportDesk } from '@/services/supportDevice';

/**
 * A support-only sign-in is over (D-039). After its 24 hours the likely way on is support again; when the server ended it
 * earlier the account's state has changed, so the usual log-in comes first. Either leads to the other when it is wrong.
 */
export default function SupportEndedScreen() {
  const router = useRouter();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const timeUp = reason === 'expired';

  useEffect(() => supportDesk.endSeen(), []);

  const support = { label: 'Sign in to support', onPress: () => router.replace('/auth/login?for=support'), testID: 'support-ended-support' };
  const usual = { label: 'Log in as usual', onPress: () => router.replace('/auth/login'), testID: 'support-ended-login' };
  const [first, second] = timeUp ? [support, usual] : [usual, support];

  return (
    <AuthScreen
      title="Your support sign-in ended"
      body={
        timeUp
          ? 'It lasts 24 hours. Sign in to support again to carry on.'
          : 'Try logging in as usual first. If your account is still restricted, sign in to support again.'
      }
      busy={false}
      testID="support-ended"
    >
      <InfoLine icon={PencilLine} text="Anything you had typed and not sent is still on this phone." />
      <Button {...first} />
      <Button {...second} variant="secondary" />
    </AuthScreen>
  );
}
