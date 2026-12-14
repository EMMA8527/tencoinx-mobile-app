import React from 'react';
import { Headset } from 'lucide-react-native';
import { ScreenBar } from '@/components/ui/ScreenBar';
import type { ReferralNav } from './navigation';

export interface ReferralBarProps {
  title: string;
  subtitle?: string;
  nav: ReferralNav;
}

/** The title bar of every referral screen: back, the title and a way to reach support (policy 11: disputes go there). */
export function ReferralBar({ title, subtitle, nav }: ReferralBarProps) {
  return (
    <ScreenBar
      title={title}
      subtitle={subtitle}
      onBack={nav.back}
      action={{ icon: Headset, accessibilityLabel: 'Contact support', onPress: nav.openSupport }}
    />
  );
}
