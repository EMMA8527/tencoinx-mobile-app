import React from 'react';
import { View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Colors } from '@/constants/colors';
import { radii } from '@/constants/layout';

export interface QrCodeProps {
  /** The text to encode. Rendered on device; nothing is sent to a third party. An empty value renders nothing. */
  value: string;
  /** Outer width and height in points, quiet zone included. */
  size: number;
  /** Read by screen readers in place of the code, e.g. "QR code for your Bitcoin deposit address". */
  accessibilityLabel: string;
}

/** Quiet zone as a share of the size: about four modules for a typical address, the minimum scanners expect. */
const QUIET_ZONE_RATIO = 0.1;

/**
 * A QR code drawn on device with react-native-qrcode-svg (error correction M).
 *
 * Scanners need dark modules on a light field, so both themes use the light palette's `text` on its `surface`
 * (near-black on white, about 19:1) instead of following the active theme. The padded white tile is the quiet zone.
 */
export function QrCode({ value, size, accessibilityLabel }: QrCodeProps) {
  if (!value) return null;
  const light = Colors.light;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ width: size, height: size, borderRadius: radii.card, overflow: 'hidden', backgroundColor: light.surface }}
    >
      <QRCode
        value={value}
        size={size}
        color={light.text}
        backgroundColor={light.surface}
        quietZone={Math.round(size * QUIET_ZONE_RATIO)}
        ecl="M"
      />
    </View>
  );
}
