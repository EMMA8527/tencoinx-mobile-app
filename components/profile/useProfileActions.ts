import { useCallback, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { api } from '@/services/api';
import { ApiError, isSessionRefusal } from '@/services/apiError';
import type { SavedAddress } from './profileModel';

/** True when this session is no longer valid. A wrong password or PIN is a 401 too, but has its own message. */
const isSessionOver = (error: unknown) => error instanceof ApiError && isSessionRefusal(error.status, error.message);

/**
 * Every server action of the Profile screen. Each rejects when the server refuses or does not answer; when the server
 * says the session is over, the phone is logged out first.
 */
export function useProfileActions() {
  const { getToken, logout, clearLocalAppData, refreshUserProfile } = useAuth();
  const toast = useToast();

  const withToken = useCallback(
    async (run: (token: string) => Promise<unknown>): Promise<void> => {
      try {
        const token = await getToken();
        if (!token) throw new ApiError('Unauthorized', 401);
        await run(token);
      } catch (error) {
        if (isSessionOver(error)) {
          await logout();
          toast('Your session has ended. Log in again to continue.');
        }
        throw error;
      }
    },
    [getToken, logout, toast],
  );

  /** Loads the profile again. Rejects with the reason when it cannot. */
  const refresh = useCallback(async () => {
    if (await refreshUserProfile()) return;
    // The context keeps the reason to itself, so ask once more to learn it
    await withToken((token) => api.user.me(token));
    await refreshUserProfile();
  }, [refreshUserProfile, withToken]);

  return useMemo(
    () => ({
      logOut: logout,
      refresh,
      saveName: async (fullName: string) => {
        await withToken((token) => api.user.updateName(token, fullName));
        await refreshUserProfile();
      },
      saveUsername: async (username: string) => {
        await withToken((token) => api.user.updateUsername(token, username));
        await refreshUserProfile();
      },
      saveAddress: async (body: SavedAddress) => {
        await withToken((token) => api.profile.saveAddress(token, body));
        await refreshUserProfile();
      },
      changePassword: (currentPassword: string, newPassword: string) =>
        withToken(() => api.user.changePassword({ currentPassword, newPassword, confirmNewPassword: newPassword })),
      changePin: (currentPin: string, newPin: string) =>
        withToken(() => api.user.changePIN({ currentPin, newPin, confirmNewPin: newPin })),
      logOutDevice: async (deviceId: string) => {
        await withToken((token) => api.user.logoutDevice(token, deviceId));
        // It may have been this phone: asking again finds out, and logs out here if so
        await refresh().catch(() => undefined);
      },
      logOutEverywhere: async () => {
        await withToken((token) => api.user.logoutAll(token));
        await logout();
      },
      deleteAccount: async (currentPassword: string) => {
        await withToken((token) => api.user.deleteAccount(token, { currentPassword, confirmDelete: true }));
        // Nothing of a closed account stays on the phone, the remembered email and user id included
        await clearLocalAppData();
      },
    }),
    [clearLocalAppData, logout, refresh, refreshUserProfile, withToken],
  );
}

export type ProfileActions = ReturnType<typeof useProfileActions>;
