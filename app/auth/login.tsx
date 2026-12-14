import React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Clock } from 'lucide-react-native';
import { LoginSteps } from '@/components/auth/login/LoginSteps';
import { NoticeCard } from '@/components/ui/NoticeCard';

/** Log in. A phone with a running session shows the lock instead (components/lock), with the same steps. */
export default function LoginScreen() {
  const router = useRouter();
  // `for=support`: a restricted customer whose support sign-in ended signs in to support again
  const { reason, for: wanted } = useLocalSearchParams<{ reason?: string; for?: string }>();

  return (
    <LoginSteps
      notice={
        reason === 'session-expired' ? (
          <NoticeCard icon={Clock} title="Your session ended" body="You were logged out to keep your money safe. Log in to carry on." />
        ) : null
      }
      startAt={wanted === 'support' ? 'support' : undefined}
      onSignedIn={() => router.replace('/(tabs)')}
    />
  );
}
