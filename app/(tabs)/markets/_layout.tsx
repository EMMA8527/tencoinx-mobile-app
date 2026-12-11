import { Stack } from 'expo-router';
import { useTheme } from '@/contexts/ThemeContext';

/**
 * The Market tab is a stack: Markets, then Gainers, Losers, New listings and Watchlist on top of it.
 * They sit inside the tab, so the tab bar stays and Market stays active. Each screen draws its own title bar.
 */
export default function MarketsLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{ headerShown: false, animation: 'fade', contentStyle: { backgroundColor: colors.background } }}
    />
  );
}
