import React, { useRef, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
  Platform,
  StyleProp,
  ViewStyle,
} from "react-native";
import { WebView, WebViewMessageEvent } from "react-native-webview";
import { ShieldCheck, X, RefreshCw, AlertCircle, Lock } from "lucide-react-native";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { showMessage } from "react-native-flash-message";

export interface DojahVerificationWidgetProps {
  /** Optional custom Dojah Widget ID. Defaults to userProfile?.settings?.dojah_widget_id or env */
  widgetId?: string;
  /** Unique reference id sent with widget to correlate on webhook (defaults to user.id) */
  referenceId?: string;
  /** Callback when verification finishes successfully */
  onSuccess?: (response?: any) => void;
  /** Callback when verification fails */
  onError?: (error?: any) => void;
  /** Callback when user closes or exits the widget */
  onClose?: () => void;
  /** Whether to show top navigation header (default true) */
  showHeader?: boolean;
  /** Title shown on header (default 'Identity Verification') */
  title?: string;
  /** Custom container style */
  style?: StyleProp<ViewStyle>;
}

export const DojahVerificationWidget: React.FC<DojahVerificationWidgetProps> = ({
  widgetId: propWidgetId,
  referenceId: propReferenceId,
  onSuccess,
  onError,
  onClose,
  showHeader = true,
  title = "Identity Verification",
  style,
}) => {
  const { colors } = useTheme();
  const { user, userProfile, refreshUserProfile } = useAuth();
  const webViewRef = useRef<WebView>(null);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Resolve widget id: prop -> backend user me settings -> env fallback -> default sandbox
  const activeWidgetId = useMemo(() => {
    return (
      propWidgetId ||
      userProfile?.settings?.dojah_widget_id
    );
  }, [propWidgetId, userProfile?.settings?.dojah_widget_id]);

  // Construct Dojah Hosted Widget URI
  const widgetUri = useMemo(() => {
    const params = new URLSearchParams();
    const activeReferenceId = propReferenceId || user?.id!;

    params.append('widget_id', activeWidgetId ?? "");
    params.append('reference_id', activeReferenceId);
    if (user?.firstName) params.append("user_data[first_name]", user.firstName);
    if (user?.lastName) params.append("user_data[last_name]", user.lastName);
    if (user?.email) params.append("user_data[email]", user.email);

    return `https://identity.dojah.io?${params.toString()}`;
  }, [
    activeWidgetId,
    propReferenceId,
    user?.email,
    user?.firstName,
    user?.id,
    user?.lastName,
    user?.uid,
    userProfile?.id,
  ]);

  // Handle messages from Dojah widget iframe/window
  const handleMessage = useCallback(
    async (event: WebViewMessageEvent) => {
      try {
        const raw = event.nativeEvent.data;
        let payload: any = raw;
        try {
          payload = JSON.parse(raw);
        } catch {
          // payload might be plain string
        }

        console.log("[DojahWidget] Received message:", payload);

        const type = String(payload?.type || payload?.event || payload?.action || payload?.status || "").toLowerCase();

        // Check success events
        if (
          type === "success" ||
          type === "completed" ||
          type === "verification_completed" ||
          payload?.verification_status === "Completed" ||
          payload?.status === true
        ) {
          showMessage({
            message: "Verification Completed",
            description: "Your identity details have been submitted for processing.",
            type: "success",
            icon: "success",
          });
          // Refresh user profile to reflect verified status
          void refreshUserProfile();
          onSuccess?.(payload);
          return;
        }

        // Check close / exit events
        if (type === "close" || type === "dismiss" || type === "exit" || type === "widget_closed") {
          onClose?.();
          return;
        }

        // Check error events
        if (type === "error" || type === "failed") {
          onError?.(payload);
          return;
        }
      } catch (err) {
        console.warn("[DojahWidget] Failed to parse message:", err);
      }
    },
    [onSuccess, onError, onClose, refreshUserProfile],
  );

  const handleRetry = useCallback(() => {
    setHasError(false);
    setErrorMessage(null);
    webViewRef.current?.reload();
  }, []);

  // Injected JavaScript to forward standard window.postMessage events to React Native
  const injectedBridgeScript = useMemo(
    () => `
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
    `,
    [],
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }, style]}>
      {showHeader && (
        <View style={[styles.header, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}>
          <View style={styles.headerLeft}>
            <View style={[styles.iconBadge, { backgroundColor: `${colors.primary}15` }]}>
              <ShieldCheck size={20} color={colors.primary} />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
              <View style={styles.secureBadge}>
                <Lock size={11} color={colors.success} />
                <Text style={[styles.secureText, { color: colors.textSecondary }]}>
                  Dojah 256-Bit SSL Encrypted
                </Text>
              </View>
            </View>
          </View>
          {onClose && (
            <TouchableOpacity
              onPress={onClose}
              style={[styles.closeButton, { backgroundColor: colors.border }]}
              accessibilityLabel="Close verification"
            >
              <X size={18} color={colors.text} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {!activeWidgetId ? (
        <View style={styles.emptyContainer}>
          <AlertCircle size={48} color={colors.warning} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Configuration Required</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            Dojah Widget ID is not configured yet on your account settings. Please contact support.
          </Text>
          {onClose && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={onClose}
            >
              <Text style={styles.actionBtnText}>Go Back</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : hasError ? (
        <View style={styles.emptyContainer}>
          <AlertCircle size={48} color={colors.danger} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>Connection Issue</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
            {errorMessage || "Unable to load identity verification widget. Please check your internet connection."}
          </Text>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.primary }]}
            onPress={handleRetry}
          >
            <RefreshCw size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.actionBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.webViewWrapper}>
          <WebView
            ref={webViewRef}
            originWhitelist={["*"]}
            source={{ uri: widgetUri }}
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction={false}
            startInLoadingState
            javaScriptEnabled
            geolocationEnabled
            // Required for camera/microphone access in modern react-native-webview
            mediaCapturePermissionGrantType="grant"
            domStorageEnabled
            allowsFullscreenVideo
            injectedJavaScript={injectedBridgeScript}
            onMessage={handleMessage}
            onError={(e) => {
              setHasError(true);
              setErrorMessage(e.nativeEvent.description || "Failed to load verification widget");
              onError?.(e.nativeEvent);
            }}
            renderLoading={() => (
              <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
                <ActivityIndicator size="large" color={colors.primary} />
                <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                  Connecting to Dojah Identity Verification...
                </Text>
              </View>
            )}
            style={styles.webView}
          />
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  secureBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 2,
  },
  secureText: {
    fontSize: 11,
    fontWeight: "500",
  },
  closeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  webViewWrapper: {
    flex: 1,
  },
  webView: {
    flex: 1,
    backgroundColor: "transparent",
  },
  loadingContainer: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    zIndex: 10,
  },
  loadingText: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: "500",
    textAlign: "center",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 16,
    textAlign: "center",
  },
  emptyText: {
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
    textAlign: "center",
    maxWidth: 320,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    marginTop: 24,
  },
  actionBtnText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "600",
  },
});

export default DojahVerificationWidget;
