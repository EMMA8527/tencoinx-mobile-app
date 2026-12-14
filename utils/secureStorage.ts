/**
 * Platform-aware secure key/value storage.
 *
 * Metro resolves the platform-specific implementation automatically:
 *   - native (iOS/Android dev client / standalone): `secureStorage.native.ts`
 *     backed by react-native-encrypted-storage (Keychain / Keystore).
 *   - web: `secureStorage.web.ts` backed by localStorage.
 *
 * This base module is the fallback used by environments where neither
 * platform extension applies (e.g. jest / SSR) and is the source of truth
 * for the shared type. It keeps values in memory only — data does NOT
 * persist across restarts.
 */

/** What a customer's money depends on: these reject when the phone's own storage fails, and never fall back to memory. */
export interface DurableStorage {
  getItemOrThrow(key: string): Promise<string | null>;
  setItemOrThrow(key: string, value: string): Promise<void>;
}

/** `getItem` and `setItem` never reject: without the phone's storage they use memory, which a restart empties. */
export interface SecureStorageApi extends DurableStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
}

const memory = new Map<string, string>();

const noStorage = async (): Promise<never> => {
  throw new Error('This platform has no lasting storage');
};

const secureStorage: SecureStorageApi = {
  getItemOrThrow: noStorage,
  setItemOrThrow: noStorage,
  getItem: async (key) => (memory.has(key) ? memory.get(key)! : null),
  setItem: async (key, value) => {
    memory.set(key, value);
  },
  removeItem: async (key) => {
    memory.delete(key);
  },
  clear: async () => {
    memory.clear();
  },
};

export default secureStorage;
