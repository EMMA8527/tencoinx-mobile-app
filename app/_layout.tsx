import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments, type Href } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { LaunchAnimation } from "@/components/LaunchAnimation";
import { InputWatch } from "@/components/lock/InputWatch";
import { LockHost } from "@/components/lock/LockHost";
import { PushHost } from "@/components/notifications/PushHost";
import { gateMove, SUPPORT_HOME } from "@/utils/authGate";
import { loginRoute } from "@/utils/loginRoute";
import { Cover } from "@/components/ui/Cover";
import { ToastHost } from "@/components/ui/Toast";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { appLock } from "@/services/lockDevice";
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
 *   - Support-only sign-in (D-039)                 -> help and support, and nothing else
 *
 * Which screens a session opens is decided in utils/authGate.ts. A full session the server ended while the app is open
 * shows the lock over the screen instead (components/lock), so the customer carries on where they were.
 */

/** What the customer chose on the lock before it logged them out. */
type LeftLockFor = "another-account" | "forgot-password";

function useAuthGate() {
  const { session, hasLoggedInBefore, sessionExpired } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  // Stays false while auth is loading or a redirect is pending, so the
  // overlay keeps the unsettled screen hidden (covers cold start AND hot
  // reload, where the native splash is already gone).
  const [isRouted, setIsRouted] = useState(false);
  const leftLockFor = useRef<LeftLockFor | null>(null);

  useEffect(() => {
    const move = gateMove(session, segments);
    /** Redirect pending: the screen stays covered until we land, so a protected one never flashes. */
    const leaveFor = (href: Href) => {
      setIsRouted(false);
      // Screens further back in the stack still hold what the last customer typed and saw
      if (router.canDismiss()) router.dismissAll();
      router.replace(href);
    };

    switch (move.kind) {
      case "wait":
        return;
      case "login":
        leaveFor(leftLockFor.current ? "/auth/login" : loginRoute(hasLoggedInBefore, sessionExpired));
        return;
      case "supportEnded":
        leaveFor({ pathname: "/auth/support-ended", params: { reason: move.reason } });
        return;
      case "support":
        leaveFor(SUPPORT_HOME);
        return;
      case "home":
        setIsRouted(false);
        router.replace("/(tabs)");
        return;
      case "stay": {
        // On the correct screen, no redirect pending — reveal the UI.
        setIsRouted(true);
        if (session.kind === "full") return;
        // Only now: the lock hides the last customer's screen until it is gone
        appLock.turnOff();
        const reason = leftLockFor.current;
        leftLockFor.current = null;
        if (reason === "forgot-password") router.push("/auth/forgot-password");
      }
    }
  }, [session, hasLoggedInBefore, sessionExpired, segments, router]);

  const noteLeavingLock = useCallback((reason: LeftLockFor) => {
    leftLockFor.current = reason;
  }, []);

  return { isRouted, noteLeavingLock };
}

function RootLayoutNav() {
  const { isRouted, noteLeavingLock } = useAuthGate();
  const { colors } = useTheme();
  const { launchFailed, retryLaunch, logout, clearLocalAppData } = useAuth();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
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
        <Stack.Screen name="auth/support-ended" options={{ title: "Support sign-in ended" }} />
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
          options={{ title: "Help and support" }}
        />
        <Stack.Screen name="support/new" options={{ title: "Ask for help" }} />
        <Stack.Screen name="support/requests" options={{ title: "Your requests" }} />
        <Stack.Screen name="support/request" options={{ title: "Request" }} />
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
      <Cover />
      <LockHost
        onForgotPassword={() => {
          noteLeavingLock("forgot-password");
          void logout();
        }}
        onForgetAccount={() => {
          noteLeavingLock("another-account");
          return clearLocalAppData();
        }}
      />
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
                              <InputWatch>
                                <RootLayoutNav />
                                <ToastHost />
                              </InputWatch>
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
