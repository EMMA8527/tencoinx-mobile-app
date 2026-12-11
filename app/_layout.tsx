import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import React, { useEffect, useState } from "react";
import { TextStyle, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import FlashMessage from "react-native-flash-message";
import { LaunchAnimation } from "@/components/LaunchAnimation";
import { ThemeProvider, useTheme } from "@/contexts/ThemeContext";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { RemoteConfigProvider } from "@/contexts/RemoteConfigContext";
import { ApiProvider } from "@/contexts/ApiContext";
import { NotificationProvider } from "@/contexts/NotificationContext";
import { ReferralProvider } from "@/contexts/ReferralContext";
import { MarketPrefsProvider } from "@/contexts/MarketPrefsContext";
import { LoginPromptProvider } from "@/contexts/LoginPromptContext";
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
 * The tab navigator is the protected area; everything else (onboarding,
 * login, signup, legal pages, ...) is publicly reachable.
 */
function useAuthGate() {
  const { isLoading, isAuthenticated, hasLoggedInBefore } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  // Stays false while auth is loading or a redirect is pending, so the
  // overlay keeps the unsettled screen hidden (covers cold start AND hot
  // reload, where the native splash is already gone).
  const [isRouted, setIsRouted] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    const root = segments[0];
    const inProtectedArea = root === "(tabs)";
    const inAuthEntry = root === "auth";

    if (!isAuthenticated && inProtectedArea) {
      // Redirect pending — keep the screen covered until we land on
      // login/auth/onboarding so the protected screen never flashes.
      setIsRouted(false);
      router.replace(hasLoggedInBefore ? "/auth/login" : "/auth/onboarding");
    } else if (isAuthenticated && inAuthEntry) {
      setIsRouted(false);
      router.replace("/(tabs)");
    } else {
      // On the correct screen, no redirect pending — reveal the UI.
      setIsRouted(true);
    }
  }, [isLoading, isAuthenticated, hasLoggedInBefore, segments, router]);

  return isRouted;
}

function RootLayoutNav() {
  const isRouted = useAuthGate();
  const { colors } = useTheme();
  const { recordActivity } = useAuth();

  return (
    // < screenOptions={{ headerBackTitle: "Back", headerShown: true, headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, headerShadowVisible: false }}>
    <View
      style={{ flex: 1, backgroundColor: colors.background }}
      onTouchStart={recordActivity}
    >
      <Stack
        screenOptions={{
          headerBackTitle: "Back",
          headerShown: true,
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
        }}

      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="auth/onboarding"
          options={{ headerShown: false, title: "Get Started" }}
        />
        <Stack.Screen
          name="auth/login"
          options={{ headerShown: false, title: "Log In" }}
        />
        <Stack.Screen
          name="auth/signup"
          options={{ headerShown: false, title: "Sign Up" }}
        />
        <Stack.Screen
          name="language-select"
          options={{ headerShown: true, title: "Select Language" }}
        />
        <Stack.Screen
          name="kyc-verification/verification"
          options={{ headerShown: true, title: "Verification" }}
        />
        <Stack.Screen
          name="profile/index"
          options={{ headerShown: true, title: "Profile" }}
        />
        <Stack.Screen
          name="profile/verify-phone"
          options={{ headerShown: true, title: "Reset PIN" }}
        />
        <Stack.Screen
          name="settings"
          options={{ headerShown: true, title: "Settings" }}
        />
        <Stack.Screen
          name="notifications"
          options={{ headerShown: true, title: "Notifications" }}
        />
        <Stack.Screen
          name="notification-preferences"
          options={{ headerShown: true, title: "Notification Settings" }}
        />
        <Stack.Screen
          name="crypto/coin-detail"
          options={{ headerShown: true, title: "Coin Detail" }}
        />
        <Stack.Screen
          name="crypto/buy"
          options={{ headerShown: true, title: "Buy" }}
        />
        <Stack.Screen
          name="crypto/sell"
          options={{ headerShown: true, title: "Sell" }}
        />
        <Stack.Screen
          name="crypto/send"
          options={{ headerShown: true, title: "Send Crypto" }}
        />
        <Stack.Screen
          name="crypto/receive"
          options={{ headerShown: true, title: "Receive" }}
        />
        <Stack.Screen
          name="crypto/convert"
          options={{ headerShown: true, title: "Convert" }}
        />
        <Stack.Screen
          name="pay/deposit-fiat"
          options={{ headerShown: true, title: "Deposit" }}
        />
        <Stack.Screen
          name="pay/withdraw-fiat"
          options={{ headerShown: true, title: "Withdraw" }}
        />
        <Stack.Screen
          name="pay/send-fiat"
          options={{ headerShown: true, title: "Send Money" }}
        />
        <Stack.Screen
          name="pay/fiat-receipt"
          options={{ headerShown: true, title: "Receipt" }}
        />
        <Stack.Screen
          name="transaction/transactions"
          options={{ headerShown: true, title: "Transactions" }}
        />
        <Stack.Screen
          name="transaction/transaction-detail"
          options={{ headerShown: true, title: "Transaction Detail" }}
        />
        <Stack.Screen
          name="transaction/crypto-transaction-detail"
          options={{ headerShown: true, title: "Crypto Details" }}
        />
        <Stack.Screen
          name="transaction/transaction-success"
          options={{ headerShown: true, title: "Success" }}
        />
        <Stack.Screen
          name="transaction/transaction-report"
          options={{ headerShown: true, title: "Transaction Report" }}
        />
        <Stack.Screen
          name="card-creation"
          options={{ headerShown: true, title: "Card Terms" }}
        />
        <Stack.Screen
          name="pay/payment-methods"
          options={{ headerShown: true, title: "Payment Methods" }}
        />
        <Stack.Screen
          name="crypto/market-data"
          options={{ headerShown: true, title: "Market Data" }}
        />
        <Stack.Screen
          name="invite"
          options={{ headerShown: true, title: "Invite Friends" }}
        />
        <Stack.Screen
          name="support/contact-support"
          options={{ headerShown: true, title: "Contact Support" }}
        />
        <Stack.Screen
          name="report-export"
          options={{ headerShown: true, title: "Export Report" }}
        />
        <Stack.Screen
          name="company"
          options={{ headerShown: true, title: "About" }}
        />
        <Stack.Screen
          name="support/products-services"
          options={{ headerShown: true, title: "Products & Services" }}
        />
        <Stack.Screen
          name="education"
          options={{ headerShown: true, title: "Education" }}
        />
        <Stack.Screen
          name="support/service-status"
          options={{ headerShown: true, title: "Service Status" }}
        />
        <Stack.Screen
          name="security-safety"
          options={{ headerShown: true, title: "Security" }}
        />
        <Stack.Screen
          name="device-switch"
          options={{ headerShown: true, title: "Device Switch" }}
        />
        <Stack.Screen
          name="auth/forgot-password"
          options={{ headerShown: false, title: "Forgot Password" }}
        />
        <Stack.Screen
          name="auth/reset-password"
          options={{ headerShown: false, title: "Reset Password" }}
        />
        <Stack.Screen
          name="emergency-freeze"
          options={{ headerShown: true, title: "Emergency Freeze" }}
        />
        <Stack.Screen name="modal" options={{ presentation: "modal" }} />
      </Stack>
      {!isRouted && <LaunchAnimation />}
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
            <LoginPromptProvider>
              <RemoteConfigProvider>
                <ApiProvider>
                  <PayApiProvider>
                    <CryptoApiProvider>
                      <NotificationProvider>
                        <ReferralProvider>
                          <MarketPrefsProvider>
                            <SafeAreaProvider
                              style={{
                                flex: 1,
                                backgroundColor: LAUNCH_BACKGROUND,
                              }}
                            >
                              <RootLayoutNav />
                              <FlashMessage
                                duration={5000}
                                position="top"
                                statusBarHeight={40}
                                textStyle={{}}
                                titleStyle={
                                  {
                                    fontSize: 16,
                                    fontWeight: "400",
                                    color: "#FFF",
                                    lineHeight: 24,
                                  } as TextStyle
                                }
                              />
                            </SafeAreaProvider>
                          </MarketPrefsProvider>
                        </ReferralProvider>
                      </NotificationProvider>
                    </CryptoApiProvider>
                  </PayApiProvider>
                </ApiProvider>
              </RemoteConfigProvider>
            </LoginPromptProvider>
          </AuthProvider>
        </ThemeProvider>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
