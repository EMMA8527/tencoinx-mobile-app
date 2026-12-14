import React from 'react';
import { View } from 'react-native';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { InfoLine } from '@/components/ui/InfoLine';
import { Text } from '@/components/ui/Text';
import { formatWait } from './authText';
import type { AuthRequest } from './useAuthRequest';

/** The failure no single field explains: a banner above the form. */
export function FailureBanner({ message }: { message: string | undefined }) {
  return message ? <ErrorBanner message={message} /> : null;
}

/** The running wait after too many tries, or the note that an answer is slow. Sits above the button. */
export function RequestStatus({ request }: { request: Pick<AuthRequest, 'slow' | 'waitSeconds'> }) {
  if (request.waitSeconds > 0) {
    return (
      <Text color="textSecondary" align="center" tabular>
        You can try again in {formatWait(request.waitSeconds)}
      </Text>
    );
  }
  if (!request.slow) return null;
  return (
    <View accessibilityLiveRegion="polite">
      <InfoLine text="This is taking longer than usual. Keep the app open while we wait for an answer." />
    </View>
  );
}
