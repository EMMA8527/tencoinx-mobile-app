import React, { useCallback, useEffect, useRef } from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type AccessibilityActionEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { radii, spacing } from '@/constants/layout';
import { PaymentCard } from '@/components/ui/PaymentCard';
import { indexAtOffset } from './cardRules';
import type { CardSummary } from './types';

/** The active card is as wide as the screen less the padding and a peek for its neighbour: 329 at 393. */
const SIDE_SPACE = 64;
const MAX_CARD_WIDTH = 360;
const CARD_GAP = 12;
const EDGE = 16;
/** Cards print a masked expiry: the date is part of the card data that only a PIN-gated reveal may show. */
const MASKED_EXPIRY = '••/••';

export interface CardCarouselProps {
  cards: readonly CardSummary[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
}

/**
 * The user's cards, one at a time with the neighbours peeking, and a dot per card. Only the centred card has the gold
 * edge. The dots read "Card 2 of 2" and swipe up or down on them to change card with a screen reader.
 */
export function CardCarousel({ cards, activeIndex, onChangeIndex }: CardCarouselProps) {
  const { colors } = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const scroller = useRef<ScrollView>(null);
  const cardWidth = Math.min(windowWidth - SIDE_SPACE, MAX_CARD_WIDTH);
  const interval = cardWidth + CARD_GAP;
  const lastIndex = cards.length - 1;

  // Brings the chosen card into view when the screen opens on a given card
  const scrolledTo = useRef(-1);
  useEffect(() => {
    if (scrolledTo.current === activeIndex || cards.length === 0) return;
    scrolledTo.current = activeIndex;
    scroller.current?.scrollTo({ x: activeIndex * interval, animated: false });
  }, [activeIndex, interval, cards.length]);

  const settle = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
      const next = indexAtOffset(contentOffset.x, interval, cards.length, contentSize.width, layoutMeasurement.width);
      scrolledTo.current = next;
      if (next !== activeIndex) onChangeIndex(next);
    },
    [activeIndex, cards.length, interval, onChangeIndex],
  );

  const step = (event: AccessibilityActionEvent) => {
    const delta = event.nativeEvent.actionName === 'increment' ? 1 : -1;
    const next = Math.min(Math.max(activeIndex + delta, 0), lastIndex);
    if (next === activeIndex) return;
    scrolledTo.current = next;
    scroller.current?.scrollTo({ x: next * interval, animated: true });
    onChangeIndex(next);
  };

  return (
    <View style={styles.wrap}>
      <ScrollView
        ref={scroller}
        horizontal
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={interval}
        snapToAlignment="start"
        onMomentumScrollEnd={settle}
        // Web has no momentum event for a drag-and-release: settle when the drag ends too
        onScrollEndDrag={settle}
        scrollEventThrottle={16}
        contentContainerStyle={styles.track}
      >
        {cards.map((card, index) => (
          <View key={card.id} style={{ width: cardWidth }}>
            <PaymentCard
              kind={card.kind}
              last4={card.last4}
              holderName={card.holderName}
              expiry={MASKED_EXPIRY}
              network={card.network}
              frozen={card.status === 'frozen'}
              hero={index === activeIndex}
              testID={`card-${card.id}`}
            />
          </View>
        ))}
      </ScrollView>

      {cards.length > 1 ? (
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Cards"
          accessibilityValue={{ text: `Card ${activeIndex + 1} of ${cards.length}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={step}
          style={styles.dots}
        >
          {cards.map((card, index) => (
            <View
              key={card.id}
              style={[
                styles.dot,
                index === activeIndex
                  ? { width: spacing.xxl, backgroundColor: colors.tint }
                  : { width: spacing.sm, backgroundColor: colors.borderStrong },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.md, marginHorizontal: -EDGE },
  track: { paddingHorizontal: EDGE, columnGap: CARD_GAP },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs, minHeight: spacing.sm },
  dot: { height: spacing.sm, borderRadius: radii.full },
});
