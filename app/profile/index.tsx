import React, { useCallback, useState } from "react";
import { RefreshControl, StyleSheet, View } from "react-native";
import { Redirect, useFocusEffect, useRouter } from "expo-router";
import { Settings } from "lucide-react-native";
import { ConfirmSheet } from "@/components/ui/ConfirmSheet";
import { ErrorBanner } from "@/components/ui/ErrorBanner";
import { ListSkeleton } from "@/components/ui/ListSkeleton";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { Screen } from "@/components/ui/Screen";
import { ScreenBar } from "@/components/ui/ScreenBar";
import { ChangePasswordSheet } from "@/components/profile/ChangePasswordSheet";
import { ChangePinSheet } from "@/components/profile/ChangePinSheet";
import { DeleteAccountSheet, type MoneyCheck } from "@/components/profile/DeleteAccountSheet";
import { AddressSheet, NameSheet, UsernameSheet } from "@/components/profile/DetailSheets";
import { DevicesSheet } from "@/components/profile/DevicesSheet";
import { IdentityNotice } from "@/components/profile/IdentityNotice";
import { ProfileHero, ProfileHeroSkeleton } from "@/components/profile/ProfileHero";
import {
  AccountSection,
  DetailsSection,
  SecuritySection,
  type ProfileSheet,
} from "@/components/profile/ProfileSections";
import {
  deviceViews,
  displayPhone,
  heldBalances,
  identityState,
  readAccountExtras,
} from "@/components/profile/profileModel";
import { useBiometricLogin } from "@/components/profile/useBiometricLogin";
import { useProfileActions } from "@/components/profile/useProfileActions";
import { useApi } from "@/contexts/ApiContext";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { layout } from "@/constants/layout";
import { useOffline } from "@/hooks/useOffline";
import { capitalizeFirst } from "@/utils/helper";
import { formatUserName } from "@/utils";

export default function ProfileScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { userProfile, isAuthenticated, isLoading, hasLoggedInBefore } = useAuth();
  const { refetchOverview } = useApi();
  const actions = useProfileActions();
  const biometric = useBiometricLogin();

  const [sheet, setSheet] = useState<ProfileSheet | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<unknown>(null);
  const [money, setMoney] = useState<MoneyCheck>({ state: "checking" });
  const offline = useOffline(refreshError);

  const { refresh } = actions;
  const reload = useCallback(
    () =>
      refresh().then(
        () => setRefreshError(null),
        (error: unknown) => setRefreshError(error),
      ),
    [refresh],
  );

  // Coming back from phone or identity verification shows the new state
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) void reload();
    }, [isAuthenticated, reload]),
  );

  const pullToRefresh = async () => {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  };

  const checkMoney = async () => {
    setMoney({ state: "checking" });
    const { data, isError } = await refetchOverview();
    if (isError || !data) {
      setMoney({ state: "unknown" });
      return;
    }
    const balances = heldBalances(data);
    setMoney(balances.length > 0 ? { state: "held", balances } : { state: "empty" });
  };

  const open = (next: ProfileSheet) => {
    if (next === "delete") void checkMoney();
    setSheet(next);
  };
  const close = () => setSheet(null);

  const header = (
    <ScreenBar
      title="Profile"
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/(tabs)"))}
      action={{ icon: Settings, accessibilityLabel: "Open settings", onPress: () => router.push("/settings") }}
    />
  );

  if (!isLoading && !isAuthenticated) {
    return <Redirect href={hasLoggedInBefore ? "/auth/login" : "/auth/onboarding"} />;
  }

  if (!userProfile) {
    return (
      <Screen header={header} contentStyle={styles.body}>
        <ProfileHeroSkeleton />
        <ListSkeleton variant="list" rows={5} />
        <ListSkeleton variant="list" rows={4} />
      </Screen>
    );
  }

  const profile = userProfile.profile;
  const extras = readAccountExtras(userProfile);
  const username = userProfile.username?.trim() || null;
  const fullName = extras.fullName ?? (formatUserName(userProfile) || username || userProfile.email);
  const identity = identityState(profile);
  const devices = deviceViews(userProfile.devices ?? []);
  const accountType = capitalizeFirst(userProfile.userType?.toLowerCase());

  return (
    <Screen
      header={header}
      contentStyle={styles.body}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => void pullToRefresh()} tintColor={colors.tint} />
      }
      testID="profile-screen"
    >
      {offline ? (
        <OfflineBanner error={refreshError} message="You're offline. Your details may be out of date." />
      ) : refreshError ? (
        <ErrorBanner message="We couldn't load your latest details." onRetry={() => void reload()} />
      ) : null}

      <ProfileHero
        fullName={fullName}
        username={username}
        avatarUri={profile?.avatar || null}
        identity={identity}
        accountType={accountType ? `${accountType} account` : null}
        accountId={userProfile.uid ?? null}
      />
      <IdentityNotice
        identity={identity}
        message={profile?.reviewMessage || profile?.idVerificationMsg || null}
        onVerify={() => router.push("/kyc-verification/verification")}
      />

      <View style={styles.sections}>
        <DetailsSection
          fullName={fullName}
          username={username}
          email={userProfile.email}
          phone={displayPhone(userProfile.phone)}
          phoneVerified={profile?.phoneVerified === true}
          identity={identity}
          extras={extras}
          onOpen={open}
          onVerifyPhone={() => router.push({ pathname: "/profile/verify-phone", params: { isEmail: "phone" } })}
        />
        <SecuritySection deviceCount={devices.length} biometric={biometric} onOpen={open} />
        <AccountSection onOpen={open} />
      </View>

      <NameSheet
        visible={sheet === "name"}
        onClose={close}
        actions={actions}
        current={fullName}
        endsVerification={identity === "review"}
      />
      <UsernameSheet visible={sheet === "username"} onClose={close} actions={actions} current={username} />
      <AddressSheet
        visible={sheet === "address"}
        onClose={close}
        actions={actions}
        current={extras.address}
        country={profile?.country || null}
      />
      <ChangePasswordSheet visible={sheet === "password"} onClose={close} actions={actions} />
      <ChangePinSheet visible={sheet === "pin"} onClose={close} actions={actions} />
      <DevicesSheet visible={sheet === "devices"} onClose={close} devices={devices} actions={actions} />
      <ConfirmSheet
        visible={sheet === "logout"}
        onClose={close}
        title="Log out?"
        body="Your money and details stay safe in your account. You can log in again at any time."
        confirmLabel="Log out"
        destructive
        onConfirm={actions.logOut}
        testID="logout-sheet"
      />
      <DeleteAccountSheet
        visible={sheet === "delete"}
        onClose={close}
        money={money}
        onCheckMoney={() => void checkMoney()}
        actions={actions}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: layout.stackGap, paddingTop: layout.stackGap },
  sections: { gap: layout.sectionGap, marginTop: layout.stackGap },
});
