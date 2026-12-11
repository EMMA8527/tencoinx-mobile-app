import React, { useEffect, useId, useMemo, useState } from 'react';
import { Animated, Easing, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '@/contexts/ThemeContext';
import type { ThemeColorKey } from '@/constants/colors';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { buildSparkline } from '@/utils/sparkline';

export interface SparklineProps {
  /** Samples, oldest first. Fewer than two (or a constant series) draws a flat line. */
  data: readonly number[];
  /** `hero`: 2 pt line, gradient fill and an end dot. `plain`: 1.5 pt line, for cards. */
  variant?: 'hero' | 'plain';
  /** Line colour token. Defaults to gold for the hero and the primary text colour for cards. */
  color?: ThemeColorKey;
  /** Draw left to right once, then pulse the end dot once (hero only; skipped with reduce motion). */
  animate?: boolean;
  /** Layout: give it a height and a width (or flex). */
  style?: StyleProp<ViewStyle>;
}

const DRAW_MS = 600;
const PULSE_MS = 500;

/** Decorative chart: screen readers get the figure and the change from the surrounding card, not from the line. */
export function Sparkline({ data, variant = 'plain', color, animate = false, style }: SparklineProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [size, setSize] = useState({ width: 0, height: 0 });
  const isHero = variant === 'hero';
  const stroke = colors[color ?? (isHero ? 'primary' : 'textSecondary')];
  const shouldAnimate = isHero && animate && !reduceMotion;

  const [reveal, setReveal] = useState<number>(shouldAnimate ? 0 : 1);
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (!shouldAnimate) {
      setReveal(1);
      return undefined;
    }
    const draw = new Animated.Value(0);
    const beat = new Animated.Value(0);
    const drawId = draw.addListener(({ value }) => setReveal(value));
    const beatId = beat.addListener(({ value }) => setPulse(value));
    const run = Animated.sequence([
      Animated.timing(draw, { toValue: 1, duration: DRAW_MS, easing: Easing.out(Easing.cubic), useNativeDriver: false }),
      Animated.timing(beat, { toValue: 1, duration: PULSE_MS / 2, useNativeDriver: false }),
      Animated.timing(beat, { toValue: 0, duration: PULSE_MS / 2, useNativeDriver: false }),
    ]);
    run.start();
    return () => {
      run.stop();
      draw.removeListener(drawId);
      beat.removeListener(beatId);
    };
  }, [shouldAnimate]);

  const geometry = useMemo(
    () => (size.width > 0 ? buildSparkline(data, size.width, size.height, isHero ? 6 : 2, isHero ? 8 : 3) : null),
    [data, size.width, size.height, isHero],
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  };

  return (
    <View style={[style, { pointerEvents: 'none' }]} onLayout={onLayout} accessible={false} importantForAccessibility="no-hide-descendants">
      {geometry ? (
        <Svg width={size.width} height={size.height}>
          <Defs>
            <ClipPath id={`clip${uid}`}>
              <Rect x={0} y={0} width={size.width * reveal} height={size.height} />
            </ClipPath>
            {isHero ? (
              <LinearGradient id={`fill${uid}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={stroke} stopOpacity={0.32} />
                <Stop offset="1" stopColor={stroke} stopOpacity={0} />
              </LinearGradient>
            ) : null}
          </Defs>
          <G clipPath={`url(#clip${uid})`}>
            {isHero && !geometry.flat ? <Path d={geometry.area} fill={`url(#fill${uid})`} /> : null}
            <Path
              d={geometry.line}
              fill="none"
              stroke={stroke}
              strokeWidth={isHero ? 2 : 1.5}
              strokeOpacity={geometry.flat ? 0.45 : 1}
              strokeDasharray={geometry.flat ? '2 6' : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </G>
          {isHero && !geometry.flat && reveal >= 1 ? (
            <>
              <Circle cx={geometry.end.x} cy={geometry.end.y} r={6 + pulse * 5} fill={stroke} fillOpacity={0.28 * (1 - pulse * 0.5)} />
              <Circle cx={geometry.end.x} cy={geometry.end.y} r={3} fill={stroke} />
            </>
          ) : null}
        </Svg>
      ) : null}
    </View>
  );
}
