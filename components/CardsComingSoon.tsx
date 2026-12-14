import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Globe, LifeBuoy, Snowflake, Store } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { layout, spacing } from '@/constants/layout';
import { readHolderName } from '@/components/cards/cardRules';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { PaymentCard } from '@/components/ui/PaymentCard';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { StatusChip } from '@/components/ui/StatusChip';
import { Text } from '@/components/ui/Text';

/** Space under the content for the raised Pay button, which overhangs the tab bar. */
const BOTTOM_INSET = layout.payButtonRaise + 24;
/** The card art keeps a card's size on a tablet or a desktop browser. */
const ART_MAX_WIDTH = 400;
/** No digits that could pass for a real card: the face shows its masked placeholders only. */
const MASKED_EXPIRY = '••/••';

/**
 * The Card tab while there is no card issuing partner (`CARDS_COMING_SOON`). It says what is true: cards are not
 * available, what we are building, and where to ask. No prices, dates, networks or waiting list: none is decided.
 */
export default function CardsComingSoon() {
  const router = useRouter();
  const { userProfile } = useAuth();
  const holderName = readHolderName(userProfile) || 'Your name';

  return (
    <Screen testID="cards-coming-soon" bottomInset={BOTTOM_INSET} header={<ScreenBar title="Cards" subtitle="Not available yet" />}>
      <View style={styles.stack}>
        {/* Art only: the text beside it says everything, so a screen reader skips the face */}
        <View
          style={styles.art}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <PaymentCard kind="virtual" last4="" holderName={holderName} expiry={MASKED_EXPIRY} network="" />
        </View>

        <View style={styles.copy}>
          <StatusChip label="Coming soon" tone="warning" />
          <Text variant="title" accessibilityRole="header">
            Cards aren&apos;t available yet
          </Text>
          <Text color="textSecondary">
            We&apos;re still setting up with a card issuing partner, so there&apos;s nothing to request here and no date
            to share. Your cards will appear on this tab.
          </Text>
        </View>

        <ListGroup
          header="What we're building"
          footer="Fees, countries and card networks aren't set yet."
        >
          <ListRow icon={Globe} title="Virtual cards" subtitle="For paying online." />
          <ListRow icon={Store} title="Physical cards" subtitle="For paying in stores." />
          <ListRow icon={Snowflake} title="Freeze and limits" subtitle="Lock a card, and set how much it can spend." />
        </ListGroup>

        <NoticeCard
          icon={LifeBuoy}
          title="Questions about cards?"
          body="Support can tell you where things stand."
          onPress={() => router.push('/support/contact-support' as never)}
          testID="cards-contact-support"
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.sectionGap },
  art: { width: '100%', maxWidth: ART_MAX_WIDTH, alignSelf: 'center' },
  copy: { gap: spacing.sm },
});
