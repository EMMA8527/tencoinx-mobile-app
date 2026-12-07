import React, { useCallback, useState, useEffect } from "react";
import { View, StyleSheet } from "react-native";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import secureStorage from "@/utils/secureStorage";
import { useTheme } from "@/contexts/ThemeContext";
import TransactionSuccess, {
  SuccessDetail,
} from "@/components/TransactionSuccess";
import AppReviewModal from "@/components/AppReviewModal";

const REVIEW_STORAGE_KEY = "tcx_app_review_state";
const REVIEW_TX_THRESHOLD = 3;

export default function TransactionSuccessScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [showReview, setShowReview] = useState(false);
  const params = useLocalSearchParams<{
    type?: string;
    title?: string;
    subtitle?: string;
    amount?: string;
    details?: string;
    txId?: string;
  }>();

  const type = (params.type || "buy") as
    | "buy"
    | "sell"
    | "convert"
    | "send"
    | "receive"
    | "withdraw"
    | "deposit"
    | "send-fiat"
    | "card-fund";
  const title = params.title || "Transaction Successful";
  const subtitle = params.subtitle || "";
  const amount = params.amount || "";
  const txId = params.txId || "";

  let details: SuccessDetail[] = [];
  try {
    if (params.details) {
      details = JSON.parse(params.details);
    }
  } catch {
    console.log("Failed to parse transaction details");
  }

  useEffect(() => {
    const checkReviewEligibility = async () => {
      try {
        const stored = await secureStorage.getItem(REVIEW_STORAGE_KEY);
        const state = stored
          ? JSON.parse(stored)
          : { txCount: 0, hasReviewed: false, lastPrompt: 0 };
        state.txCount = (state.txCount || 0) + 1;
        await secureStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(state));

        const now = Date.now();
        const daysSinceLastPrompt =
          (now - (state.lastPrompt || 0)) / (1000 * 60 * 60 * 24);

        if (
          state.txCount >= REVIEW_TX_THRESHOLD &&
          !state.hasReviewed &&
          daysSinceLastPrompt > 3
        ) {
          const timer = setTimeout(() => {
            setShowReview(true);
            secureStorage.setItem(
              REVIEW_STORAGE_KEY,
              JSON.stringify({ ...state, lastPrompt: now }),
            );
          }, 2000);
          return () => clearTimeout(timer);
        }
      } catch (e) {
        console.log("[Review] Error checking eligibility:", e);
      }
    };
    checkReviewEligibility();
  }, []);

  const handleReviewSubmit = useCallback(
    async (rating: number, comment: string) => {
      console.log("[Review] Submitted:", { rating, comment });
      try {
        const stored = await secureStorage.getItem(REVIEW_STORAGE_KEY);
        const state = stored ? JSON.parse(stored) : {};
        await secureStorage.setItem(
          REVIEW_STORAGE_KEY,
          JSON.stringify({ ...state, hasReviewed: true }),
        );
      } catch (e) {
        console.log("[Review] Error saving review state:", e);
      }
    },
    [],
  );

  const handleReviewClose = useCallback(() => {
    setShowReview(false);
  }, []);

  const handleDone = useCallback(() => {
    router.dismissAll();
    router.replace("/(tabs)" as any);
  }, [router]);

  const handleViewTransactions = useCallback(() => {
    router.dismissAll();
    router.push("/transaction/transactions" as any);
  }, [router]);

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.background, paddingTop: insets.top },
      ]}
    >
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <TransactionSuccess
        type={type}
        title={title}
        subtitle={subtitle}
        amount={amount}
        details={details}
        txId={txId}
        onDone={handleDone}
      // onViewTransaction={handleViewTransactions}
      />
      {/* <AppReviewModal
        visible={showReview}
        onClose={handleReviewClose}
        onSubmit={handleReviewSubmit}
      /> */}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});
