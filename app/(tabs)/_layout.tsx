import { Redirect, Tabs } from "expo-router";
import { Home, CreditCard, ChartPie, ChartNoAxesCombined } from "lucide-react-native";
import React from "react";
import { StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { PayTabButton } from "@/components/ui/PayTabButton";
import { typography } from "@/constants/typography";

export default function TabLayout() {
  const { colors } = useTheme();
  const { isLoading, isAuthenticated, hasLoggedInBefore } = useAuth();
  const insets = useSafeAreaInsets();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return (
      <Redirect href={hasLoggedInBefore ? "/auth/login" : "/auth/onboarding"} />
    );
  }

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tabIconSelected,
        tabBarInactiveTintColor: colors.tabIconDefault,
        tabBarStyle: {
          backgroundColor: colors.background,
          borderTopColor: colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 72 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
        },
        // Uppercase 11 pt labels, as in the reference (HOME, CARD, PAY, ASSETS, MARKET)
        tabBarLabelStyle: { ...typography.tab, textTransform: "uppercase" },
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color }) => <Home size={24} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          title: "Card",
          tabBarIcon: ({ color }) => <CreditCard size={24} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="pay"
        options={{
          title: "Pay",
          tabBarButton: (props) => <PayTabButton {...props} />,
        }}
      />
      <Tabs.Screen
        name="assets"
        options={{
          title: "Assets",
          tabBarIcon: ({ color }) => <ChartPie size={24} color={color} strokeWidth={1.75} />,
        }}
      />
      <Tabs.Screen
        name="markets"
        options={{
          title: "Market",
          tabBarIcon: ({ color }) => <ChartNoAxesCombined size={24} color={color} strokeWidth={1.75} />,
        }}
      />
    </Tabs>
  );
}
