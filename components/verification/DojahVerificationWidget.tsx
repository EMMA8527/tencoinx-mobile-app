import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { WifiOff, Wrench, X } from 'lucide-react-native';
import { EmptyState } from '@/components/ui/EmptyState';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { spacing } from '@/constants/layout';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { readWidgetEvent } from './flow/widgetEvent';

export interface DojahVerificationWidgetProps {
  /** Defaults to the widget id the server sends in GET /user/me (settings.dojah_widget_id). */
  widgetId?: string;
  /** Sent with the widget so the server's webhook finds the customer. Defaults to the user id. */
  referenceId?: string;
  /** The customer finished the widget. Not an approval: only GET /user/me says that. */
  onSubmitted?: () => void;
  /** The widget reported an error. A page that does not load stays here, with its own Try again. */
  onError?: () => void;
  /** The customer closed the widget. */
  onClose?: () => void;
  /** Default true. */
  showHeader?: boolean;
  /** Default "Identity check". */
  title?: string;
  style?: StyleProp<ViewStyle>;
}

/** Forwards the page's `window.postMessage` events to the app. */
const BRIDGE_SCRIPT = `
  (function() {
    function forward(msg) {
      try {
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(typeof msg === 'string' ? msg : JSON.stringify(msg));
        }
      } catch(e) {}
    }
    window.addEventListener('message', function(event) {
      if (event && event.data) {
        forward(event.data);
      }
    });
  })();
  true;
`;

export const DojahVerificationWidget: React.FC<DojahVerificationWidgetProps> = ({
  widgetId,
  referenceId,
  onSubmitted,
  onError,
  onClose,
  showHeader = true,
  title = 'Identity check',
  style,
}) => {
  const { colors } = useTheme();
  const { user, userProfile, refreshUserProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const [loadFailed, setLoadFailed] = useState(false);

  const activeWidgetId = widgetId || userProfile?.settings?.dojah_widget_id;
  const activeReferenceId = referenceId || user?.id;
  // The profile first: the signed-in user is not refreshed when the customer corrects their name
  const person = userProfile ?? user;

  const widgetUri = useMemo(() => {
    const params = new URLSearchParams();
    params.append('widget_id', activeWidgetId ?? '');
    params.append('reference_id', activeReferenceId ?? '');
    if (person?.firstName) params.append('user_data[first_name]', person.firstName);
    if (person?.lastName) params.append('user_data[last_name]', person.lastName);
    if (person?.email) params.append('user_data[email]', person.email);
    return `https://identity.dojah.io?${params.toString()}`;
  }, [activeReferenceId, activeWidgetId, person?.email, person?.firstName, person?.lastName]);

  const handleMessage = useCallback(
    (event: WebViewMessageEvent) => {
      switch (readWidgetEvent(event.nativeEvent.data)) {
        case 'submitted':
          void refreshUserProfile();
          onSubmitted?.();
          return;
        case 'closed':
          onClose?.();
          return;
        case 'failed':
          onError?.();
          return;
        case 'other':
          return;
      }
    },
    [onSubmitted, onError, onClose, refreshUserProfile],
  );

  return (
    <View
      style={[
        styles.fill,
        { backgroundColor: colors.background, paddingTop: insets.top, paddingBottom: insets.bottom },
        style,
      ]}
    >
      {showHeader ? (
        <ScreenBar
          title={title}
          subtitle="Run by Dojah, our identity partner"
          action={onClose ? { icon: X, accessibilityLabel: 'Close the identity check', onPress: onClose } : undefined}
        />
      ) : null}

      {!activeWidgetId || !activeReferenceId ? (
        <View style={styles.centred}>
          <EmptyState
            icon={Wrench}
            title="Identity checks are not available right now"
            body="Contact support and we will tell you when you can verify."
            actionLabel={onClose ? 'Go back' : undefined}
            onAction={onClose}
          />
        </View>
      ) : loadFailed ? (
        <View style={styles.centred}>
          <EmptyState
            icon={WifiOff}
            title="The identity check did not load"
            body="Check your internet connection, then try again."
            actionLabel="Try again"
            // Mounts the web view again, which loads the page afresh
            onAction={() => setLoadFailed(false)}
          />
        </View>
      ) : (
        <WebView
          originWhitelist={['https://*']}
          source={{ uri: widgetUri }}
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          startInLoadingState
          javaScriptEnabled
          geolocationEnabled
          // iOS: Dojah's own page gets the camera at once; a page on any other host has to ask the customer
          mediaCapturePermissionGrantType="grantIfSameHostElsePrompt"
          domStorageEnabled
          allowsFullscreenVideo
          injectedJavaScript={BRIDGE_SCRIPT}
          onMessage={handleMessage}
          onError={() => setLoadFailed(true)}
          renderLoading={() => (
            <View style={[StyleSheet.absoluteFill, styles.loading, { backgroundColor: colors.background }]}>
              <ActivityIndicator color={colors.tint} />
              <Text color="textSecondary" accessibilityLiveRegion="polite">
                Opening the identity check
              </Text>
            </View>
          )}
          style={styles.webView}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  fill: { flex: 1 },
  webView: { flex: 1, backgroundColor: 'transparent' },
  centred: { flex: 1, justifyContent: 'center', padding: spacing.lg },
  loading: { alignItems: 'center', justifyContent: 'center', gap: spacing.md, padding: spacing.xxl },
});

