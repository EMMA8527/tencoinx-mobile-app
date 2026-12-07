export interface VipTier {
  level: number;
  name: string;
  badge: string;
  color: string;
  feePercent: number;
  withdrawalSpeed: string;
  dailyLimitUsd: number;
  dailyLimitLabel: string;
  priority: string;
  minVolume: number;
}

export const VIP_TIERS: VipTier[] = [
  {
    level: 1,
    name: 'Bronze',
    badge: '\u{1F7E4}',
    color: '#CD7F32',
    feePercent: 1.5,
    withdrawalSpeed: 'Standard (24 hrs)',
    dailyLimitUsd: 5000,
    dailyLimitLabel: '$5,000',
    priority: 'Normal',
    minVolume: 0,
  },
  {
    level: 2,
    name: 'Silver',
    badge: '\u26AA',
    color: '#C0C0C0',
    feePercent: 1.2,
    withdrawalSpeed: '12 hrs',
    dailyLimitUsd: 20000,
    dailyLimitLabel: '$20,000',
    priority: 'Medium',
    minVolume: 10000,
  },
  {
    level: 3,
    name: 'Gold',
    badge: '\u{1F7E1}',
    color: '#FFD700',
    feePercent: 0.9,
    withdrawalSpeed: '6 hrs',
    dailyLimitUsd: 100000,
    dailyLimitLabel: '$100,000',
    priority: 'High',
    minVolume: 100000,
  },
  {
    level: 4,
    name: 'Platinum',
    badge: '\u{1F535}',
    color: '#4169E1',
    feePercent: 0.5,
    withdrawalSpeed: 'Instant / 1 hr',
    dailyLimitUsd: 999999999,
    dailyLimitLabel: 'Unlimited',
    priority: 'VIP',
    minVolume: 500000,
  },
];

export function getVipTierByVolume(volume30d: number): VipTier {
  if (volume30d >= 500000) return VIP_TIERS[3];
  if (volume30d >= 100000) return VIP_TIERS[2];
  if (volume30d >= 10000) return VIP_TIERS[1];
  return VIP_TIERS[0];
}

export function getVipTierByLevel(level: number): VipTier {
  return VIP_TIERS.find(t => t.level === level) || VIP_TIERS[0];
}

export function calculateFee(amount: number, tier: VipTier): number {
  return amount * (tier.feePercent / 100);
}
