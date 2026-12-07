import { useCallback } from "react";
import { Alert } from "react-native";
import { useAuth } from "@/contexts/AuthContext";
import { useRemoteConfig } from "@/contexts/RemoteConfigContext";
import { PlatformFeature, ProfileFeatureFlags } from "@/types/platform";

export interface FeatureRestriction {
  /** "platform" = switched off for everyone, "account" = switched off for this user */
  scope: "maintenance" | "platform" | "account";
  title: string;
  message: string;
}

const FEATURE_LABELS: Record<PlatformFeature, { name: string; plural: boolean }> = {
  fiatWithdrawalsEnabled: { name: "Fiat withdrawals", plural: true },
  cryptoWithdrawalsEnabled: { name: "Crypto withdrawals", plural: true },
  fiatDepositsEnabled: { name: "Fiat deposits", plural: true },
  fiatSendEnabled: { name: "Sending money", plural: false },
  cryptoDepositsEnabled: { name: "Crypto deposits", plural: true },
  tradingEnabled: { name: "Trading", plural: false },
  cardsEnabled: { name: "Card services", plural: true },
};

/**
 * Checks a feature against the platform settings and the user's profile.
 * Use `ensureAccess` in action handlers and `FeatureRestrictionNotice` for on-screen banners.
 */
export function useFeatureAccess() {
  const { platformStatus } = useRemoteConfig();
  const { userProfile } = useAuth();
  const profile = userProfile?.profile;

  const getRestriction = useCallback(
    (feature: PlatformFeature): FeatureRestriction | null => {
      const { name, plural } = FEATURE_LABELS[feature];

      if (platformStatus.maintenanceMode) {
        return {
          scope: "maintenance",
          title: "Under Maintenance",
          message:
            platformStatus.maintenanceMessage ||
            "TenCoinx is currently undergoing maintenance. Please try again later.",
        };
      }

      if (!platformStatus[feature]) {
        return {
          scope: "platform",
          title: `${name} Unavailable`,
          message: `${name} ${plural ? "are" : "is"} temporarily disabled. Please try again later.`,
        };
      }

      if (feature !== "cardsEnabled" && profile?.[feature as keyof ProfileFeatureFlags] === false) {
        return {
          scope: "account",
          title: `${name} Restricted`,
          message: `${name} ${plural ? "have" : "has"} been restricted on your account. Contact support for details.`,
        };
      }

      return null;
    },
    [platformStatus, profile],
  );

  const isEnabled = useCallback(
    (feature: PlatformFeature) => getRestriction(feature) === null,
    [getRestriction],
  );

  /** Shows an alert and returns false when the feature is unavailable. */
  const ensureAccess = useCallback(
    (feature: PlatformFeature, options?: { onDismiss?: () => void }) => {
      const restriction = getRestriction(feature);
      if (!restriction) return true;
      Alert.alert(restriction.title, restriction.message, [
        { text: "OK", onPress: options?.onDismiss },
      ]);
      return false;
    },
    [getRestriction],
  );

  return { getRestriction, isEnabled, ensureAccess };
}
