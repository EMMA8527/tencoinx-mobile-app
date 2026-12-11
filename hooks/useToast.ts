import { useCallback } from 'react';
import * as Haptics from 'expo-haptics';
import { showMessage } from 'react-native-flash-message';
import { useTheme } from '@/contexts/ThemeContext';
import { radii } from '@/constants/layout';

export interface ToastOptions {
  /** Makes the whole toast tappable, e.g. "Undo". Say so in the message. */
  onPress?: () => void;
}

/** The app's toast: top, `surfaceLight`, one line, gone after 4 s (DESIGN.md section 5). */
export function useToast(): (message: string, options?: ToastOptions) => void {
  const { colors } = useTheme();
  return useCallback(
    (message, options) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      showMessage({
        message,
        type: 'info',
        floating: true,
        duration: 4000,
        backgroundColor: colors.surfaceLight,
        color: colors.text,
        style: { borderRadius: radii.hero },
        onPress: options?.onPress,
      });
    },
    [colors.surfaceLight, colors.text],
  );
}
