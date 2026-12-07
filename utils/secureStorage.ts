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
export interface SecureStorageApi {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
  clear(): Promise<void>;
}

const memory = new Map<string, string>();

const secureStorage: SecureStorageApi = {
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
