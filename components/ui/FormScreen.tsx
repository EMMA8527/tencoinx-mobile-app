import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, spacing } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { FormFocusContext, type FormFieldEntry, type FormFocusRegistry } from './formFocus';
import { Screen } from './Screen';

export interface FormScreenProps {
  children: React.ReactNode;
  /** Fixed content above the form (a ScreenBar). Sits below the status bar. */
  header?: React.ReactNode;
  /**
   * The pinned action area: the one gold button, and a banner or total above it if needed. It sits above the safe area
   * and the keyboard, with a hairline top border only while form content scrolls under it.
   */
  footer?: React.ReactNode;
  /**
   * Raise this number (a submit counter) after a submit that found errors. Once the errors have rendered, the form
   * scrolls to the first field that has one and focuses it. 0 does nothing.
   */
  errorFocusSignal?: number;
  contentStyle?: StyleProp<ViewStyle>;
  testID?: string;
}

/** Room left above the field when it is scrolled into view, so its label shows. */
const SCROLL_MARGIN = spacing.xxl;
/** Content closer than this to the footer edge does not count as "scrolling under" it. */
const BORDER_SLOP = 1;

/**
 * A form's screen: `Screen` plus the keyboard handling every form needs. The keyboard lifts the pinned `footer` and the
 * focused field (padding on iOS and on Android's edge-to-edge window); a tap on empty space and a drag both dismiss
 * it; taps on buttons still work with the keyboard up; errors scroll into view.
 * Fields (TextField, SelectField, PhoneField, AmountField, Checkbox, ChoiceGroup) register themselves; no wiring.
 */
export function FormScreen({
  children,
  header,
  footer,
  errorFocusSignal = 0,
  contentStyle,
  testID,
}: FormScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const scrollRef = useRef<ScrollView>(null);
  const contentRef = useRef<View>(null);
  const fields = useRef(new Map<string, FormFieldEntry>());
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [underFooter, setUnderFooter] = useState(false);
  const metrics = useRef({ viewport: 0, content: 0, offset: 0 });

  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () =>
      setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const registry = useMemo<FormFocusRegistry>(
    () => ({
      register: (id, entry) => {
        fields.current.set(id, entry);
        return () => {
          fields.current.delete(id);
        };
      },
    }),
    [],
  );

  const updateUnderFooter = useCallback(() => {
    const { viewport, content, offset } = metrics.current;
    const next = viewport > 0 && content - viewport - offset > BORDER_SLOP;
    setUnderFooter((current) => (current === next ? current : next));
  }, []);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      metrics.current.offset = event.nativeEvent.contentOffset.y;
      updateUnderFooter();
    },
    [updateUnderFooter],
  );
  const onScrollLayout = useCallback(
    (event: LayoutChangeEvent) => {
      metrics.current.viewport = event.nativeEvent.layout.height;
      updateUnderFooter();
    },
    [updateUnderFooter],
  );
  const onContentSizeChange = useCallback(
    (_width: number, height: number) => {
      metrics.current.content = height;
      updateUnderFooter();
    },
    [updateUnderFooter],
  );

  // Scroll to the first field (top to bottom) that has an error, then focus it. Runs after the errors have rendered.
  useEffect(() => {
    if (errorFocusSignal === 0) return undefined;
    let cancelled = false;
    const frame = requestAnimationFrame(() => {
      const container = contentRef.current;
      if (!container) return;
      const failing = [...fields.current.values()].filter((entry) => entry.hasError());
      if (failing.length === 0) return;

      const measured = failing.map(
        (entry) =>
          new Promise<{ entry: FormFieldEntry; y: number } | null>((resolve) => {
            const view = entry.getView();
            if (!view) {
              resolve(null);
              return;
            }
            view.measureLayout(
              container,
              (_x, y) => resolve({ entry, y }),
              () => resolve(null),
            );
          }),
      );

      void Promise.all(measured).then((results) => {
        if (cancelled) return;
        const first = results.reduce<{ entry: FormFieldEntry; y: number } | null>(
          (best, candidate) => (candidate && (!best || candidate.y < best.y) ? candidate : best),
          null,
        );
        if (!first) return;
        scrollRef.current?.scrollTo({ y: Math.max(0, first.y - SCROLL_MARGIN), animated: !reduceMotion });
        first.entry.focus?.();
      });
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
    // Only a new signal triggers a scroll; the motion preference is read at that moment
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [errorFocusSignal]);

  // With the keyboard open it covers the safe area, so the footer needs no bottom inset then
  const footerBottom = keyboardOpen ? spacing.sm : Math.max(insets.bottom, spacing.lg);

  return (
    <Screen
      testID={testID}
      scroll={false}
      header={header}
      bottomInset={0}
      contentStyle={styles.noPadding}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior="padding"
        // The header lives inside Screen's own top padding, so the avoiding view starts at the screen top
        keyboardVerticalOffset={0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.fill}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
          automaticallyAdjustKeyboardInsets={false}
          scrollEventThrottle={16}
          onScroll={onScroll}
          onLayout={onScrollLayout}
          onContentSizeChange={onContentSizeChange}
          contentContainerStyle={[
            styles.body,
            { paddingBottom: footer ? spacing.lg : Math.max(insets.bottom, spacing.lg) + spacing.xxl },
            contentStyle,
          ]}
        >
          <FormFocusContext.Provider value={registry}>
            {/* Taps on empty space land here and close the keyboard; a child that handles its own tap wins */}
            <Pressable ref={contentRef} accessible={false} onPress={Keyboard.dismiss} style={styles.tapArea}>
              {children}
            </Pressable>
          </FormFocusContext.Provider>
        </ScrollView>
        {footer ? (
          <View
            style={[
              styles.footer,
              {
                backgroundColor: colors.background,
                borderTopColor: underFooter ? colors.border : 'transparent',
                paddingBottom: footerBottom,
              },
            ]}
          >
            {footer}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  noPadding: { paddingHorizontal: 0 },
  body: { paddingHorizontal: layout.screenPadding, flexGrow: 1 },
  tapArea: { flexGrow: 1, gap: layout.stackGap },
  footer: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.md,
    gap: spacing.sm,
    borderTopWidth: layout.hairline,
  },
});
