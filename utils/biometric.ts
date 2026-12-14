import { Platform } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import secureStorage from './secureStorage';

const STORAGE_KEY = 'tcx_biometric_enabled';

export type BiometricKind = 'face' | 'fingerprint' | 'iris' | 'generic';

export interface BiometricCapability {
  available: boolean;
  enrolled: boolean;
  kind: BiometricKind;
  label: string;
}

/**
 * Check whether the current device has biometric hardware and the user has
 * enrolled at least one biometric (Face ID, Touch ID, fingerprint, etc.).
 */
export async function getBiometricCapability(): Promise<BiometricCapability> {
  if (Platform.OS === 'web') {
    return { available: false, enrolled: false, kind: 'generic', label: 'Biometric' };
  }
  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    let kind: BiometricKind = 'generic';
    let label = 'Biometric';
    if (types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      kind = 'face';
      label = Platform.OS === 'ios' ? 'Face ID' : 'Face Unlock';
    } else if (types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      kind = 'fingerprint';
      label = Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint';
    } else if (types.includes(LocalAuthentication.AuthenticationType.IRIS)) {
      kind = 'iris';
      label = 'Iris';
    }
    return { available: !!hasHardware, enrolled: !!isEnrolled, kind, label };
  } catch (e) {
    console.log('[Biometric] capability check failed', e);
    return { available: false, enrolled: false, kind: 'generic', label: 'Biometric' };
  }
}

/**
 * Prompt the user to authenticate with biometrics. Returns true on success.
 * On web (or unsupported devices) this returns false without throwing.
 * `passcodeFallback`: the phone's own passcode is accepted as well.
 */
export async function authenticateWithBiometrics(
  promptMessage: string = 'Authenticate to continue',
  { passcodeFallback = true }: { passcodeFallback?: boolean } = {},
): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const cap = await getBiometricCapability();
    if (!cap.available || !cap.enrolled) return false;
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      // An empty label takes the button away on iOS
      fallbackLabel: passcodeFallback ? 'Use Passcode' : '',
      cancelLabel: 'Cancel',
      disableDeviceFallback: !passcodeFallback,
    });
    return !!result.success;
  } catch (e) {
    console.log('[Biometric] auth failed', e);
    return false;
  }
}

export async function isBiometricEnabled(): Promise<boolean> {
  try {
    const v = await secureStorage.getItem(STORAGE_KEY);
    return v === '1';
  } catch {
    return false;
  }
}

export async function setBiometricEnabled(enabled: boolean): Promise<void> {
  try {
    await secureStorage.setItem(STORAGE_KEY, enabled ? '1' : '0');
  } catch (e) {
    console.log('[Biometric] persist failed', e);
  }
}
