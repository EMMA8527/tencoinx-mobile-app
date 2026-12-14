import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import React, { useEffect, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LaunchAnimation } from "@/components/LaunchAnimation";
import { PushHost } from "@/components/notifications/PushHost";
import { loginRoute } from "@/utils/loginRoute";
import { ToastHost } from "@/components/ui/Toast";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { RemoteConfigProvider } from "@/contexts/RemoteConfigContext";
import { ApiProvider } from "@/contexts/ApiContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { MarketPrefsProvider } from "@/contexts/MarketPrefsContext";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PayApiProvider } from "@/contexts/app/PayApiContext";
import { CryptoApiProvider } from "@/contexts/app/CryptoApiContext";

const LAUNCH_BACKGROUND = "#0B0F1A";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

/**
 * Routes the app on launch / auth changes:
 *   - First launch after install (never logged in) -> onboarding
 *   - Returning user, no active session            -> login
 *   - Active session restored                      -> stays in (tabs)
 *
 * Every screen needs a session except the ones named in PUBLIC_ROOTS, so a screen added later is protected by default,
 * and a session that ends on any screen leads to login.
 */
const PUBLIC_ROOTS: ReadonlySet<string> = new Set([
  "auth",
  "support",
  "security-safety",
  "device-switch",
  "+not-found",
]);

function useAuthGate() {
  const { isLoading, isAuthenticated, hasLoggedInBefore, sessionExpired } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  // Stays false while auth is loading or a redirect is pending, so the
  // overlay keeps the unsettled screen hidden (covers cold start AND hot
  // reload, where the native splash is already gone).
  const [isRouted, setIsRouted] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    const root = segments[0];
    const inProtectedArea = !PUBLIC_ROOTS.has(root ?? "(tabs)");
    const inAuthEntry = root === "auth";

    if (!isAuthenticated && inProtectedArea) {
      // Redirect pending — keep the screen covered until we land on
      // login/auth/onboarding so the protected screen never flashes.
      setIsRouted(false);
      router.replace(loginRoute(hasLoggedInBefore, sessionExpired));
    } else if (isAuthenticated && inAuthEntry) {
      setIsRouted(false);
      router.replace("/(tabs)");
    } else {
      // On the correct screen, no redirect pending — reveal the UI.
      setIsRouted(true);
    }
  }, [isLoading, isAuthenticated, hasLoggedInBefore, sessionExpired, segments, router]);

  return isRouted;
}

function RootLayoutNav() {
  const isRouted = useAuthGate();
  const { colors } = useTheme();
  const { recordActivity, launchFailed, retryLaunch } = useAuth();

  return (
    <View
      style={{ flex: 1, backgroundColor: colors.background }}
      onTouchStart={recordActivity}
    >
      <Stack
        screenOptions={{
          // Every screen draws its own title bar (components/ui/ScreenBar)
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="auth/onboarding"
          options={{ title: "Get Started" }}
        />
        <Stack.Screen
          name="auth/login"
          options={{ title: "Log In" }}
        />
        <Stack.Screen
          name="auth/signup"
          options={{ title: "Sign Up" }}
        />
        <Stack.Screen
          name="kyc-verification/verification"
          options={{ title: "Verification" }}
        />
        <Stack.Screen
          name="profile/index"
          options={{ title: "Profile" }}
        />
        <Stack.Screen
          name="profile/verify-phone"
          options={{ title: "Verify phone number" }}
        />
        <Stack.Screen
          name="settings"
          options={{ title: "Settings" }}
        />
        <Stack.Screen
          name="notifications"
          options={{ title: "Notifications" }}
        />
        <Stack.Screen
          name="notification-preferences"
          options={{ title: "Notification Settings" }}
        />
        <Stack.Screen
          name="crypto/coin-detail"
          options={{ title: "Coin Detail" }}
        />
        <Stack.Screen
          name="crypto/buy"
          options={{ title: "Buy" }}
        />
        <Stack.Screen
          name="crypto/sell"
          options={{ title: "Sell" }}
        />
        <Stack.Screen
          name="crypto/send"
          options={{ title: "Send Crypto" }}
        />
        <Stack.Screen
          name="crypto/receive"
          options={{ title: "Receive" }}
        />
        <Stack.Screen
          name="crypto/convert"
          options={{ title: "Convert" }}
        />
        <Stack.Screen
          name="pay/deposit-fiat"
          options={{ title: "Deposit" }}
        />
        <Stack.Screen
          name="pay/withdraw-fiat"
          options={{ title: "Withdraw" }}
        />
        <Stack.Screen
          name="pay/send-fiat"
          options={{ title: "Send Money" }}
        />
        <Stack.Screen
          name="pay/fiat-receipt"
          options={{ title: "Receipt" }}
        />
        <Stack.Screen
          name="transaction/transactions"
          options={{ title: "Transactions" }}
        />
        <Stack.Screen
          name="transaction/crypto-transaction-detail"
          options={{ title: "Crypto Details" }}
        />
        <Stack.Screen name="cards/request" options={{ title: "Request a card" }} />
        <Stack.Screen name="cards/delivery" options={{ title: "Delivery address" }} />
        <Stack.Screen name="referral/friends" options={{ title: "My referrals" }} />
        <Stack.Screen name="referral/rules" options={{ title: "Referral rules" }} />
        <Stack.Screen name="referral/wallet" options={{ title: "Referral wallet" }} />
        <Stack.Screen
          name="pay/payment-methods"
          options={{ title: "Payment Methods" }}
        />
        <Stack.Screen
          name="invite"
          options={{ title: "Invite Friends" }}
        />
        <Stack.Screen
          name="support/contact-support"
          options={{ title: "Contact Support" }}
        />
        <Stack.Screen
          name="support/service-status"
          options={{ title: "Service Status" }}
        />
        <Stack.Screen
          name="security-safety"
          options={{ title: "Security" }}
        />
        <Stack.Screen
          name="device-switch"
          options={{ title: "Device Switch" }}
        />
        <Stack.Screen
          name="auth/forgot-password"
          options={{ title: "Forgot Password" }}
        />
        <Stack.Screen
          name="auth/reset-password"
          options={{ title: "Reset Password" }}
        />
      </Stack>
      <PushHost ready={isRouted} />
      {!isRouted && <LaunchAnimation onRetry={launchFailed ? retryLaunch : undefined} />}
    </View>
  );
}

export default function RootLayout() {
  useEffect(() => {
    void SystemUI.setBackgroundColorAsync(LAUNCH_BACKGROUND);
    void SplashScreen.hideAsync();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView
        style={{ flex: 1, backgroundColor: LAUNCH_BACKGROUND }}
      >
        <ThemeProvider>
          <AuthProvider>
              <RemoteConfigProvider>
                <ApiProvider>
                  <PayApiProvider>
                    <CryptoApiProvider>
                      <NotificationProvider>
                          <MarketPrefsProvider>
                            <SafeAreaProvider
                              style={{
                                flex: 1,
                                backgroundColor: LAUNCH_BACKGROUND,
                              }}
                            >
                              <RootLayoutNav />
                              <ToastHost />
                            </SafeAreaProvider>
                          </MarketPrefsProvider>
                      </NotificationProvider>
                    </CryptoApiProvider>
                  </PayApiProvider>
                </ApiProvider>
              </RemoteConfigProvider>
          </AuthProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
