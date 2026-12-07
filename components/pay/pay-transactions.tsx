import { TxStatus } from "@/types/general";
import { payTabHomeStyles } from "@/styles/pay/pay-tab.styles";
import { PayTransactionResponseItem } from "@/types/pay.types";
import { useCallback } from "react";
import { Animated, Text, TouchableOpacity, View } from "react-native";
import { getTypeIcon } from "@/utils"
import { FileText } from "lucide-react-native";

export default function PayTransactions({
  payTransLoading,
  recentTransactions,
  handleViewReceipt,
  txLoadingOpacity,
  colors,
  statusConfig,
  formatLocal,
}: {
  recentTransactions: PayTransactionResponseItem[],
  payTransLoading: boolean,
  handleViewReceipt: (tx: PayTransactionResponseItem) => void,
  txLoadingOpacity: Animated.AnimatedInterpolation<string | number>,
  colors: any,
  statusConfig: any,
  formatLocal: (amount: number) => string,
}) {

  const getStatusColor = useCallback(
    (status: TxStatus): string => {
      const key = statusConfig[status?.toLowerCase()].color;
      return (colors as any)[key] || colors.textMuted;
    },
    [colors],
  );

  return (
    <>

      {payTransLoading ? (
        <View
          style={[
            styles.txSkeletonList,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {[0, 1, 2].map((item) => (
            <Animated.View
              key={item}
              style={[
                styles.txSkeletonRow,
                item < 2 && {
                  borderBottomColor: colors.border,
                  borderBottomWidth: 0.5,
                },
                { opacity: txLoadingOpacity },
              ]}
            >
              <View
                style={[
                  styles.txSkeletonIcon,
                  { backgroundColor: colors.primary + "18" },
                ]}
              />
              <View style={styles.txSkeletonInfo}>
                <View
                  style={[
                    styles.txSkeletonLine,
                    styles.txSkeletonTitle,
                    { backgroundColor: colors.border },
                  ]}
                />
                <View
                  style={[
                    styles.txSkeletonLine,
                    styles.txSkeletonSubtitle,
                    { backgroundColor: colors.border },
                  ]}
                />
              </View>
              <View style={styles.txSkeletonRight}>
                <View
                  style={[
                    styles.txSkeletonLine,
                    styles.txSkeletonAmount,
                    { backgroundColor: colors.border },
                  ]}
                />
                <View
                  style={[
                    styles.txSkeletonLine,
                    styles.txSkeletonTime,
                    { backgroundColor: colors.border },
                  ]}
                />
              </View>
            </Animated.View>
          ))}
        </View>
      ) : recentTransactions?.length === 0 ? (
        <View
          style={[
            styles.txState,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.txStateTitle, { color: colors.text }]}>
            No transactions yet
          </Text>
          <Text style={[styles.txStateText, { color: colors.textMuted }]}>
            Your Pay activity will appear here.
          </Text>
        </View>
      ) : (
        recentTransactions?.map((tx, idx) => {
          const Icon = getTypeIcon(tx.type);
          const isPositive = tx?.formattedAmount?.includes("+");
          const displayAmount = Math.abs(tx.amountLocal);
          const statusColor = getStatusColor(tx.status);
          const StatusIcon = statusConfig[tx.status?.toLowerCase() as TxStatus]?.icon;
          const amountText =
            tx.formattedAmount ||
            `${isPositive ? "+" : "-"}${formatLocal(displayAmount)}`;
          return (
            <TouchableOpacity
              key={tx.id}
              style={[
                styles.txRow,
                idx < recentTransactions.length - 1 && {
                  borderBottomWidth: 0.5,
                  borderBottomColor: colors.border,
                },
              ]}
              onPress={() => handleViewReceipt(tx)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.txIcon,
                  {
                    backgroundColor: isPositive
                      ? colors.success + "15"
                      : colors.danger + "15",
                  },
                ]}
              >
                <Icon
                  size={18}
                  color={isPositive ? colors.success : colors.danger}
                />
              </View>
              <View style={styles.txInfo}>
                <Text style={[styles.txTitle, { color: colors.text }]}>
                  {tx.title}
                </Text>
                <View style={styles.txSubRow}>
                  <Text
                    style={[styles.txSub, { color: colors.textSecondary }]}
                  >
                    {tx.sub}
                  </Text>
                  <View
                    style={[
                      styles.txStatusBadge,
                      { backgroundColor: statusColor + "15" },
                    ]}
                  >
                    {StatusIcon && <StatusIcon size={10} color={statusColor} />}
                    <Text
                      style={[styles.txStatusText, { color: statusColor }]}
                    >
                      {tx.statusLabel || statusConfig[tx.status?.toLowerCase()].label}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.txRight}>
                <Text
                  style={[
                    styles.txAmount,
                    { color: isPositive ? colors.success : colors.danger },
                  ]}
                >
                  {amountText}
                </Text>
                <View style={styles.txTimeRow}>
                  <Text style={[styles.txTime, { color: colors.textMuted }]}>
                    {tx.time}
                  </Text>
                  <FileText size={12} color={colors.textMuted} />
                </View>
              </View>
            </TouchableOpacity>
          );
        })
      )}
    </>
  )

}

const styles = payTabHomeStyles;

