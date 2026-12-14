import React, { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image } from 'expo-image';
import { useTheme } from '@/contexts/ThemeContext';
import { layout, radii } from '@/constants/layout';
import type { TextVariant } from '@/constants/typography';
import { Text } from './Text';

export type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarProps {
  /** The full name (D-013). Its first letter is drawn when there is no picture. */
  name: string;
  /** A picture URL. If it is missing or fails to load, the initial is drawn. */
  imageUri?: string | null;
  /** `sm` 32, `md` 40, `lg` 56, `xl` 80. */
  size?: AvatarSize;
  /** Hide from screen readers when a neighbouring label already says the name (a row, a header). */
  decorative?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const SIZES: Record<AvatarSize, { box: number; text: TextVariant }> = {
  sm: { box: 32, text: 'bodyStrong' },
  md: { box: 40, text: 'headline' },
  lg: { box: 56, text: 'title' },
  xl: { box: 80, text: 'display' },
};

/** First letter of the first word, upper-cased; a surrogate pair (an emoji, a rare script) stays whole. */
export function initialOf(fullName: string): string {
  const first = Array.from(fullName.trim())[0];
  return first ? first.toUpperCase() : '?';
}

/**
 * A round avatar: the picture, or a gold initial on a wash. The wash is layered over `surface`, so the gold
 * initial keeps its AA contrast (4.5:1 or better) wherever the avatar sits; `surfaceLight` would fail it in light mode.
 */
export function Avatar({ name, imageUri, size = 'md', decorative = false, style, testID }: AvatarProps) {
  const { colors } = useTheme();
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const { box, text } = SIZES[size];
  const showImage = Boolean(imageUri) && imageUri !== failedUri;

  // A new picture gets a fresh chance after an earlier one failed
  useEffect(() => {
    setFailedUri(null);
  }, [imageUri]);

  return (
    <View
      testID={testID}
      accessible={!decorative}
      accessibilityRole={decorative ? undefined : 'image'}
      accessibilityLabel={decorative ? undefined : `Profile picture of ${name}`}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'yes'}
      accessibilityElementsHidden={decorative}
      style={[
        styles.ring,
        { width: box, height: box, backgroundColor: colors.surface, borderColor: colors.primaryBorder },
        style,
      ]}
    >
      {showImage && imageUri ? (
        <Image
          source={{ uri: imageUri }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessible={false}
          onError={() => setFailedUri(imageUri)}
        />
      ) : (
        <>
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.primarySoft }]} />
          {/* The initial never scales with Dynamic Type: it must stay inside the circle */}
          <Text variant={text} color="primaryLight" maxFontSizeMultiplier={1} importantForAccessibility="no">
            {initialOf(name)}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: {
    borderRadius: radii.full,
    borderWidth: layout.hairline,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },
});
