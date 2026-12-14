import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CreditCard, Lock, Plus, Snowflake } from 'lucide-react-native';
import { useAuth } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { useOffline } from '@/hooks/useOffline';
import { layout } from '@/constants/layout';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { IconButton } from '@/components/ui/IconButton';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { requestErrorText, requestOutcome } from '@/components/ui/requestError';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { SegmentedControl, type Segment } from '@/components/ui/SegmentedControl';
import { showToast } from '@/components/ui/Toast';
import { CardActions } from './CardActions';
import { CardActivity } from './CardActivity';
import { CardBalance } from './CardBalance';
import { CardCarousel } from './CardCarousel';
import { CardRequestsList } from './CardRequestsList';
import { CardsSkeleton } from './CardsSkeleton';
import { ManageCard } from './ManageCard';
import { clampIndex, type ActionContext } from './cardRules';
import { useCardActivity, useCardFigures, useCardRequests, useCardsList, useSetFrozen } from './useCards';

/** Space under the content for the raised Pay button, which overhangs the tab bar. */
const BOTTOM_INSET = layout.payButtonRaise + 24;
const FAILED_MESSAGE = "Your cards didn't load. Check your connection, then try again.";
const OFFLINE_FAILED_MESSAGE = "You're offline. Connect to the internet, then try again.";

type CardsView = 'cards' | 'requests';

/**
 * The Card tab: the user's cards, what they can do with the selected one, its balance, limits and activity, and the
 * requests they have made. Everything comes from `CardsApi`; with none installed every request fails and the screen
 * shows its error state. Open at `/cards?segment=requests` or `/cards?card=<id>` to start on a view or a card.
 */
export function CardsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { isVerified } = useAuth();
  const { getRestriction } = useFeatureAccess();
  const params = useLocalSearchParams<{ segment?: string; card?: string }>();

  const [view, setView] = useState<CardsView>(params.segment === 'requests' ? 'requests' : 'cards');
  const [activeId, setActiveId] = useState<string | null>(params.card ?? null);
  const [refreshing, setRefreshing] = useState(false);

  // A request just made sends the user back here with `segment`: follow it
  useEffect(() => {
    if (params.segment === 'requests' || params.segment === 'cards') setView(params.segment);
  }, [params.segment]);

  const cards = useCardsList();
  const requests = useCardRequests();
  const list = cards.data;
  const activeIndex = list ? Math.max(0, list.findIndex((card) => card.id === activeId)) : 0;
  const active = list?.[clampIndex(activeIndex, list.length)];
  const figures = useCardFigures(active?.id ?? null);
  const activity = useCardActivity(active?.id ?? null);
  const freeze = useSetFrozen();

  const offline = useOffline(cards.error ?? figures.error ?? requests.error);
  const restriction = getRestriction('cardsEnabled');

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.allSettled([cards.refetch(), requests.refetch(), figures.refetch(), activity.refetch()]);
    } finally {
      setRefreshing(false);
    }
  }, [cards, requests, figures, activity]);

  const toggleFreeze = () => {
    if (!active || freeze.isPending) return;
    const frozen = active.status !== 'frozen';
    freeze.mutate(
      { cardId: active.id, frozen },
      {
        onSuccess: () => showToast(frozen ? 'Card frozen.' : 'Card unfrozen.', { tone: 'success' }),
        onError: (error) =>
          showToast(
            requestOutcome(error) === 'unknown'
              ? "We didn't get an answer, so we're checking the card. Look at its status before you try again."
              : requestErrorText(error, "That didn't go through. Try again."),
            { tone: 'error' },
          ),
      },
    );
  };

  const segments: readonly Segment<CardsView>[] = [
    { value: 'cards', label: list && list.length > 0 ? `My cards (${list.length})` : 'My cards' },
    { value: 'requests', label: 'Requests' },
  ];
  const requestCard = () => router.push('/cards/request' as never);

  const context: ActionContext | null = active
    ? { card: active, offline, verified: isVerified, balance: figures.data?.balance.amount ?? null }
    : null;

  return (
    <Screen
      testID="cards-screen"
      bottomInset={BOTTOM_INSET}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.primary} colors={[colors.primary]} />}
      header={<ScreenBar title="Cards" subtitle="Virtual cards for online payments. Physical cards for stores." />}
    >
      <View style={styles.stack}>
        {list ? <OfflineBanner error={cards.error} message="You're offline. Cards and balances may be out of date." /> : null}

        {restriction ? (
          <NoticeCard icon={Lock} title="Cards are unavailable right now" body={restriction.message} />
        ) : (
          <>
            <View style={styles.controls}>
              <View style={styles.segments}>
                <SegmentedControl
                  segments={segments}
                  value={view}
                  onChange={setView}
                  kind="tablist"
                  accessibilityLabel="Card views"
                  testID="cards-segments"
                />
              </View>
              <IconButton icon={Plus} color="tint" accessibilityLabel="Request a card" onPress={requestCard} testID="cards-request" />
            </View>

            {view === 'requests' ? (
              <CardRequestsList
                requests={requests.data}
                loading={requests.isLoading}
                failed={requests.isError}
                onRetry={() => void requests.refetch()}
                onRequestCard={requestCard}
              />
            ) : cards.isLoading ? (
              <CardsSkeleton />
            ) : cards.isError && !list ? (
              <ErrorBanner message={offline ? OFFLINE_FAILED_MESSAGE : FAILED_MESSAGE} onRetry={() => void cards.refetch()} />
            ) : list && list.length === 0 ? (
              <Card>
                <EmptyState
                  icon={CreditCard}
                  title="No cards yet"
                  body="Request a virtual card for online payments, or a physical card for stores."
                  actionLabel="Request a card"
                  onAction={requestCard}
                />
              </Card>
            ) : list && active && context ? (
              <>
                {cards.isError && !offline ? <ErrorBanner message={FAILED_MESSAGE} onRetry={() => void cards.refetch()} /> : null}
                <CardCarousel cards={list} activeIndex={activeIndex} onChangeIndex={(index) => setActiveId(list[index]?.id ?? null)} />
                <CardActions context={context} freezing={freeze.isPending} onToggleFreeze={toggleFreeze} />
                {active.status === 'frozen' ? (
                  <NoticeCard
                    icon={Snowflake}
                    title="This card is frozen"
                    body="Payments are declined until you unfreeze it. Fund, Withdraw and Copy are off."
                  />
                ) : null}
                <CardBalance
                  figures={figures.data}
                  loading={figures.isLoading}
                  failed={figures.isError}
                  onRetry={() => void figures.refetch()}
                  status={active.status}
                />
                <ManageCard kind={active.kind} offline={offline} />
                <CardActivity
                  items={activity.data}
                  loading={activity.isLoading}
                  failed={activity.isError}
                  onRetry={() => void activity.refetch()}
                />
              </>
            ) : null}
          </>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stack: { gap: layout.stackGap },
  controls: { flexDirection: 'row', alignItems: 'center', gap: layout.rowGap },
  segments: { flex: 1 },
});
