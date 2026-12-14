import React, { createContext, useContext } from 'react';
import type { ReferralApi } from './api';

/** What a screen sees until the server has an implementation: every call fails, so each screen shows its error state. */
const NOT_AVAILABLE = 'Referrals are not available yet.';
const unavailableApi: ReferralApi = {
  getSummary: () => Promise.reject(new Error(NOT_AVAILABLE)),
  getFriends: () => Promise.reject(new Error(NOT_AVAILABLE)),
  getCommissions: () => Promise.reject(new Error(NOT_AVAILABLE)),
  getWithdrawals: () => Promise.reject(new Error(NOT_AVAILABLE)),
  quoteWithdrawal: () => Promise.reject(new Error(NOT_AVAILABLE)),
  withdraw: () => Promise.reject(new Error(NOT_AVAILABLE)),
};

const ReferralApiContext = createContext<ReferralApi>(unavailableApi);

export interface ReferralApiProviderProps {
  api: ReferralApi;
  children: React.ReactNode;
}

/** Hands the screens their `ReferralApi`. The app's client goes here once the backend has one; dev/ui feeds a fixture. */
export function ReferralApiProvider({ api, children }: ReferralApiProviderProps) {
  return <ReferralApiContext.Provider value={api}>{children}</ReferralApiContext.Provider>;
}

export function useReferralApi(): ReferralApi {
  return useContext(ReferralApiContext);
}
