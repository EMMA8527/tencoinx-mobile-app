import { useState, useEffect, useCallback, useMemo } from "react";
import { AppState, Platform } from "react-native";
import secureStorage from "@/utils/secureStorage";
import createContextHook from "@nkzw/create-context-hook";
import { api, recordSessionActivity, refreshAuthSession, SESSION_IDLE_TIMEOUT_MS } from "@/services/api";
import { authenticateWithBiometrics } from "@/utils/biometric";
import {
  VipTier,
  getVipTierByVolume,
  getVipTierByLevel,
  VIP_TIERS,
} from "@/constants/vip-tiers";
import { AppUser, MeResponse, STORAGE_KEYS } from "@/types/general";
import { hasSessionExpired, normalizeUser, normalizeVerificationStatus } from "@/utils";
import { DeviceInfo, UserLocation, VerificationData } from "@/types/context.types";
import { useMutation, useQueryClient } from "@tanstack/react-query";

async function hasRecentStoredActivity(): Promise<boolean> {
  const lastActivityAt = await secureStorage.getItem(
    STORAGE_KEYS.LAST_ACTIVITY_AT,
  );
  if (!lastActivityAt) return false;

  const timestamp = Number(lastActivityAt);
  return (
    Number.isFinite(timestamp) &&
    Date.now() - timestamp <= SESSION_IDLE_TIMEOUT_MS
  );
}

export const [AuthProvider, useAuth] = createContextHook(() => {
  const queryClient = useQueryClient();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [userProfile, setUserProfile] = useState<MeResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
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
  const [deleteLoading, setDeleteLoading] = useState<boolean>(false);

  // Live verification state purely derived from active userProfile (not cached)
  const verification: VerificationData = useMemo(() => {
    const status = normalizeVerificationStatus(userProfile?.profile?.kycStatus);
    return {
      status,
      identityVerified: Boolean(userProfile?.profile?.identityVerified),
    };
  }, [userProfile]);

  const persistAuth = useCallback(
    async (
      token: string,
      expiresAt: string,
      userData: AppUser,
      refreshToken?: string,
    ) => {
      const writes: Promise<void>[] = [
        secureStorage.setItem(STORAGE_KEYS.TOKEN, token),
        secureStorage.setItem(STORAGE_KEYS.EXP_AT, expiresAt),
        secureStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData)),
        secureStorage.setItem(STORAGE_KEYS.LAST_EMAIL, userData.email),
        secureStorage.setItem(STORAGE_KEYS.USER_ID, userData.id),
        secureStorage.setItem(
          STORAGE_KEYS.LAST_ACTIVITY_AT,
          String(Date.now()),
        ),
      ];

      if (refreshToken) {
        writes.push(
          secureStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, refreshToken),
        );
      } else {
        writes.push(secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN));
      }

      await Promise.all(writes);
      setUser(userData);
      setIsAuthenticated(true);
      setHasLoggedInBefore(true);
    },
    [],
  );

  const clearAuthSession = useCallback(async () => {
    setIsAuthenticated(false);
    setUser(null);
    setUserProfile(null);

    await Promise.all([
      secureStorage.removeItem(STORAGE_KEYS.TOKEN),
      secureStorage.removeItem(STORAGE_KEYS.REFRESH_TOKEN),
      secureStorage.removeItem(STORAGE_KEYS.EXP_AT),
      secureStorage.removeItem(STORAGE_KEYS.LAST_ACTIVITY_AT),
      secureStorage.removeItem(STORAGE_KEYS.USER),
      secureStorage.removeItem(STORAGE_KEYS.VERIFICATION),
    ]);
  }, []);

  const clearLocalAppData = useCallback(async () => {
    await secureStorage.clear();
    queryClient.clear();

    setIsAuthenticated(false);
    setUser(null);
    setUserProfile(null);
    setHasLoggedInBefore(false);
    setUserLocationState(undefined);
    setVipTierState(VIP_TIERS[0]);
    setTradingVolumeState(0);
    setHasSeenLanguageSelectState(false);
    setHasAcceptedPayTermsState(false);
    setHasAcceptedCardTermsState(false);
  }, [queryClient]);

  const isUserActivateInThisDevice = useCallback(async () => {
    try {
      const user_id = await secureStorage.getItem(STORAGE_KEYS.USER_ID);
      return user_id || false;
    } catch (err) {
      return false;
    }
  }, []);

  useEffect(() => {
    const loadAuth = async () => {
      try {
        const [
          token,
          exp_at,
          storedUser,
          storedLocation,
          storedVip,
          storedVolume,
          seenLang,
          lastEmail,
          userId,
        ] = await Promise.all([
          secureStorage.getItem(STORAGE_KEYS.TOKEN),
          secureStorage.getItem(STORAGE_KEYS.EXP_AT),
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
          let activeToken = token;

          if (hasSessionExpired(exp_at)) {
            if (!(await hasRecentStoredActivity())) {
              await clearAuthSession();
              return;
            }

            const refreshedSession = await refreshAuthSession();
            if (!refreshedSession) {
              await clearAuthSession();
              return;
            }

            activeToken = refreshedSession.accessToken;
          }

          const parsedUser = normalizeUser(JSON.parse(storedUser));
          setUser(parsedUser);

          const freshUser = await api.user.me(activeToken);
          setUserProfile(freshUser);
          setIsAuthenticated(true);
        } else {
          await clearAuthSession();
        }
      } catch (e) {
        console.warn("Failed to load auth:", e);
        await clearAuthSession();
      } finally {
        setIsLoading(false);
      }
    };
    void loadAuth();
  }, [clearAuthSession]);

  const login = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const {
          userId,
          success = false,
        } = await api.auth.login(email, password);

        await secureStorage.setItem(STORAGE_KEYS.USER_ID, userId);

        return { success, data: { userId } };
      } catch (err: any) {
        console.log("[Auth] login failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [],
  );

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
          expiresAt,
          refreshToken,
        } = await api.auth.loginWithPin(userId, pin);

        if (!accessToken || !expiresAt) {
          throw new Error("Login response is missing token data.");
        }

        // calling userProfile before loading app
        const freshUser = await api.user.me(accessToken);
        setUserProfile(freshUser);

        // saving token and userData
        await persistAuth(
          accessToken,
          expiresAt,
          normalizeUser(userData),
          refreshToken,
        );

        return { success, data: userData };
      } catch (err: any) {
        console.log("[Auth] loginWithPin failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [persistAuth],
  );

  const loginWithBiometric = useCallback(async (): Promise<boolean> => {
    const [token, expAt] = await Promise.all([
      secureStorage.getItem(STORAGE_KEYS.TOKEN),
      secureStorage.getItem(STORAGE_KEYS.EXP_AT),
    ]);
    const storedUser = await secureStorage.getItem(STORAGE_KEYS.USER);
    if (!token || !storedUser) return false;
    const ok = await authenticateWithBiometrics("Sign in to TENCOINX");
    if (!ok) return false;

    try {
      await recordSessionActivity();
      const activeToken = hasSessionExpired(expAt)
        ? (await refreshAuthSession())?.accessToken
        : token;

      if (!activeToken) return false;

      const freshUser = await api.user.me(activeToken);
      setUser(normalizeUser(JSON.parse(storedUser)));
      setUserProfile(freshUser);
      setIsAuthenticated(true);
      return true;
    } catch (err) {
      console.log("[Auth] biometric profile refresh failed,", err);
      return false;
    }
  }, []);

  const verifyLogin = useCallback(
    async (
      userId: string,
      code: string,
    ): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const {
          success = false,
          user: userData,
          accessToken,
          expiresAt,
          refreshToken,
        } = await api.auth.verifyLogin(userId, code);

        if (!accessToken || !expiresAt) {
          throw new Error("Verification response is missing token data.");
        }

        // calling userProfile before loading app
        const freshUser = await api.user.me(accessToken);
        setUserProfile(freshUser);

        // saving token and userData
        await persistAuth(
          accessToken,
          expiresAt,
          normalizeUser(userData),
          refreshToken,
        );

        return { success, data: userData };
      } catch (err: any) {
        console.log("[Auth] verifyLogin failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [persistAuth],
  );

  const signup = useCallback(
    async (data: {
      firstName: string;
      lastName: string;
      email: string;
      username: string;
      phone: string;
      password: string;
      confirmPassword: string;
      country_id: string;
      invitationCode?: string;
      pin: string;
      confirmPin: string;
    }): Promise<{
      success: boolean;
      message: string;
    }> => {
      try {
        const {
          user: rawUser,
          message,
          success = false,
        } = await api.auth.signup({
          firstName: data.firstName,
          lastName: data.lastName,
          email: data.email,
          username: data.username,
          phone: data.phone,
          password: data.password,
          confirmPassword: data.confirmPassword,
          country_id: data.country_id,
          invitationCode: data.invitationCode,
          pin: data.pin,
          confirmPin: data.confirmPin,
        });

        // console.log("🚀 ~ SignupScreen ~ user:", rawUser);
        if (rawUser && rawUser !== undefined) {
          return { success, message };
        }
        return { success: false, message };
        //
      } catch (err: any) {
        console.log("[Auth] signup failed,", err);
        return { success: false, message: err?.message };
      }
    },
    [],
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

  const setPin = useCallback(async (pin: string): Promise<boolean> => {
    try {
      const token = await secureStorage.getItem(STORAGE_KEYS.TOKEN);
      if (!token) return false;
      await api.auth.setPin(token, pin);
      await secureStorage.setItem(STORAGE_KEYS.PIN, pin);
      return true;
    } catch {
      console.log(
        "[Auth] Backend setPin failed, saving locally (offline mode)",
      );
      await secureStorage.setItem(STORAGE_KEYS.PIN, pin);
      return true;
    }
  }, []);

  const verifyPin = useCallback(async (pin: string): Promise<boolean> => {
    try {
      const storedPin = await secureStorage.getItem(STORAGE_KEYS.PIN);
      if (storedPin && storedPin === pin) return true;
      if (!storedPin) {
        console.log("[Auth] No stored PIN, accepting any PIN (first-time)");
        return true;
      }
      return false;
    } catch {
      console.log("[Auth] PIN verification error");
      return false;
    }
  }, []);

  const getToken = useCallback(async (): Promise<string | null> => {
    await recordSessionActivity();

    const [token, expAt] = await Promise.all([
      secureStorage.getItem(STORAGE_KEYS.TOKEN),
      secureStorage.getItem(STORAGE_KEYS.EXP_AT),
    ]);

    if (token && hasSessionExpired(expAt)) {
      const refreshedSession = await refreshAuthSession();
      return refreshedSession?.accessToken ?? token;
    }

    return token ?? null;
  }, []);

  const recordActivity = useCallback(() => {
    void recordSessionActivity();
  }, []);

  const logoutIfSessionExpired = useCallback(async (): Promise<boolean> => {
    const [token, expAt] = await Promise.all([
      secureStorage.getItem(STORAGE_KEYS.TOKEN),
      secureStorage.getItem(STORAGE_KEYS.EXP_AT),
    ]);

    if (!token || !hasSessionExpired(expAt)) return false;

    if (await hasRecentStoredActivity()) {
      try {
        const refreshedSession = await refreshAuthSession();
        if (refreshedSession?.accessToken) return false;
      } catch (err) {
        console.log("[Auth] session refresh failed,", err);
      }
    }

    await clearAuthSession();
    return true;
  }, [clearAuthSession]);

  useEffect(() => {
    if (!isAuthenticated) return;

    const checkExpiry = () => {
      void logoutIfSessionExpired();
    };

    checkExpiry();

    const interval = setInterval(checkExpiry, 30000);
    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        checkExpiry();
      }
    });

    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, [isAuthenticated, logoutIfSessionExpired]);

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

  const forgotPin = useCallback(
    async (
      data:
        | string
        | {
          email: string;
        },
    ): Promise<{
      success: boolean;
      message?: string;
      data?: any;
    }> => {
      try {
        const email = typeof data === "string" ? data : data.email;
        const response = (await api.user.forgotPin(email)) as any;
        const { success, message } = response;

        return {
          success: success ?? true,
          message,
          data: response?.data,
        };
      } catch (err: any) {
        console.log("[User] forgotPin failed,", err);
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

      await clearAuthSession();

      await api.user.logout(token!);
    } catch (err) {
    } finally {
      setLogoutLoading(false);
    }
  }, [clearAuthSession, getToken]);

  const deleteAccount = useCallback(
    async (params: { currentPassword: string; confirmDelete: boolean }) => {
      setDeleteLoading(true);

      try {
        const token = await getToken();
        if (!token) return;

        const { success, message } = await api.user.deleteAccount(
          token,
          params,
        );
        // console.log("deleteAccount,", message);

        if (success) {
          setIsAuthenticated(false);
          setUser(null);

          await Promise.all([
            secureStorage.removeItem(STORAGE_KEYS.TOKEN),
            secureStorage.removeItem(STORAGE_KEYS.EXP_AT),
            secureStorage.removeItem(STORAGE_KEYS.USER),
          ]);
        }

        return { success, message };
      } catch (err) {
        console.log("[Auth] deleteAccount failed,", err);
        // return { success: false, message: err?.message };
      } finally {
        setDeleteLoading(false);
      }
    },
    [getToken],
  );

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

  const refreshUserProfile = useCallback(async () => {
    try {
      const activeToken = await getToken();
      if (!activeToken) return null;
      const freshUser = await api.user.me(activeToken);
      setUserProfile(freshUser);
      return freshUser;
    } catch (err) {
      console.log("[Auth] refreshUserProfile failed:", err);
      return null;
    }
  }, [getToken]);

  const isWithdrawalBlocked = useCallback(async (): Promise<{
    blocked: boolean;
    hoursLeft: number;
    reason?: string;
  }> => {
    try {
      const [resetAt, switchAt] = await Promise.all([
        secureStorage.getItem(STORAGE_KEYS.PIN_RESET_AT),
        secureStorage.getItem(STORAGE_KEYS.DEVICE_SWITCH_AT),
      ]);
      const twentyFourHours = 24 * 60 * 60 * 1000;
      const now = Date.now();

      if (switchAt) {
        const switchTime = new Date(switchAt).getTime();
        const diff = now - switchTime;
        if (diff < twentyFourHours) {
          const hoursLeft = Math.ceil(
            (twentyFourHours - diff) / (60 * 60 * 1000),
          );
          return { blocked: true, hoursLeft, reason: "device_switch" };
        }
      }

      if (resetAt) {
        const resetTime = new Date(resetAt).getTime();
        const diff = now - resetTime;
        if (diff < twentyFourHours) {
          const hoursLeft = Math.ceil(
            (twentyFourHours - diff) / (60 * 60 * 1000),
          );
          return { blocked: true, hoursLeft, reason: "pin_reset" };
        }
      }

      return { blocked: false, hoursLeft: 0 };
    } catch {
      console.log("[Auth] Error checking withdrawal block");
      return { blocked: false, hoursLeft: 0 };
    }
  }, []);

  const generateDeviceId = useCallback(async (): Promise<string> => {
    try {
      const existing = await secureStorage.getItem(STORAGE_KEYS.DEVICE_ID);
      if (existing) return existing;
      const id = `dev_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      await secureStorage.setItem(STORAGE_KEYS.DEVICE_ID, id);
      return id;
    } catch {
      return `dev_${Date.now()}`;
    }
  }, []);

  const checkActiveSession = useCallback(async (): Promise<boolean> => {
    try {
      const storedUser = await secureStorage.getItem(STORAGE_KEYS.USER);
      const token = await secureStorage.getItem(STORAGE_KEYS.TOKEN);
      return !!(storedUser && token);
    } catch {
      return false;
    }
  }, []);

  const getDevices = useCallback(async (): Promise<DeviceInfo[]> => {
    try {
      const stored = await secureStorage.getItem(STORAGE_KEYS.DEVICES);
      if (stored) return JSON.parse(stored);
      return [];
    } catch {
      return [];
    }
  }, []);

  const registerDevice = useCallback(
    async (deviceName: string, location: string) => {
      try {
        const deviceId = await generateDeviceId();
        const platform = Platform.OS;
        const newDevice: DeviceInfo = {
          id: deviceId,
          name: deviceName,
          location,
          lastActive: new Date().toISOString(),
          isCurrent: true,
          platform,
        };
        const devices = await getDevices();
        const updated = devices.map((d) => ({ ...d, isCurrent: false }));
        updated.unshift(newDevice);
        const trimmed = updated.slice(0, 5);
        await secureStorage.setItem(
          STORAGE_KEYS.DEVICES,
          JSON.stringify(trimmed),
        );
        console.log("[Auth] Device registered:", deviceName);
        return newDevice;
      } catch (e) {
        console.log("[Auth] Error registering device:", e);
        return null;
      }
    },
    [generateDeviceId, getDevices],
  );

  const completeDeviceSwitch = useCallback(async () => {
    try {
      await secureStorage.setItem(
        STORAGE_KEYS.DEVICE_SWITCH_AT,
        new Date().toISOString(),
      );
      console.log(
        "[Auth] Device switch completed, 24hr withdrawal lock started",
      );
    } catch (e) {
      console.log("[Auth] Error completing device switch:", e);
    }
  }, []);

  const logoutDevice = useCallback(
    async (deviceId: string) => {
      try {
        const devices = await getDevices();
        const updated = devices.filter((d) => d.id !== deviceId);
        await secureStorage.setItem(
          STORAGE_KEYS.DEVICES,
          JSON.stringify(updated),
        );
        console.log("[Auth] Device removed:", deviceId);
      } catch (e) {
        console.log("[Auth] Error removing device:", e);
      }
    },
    [getDevices],
  );

  const logoutAllDevices = useCallback(async () => {
    try {
      const deviceId = await secureStorage.getItem(STORAGE_KEYS.DEVICE_ID);
      const devices = await getDevices();
      const currentOnly = devices.filter((d) => d.id === deviceId);
      await secureStorage.setItem(
        STORAGE_KEYS.DEVICES,
        JSON.stringify(currentOnly),
      );
      console.log("[Auth] All other devices logged out");
    } catch (e) {
      console.log("[Auth] Error logging out all devices:", e);
    }
  }, [getDevices]);

  const acceptPayTerms = useCallback(() => {
    setHasAcceptedPayTermsState(true);
    void secureStorage.setItem(STORAGE_KEYS.HAS_ACCEPTED_PAY_TERMS, "true");
  }, []);

  const acceptCardTerms = useCallback(() => {
    setHasAcceptedCardTermsState(true);
    void secureStorage.setItem(STORAGE_KEYS.HAS_ACCEPTED_CARD_TERMS, "true");
  }, []);

  const profileKycStatus = normalizeVerificationStatus(
    userProfile?.profile?.kycStatus,
  );
  const profileIdentityVerified = Boolean(
    userProfile?.profile?.identityVerified,
  );

  const isVerified = Boolean(
    isAuthenticated &&
    (profileIdentityVerified || profileKycStatus === "verified") // TODO
  );

  /** Signed-in real member — not guest and not the internal platform ledger user. */
  const isAppMember = useMemo(
    () => isAuthenticated && !!user && !!isVerified,
    [isAuthenticated, user, isVerified],
  );

  return useMemo(
    () => ({
      isAuthenticated,
      isAppMember,
      user,
      userProfile,
      isLoading,
      hasLoggedInBefore,
      userLocation,
      vipTier,
      tradingVolume,
      hasSeenLanguageSelect,
      verification,
      isVerified,
      isUserActivateInThisDevice,
      clearLocalAppData,
      login,
      loginWithPin,
      verifyLogin,
      loginWithBiometric,
      recordActivity,
      signup,
      forgotPassword,
      resetPassword,
      logoutLoading,
      logout,
      deleteLoading,
      deleteAccount,
      setPin,
      verifyPin,
      getToken,
      changePIN,
      forgotPin,
      resetPin,
      changePassword,
      setUserLocation,
      setVipLevel,
      updateTradingVolume,
      setHasSeenLanguageSelect,
      isWithdrawalBlocked,
      setVerification,
      checkActiveSession,
      getDevices,
      registerDevice,
      completeDeviceSwitch,
      logoutDevice,
      hasAcceptedPayTerms,
      hasAcceptedCardTerms,
      acceptPayTerms,
      acceptCardTerms,
      logoutAllDevices,
      refreshUserProfile,
    }),
    [
      isAuthenticated,
      isAppMember,
      user,
      userProfile,
      isLoading,
      hasLoggedInBefore,
      userLocation,
      vipTier,
      tradingVolume,
      hasSeenLanguageSelect,
      verification,
      isVerified,
      isUserActivateInThisDevice,
      clearLocalAppData,
      login,
      deleteLoading,
      deleteAccount,
      loginWithPin,
      verifyLogin,
      loginWithBiometric,
      recordActivity,
      signup,
      forgotPassword,
      resetPassword,
      logout,
      setPin,
      verifyPin,
      getToken,
      changePIN,
      forgotPin,
      resetPin,
      changePassword,
      setUserLocation,
      setVipLevel,
      updateTradingVolume,
      setHasSeenLanguageSelect,
      isWithdrawalBlocked,
      setVerification,
      checkActiveSession,
      getDevices,
      registerDevice,
      completeDeviceSwitch,
      logoutDevice,
      hasAcceptedPayTerms,
      hasAcceptedCardTerms,
      acceptPayTerms,
      acceptCardTerms,
      logoutAllDevices,
      refreshUserProfile,
    ],
  );
});
