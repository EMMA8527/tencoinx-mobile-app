import React, { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { Send, ShieldAlert } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { maxFontSizeMultiplier, typography } from '@/constants/typography';
import { PressableScale } from '@/components/ui/PressableScale';
import { Text } from '@/components/ui/Text';
import { MESSAGE_MAX } from './supportModel';

/** The counter appears when the end is near, so a short message never sees it. */
const SHOW_COUNT_FROM = 3500;
const INPUT_MAX_HEIGHT = 120;
const SEND_SIZE = layout.inputHeight;

export interface MessageComposerProps {
  text: string;
  onChangeText: (text: string) => void;
  onSend: () => void;
  /** A message is leaving: sending again waits until it is answered. */
  sending: boolean;
  /** What the empty box says: "Write to us" or, on a resolved request, that writing reopens it. */
  placeholder: string;
  testID?: string;
}

/**
 * The box under a conversation. The warning about secrets sits right above it, in one line. Text is never cut off: past
 * the server's limit the counter says how far over it is and sending waits.
 */
export function MessageComposer({ text, onChangeText, onSend, sending, placeholder, testID }: MessageComposerProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);
  const over = text.trim().length - MESSAGE_MAX;
  const empty = text.trim().length === 0;
  const blocked = empty || over > 0 || sending;

  return (
    <View style={styles.wrap} testID={testID}>
      <View style={styles.warning} accessible accessibilityLabel="Never share your PIN, password, email codes or full card number.">
        <ShieldAlert size={14} color={colors.textSecondary} strokeWidth={1.75} />
        <Text variant="caption" color="textSecondary" style={styles.warningText} importantForAccessibility="no">
          Never share your PIN, password, email codes or full card number.
        </Text>
      </View>
      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          multiline
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.tint}
          cursorColor={colors.tint}
          accessibilityLabel="Message"
          accessibilityHint="Write to TenCoinX support"
          maxFontSizeMultiplier={maxFontSizeMultiplier.body}
          textAlignVertical="top"
          autoCorrect
          style={[
            styles.input,
            typography.body,
            {
              color: colors.text,
              backgroundColor: colors.inputBg,
              borderColor: over > 0 ? colors.danger : focused ? colors.tint : colors.borderStrong,
              borderWidth: focused || over > 0 ? 1.5 : layout.hairline,
            },
          ]}
          testID={testID ? `${testID}-input` : undefined}
        />
        <PressableScale
          accessibilityLabel="Send message"
          accessibilityState={{ disabled: blocked, busy: sending }}
          disabled={blocked}
          onPress={onSend}
          style={blocked ? styles.blocked : null}
          contentStyle={[styles.send, { backgroundColor: colors.primary }]}
          testID={testID ? `${testID}-send` : undefined}
        >
          <Send size={20} color={colors.onPrimary} strokeWidth={1.75} />
        </PressableScale>
      </View>
      {text.length >= SHOW_COUNT_FROM ? (
        <Text
          variant="caption"
          color={over > 0 ? 'danger' : 'textSecondary'}
          tabular
          accessibilityRole={over > 0 ? 'alert' : undefined}
        >
          {over > 0
            ? `${over.toLocaleString('en-US')} characters over the ${MESSAGE_MAX.toLocaleString('en-US')} limit. Shorten it to send.`
            : `${text.trim().length.toLocaleString('en-US')} of ${MESSAGE_MAX.toLocaleString('en-US')} characters`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  warning: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  warningText: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  input: {
    flex: 1,
    minHeight: layout.inputHeight,
    maxHeight: INPUT_MAX_HEIGHT,
    borderRadius: radii.input,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  send: { width: SEND_SIZE, height: SEND_SIZE, borderRadius: radii.full, alignItems: 'center', justifyContent: 'center' },
  blocked: { opacity: 0.4 },
});
