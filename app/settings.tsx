import React, { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import {
  Activity,
  BadgeCheck,
  Bell,
  EyeOff,
  FileText,
  Gift,
  Headphones,
  HelpCircle,
  Info,
  Landmark,
  Lock,
  LogOut,
  Scale,
  ShieldCheck,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { SUPPORT_LINKS } from '@/constants/links';
import { spacing } from '@/constants/layout';
import { formatUserName } from '@/utils';
import { openExternalLink } from '@/utils/openLink';
import { ConfirmSheet } from '@/components/ui/ConfirmSheet';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { AppearanceRow } from '@/components/settings/AppearanceRow';
import { BiometricRow } from '@/components/settings/BiometricRow';
import { PersonRow } from '@/components/settings/PersonRow';
import { summariseVerification } from '@/components/settings/settingsModel';

type Route = '/profile' | '/kyc-verification/verification' | '/pay/payment-methods' | '/invite' | '/notification-preferences' | '/security-safety' | '/support/contact-support' | '/support/service-status' | '/auth/login';

const APP_VERSION = Constants.expoConfig?.version ?? null;

export default function SettingsScreen() {
  const router = useRouter();
  const { balanceVisible, toggleBalanceVisible, lockedFunds, setLockedFunds } = useTheme();
  const { userProfile, isVerified, verification, logout } = useAuth();
  const [confirm, setConfirm] = useState<'logout' | 'lock' | null>(null);

  const go = useCallback((route: Route) => router.push(route as never), [router]);

  const fullName = userProfile ? formatUserName(userProfile) || userProfile.username || 'TENCOINX user' : null;
  const person =
    userProfile && fullName
      ? { fullName, username: userProfile.username?.trim() || null, imageUri: userProfile.profile?.avatar?.trim() || null }
      : null;
  const kyc = summariseVerification(isVerified, verification.status);

  return (
    <Screen header={<ScreenBar title="Settings" onBack={() => router.back()} />}>
      <View style={styles.stack}>
        <PersonRow person={person} onPress={() => go('/profile')} />

        <ListGroup header="Account">
          <ListRow
            icon={BadgeCheck}
            title="Identity verification"
            subtitle={kyc.subtitle}
            status={kyc.chip}
            onPress={() => go('/kyc-verification/verification')}
            testID="settings-verification"
          />
          <ListRow
            icon={Landmark}
            title="Payment methods"
            subtitle="Bank accounts and mobile money"
            onPress={() => go('/pay/payment-methods')}
            testID="settings-payment-methods"
          />
          <ListRow
            icon={Gift}
            title="Refer and earn"
            subtitle="Invite friends to TENCOINX"
            onPress={() => go('/invite')}
            testID="settings-invite"
          />
        </ListGroup>

        <ListGroup header="Preferences">
          <AppearanceRow />
          <ListRow
            icon={EyeOff}
            title="Hide balances"
            subtitle="Show •••• instead of amounts"
            switch={{ value: !balanceVisible, onValueChange: () => toggleBalanceVisible() }}
            testID="settings-hide-balances"
          />
          <BiometricRow />
          <ListRow
            icon={Lock}
            title="Lock bank withdrawals"
            subtitle="Blocks them from this phone only"
            switch={{
              value: lockedFunds,
              onValueChange: (next) => (next ? setConfirm('lock') : setLockedFunds(false)),
            }}
            testID="settings-lock-withdrawals"
          />
          <ListRow
            icon={Bell}
            title="Notifications"
            subtitle="Choose what we send you"
            onPress={() => go('/notification-preferences')}
            testID="settings-notifications"
          />
        </ListGroup>

        <ListGroup header="Help">
          <ListRow
            icon={ShieldCheck}
            title="Security and safety"
            subtitle="Keep your account safe"
            onPress={() => go('/security-safety')}
            testID="settings-security"
          />
          <ListRow
            icon={HelpCircle}
            title="Help center"
            subtitle="Answers to common questions"
            onPress={() => void openExternalLink(SUPPORT_LINKS.helpCenter)}
            testID="settings-help-center"
          />
          <ListRow
            icon={Headphones}
            title="Help and support"
            subtitle="Ask for help, or reach us"
            onPress={() => go('/support/contact-support')}
            testID="settings-contact"
          />
          <ListRow
            icon={Activity}
            title="Service status"
            subtitle="What is paused right now"
            onPress={() => go('/support/service-status')}
            testID="settings-service-status"
          />
        </ListGroup>

        <ListGroup header="Legal">
          <ListRow
            icon={FileText}
            title="Terms of service"
            onPress={() => void openExternalLink(SUPPORT_LINKS.terms)}
            testID="settings-terms"
          />
          <ListRow
            icon={Scale}
            title="Privacy policy"
            onPress={() => void openExternalLink(SUPPORT_LINKS.privacy)}
            testID="settings-privacy"
          />
          <ListRow
            icon={Info}
            title="Compliance information"
            onPress={() => void openExternalLink(SUPPORT_LINKS.compliance)}
            testID="settings-compliance"
          />
          {APP_VERSION ? <ListRow title="App version" value={APP_VERSION} testID="settings-version" /> : null}
        </ListGroup>

        <ListGroup>
          <ListRow
            icon={LogOut}
            title="Log out"
            destructive
            onPress={() => setConfirm('logout')}
            chevron={false}
            testID="settings-logout"
          />
        </ListGroup>
      </View>

      <ConfirmSheet
        visible={confirm === 'lock'}
        onClose={() => setConfirm(null)}
        title="Lock bank withdrawals?"
        body="Bank withdrawals started on this phone are blocked until you unlock them here. Other phones are not affected."
        confirmLabel="Lock withdrawals"
        onConfirm={() => {
          setLockedFunds(true);
          setConfirm(null);
        }}
        testID="settings-lock-sheet"
      />

      <ConfirmSheet
        visible={confirm === 'logout'}
        onClose={() => setConfirm(null)}
        title="Log out of TENCOINX?"
        body="You'll need to sign in again to use your wallet."
        confirmLabel="Log out"
        destructive
        onConfirm={async () => {
          await logout();
          setConfirm(null);
          router.replace('/auth/login' as never);
        }}
        testID="settings-logout-sheet"
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.xl },
});
