import { useState, useEffect, useCallback, useMemo, useRef, useSyncExternalStore } from "react";
import secureStorage from "@/utils/secureStorage";
import createContextHook from "@nkzw/create-context-hook";
import { ApiError, SessionEndedError } from "@/services/apiError";
import { appLock, isLocked } from "@/services/lockDevice";
import { pushDevice } from "@/services/pushDevice";
import { api, onSessionRefused } from "@/services/api";
import { supportDesk } from "@/services/supportDevice";
import { readSupportSignIn } from "@/services/supportSession";
import type { AppSession } from "@/utils/authGate";
import {
  VipTier,
  getVipTierByVolume,
  getVipTierByLevel,
  VIP_TIERS,
} from "@/constants/vip-tiers";
import { AppUser, MeResponse, STORAGE_KEYS } from "@/types/general";
import { normalizeUser, normalizeVerificationStatus } from "@/utils";
import { UserLocation, VerificationData } from "@/types/context.types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

/** What older versions kept on the phone and nothing reads any more: the PIN, a refresh token and an expiry time. */
const LEFTOVERS = ["tcx_pin", "tcx_refresh_token", "tcx_token_exp_at"] as const;
const CLEAN_UP = "1";

/** Once per phone. Runs again if it was cut short. */
async function removeLeftovers(): Promise<void> {
  if ((await secureStorage.getItem(STORAGE_KEYS.CLEANED_UP)) === CLEAN_UP) return;
  await Promise.all(LEFTOVERS.map((key) => secureStorage.removeItem(key)));
  await secureStorage.setItem(STORAGE_KEYS.CLEANED_UP, CLEAN_UP);
}

/** What a log-in request came to. `code` is the server's own name for a refusal (`ACCOUNT_RESTRICTED`, `ACCOUNT_OPEN`). */
export interface SignInReply {
  success: boolean;
  message?: string;
  code?: string;
  data?: unknown;
}

const signInFailure = (error: unknown): SignInReply => ({
  success: false,
  message: error instanceof Error ? error.message : undefined,
  code: error instanceof ApiError ? error.code : undefined,
});

/** An unlock with the phone's biometrics waits this long for the server to say the session is still good. */
const SESSION_CHECK_MS = 4000;

type SessionCheck = { state: "alive"; profile: MeResponse } | { state: "ended" } | { state: "unknown" };

/** Asks the server whether a session still works. Never rejects: no answer in time is `unknown`. */
function checkSession(token: string): Promise<SessionCheck> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ state: "unknown" }), SESSION_CHECK_MS);
    api.user
      .me(token)
      .then(
        (profile) => resolve({ state: "alive", profile }),
        (error: unknown) => resolve({ state: error instanceof SessionEndedError ? "ended" : "unknown" }),
      )
      .finally(() => clearTimeout(timer));
  });
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [fullSession, setIsAuthenticated] = useState<boolean>(false);
  const support = useSyncExternalStore(supportDesk.subscribe, supportDesk.getState, supportDesk.getState);
  /** False until the phone's storage has said which kind of session it holds, if any. */
  const [storageRead, setStorageRead] = useState<boolean>(false);
  // A support-only sign-in is never a full session, whatever else is still being cleared: everything that asks for this
  // stays closed
  const isAuthenticated = fullSession && support.kind !== "active";
  const [user, setUser] = useState<AppUser | null>(null);
  const [userProfile, setUserProfile] = useState<MeResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  /** The app opened with a saved session but could not reach the server to load the account. The session is kept. */
  const [launchFailed, setLaunchFailed] = useState<boolean>(false);
  const [launchAttempt, setLaunchAttempt] = useState<number>(0);
  /** The server had ended the session by the time the app opened, so the log-in screen says why. */
  const [sessionExpired, setSessionExpired] = useState<boolean>(false);
  const [hasLoggedInBefore, setHasLoggedInBefore] = useState<boolean>(false);
  const [userLocation, setUserLocationState] = useState<UserLocation>();
  const [vipTier, setVipTierState] = useState<VipTier>(VIP_TIERS[0]);
  const [tradingVolume, setTradingVolumeState] = useState<number>(0);
  const [hasSeenLanguageSelect, setHasSeenLanguageSelectState] =
    useState<boolean>(false);
  const [hasAcceptedPayTerms, setHasAcceptedPayTermsState] =
    useState<boolean>(false);
  const [hasAcceptedCardTerms, setHasAcceptedCardTermsState] =
    useState<boolean>(false);
  const [logoutLoading, setLogoutLoading] = useState<boolean>(false);
  /** Goes up with every new session. An unlock keeps the one there is. */
  const [sessionCount, setSessionCount] = useState<number>(0);
  /** The session in use, known at once while storage is still writing. Null while signed out or launching. */
  const currentToken = useRef<string | null>(null);

  // Live verification state purely derived from active userProfile (not cached)
  const verification: VerificationData = useMemo(() => {
    const status = normalizeVerificationStatus(userProfile?.profile?.kycStatus);
    return {
      status,
      identityVerified: Boolean(userProfile?.profile?.identityVerified),
    };
  }, [userProfile]);

  const startSession = useCallback(
    async (token: string, userData: AppUser) => {
      currentToken.current = token;
      await Promise.all([
        secureStorage.setItem(STORAGE_KEYS.TOKEN, token),
        secureStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData)),
        secureStorage.setItem(STORAGE_KEYS.LAST_EMAIL, userData.email),
        secureStorage.setItem(STORAGE_KEYS.USER_ID, userData.id),
      ]);
      // After the new token: a phone that stops in between holds both, and the next launch keeps the full one
      await supportDesk.forget();
      setUser(userData);
      setIsAuthenticated(true);
      setSessionExpired(false);
      setHasLoggedInBefore(true);
      setSessionCount((count) => count + 1);
      // A PIN given on the lock of a cold start finishes the launch as well
      setLaunchFailed(false);
      setIsLoading(false);
      appLock.open();
    },
    [],
  );

  const clearAuthSession = useCallback(async () => {
    currentToken.current = null;
    setIsAuthenticated(false);
    setUser(null);
    setUserProfile(null);
    setLaunchFailed(false);
    setIsLoading(false);

    // The next person to log in on this phone must not see cached balances
    queryClient.clear();

    await Promise.all([
      secureStorage.removeItem(STORAGE_KEYS.TOKEN),
      secureStorage.removeItem(STORAGE_KEYS.LAST_INPUT_AT),
      secureStorage.removeItem(STORAGE_KEYS.USER),
      secureStorage.removeItem(STORAGE_KEYS.VERIFICATION),
    ]);
  }, [queryClient]);

  const clearLocalAppData = useCallback(async () => {
    const token = currentToken.current ?? (await secureStorage.getItem(STORAGE_KEYS.TOKEN));
    currentToken.current = null;
    await pushDevice.forget(() => secureStorage.clear());
    queryClient.clear();
    // Not awaited: forgetting never waits for the server. A session that already ended is refused, which is fine
    if (token) void api.user.logout(token).catch(() => undefined);

    setIsAuthenticated(false);
    setUser(null);
    setUserProfile(null);
    setLaunchFailed(false);
    setIsLoading(false);
    setHasLoggedInBefore(false);
    setUserLocationState(undefined);
    setVipTierState(VIP_TIERS[0]);
    setTradingVolumeState(0);
    setHasSeenLanguageSelectState(false);
    setHasAcceptedPayTermsState(false);
    setHasAcceptedCardTermsState(false);
  }, [queryClient]);

  useEffect(() => {
    const loadAuth = async () => {
      void removeLeftovers();
      let settled = true;
      try {
        const [
          token,
          lastInputAt,
          storedUser,
          storedLocation,
          storedVip,
          storedVolume,
          seenLang,
          lastEmail,
          userId,
        ] = await Promise.all([
          secureStorage.getItem(STORAGE_KEYS.TOKEN),
          secureStorage.getItem(STORAGE_KEYS.LAST_INPUT_AT),
          secureStorage.getItem(STORAGE_KEYS.USER),
          secureStorage.getItem(STORAGE_KEYS.LOCATION),
          secureStorage.getItem(STORAGE_KEYS.VIP_LEVEL),
          secureStorage.getItem(STORAGE_KEYS.TRADING_VOLUME),
          secureStorage.getItem(STORAGE_KEYS.HAS_SEEN_LANGUAGE),
          secureStorage.getItem(STORAGE_KEYS.LAST_EMAIL),
          secureStorage.getItem(STORAGE_KEYS.USER_ID),
        ]);

        // A persisted last-email (or stored user) means this device has
        // completed login at least once — used to land returning users on
        // the login screen instead of onboarding.
        if ((lastEmail || storedUser) && userId) {
          setHasLoggedInBefore(true);
        }

        if (seenLang === "true") {
          setHasSeenLanguageSelectState(true);
        }

        const [storedPayTerms, storedCardTerms] = await Promise.all([
          secureStorage.getItem(STORAGE_KEYS.HAS_ACCEPTED_PAY_TERMS),
          secureStorage.getItem(STORAGE_KEYS.HAS_ACCEPTED_CARD_TERMS),
        ]);
        if (storedPayTerms === "true") setHasAcceptedPayTermsState(true);
        if (storedCardTerms === "true") setHasAcceptedCardTermsState(true);

        if (storedLocation) {
          try {
            setUserLocationState(JSON.parse(storedLocation));
          } catch {
            /* ignore */
          }
        }

        if (storedVolume) {
          const vol = parseFloat(storedVolume);
          setTradingVolumeState(vol);
          if (storedVip) {
            setVipTierState(getVipTierByLevel(parseInt(storedVip, 10)));
          } else {
            setVipTierState(getVipTierByVolume(vol));
          }
        }

        if (token && storedUser) {
          await supportDesk.forget();
          setStorageRead(true);
          setUser(normalizeUser(JSON.parse(storedUser)));

          // Away too long: the account is loaded once the customer has opened the lock (`unlockWithPin`, `unlock`)
          appLock.restore(lastInputAt);
          if (isLocked()) {
            settled = false;
            return;
          }

          const freshUser = await api.user.me(token);
          currentToken.current = token;
          setUserProfile(freshUser);
          setIsAuthenticated(true);
        } else {
          // First: it empties the cache, and the support screens start loading as soon as they are restored
          await clearAuthSession();
          await supportDesk.restore();
          setStorageRead(true);
        }
      } catch (e) {
        if (e instanceof SessionEndedError) {
          setSessionExpired(true);
          await clearAuthSession();
        } else {
          // Offline or a server fault: keep the session, stay on the launch screen and offer another try
          settled = false;
          setLaunchFailed(true);
        }
      } finally {
        if (settled) setIsLoading(false);
      }
    };
    void loadAuth();
  }, [clearAuthSession, launchAttempt]);

  const retryLaunch = useCallback(() => {
    setLaunchFailed(false);
    setLaunchAttempt((attempt) => attempt + 1);
  }, []);

  // A refusal for a session that is no longer in use (logged out, or replaced by an unlock) says nothing about this one
  useEffect(
    () =>
      onSessionRefused((token) => {
        if (token === currentToken.current) appLock.endSession();
        supportDesk.refused(token);
      }),
    [],
  );

  // However a support-only sign-in ended, what it loaded goes with it. Drafts are in storage, under the customer's id
  const supportActive = support.kind === "active";
  useEffect(() => {
    if (!supportActive) return undefined;
    return () => queryClient.clear();
  }, [supportActive, queryClient]);

  const getToken = useCallback(
    (): Promise<string | null> => secureStorage.getItem(STORAGE_KEYS.TOKEN),
    [],
  );

  const refreshUserProfile = useCallback(async () => {
    try {
      const activeToken = await getToken();
      if (!activeToken) return null;
      const freshUser = await api.user.me(activeToken);
      // Logged out while this was on its way: the profile must not come back
      if (currentToken.current !== null) setUserProfile(freshUser);
      return freshUser;
    } catch (err) {
      console.log("[Auth] refreshUserProfile failed:", err);
      return null;
    }
  }, [getToken]);

  const login = useCallback(
    async (email: string, password: string): Promise<SignInReply> => {
      try {
        const {
          userId,
          success = false,
        } = await api.auth.login(email, password);

        await secureStorage.setItem(STORAGE_KEYS.USER_ID, userId);

        return { success, data: { userId } };
      } catch (err: any) {
        console.log("[Auth] login failed,", err);
        return signInFailure(err);
      }
    },
    [],
  );

  /**
   * The password step of a support-only sign-in. The id goes to the code step and nowhere else: the account this phone
   * remembers for the PIN stays as it is.
   */
  const askForSupport = useCallback(async (email: string, password: string): Promise<SignInReply> => {
    try {
      const { userId } = await api.auth.login(email, password, true);
      return { success: true, data: { userId } };
    } catch (err) {
      return signInFailure(err);
    }
  }, []);

  const loginWithPin = useCallback(
    async (
      pin: string,
    ): Promise<{
      success: boolean;
      message?: string;
      data?: any;
      error?: string;
    }> => {
      try {
        const storedUser = await secureStorage.getItem(STORAGE_KEYS.USER);
        const user_id = await secureStorage.getItem(STORAGE_KEYS.USER_ID);
        const lastEmail = await secureStorage.getItem(STORAGE_KEYS.LAST_EMAIL);
        const email = storedUser
          ? (JSON.parse(storedUser) as AppUser).email
          : lastEmail;
        const userId = storedUser
          ? (JSON.parse(storedUser) as AppUser).id
          : user_id;

        if (!email || !userId)
          return { success: false, message: "Please try again later." };

        const {
          success = false,
          user: userData,
          accessToken,
        } = await api.auth.loginWithPin(userId, pin);

        if (!accessToken) {
          throw new Error("Login response is missing token data.");
        }

        // The app needs the profile before it opens. Behind the lock of a running app it is already there, so the
        // customer does not wait for the newer one.
        if (userProfile === null) setUserProfile(await api.user.me(accessToken));
        await startSession(accessToken, normalizeUser(userData));
        if (userProfile !== null) void refreshUserProfile();

        return { success, data: userData };
      } catch (err: any) {
        console.log("[Auth] loginWithPin failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [refreshUserProfile, startSession, userProfile],
  );

  /** Opens the lock on the session the phone already has. Also finishes a launch that began behind the lock. */
  const resumeSession = useCallback((token: string, profile: MeResponse) => {
    currentToken.current = token;
    setUserProfile(profile);
    setIsAuthenticated(true);
    setIsLoading(false);
    appLock.open();
  }, []);

  /**
   * The PIN on the lock. It opens the session that is still running; when the server has ended that one, the same PIN logs
   * in again, so the customer types it once.
   */
  const unlockWithPin = useCallback(
    async (pin: string): Promise<{ success: boolean; message?: string }> => {
      const token = await secureStorage.getItem(STORAGE_KEYS.TOKEN);
      const before = appLock.getState();
      const ended = before.status === "locked" && before.sessionEnded;
      if (!token || ended) return loginWithPin(pin);
      try {
        await api.auth.unlock(token, pin);
        // Behind the lock of a running app the profile is already there; a newer one follows
        const profile = userProfile ?? (await api.user.me(token));
        // Logged out meanwhile: there is nothing left to open
        if (appLock.getState().status !== "locked") return { success: true };
        resumeSession(token, profile);
        if (userProfile !== null) void refreshUserProfile();
        return { success: true };
      } catch (err) {
        if (err instanceof SessionEndedError) return loginWithPin(pin);
        return { success: false, message: err instanceof Error ? err.message : undefined };
      }
    },
    [loginWithPin, refreshUserProfile, resumeSession, userProfile],
  );

  /**
   * Opens the lock after the phone has confirmed the customer. It cannot start a session: one the server has ended stays
   * locked and asks for the PIN. With no answer (offline) the app opens, and every request is still the server's to judge.
   */
  const unlock = useCallback(async (): Promise<void> => {
    const token = await secureStorage.getItem(STORAGE_KEYS.TOKEN);
    const check: SessionCheck = token ? await checkSession(token) : { state: "ended" };
    const lock = appLock.getState();
    if (lock.status !== "locked" || lock.sessionEnded) return;
    if (check.state === "ended" || !token) {
      appLock.endSession();
      return;
    }
    if (check.state === "alive") {
      resumeSession(token, check.profile);
      return;
    }
    if (isLoading) {
      // Launching: load the account again, which offers another try when the server cannot be reached
      setLaunchFailed(false);
      setLaunchAttempt((attempt) => attempt + 1);
    }
    appLock.open();
  }, [isLoading, resumeSession]);

  const verifyLogin = useCallback(
    async (userId: string, code: string): Promise<SignInReply> => {
      try {
        const {
          success = false,
          user: userData,
          accessToken,
        } = await api.auth.verifyLogin(userId, code);

        // A support-only answer has no user: it must never open the app
        if (!accessToken || !userData) {
          throw new Error("Verification response is missing token data.");
        }

        setUserProfile(await api.user.me(accessToken));
        await startSession(accessToken, normalizeUser(userData));

        return { success, data: userData };
      } catch (err: any) {
        console.log("[Auth] verifyLogin failed,", err);
        return signInFailure(err);
      }
    },
    [startSession],
  );

  /** The code step of a support-only sign-in. Only now does it take the place of a full session this phone had. */
  const enterSupport = useCallback(
    async (userId: string, code: string): Promise<SignInReply> => {
      try {
        const session = readSupportSignIn(await api.auth.verifySupportLogin(userId, code), userId, Date.now());
        if (!session) throw new Error("Verification response is missing token data.");
        await supportDesk.start(session, clearAuthSession);
        return { success: true };
      } catch (err) {
        return signInFailure(err);
      }
    },
    [clearAuthSession],
  );

  const forgotPassword = useCallback(
    async (
      email: string,
    ): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const {
          success = false,
          message,
        } = await api.auth.forgotPassword(email);

        return { success, message };
      } catch (err: any) {
        console.log("[Auth] forgotPassword failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [],
  );

  const resetPassword = useCallback(
    async (data: {
      email: string;
      code: string;
      newPassword: string;
      confirmNewPassword: string;
    }): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const { success = false, message } = await api.auth.resetPassword(data);

        return { success, message };
      } catch (err: any) {
        console.log("[Auth] resetPassword failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [],
  );

  const changePassword = useCallback(
    async (data: {
      currentPassword: string;
      newPassword: string;
      confirmNewPassword: string;
    }): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const { success = false, message } =
          await api.user.changePassword(data);

        return { success, message };
      } catch (err: any) {
        return { success: false, message: err?.message };
      }
    },
    [],
  );

  const changePIN = useCallback(
    async (data: {
      currentPin: string;
      newPin: string;
      confirmNewPin: string;
    }): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const { success = false, message } = await api.user.changePIN(data);

        return { success, message };
      } catch (err: any) {
        return { success: false, message: err?.message };
      }
    },
    [],
  );

  const { mutateAsync: resetPin } = useMutation({
    mutationFn: (params: {
      email: string;
      code: string;
      pin: string;
      confirmPin: string;
    }) => api.user.resetPin(params),
  });

  const logout = useCallback(async () => {
    setLogoutLoading(true);
    try {
      const token = await getToken();

      setSessionExpired(false);
      // Ends this phone's push token as well: the server stops sending only once its log-out request has arrived
      await pushDevice.forget(clearAuthSession);

      await api.user.logout(token!);
    } catch (err) {
    } finally {
      setLogoutLoading(false);
    }
  }, [clearAuthSession, getToken]);

  const setUserLocation = useCallback((location: UserLocation) => {
    setUserLocationState(location);
    void secureStorage.setItem(STORAGE_KEYS.LOCATION, JSON.stringify(location));
  }, []);

  const setVipLevel = useCallback((level: number) => {
    const tier = getVipTierByLevel(level);
    setVipTierState(tier);
    void secureStorage.setItem(STORAGE_KEYS.VIP_LEVEL, level.toString());
  }, []);

  const updateTradingVolume = useCallback((volume: number) => {
    setTradingVolumeState(volume);
    void secureStorage.setItem(STORAGE_KEYS.TRADING_VOLUME, volume.toString());
    const tier = getVipTierByVolume(volume);
    setVipTierState(tier);
    void secureStorage.setItem(STORAGE_KEYS.VIP_LEVEL, tier.level.toString());
  }, []);

  const setHasSeenLanguageSelect = useCallback((seen: boolean) => {
    setHasSeenLanguageSelectState(seen);
    void secureStorage.setItem(
      STORAGE_KEYS.HAS_SEEN_LANGUAGE,
      seen ? "true" : "false",
    );
  }, []);

  const setVerification = useCallback((_data: VerificationData) => {
    // Verification is not cached; it is purely derived from userProfile
  }, []);

  const acceptPayTerms = useCallback(() => {
    setHasAcceptedPayTermsState(true);
    void secureStorage.setItem(STORAGE_KEYS.HAS_ACCEPTED_PAY_TERMS, "true");
  }, []);

  const acceptCardTerms = useCallback(() => {
    setHasAcceptedCardTermsState(true);
    void secureStorage.setItem(STORAGE_KEYS.HAS_ACCEPTED_CARD_TERMS, "true");
  }, []);

  const profileIdentityVerified = Boolean(
    userProfile?.profile?.identityVerified,
  );

  const isVerified = Boolean(
    // The server's guards check identityVerified only; kycStatus alone does not open anything
    isAuthenticated && profileIdentityVerified
  );

  /** Signed-in real member — not guest and not the internal platform ledger user. */
  const isAppMember = useMemo(
    () => isAuthenticated && !!user && !!isVerified,
    [isAuthenticated, user, isVerified],
  );

  const userId = user?.id ?? userProfile?.id ?? null;
  const session: AppSession = useMemo(() => {
    if (support.kind === "active") return { kind: "support", ...support.session };
    if (isAuthenticated) return { kind: "full", userId };
    if (!storageRead) return { kind: "opening" };
    return isLoading ? { kind: "resuming" } : { kind: "none", supportEnded: support.ended };
  }, [support, isAuthenticated, userId, storageRead, isLoading]);

  return useMemo(
    () => ({
      session,
      askForSupport,
      enterSupport,
      isAuthenticated,
      isAppMember,
      user,
      userProfile,
      isLoading,
      hasLoggedInBefore,
      launchFailed,
      retryLaunch,
      sessionExpired,
      userLocation,
      vipTier,
      tradingVolume,
      hasSeenLanguageSelect,
      verification,
      isVerified,
      clearLocalAppData,
      login,
      loginWithPin,
      unlockWithPin,
      verifyLogin,
      unlock,
      sessionCount,
      forgotPassword,
      resetPassword,
      logoutLoading,
      logout,
      getToken,
      changePIN,
      resetPin,
      changePassword,
      setUserLocation,
      setVipLevel,
      updateTradingVolume,
      setHasSeenLanguageSelect,
      setVerification,
      hasAcceptedPayTerms,
      hasAcceptedCardTerms,
      acceptPayTerms,
      acceptCardTerms,
      refreshUserProfile,
    }),
    [
      session,
      askForSupport,
      enterSupport,
      isAuthenticated,
      isAppMember,
      user,
      userProfile,
      isLoading,
      hasLoggedInBefore,
      launchFailed,
      retryLaunch,
      sessionExpired,
      userLocation,
      vipTier,
      tradingVolume,
      hasSeenLanguageSelect,
      verification,
      isVerified,
      clearLocalAppData,
      login,
      loginWithPin,
      unlockWithPin,
      verifyLogin,
      unlock,
      sessionCount,
      forgotPassword,
      resetPassword,
      logout,
      getToken,
      changePIN,
      resetPin,
      changePassword,
      setUserLocation,
      setVipLevel,
      updateTradingVolume,
      setHasSeenLanguageSelect,
      setVerification,
      hasAcceptedPayTerms,
      hasAcceptedCardTerms,
      acceptPayTerms,
      acceptCardTerms,
      refreshUserProfile,
    ],
  );
});
