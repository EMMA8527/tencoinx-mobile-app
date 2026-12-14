import { useCallback, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { api } from '@/services/api';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { parseDepositDetails, type DepositDetails } from './depositAccount';

const STALE_MS = 5 * 60 * 1000;

/**
 * The customer's own deposit account. The key carries the user id: a cached account number must never be shown to the
 * next person who signs in on this phone.
 */
export function useDepositDetails(enabled: boolean) {
  const { userProfile } = useAuth();
  const { depositQuery } = usePayApi();
  const userId = userProfile?.id ?? null;

  return useQuery({
    queryKey: ['api', 'pay-deposit', userId],
    queryFn: async (): Promise<DepositDetails> => {
      const details = parseDepositDetails(await depositQuery());
      if (!details) throw new Error("Your account details didn't load. Try again.");
      return details;
    },
    enabled: enabled && userId !== null,
    staleTime: STALE_MS,
    // A refusal (4xx) will not change by asking again
    retry: (failures, error) => failures < 1 && requestOutcome(error) === 'unknown',
  });
}

export type CreateAccountState =
  | { kind: 'idle' }
  | { kind: 'creating' }
  /** The server refused: its own words. Nothing was created. */
  | { kind: 'refused'; message: string }
  /** No clear answer, or created but not listed yet: it may exist, so the next step is to look, not to create again. */
  | { kind: 'unconfirmed' };

/** Creates the account once, however often the button is tapped, then reads the details back from the server. */
export function useCreateDepositAccount() {
  const { getToken, userProfile } = useAuth();
  const queryClient = useQueryClient();
  const userId = userProfile?.id ?? null;
  const [state, setState] = useState<CreateAccountState>({ kind: 'idle' });
  // State lags a fast double tap by a render; the ref does not
  const running = useRef(false);

  /** True when the server now lists a bank account. */
  const readBack = useCallback(async (): Promise<boolean> => {
    const queryKey = ['api', 'pay-deposit', userId];
    await queryClient.refetchQueries({ queryKey });
    return Boolean(queryClient.getQueryData<DepositDetails>(queryKey)?.bank);
  }, [queryClient, userId]);

  const run = useCallback(async (work: () => Promise<CreateAccountState>) => {
    if (running.current) return;
    running.current = true;
    setState({ kind: 'creating' });
    try {
      setState(await work());
    } finally {
      running.current = false;
    }
  }, []);

  const create = useCallback(
    () =>
      run(async () => {
        try {
          const token = await getToken();
          if (!token) return { kind: 'refused', message: 'Your session has ended. Log in again.' };
          await api.profile.createVirtualAccount(token);
        } catch (error) {
          if (requestOutcome(error) === 'rejected') {
            return { kind: 'refused', message: requestErrorText(error, "Your account wasn't created. Try again.") };
          }
        }
        return (await readBack()) ? { kind: 'idle' } : { kind: 'unconfirmed' };
      }),
    [getToken, readBack, run],
  );

  /** Looks again after an unclear answer. Still nothing: the customer may create it again. */
  const check = useCallback(
    () =>
      run(async () => {
        if (await readBack()) return { kind: 'idle' };
        const failed = queryClient.getQueryState(['api', 'pay-deposit', userId])?.status === 'error';
        return failed
          ? { kind: 'unconfirmed' }
          : { kind: 'refused', message: "There's no account yet. You can create it again, or contact support if this keeps happening." };
      }),
    [queryClient, readBack, run, userId],
  );

  return { state, create, check };
}
