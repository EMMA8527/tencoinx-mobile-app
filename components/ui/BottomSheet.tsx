import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Keyboard,
  KeyboardAvoidingView,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii, spacing } from '@/constants/layout';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { ModalWindow } from './ModalWindow';
import { Text } from './Text';

export interface BottomSheetProps {
  visible: boolean;
  /** Asked to close by a swipe down, the backdrop, Android back or a screen reader. Set `visible` to false here. */
  onClose: () => void;
  /** The sheet has left the screen. Open the next sheet or navigate here: iOS cannot show a second sheet before this. */
  onClosed?: () => void;
  title?: string;
  /** Names the sheet for screen readers when there is no visible title. */
  accessibilityLabel?: string;
  /** Pinned under the body: the one primary action. */
  footer?: React.ReactNode;
  /** False while a request is running: swipe, backdrop and Android back do nothing. Default true. */
  dismissible?: boolean;
  /** Wraps the body in a ScrollView. Turn off when the body is a list of its own. Default true. */
  scroll?: boolean;
  /** `auto` hugs its content; `tall` always fills the height, so a filtered list does not jump. */
  size?: 'auto' | 'tall';
  contentStyle?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
}

const SLIDE_MS = 250;
/** A drag past this distance, or a flick faster than this, closes the sheet. */
const CLOSE_DISTANCE = 96;
const CLOSE_VELOCITY = 0.8;
/** The sheet stays phone-width on tablets and desktop. */
const MAX_WIDTH = 560;
/** DESIGN.md section 5: sheets have a 24 top radius. Becomes `radii.sheet` once constants/layout.ts has it. */
const SHEET_RADIUS = radii.sheet;

/** A short task over the current screen: `surface`, a grabber, 250 ms slide (a fade with reduce motion). */
export function BottomSheet({
  visible,
  onClose,
  onClosed,
  title,
  accessibilityLabel,
  footer,
  dismissible = true,
  scroll = true,
  size = 'auto',
  contentStyle,
  children,
  testID,
}: BottomSheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { height: windowHeight } = useWindowDimensions();
  const keyboardOpen = useKeyboardOpen();

  // The modal outlives `visible` by the length of the exit animation
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const translateY = useRef(new Animated.Value(windowHeight)).current;
  const presence = useRef(new Animated.Value(0)).current;
  const sheetHeight = useRef(windowHeight);
  const entered = useRef(false);
  const focusTarget = useRef<View>(null);

  const latest = useRef({ visible, dismissible, onClose, onClosed, reduceMotion, windowHeight });
  useEffect(() => {
    latest.current = { visible, dismissible, onClose, onClosed, reduceMotion, windowHeight };
  });

  const enter = useCallback(() => {
    if (latest.current.reduceMotion) translateY.setValue(0);
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: 0,
        duration: SLIDE_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(presence, { toValue: 1, duration: SLIDE_MS, useNativeDriver: true }),
    ]).start(({ finished }) => {
      // On web the modal traps focus by itself, and gives it back on close
      if (finished && Platform.OS !== 'web' && focusTarget.current) {
        AccessibilityInfo.sendAccessibilityEvent(focusTarget.current, 'focus');
      }
    });
  }, [presence, translateY]);

  useEffect(() => {
    if (visible) {
      // First opening waits for the layout below; this is a reopening during the exit
      if (entered.current) enter();
      return undefined;
    }
    if (!mounted) return undefined;
    const exit = Animated.parallel([
      Animated.timing(translateY, {
        toValue: latest.current.reduceMotion ? 0 : sheetHeight.current,
        duration: SLIDE_MS,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(presence, { toValue: 0, duration: SLIDE_MS, useNativeDriver: true }),
    ]);
    exit.start(({ finished }) => {
      if (!finished) return;
      entered.current = false;
      translateY.setValue(latest.current.windowHeight);
      setMounted(false);
      // iOS reports the end of the dismissal itself (Modal onDismiss)
      if (Platform.OS !== 'ios') latest.current.onClosed?.();
    });
    return () => exit.stop();
  }, [visible, mounted, enter, presence, translateY]);

  const onSheetLayout = (event: LayoutChangeEvent) => {
    sheetHeight.current = event.nativeEvent.layout.height;
    if (entered.current || !latest.current.visible) return;
    entered.current = true;
    translateY.setValue(sheetHeight.current);
    enter();
  };

  const requestClose = useCallback(() => {
    if (latest.current.dismissible && latest.current.visible) latest.current.onClose();
  }, []);

  const pan = useMemo(() => {
    const settle = () =>
      Animated.timing(translateY, { toValue: 0, duration: SLIDE_MS / 2, useNativeDriver: true }).start();
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_event, { dx, dy }) =>
        latest.current.dismissible && dy > 4 && dy > Math.abs(dx),
      onPanResponderMove: (_event, { dy }) => translateY.setValue(Math.max(0, dy)),
      onPanResponderRelease: (_event, { dy, vy }) => {
        // Settling first keeps the sheet in place when the owner decides not to close it
        settle();
        if (dy > CLOSE_DISTANCE || vy > CLOSE_VELOCITY) requestClose();
      },
      onPanResponderTerminate: settle,
    });
  }, [requestClose, translateY]);

  const name = title ?? accessibilityLabel;
  const bottomPadding = keyboardOpen ? spacing.lg : Math.max(insets.bottom, spacing.sm) + spacing.lg;

  return (
    <ModalWindow
      visible={mounted}
      transparent
      animationType="none"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
      // iOS only: elsewhere the exit animation reports it, and react-native-web would report it a second time
      onDismiss={Platform.OS === 'ios' ? () => latest.current.onClosed?.() : undefined}
    >
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: presence }]}>
        {/* Pointer only: the grabber is the same action for screen readers and the keyboard */}
        <Pressable
          accessible={false}
          importantForAccessibility="no"
          tabIndex={-1}
          onPress={requestClose}
          style={styles.fill}
          testID={testID ? `${testID}-backdrop` : undefined}
        />
      </Animated.View>
      <KeyboardAvoidingView behavior="padding" style={[styles.stage, { paddingTop: insets.top + spacing.xxl }]}>
        <Animated.View
          testID={testID}
          accessibilityViewIsModal
          onAccessibilityEscape={requestClose}
          onLayout={onSheetLayout}
          style={[
            styles.sheet,
            size === 'tall' ? styles.tall : styles.hug,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              paddingBottom: bottomPadding,
              opacity: reduceMotion ? presence : 1,
              // A second tap during the exit must not run the action again
              pointerEvents: visible ? 'auto' : 'none',
              transform: [{ translateY }],
            },
          ]}
        >
          <View {...pan.panHandlers} style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={name ? `Close ${name}` : 'Close'}
              accessibilityState={{ disabled: !dismissible }}
              disabled={!dismissible}
              onPress={requestClose}
              hitSlop={{ top: spacing.sm, bottom: spacing.md }}
              style={styles.grabberHit}
              testID={testID ? `${testID}-close` : undefined}
            >
              <View style={[styles.grabber, { backgroundColor: colors.border }]} />
            </Pressable>
            {name ? (
              <View
                ref={focusTarget}
                accessible
                accessibilityRole="header"
                accessibilityLabel={name}
                style={title ? null : styles.hiddenName}
              >
                {title ? <Text variant="title">{title}</Text> : null}
              </View>
            ) : null}
          </View>
          {scroll ? (
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
              style={size === 'tall' ? styles.bodyTall : styles.body}
              contentContainerStyle={contentStyle}
            >
              {children}
            </ScrollView>
          ) : (
            <View style={[size === 'tall' ? styles.bodyTall : styles.body, contentStyle]}>{children}</View>
          )}
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </ModalWindow>
  );
}

/** With the keyboard up, the home-indicator padding is behind it and would only be a gap. */
function useKeyboardOpen(): boolean {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setOpen(true));
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setOpen(false));
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return open;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  // Touches outside the sheet fall through to the backdrop
  stage: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', pointerEvents: 'box-none' },
  sheet: {
    width: '100%',
    maxWidth: MAX_WIDTH,
    borderTopLeftRadius: SHEET_RADIUS,
    borderTopRightRadius: SHEET_RADIUS,
    borderWidth: layout.hairline,
    borderBottomWidth: 0,
  },
  hug: { flexShrink: 1 },
  tall: { flex: 1 },
  header: { paddingHorizontal: layout.screenPadding, paddingBottom: spacing.md },
  // 24 tall plus the hit slop: a 44 pt target
  grabberHit: { alignSelf: 'center', width: 88, height: spacing.xxl, alignItems: 'center', justifyContent: 'center' },
  grabber: { width: 36, height: 4, borderRadius: radii.full },
  hiddenName: { height: 1 },
  body: { flexShrink: 1, flexGrow: 0, paddingHorizontal: layout.screenPadding },
  bodyTall: { flex: 1, paddingHorizontal: layout.screenPadding },
  footer: { paddingHorizontal: layout.screenPadding, paddingTop: spacing.lg, gap: spacing.sm },
});
