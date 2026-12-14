import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/contexts/AuthContext';
import { usePayApi } from '@/contexts/app/PayApiContext';
import { parseMemberBeneficiaries, parseRecentContacts, type QuickPick } from './sendData';

export interface QuickPicks {
  /** The people of the latest transfers, in or out. */
  recent: QuickPick[];
  /** Everybody else paid before. */
  others: QuickPick[];
  loading: boolean;
}

/** People to pick without typing, all from the server. A failure leaves the section out: the search still works. */
export function useQuickPicks(): QuickPicks {
  const { user } = useAuth();
  const { payData, payBalanceLoading, getBeneficiaries } = usePayApi();
  const userId = user?.id ?? '';

  const { data: paidBefore, isLoading } = useQuery({
    queryKey: ['api', 'pay-beneficiaries', userId],
    queryFn: async (): Promise<QuickPick[]> => {
      const body: unknown = await getBeneficiaries();
      return parseMemberBeneficiaries(body);
    },
    enabled: userId !== '',
  });

  const contacts = payData?.quickSend;
  return useMemo(() => {
    const paid = new Map((paidBefore ?? []).map((pick) => [pick.id, pick]));
    // The overview has only a first name; somebody paid before is shown by their full name (D-020)
    const recent = parseRecentContacts(contacts).map((pick) => ({ ...pick, name: paid.get(pick.id)?.name ?? pick.name }));
    const shown = new Set(recent.map((pick) => pick.id));
    return {
      recent,
      others: (paidBefore ?? []).filter((pick) => !shown.has(pick.id)),
      loading: isLoading || payBalanceLoading,
    };
  }, [contacts, paidBefore, isLoading, payBalanceLoading]);
}
