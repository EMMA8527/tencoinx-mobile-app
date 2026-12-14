import type { SecureStorageApi } from './secureStorage';

/**
 * Web implementation backed by localStorage. Note: localStorage is NOT
 * encrypted — on web there is no OS keychain to lean on. Falls back to an
 * in-memory store when localStorage is unavailable (private mode / SSR).
 */
const memory = new Map<string, string>();

let warned = false;
function warnOnce(reason: string, e?: unknown) {
  if (warned) return;
  warned = true;
  console.warn(`[secureStorage] ${reason}; using in-memory storage (data will not persist).`, e ?? '');
}

function getLocalStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch {
    /* access can throw in sandboxed iframes */
  }
  return null;
}

function requireLocalStorage(): Storage {
  const ls = getLocalStorage();
  if (!ls) throw new Error('localStorage is unavailable');
  return ls;
}

const secureStorage: SecureStorageApi = {
  getItemOrThrow: async (key) => requireLocalStorage().getItem(key),
  setItemOrThrow: async (key, value) => requireLocalStorage().setItem(key, value),
  getItem: async (key) => {
    const ls = getLocalStorage();
    if (ls) {
      try {
        return ls.getItem(key);
      } catch (e) {
        warnOnce('localStorage.getItem failed', e);
      }
    }
    return memory.has(key) ? memory.get(key)! : null;
  },
  setItem: async (key, value) => {
    const ls = getLocalStorage();
    if (ls) {
      try {
        ls.setItem(key, value);
        return;
      } catch (e) {
        warnOnce('localStorage.setItem failed', e);
      }
    }
    memory.set(key, value);
  },
  removeItem: async (key) => {
    const ls = getLocalStorage();
    if (ls) {
      try {
        ls.removeItem(key);
        return;
      } catch (e) {
        warnOnce('localStorage.removeItem failed', e);
      }
    }
    memory.delete(key);
  },
  clear: async () => {
    const ls = getLocalStorage();
    if (ls) {
      try {
        ls.clear();
        return;
      } catch (e) {
        warnOnce('localStorage.clear failed', e);
      }
    }
    memory.clear();
  },
};

export default secureStorage;
