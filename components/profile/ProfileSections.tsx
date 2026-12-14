import React from 'react';
import { AtSign, BadgeCheck, Fingerprint, KeyRound, Lock, LogOut, Mail, MapPin, Phone, Smartphone, Trash2, User } from 'lucide-react-native';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { useTheme } from '@/contexts/ThemeContext';
import type { AccountExtras, IdentityState } from './profileModel';
import type { BiometricLogin } from './useBiometricLogin';

export type ProfileSheet = 'name' | 'username' | 'address' | 'password' | 'pin' | 'devices' | 'logout' | 'delete';
type Open = (sheet: ProfileSheet) => void;

/** Marks a value that can no longer change; the row's subtitle says why. */
function Locked() {
  const { colors } = useTheme();
  return <Lock size={16} color={colors.textSecondary} strokeWidth={1.75} />;
}

interface DetailsSectionProps {
  fullName: string;
  username: string | null;
  email: string;
  phone: string | null;
  phoneVerified: boolean;
  identity: IdentityState;
  extras: AccountExtras;
  onOpen: Open;
  onVerifyPhone: () => void;
}

/** The value is the title and its name the subtitle, so a name or an email is never set in caption size. */
export function DetailsSection({
  fullName,
  username,
  email,
  phone,
  phoneVerified,
  identity,
  extras,
  onOpen,
  onVerifyPhone,
}: DetailsSectionProps) {
  const { nameEditable, usernameChangeAvailable, verifiedName, address } = extras;
  const nameNote = nameEditable
    ? 'Full name'
    : identity === 'verified'
      ? 'Full name, locked after verification'
      : identity === 'review'
        ? 'Full name, locked during verification'
        : 'Full name';
  const handle = username ? `@${username}` : 'No username yet';

  return (
    <ListGroup header="Your details">
      <ListRow
        icon={User}
        title={fullName}
        subtitle={nameNote}
        trailing={nameEditable ? undefined : <Locked />}
        onPress={nameEditable ? () => onOpen('name') : undefined}
        accessibilityLabel={nameEditable ? `Edit full name, ${fullName}` : `${nameNote}: ${fullName}`}
        testID="row-name"
      />
      {verifiedName && verifiedName.toLowerCase() !== fullName.toLowerCase() ? (
        <ListRow icon={BadgeCheck} title={verifiedName} subtitle="Name on your verified ID" trailing={<Locked />} />
      ) : null}
      <ListRow
        icon={AtSign}
        title={handle}
        subtitle={usernameChangeAvailable ? 'Username, can be changed once' : 'Username, already changed once'}
        trailing={usernameChangeAvailable ? undefined : <Locked />}
        onPress={usernameChangeAvailable ? () => onOpen('username') : undefined}
        accessibilityLabel={
          usernameChangeAvailable ? `Change username, ${handle}. You can do this once` : `Username, already changed once: ${handle}`
        }
        testID="row-username"
      />
      <ListRow icon={Mail} title={email} subtitle="Email, can't be changed" trailing={<Locked />} />
      <ListRow
        icon={Phone}
        title={phone ?? 'Add your phone number'}
        subtitle="Phone number"
        status={phoneVerified ? { label: 'Verified', tone: 'success' } : { label: 'Not verified', tone: 'warning' }}
        onPress={phoneVerified ? undefined : onVerifyPhone}
        testID="row-phone"
      />
      <ListRow
        icon={MapPin}
        title={address ? [address.address, address.city, address.state].filter(Boolean).join(', ') : 'Add your home address'}
        subtitle={address ? 'Home address' : 'Optional'}
        onPress={() => onOpen('address')}
        testID="row-address"
      />
    </ListGroup>
  );
}

interface SecuritySectionProps {
  deviceCount: number;
  biometric: BiometricLogin;
  onOpen: Open;
}

export function SecuritySection({ deviceCount, biometric, onOpen }: SecuritySectionProps) {
  const biometricRow = {
    icon: Fingerprint,
    title: biometric.label ? `Log in with ${biometric.label}` : 'Log in with face or fingerprint',
    switch: { value: biometric.on, onValueChange: biometric.toggle },
    testID: 'row-biometric',
  };
  return (
    <ListGroup header="Security">
      <ListRow icon={KeyRound} title="Change password" onPress={() => onOpen('password')} testID="row-password" />
      <ListRow
        icon={Lock}
        title="Change PIN"
        subtitle="Or reset it if you forgot it"
        onPress={() => onOpen('pin')}
        testID="row-pin"
      />
      {biometric.blockedBy ? (
        <ListRow {...biometricRow} disabled disabledReason={biometric.blockedBy} />
      ) : (
        <ListRow {...biometricRow} />
      )}
      <ListRow
        icon={Smartphone}
        title="Devices"
        subtitle={deviceCount === 1 ? '1 device has logged in' : `${deviceCount} devices have logged in`}
        onPress={() => onOpen('devices')}
        testID="row-devices"
      />
    </ListGroup>
  );
}

export function AccountSection({ onOpen }: { onOpen: Open }) {
  return (
    <ListGroup header="Account">
      <ListRow icon={LogOut} title="Log out" onPress={() => onOpen('logout')} chevron={false} testID="row-logout" />
      <ListRow
        icon={Trash2}
        title="Delete account"
        destructive
        onPress={() => onOpen('delete')}
        chevron={false}
        testID="row-delete"
      />
    </ListGroup>
  );
}
