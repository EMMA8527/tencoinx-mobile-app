import EncryptedStorage from 'react-native-encrypted-storage';
import type { SecureStorageApi } from './secureStorage';

/**
 * Native implementation backed by react-native-encrypted-storage
 * (iOS Keychain / Android EncryptedSharedPreferences).
 *
 * The native module is not linked in Expo Go, so every call is guarded:
 * if the module is missing or throws, we fall back to an in-memory store
 * (data will not persist) and warn once, rather than crashing the app.
 */
const memory = new Map<string, string>();

let warned = false;
function fallbackWarn(e: unknown) {
  if (warned) return;
  warned = true;
  console.warn(
    '[secureStorage] EncryptedStorage unavailable (Expo Go or unlinked native module); ' +
      'using in-memory storage. Data will not persist. Use a dev client / standalone build for secure persistence.',
    e,
  );
}

const secureStorage: SecureStorageApi = {
  getItemOrThrow: async (key) => (await EncryptedStorage.getItem(key)) ?? null,
  setItemOrThrow: (key, value) => EncryptedStorage.setItem(key, value),
  getItem: async (key) => {
    try {
      return (await EncryptedStorage.getItem(key)) ?? null;
    } catch (e) {
      fallbackWarn(e);
      return memory.has(key) ? memory.get(key)! : null;
    }
  },
  setItem: async (key, value) => {
    try {
      await EncryptedStorage.setItem(key, value);
    } catch (e) {
      fallbackWarn(e);
      memory.set(key, value);
    }
  },
  removeItem: async (key) => {
    try {
      await EncryptedStorage.removeItem(key);
    } catch (e) {
      fallbackWarn(e);
      memory.delete(key);
    }
  },
  clear: async () => {
    try {
      await EncryptedStorage.clear();
    } catch (e) {
      fallbackWarn(e);
      memory.clear();
    }
  },
};

export default secureStorage;
