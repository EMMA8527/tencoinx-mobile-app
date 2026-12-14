/**
 * Dev-only. Plays a phone with Face ID for dev/ui/scenarios/lock.cjs: copy it to utils/biometric.web.ts, take the
 * pictures, then delete the copy. The app must never ship it.
 *
 * localStorage: `dev_face` is what Face ID answers, `yes` or `no`. Without it the phone has no Face ID.
 */
import type { BiometricCapability } from './biometric';

export type { BiometricCapability, BiometricKind } from './biometric';

const answer = () => localStorage.getItem('dev_face');

export async function getBiometricCapability(): Promise<BiometricCapability> {
  const has = answer() !== null;
  return { available: has, enrolled: has, kind: 'face', label: 'Face ID' };
}

export async function authenticateWithBiometrics(promptMessage: string, options?: { passcodeFallback?: boolean }): Promise<boolean> {
  console.log('devFace:', promptMessage, JSON.stringify(options ?? {}));
  await new Promise((done) => setTimeout(done, 600));
  return answer() === 'yes';
}

export const isBiometricEnabled = async () => answer() !== null;
export const setBiometricEnabled = async () => undefined;
