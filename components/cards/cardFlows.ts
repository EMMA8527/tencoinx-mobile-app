import { showToast } from '@/components/ui/Toast';

/**
 * Fund, Withdraw, Copy and the Manage card rows open flows that are not designed or built yet (each needs the PIN and
 * an issuer). Until one exists the control is real and says so. When a flow is built, replace its call to
 * `explainNotAvailable` with the navigation; nothing else changes.
 */
export const NOT_AVAILABLE = "This isn't available in this version of the app yet.";

export function explainNotAvailable(): void {
  showToast(NOT_AVAILABLE);
}
