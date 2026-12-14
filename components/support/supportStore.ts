import secureStorage from '@/utils/secureStorage';
import { createSupportStore } from './supportMemory';

/** The phone's one record of support drafts and unsent messages. Plain storage: none of it is money. */
export const supportStore = createSupportStore(secureStorage);
