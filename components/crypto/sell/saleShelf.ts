import { createShelf } from '@/components/attempts/attemptShelf';
import secureStorage from '@/utils/secureStorage';
import { parseAttempt, type SaleAttempt } from './saleAttempt';

/** Sales this customer sent from this phone whose outcome is not known. In encrypted storage, without the PIN. */
export const saleShelf = createShelf<SaleAttempt>(secureStorage, parseAttempt);

export const saleSlot = (userId: string): string => `tcx_sell_attempt_${userId}`;
