import { useState, useEffect, useCallback, useMemo } from 'react';
import secureStorage from '@/utils/secureStorage';
import createContextHook from '@nkzw/create-context-hook';

const REFERRAL_REWARD_PER_REFERRAL = 1000;
const REFERRAL_REWARD_CURRENCY = 'NGN';

const STORAGE_KEY = 'tcx_user_referral_stats';

export interface ReferralTransaction {
  id: string;
  type: 'reward' | 'pending' | 'withdrawal';
  title: string;
  status: 'completed' | 'pending';
  date: string;
  time: string;
  amount: string;
  amountValue: number;
  description: string;
}

export interface UserReferralStats {
  balance: number;
  totalEarned: number;
  pendingRewards: number;
  totalInvited: number;
  completedReferrals: number;
  history: ReferralTransaction[];
}

const DEFAULT_STATS: UserReferralStats = {
  balance: 12,
  totalEarned: 18,
  pendingRewards: 9,
  totalInvited: 12,
  completedReferrals: 6,
  history: [
    {
      id: 'ref-001',
      type: 'reward',
      title: 'Referral Reward',
      status: 'completed',
      date: 'Today',
      time: '2:12 PM',
      amount: '+$3.00',
      amountValue: 3,
      description: 'Friend completed $500+ crypto transactions',
    },
    {
      id: 'ref-002',
      type: 'pending',
      title: 'Pending Reward',
      status: 'pending',
      date: 'Today',
      time: '11:40 AM',
      amount: '+$3.00',
      amountValue: 3,
      description: 'Friend completed verification',
    },
    {
      id: 'ref-003',
      type: 'withdrawal',
      title: 'Withdrawal to TCX Wallet',
      status: 'completed',
      date: 'Yesterday',
      time: '4:25 PM',
      amount: '-$6.00',
      amountValue: -6,
      description: 'Sent to user\'s TCX Wallet',
    },
    {
      id: 'ref-004',
      type: 'reward',
      title: 'Referral Reward',
      status: 'completed',
      date: 'Jun 8',
      time: '9:18 AM',
      amount: '+$3.00',
      amountValue: 3,
      description: 'Friend completed $500+ crypto transactions',
    },
  ],
};

export const [ReferralProvider, useReferral] = createContextHook(() => {
  const [stats, setStats] = useState<UserReferralStats>(DEFAULT_STATS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const raw = await secureStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as UserReferralStats;
          setStats(parsed);
        }
      } catch {
        // use defaults
      } finally {
        setLoaded(true);
      }
    };
    void load();
  }, []);

  const persistStats = useCallback((next: UserReferralStats) => {
    setStats(next);
    void secureStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const withdrawRewards = useCallback(() => {
    const amount = stats.balance;
    if (amount <= 0) return false;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const dateStr = now.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const entry: ReferralTransaction = {
      id: `ref-wd-${Date.now()}`,
      type: 'withdrawal',
      title: 'Withdrawal to TCX Wallet',
      status: 'completed',
      date: dateStr,
      time: timeStr,
      amount: `-$${amount.toFixed(2)}`,
      amountValue: -amount,
      description: 'Sent to user\'s TCX Wallet',
    };
    persistStats({
      ...stats,
      balance: 0,
      history: [entry, ...stats.history],
    });
    return true;
  }, [stats, persistStats]);

  const rewardPerReferral = REFERRAL_REWARD_PER_REFERRAL;
  const rewardCurrency = REFERRAL_REWARD_CURRENCY;

  const formattedBalance = useMemo(() => `$${stats.balance.toFixed(2)}`, [stats.balance]);
  const formattedReward = useMemo(() => `$${rewardPerReferral}`, [rewardPerReferral]);

  return {
    loaded,
    stats,
    rewardPerReferral,
    rewardCurrency,
    formattedBalance,
    formattedReward,
    withdrawRewards,
    persistStats,
  };
});
