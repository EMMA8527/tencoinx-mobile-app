import React, { useCallback, useEffect, useRef } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { ListGroup } from '@/components/ui/ListGroup';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { Text } from '@/components/ui/Text';
import { AdviceRow } from '@/components/settings/AdviceRow';
import { SECURITY_SECTIONS } from '@/components/settings/securityContent';
import { resolveSection, type SecuritySectionKey } from '@/components/settings/securitySection';

/** A little of the section above stays in view, so the title is not hard against the bar. */
const SCROLL_MARGIN = spacing.sm;

export default function SecuritySafetyScreen() {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const { section } = useLocalSearchParams<{ section?: string | string[] }>();
  const target = resolveSection(section);
  const scroller = useRef<ScrollView>(null);
  const scrolledTo = useRef<SecuritySectionKey | null>(null);

  // The sections are static, so a section's y is final the first time it is laid out
  const onSectionLayout = useCallback(
    (key: SecuritySectionKey, event: LayoutChangeEvent) => {
      if (key !== target || scrolledTo.current === key) return;
      scrolledTo.current = key;
      scroller.current?.scrollTo({ y: Math.max(0, event.nativeEvent.layout.y - SCROLL_MARGIN), animated: !reduceMotion });
    },
    [target, reduceMotion],
  );

  // A new `section` while the screen is open (the same route pushed again) scrolls again
  useEffect(() => {
    scrolledTo.current = null;
  }, [target]);

  return (
    <Screen
      scroll={false}
      header={<ScreenBar title="Security and safety" subtitle="Keep your money and account safe" onBack={() => router.back()} />}
    >
      <ScrollView ref={scroller} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        {SECURITY_SECTIONS.map((entry) => (
          <View key={entry.key} onLayout={(event) => onSectionLayout(entry.key, event)} style={styles.section}>
            <View style={styles.heading}>
              <Text variant="section" accessibilityRole="header">
                {entry.title}
              </Text>
              <Text variant="caption" color="textSecondary">
                {entry.intro}
              </Text>
            </View>
            <ListGroup>
              {entry.items.map((item) => (
                <AdviceRow key={item.title} icon={item.icon} title={item.title} body={item.body} />
              ))}
            </ListGroup>
            {entry.key === 'report' ? (
              <Button label="Contact support" onPress={() => router.push('/support/contact-support' as never)} testID="security-contact-support" />
            ) : null}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.xxl, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
  section: { gap: spacing.md },
  heading: { gap: 2 },
});
