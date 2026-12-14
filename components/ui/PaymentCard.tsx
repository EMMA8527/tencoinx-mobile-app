import React, { memo, useId } from 'react';
import { StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { Snowflake } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { Colors } from '@/constants/colors';
import { layout, radii } from '@/constants/layout';
import { Skeleton } from './Skeleton';
import { Text, type TextProps } from './Text';
import {
  AFRICA_CORE_STROKE,
  AFRICA_DOTS_CORE,
  AFRICA_DOTS_RIM,
  AFRICA_RIM_STROKE,
  CARD_ART_HEIGHT,
  CARD_ART_WIDTH,
  FAN_CURVE_COUNT,
  FAN_CURVE_STROKE,
  FAN_FILL_PATH,
  NIGERIA_DOT,
  QUIET_ZONE,
  fanCurveOpacity,
  fanCurvePath,
} from './paymentCardGeometry';

export type PaymentCardKind = 'virtual' | 'physical';

export interface PaymentCardProps {
  kind: PaymentCardKind;
  /** The last four digits only. The full number and the CVV are never props: they exist only after a PIN-gated reveal. */
  last4: string;
  /** The verified full name, as the issuer prints it. The face sets it in capitals. */
  holderName: string;
  /** "08/29". */
  expiry: string;
  /** The network as plain text ("Visa"). Never a drawn logo: the app uses the issuer's official artwork. */
  network: string;
  /** Grey and dimmed, with a "Frozen" pill and a snowflake: a word and an icon, not colour alone. */
  frozen?: boolean;
  /**
   * `true` (default): the gold `primaryBorder` edge. Only the centred card of a carousel is the hero: pass `false`
   * for the peeking neighbours, which keep the same face without a second gold border.
   */
  hero?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A card is an object, so its face keeps the dark palette in both themes. */
const FACE = Colors.dark;
const ASPECT_RATIO = 1586 / 1000;
const CARD_KIND_LABEL: Record<PaymentCardKind, string> = { virtual: 'Virtual card', physical: 'Physical card' };
const MASKED_GROUP = '••••';
const MASKED_CVV = '•••';
const FROZEN_FACE_OPACITY = 0.5;

/** Four digits or the masked group: a malformed value must never print as a number. */
function safeLast4(last4: string): string {
  return /^\d{4}$/.test(last4) ? last4 : MASKED_GROUP;
}

/**
 * The TENCOINX card face: graphite, a gold edge, a dotted Africa and a fan of fine curves (react-native-svg, geometry
 * precomputed in `paymentCardGeometry.ts`). 1.586 : 1; it fills the width its parent gives it.
 * Read as one element: "TENCOINX virtual card, Visa, number ending 6789, cardholder Emma Paul, valid thru 08/29".
 */
export function PaymentCard({ kind, last4, holderName, expiry, network, frozen = false, hero = true, style, testID }: PaymentCardProps) {
  const { mode, colors } = useTheme();
  const digits = safeLast4(last4);
  const kindLabel = CARD_KIND_LABEL[kind];
  const spoken = [
    `TENCOINX ${kindLabel.toLowerCase()}`,
    network,
    digits === MASKED_GROUP ? 'number hidden' : `number ending ${digits}`,
    `cardholder ${holderName}`,
    `valid thru ${expiry}`,
    frozen ? 'frozen' : null,
  ]
    .filter(Boolean)
    .join(', ');

  const goldEdge = hero && !frozen;
  // The one shadow in the app is the hero's (DESIGN.md 2.2): light mode only, and only on the hero card
  const lightShadow: ViewStyle | null =
    hero && mode === 'light'
      ? {
          shadowColor: colors.text,
          shadowOpacity: 0.06,
          shadowRadius: 24,
          shadowOffset: { width: 0, height: 8 },
          elevation: 2,
        }
      : null;

  return (
    <View testID={testID} style={[styles.wrap, lightShadow, style]}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={spoken}
        style={[styles.card, { borderColor: goldEdge ? FACE.primaryBorder : FACE.borderStrong }]}
      >
        <View style={StyleSheet.absoluteFill} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <CardArt frozen={frozen} />
        </View>
        <View style={[styles.face, frozen ? { opacity: FROZEN_FACE_OPACITY } : null]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <View style={styles.top}>
            <View>
              <FaceText variant="headline" style={styles.wordmark}>
                TENCOIN<FaceText variant="headline" style={[styles.wordmark, { color: frozen ? FACE.textSecondary : FACE.tint }]}>X</FaceText>
              </FaceText>
              <FaceText variant="caption" style={[styles.kind, { color: FACE.textSecondary }]}>
                {kindLabel}
              </FaceText>
            </View>
            <FaceText variant="headline" numberOfLines={1} style={styles.network}>
              {network}
            </FaceText>
          </View>

          <View style={styles.mid}>
            <ChipMark frozen={frozen} />
            <ContactlessMark />
          </View>

          <FaceText variant="section" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.number}>
            <FaceText variant="section" style={[styles.number, { color: FACE.textSecondary }]}>
              {`${MASKED_GROUP} ${MASKED_GROUP} ${MASKED_GROUP} `}
            </FaceText>
            {digits}
          </FaceText>

          <View style={styles.meta}>
            <View style={styles.holder}>
              <FaceText variant="caption" style={styles.label}>Cardholder</FaceText>
              <FaceText variant="bodyStrong" numberOfLines={1} style={styles.value}>{holderName}</FaceText>
            </View>
            <View>
              <FaceText variant="caption" style={styles.label}>Valid thru</FaceText>
              <FaceText variant="bodyStrong" style={styles.value}>{expiry}</FaceText>
            </View>
            <View>
              <FaceText variant="caption" style={styles.label}>CVV</FaceText>
              <FaceText variant="bodyStrong" style={styles.value}>{MASKED_CVV}</FaceText>
            </View>
          </View>
        </View>

        {frozen ? (
          <View style={styles.frozenLayer} pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <View style={[styles.frozenPill, { backgroundColor: FACE.surfaceLight, borderColor: FACE.borderStrong }]}>
              <Snowflake size={16} color={FACE.text} strokeWidth={1.75} />
              <FaceText variant="bodyStrong">Frozen</FaceText>
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

/** The loading state: the card's shape, no chip, no text. */
export function PaymentCardSkeleton({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View
      accessible
      accessibilityLabel="Loading card"
      accessibilityState={{ busy: true }}
      style={[styles.wrap, styles.skeletonShape, style]}
    >
      <Skeleton radius={radii.hero} style={styles.skeletonFill} />
    </View>
  );
}

/** Text on the card face: always the dark palette, never scaled by Dynamic Type (it is a printed object). */
function FaceText({ style, ...rest }: Omit<TextProps, 'color' | 'maxFontSizeMultiplier'>) {
  return <Text {...rest} maxFontSizeMultiplier={1} style={[{ color: FACE.text }, style]} />;
}

/** Graphite gradient, gold glow, fan and dotted continent. Static, so it renders once. */
const CardArt = memo(function CardArt({ frozen }: { frozen: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const line = frozen ? FACE.textSecondary : FACE.tint;
  const bright = frozen ? FACE.textSecondary : FACE.primaryLight;
  const faceId = `face${uid}`;
  const glowId = `glow${uid}`;
  const quietId = `quiet${uid}`;

  return (
    <Svg
      width="100%"
      height="100%"
      viewBox={`0 0 ${CARD_ART_WIDTH} ${CARD_ART_HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        {/* 145 degrees in the design: top left to bottom right, border -> surfaceLight at 40% -> surface */}
        <LinearGradient id={faceId} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={FACE.border} />
          <Stop offset="0.4" stopColor={FACE.surfaceLight} />
          <Stop offset="1" stopColor={FACE.surface} />
        </LinearGradient>
        <RadialGradient id={glowId} cx="100%" cy="100%" rx="120%" ry="90%" fx="100%" fy="100%">
          <Stop offset="0" stopColor={FACE.primarySoft} />
          <Stop offset="0.6" stopColor={FACE.primarySoft} stopOpacity={0} />
        </RadialGradient>
        <RadialGradient id={quietId} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0.55" stopColor={FACE.surface} stopOpacity={0.94} />
          <Stop offset="1" stopColor={FACE.surface} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={CARD_ART_WIDTH} height={CARD_ART_HEIGHT} fill={`url(#${faceId})`} />
      {frozen ? null : <Rect width={CARD_ART_WIDTH} height={CARD_ART_HEIGHT} fill={`url(#${glowId})`} />}
      {frozen ? null : <Path d={FAN_FILL_PATH} fill={FACE.primarySoft} />}
      {Array.from({ length: FAN_CURVE_COUNT }, (_, k) => (
        <Path
          key={k}
          d={fanCurvePath(k)}
          fill="none"
          stroke={line}
          strokeWidth={FAN_CURVE_STROKE}
          opacity={fanCurveOpacity(k)}
        />
      ))}
      {/* Keeps the curves clear of the CVV so the type stays readable */}
      <Ellipse cx={QUIET_ZONE.cx} cy={QUIET_ZONE.cy} rx={QUIET_ZONE.rx} ry={QUIET_ZONE.ry} fill={`url(#${quietId})`} />
      <Path d={AFRICA_DOTS_CORE} fill="none" stroke={line} strokeWidth={AFRICA_CORE_STROKE} strokeLinecap="round" opacity={0.5} />
      <Path d={AFRICA_DOTS_RIM} fill="none" stroke={line} strokeWidth={AFRICA_RIM_STROKE} strokeLinecap="round" opacity={0.4} />
      <Circle cx={NIGERIA_DOT.x} cy={NIGERIA_DOT.y} r={NIGERIA_DOT.radius} fill={bright} />
      <Circle
        cx={NIGERIA_DOT.x}
        cy={NIGERIA_DOT.y}
        r={NIGERIA_DOT.ringRadius}
        fill="none"
        stroke={bright}
        strokeWidth={NIGERIA_DOT.ringStroke}
        opacity={0.7}
      />
    </Svg>
  );
});

/** The gold chip: a 40 x 30 rounded plate with the usual contact lines. */
function ChipMark({ frozen }: { frozen: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = `chip${uid}`;
  const from = frozen ? FACE.textSecondary : FACE.primaryLight;
  const to = frozen ? FACE.textMuted : FACE.primary;
  return (
    <Svg width={40} height={30} viewBox="0 0 40 30">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={from} />
          <Stop offset="1" stopColor={to} />
        </LinearGradient>
      </Defs>
      <Rect width={40} height={30} rx={6} fill={`url(#${id})`} />
      <Path
        d="M.5 10.5h12.5v9H.5M39.5 10.5H27v9h12.5M13 .5v29M27 .5v29M13 15h14"
        fill="none"
        stroke={FACE.onPrimary}
        strokeWidth={1}
        opacity={0.5}
      />
    </Svg>
  );
}

/** Four arcs: the contactless mark (a generic symbol, not a network's artwork). */
function ContactlessMark() {
  return (
    <Svg width={22} height={22} viewBox="0 0 24 24">
      <Path
        d="M5 9a4 4 0 0 1 0 6M9 6.5a7.5 7.5 0 0 1 0 11M13 4a11 11 0 0 1 0 16M17 1.5a14.5 14.5 0 0 1 0 21"
        fill="none"
        stroke={FACE.textSecondary}
        strokeWidth={1.75}
        strokeLinecap="round"
      />
    </Svg>
  );
}

const printed: TextStyle = { textTransform: 'uppercase' };

const styles = StyleSheet.create({
  wrap: { width: '100%', borderRadius: radii.hero },
  card: {
    aspectRatio: ASPECT_RATIO,
    borderRadius: radii.hero,
    borderWidth: layout.hairline,
    backgroundColor: FACE.surface,
    overflow: 'hidden',
  },
  face: { flex: 1, paddingVertical: 16, paddingHorizontal: 18, justifyContent: 'space-between' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 },
  wordmark: { fontSize: 15, lineHeight: 18, fontWeight: '700', letterSpacing: 1.2 },
  kind: { marginTop: 2 },
  network: { fontSize: 15, lineHeight: 18, fontWeight: '700', letterSpacing: 0.3, flexShrink: 1 },
  mid: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  number: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: 1.7 },
  meta: { flexDirection: 'row', columnGap: 20 },
  holder: { flex: 1, minWidth: 0 },
  label: { ...printed, color: FACE.textSecondary, letterSpacing: 0.6 },
  value: { ...printed, letterSpacing: 0.5 },
  frozenLayer: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  frozenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    borderWidth: layout.hairline,
  },
  skeletonShape: { aspectRatio: ASPECT_RATIO, overflow: 'hidden' },
  skeletonFill: { width: '100%', height: '100%' },
});
