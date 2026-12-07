import React, { useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import { Image } from 'expo-image';
import {
  FileDown,
  Mail,
  Share2,
  Printer,
  MessageCircle,
  Shield,
  Lock,
  TrendingUp,
  TrendingDown,
  BarChart3,
  CheckCircle,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Banknote,
  Bitcoin,
  Hash,
  FileText,
  AlertTriangle,
  QrCode,
  Calendar,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import {
  MOCK_REPORT,
  STAMP_URL,
  LOGO_URL,
  generateReportText,
  ReportWeek,
  ReportTransaction,
} from '@/constants/report-data';
import {
  buildStatementHtml,
  shareAsPdf,
  printDocument,
  shareViaWhatsApp,
  presentShareMenu,
} from '@/utils/share-receipt';
import { formatUserName, getTypeIcon } from "@/utils";

const GOLD = '#C5A028';
const GOLD_BG = 'rgba(197, 160, 40, 0.08)';
const GOLD_BORDER = 'rgba(197, 160, 40, 0.25)';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function getQRCodeUrl(data: string, size: number = 200): string {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}&color=C5A028&bgcolor=FFFFFF&margin=8`;
}

export default function TransactionReportScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const params = useLocalSearchParams<{
    periodType?: string;
    year?: string;
    month?: string;
    months?: string;
    week?: string;
  }>();

  const report = MOCK_REPORT;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 600,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const periodLabel = useMemo(() => {
    if (!params.periodType) return report.meta.reportingPeriod;

    const year = params.year ? parseInt(params.year, 10) : 2026;

    switch (params.periodType) {
      case 'week': {
        const monthIdx = params.month ? parseInt(params.month, 10) : 2;
        const weekNum = params.week ? parseInt(params.week, 10) : 1;
        return `Week ${weekNum} of ${MONTHS[monthIdx]} ${year}`;
      }
      case 'month': {
        if (params.months) {
          const monthIndices = params.months.split(',').map(m => parseInt(m, 10));
          if (monthIndices.length === 1) {
            return `${MONTHS[monthIndices[0]]} ${year}`;
          }
          return `${MONTHS[monthIndices[0]]} – ${MONTHS[monthIndices[monthIndices.length - 1]]} ${year}`;
        }
        return report.meta.reportingPeriod;
      }
      case 'year':
        return `Full Year ${year}`;
      default:
        return report.meta.reportingPeriod;
    }
  }, [params, report.meta.reportingPeriod]);

  const reportTypeLabel = useMemo(() => {
    switch (params.periodType) {
      case 'week': return 'Weekly Statement';
      case 'month': return 'Monthly Statement';
      case 'year': return 'Yearly Statement';
      default: return report.meta.reportType;
    }
  }, [params.periodType, report.meta.reportType]);

  const customerData = useMemo(() => {
    if (user) {
      return {
        ...report.customer,
        firstName: user.firstName || report.customer.firstName,
        lastName: user.lastName || report.customer.lastName,
        otherName: user.otherName || report.customer.otherName,
        username: user.username || report.customer.username,
        uid: user.uid || report.customer.uid,
      };
    }
    return report.customer;
  }, [user, report.customer]);

  const qrData = useMemo(() => {
    return `TENCOINX-VERIFY|ID:${report.meta.reportId}|HASH:${report.meta.verificationHash}|UID:${customerData.uid}|PERIOD:${periodLabel}|GEN:${report.meta.dateGenerated}`;
  }, [report.meta, customerData.uid, periodLabel]);

  const qrCodeUrl = useMemo(() => getQRCodeUrl(qrData), [qrData]);

  const buildHtml = useCallback(() => {
    const txs = report.weeks.flatMap(w => w.transactions.map(t => ({
      date: t.date,
      type: t.type,
      amount: t.amount,
      status: t.status,
      currency: t.asset,
    })));
    return buildStatementHtml({
      title: reportTypeLabel,
      periodLabel,
      user: {
        firstName: customerData.firstName,
        otherName: customerData.otherName,
        lastName: customerData.lastName,
        username: customerData.username,
        uid: customerData.uid,
      },
      txs,
      summary: {
        totalIn: `${report.summary.totalDepositsUsd.toLocaleString()}`,
        totalOut: `${report.summary.totalWithdrawalsUsd.toLocaleString()}`,
        net: `+${report.summary.netMovementUsd.toLocaleString()}`,
        count: txs.length,
      },
    });
  }, [report, reportTypeLabel, periodLabel, customerData]);

  const handleShare = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const text = generateReportText({ ...report, customer: customerData });
    presentShareMenu({
      message: text,
      html: buildHtml(),
      fileName: `tencoinx-statement-${report.meta.reportId}.pdf`,
      title: 'Share Statement',
    });
  }, [report, customerData, buildHtml]);

  const handleEmail = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await shareAsPdf(buildHtml(), `tencoinx-statement-${report.meta.reportId}.pdf`);
  }, [buildHtml, report.meta.reportId]);

  const handlePrint = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await printDocument(buildHtml());
  }, [buildHtml]);

  const handleWhatsApp = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const text = generateReportText({ ...report, customer: customerData });
    await shareViaWhatsApp(text);
  }, [report, customerData]);

  const maxWeekDeposit = useMemo(() => {
    return Math.max(...report.weeks.map(w => w.depositsUsd), 1);
  }, [report.weeks]);

  const maxWeekWithdrawal = useMemo(() => {
    return Math.max(...report.weeks.map(w => w.withdrawalsUsd), 1);
  }, [report.weeks]);

  const renderBarChart = useCallback(() => {
    const maxVal = Math.max(maxWeekDeposit, maxWeekWithdrawal);
    return (
      <View style={s.chartContainer}>
        <View style={s.chartLegend}>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: colors.success }]} />
            <Text style={[s.legendText, { color: colors.textSecondary }]}>Deposits</Text>
          </View>
          <View style={s.legendItem}>
            <View style={[s.legendDot, { backgroundColor: colors.danger }]} />
            <Text style={[s.legendText, { color: colors.textSecondary }]}>Withdrawals</Text>
          </View>
        </View>
        <View style={s.chartBars}>
          {report.weeks.map((week, i) => {
            const depHeight = maxVal > 0 ? (week.depositsUsd / maxVal) * 100 : 0;
            const wdHeight = maxVal > 0 ? (week.withdrawalsUsd / maxVal) * 100 : 0;
            return (
              <View key={i} style={s.chartBarGroup}>
                <View style={s.chartBarPair}>
                  <View style={[s.chartBar, { height: Math.max(depHeight, 4), backgroundColor: colors.success }]} />
                  <View style={[s.chartBar, { height: Math.max(wdHeight, 4), backgroundColor: colors.danger }]} />
                </View>
                <Text style={[s.chartBarLabel, { color: colors.textMuted }]}>W{i + 1}</Text>
              </View>
            );
          })}
        </View>
        <View style={[s.chartBaseline, { backgroundColor: colors.border }]} />
      </View>
    );
  }, [report.weeks, maxWeekDeposit, maxWeekWithdrawal, colors]);

  const renderNetFlowTrend = useCallback(() => {
    const flows = report.weeks.map(w => w.depositsUsd - w.withdrawalsUsd);
    const maxFlow = Math.max(...flows.map(Math.abs), 1);
    return (
      <View style={s.netFlowContainer}>
        {flows.map((flow, i) => {
          const isPositive = flow >= 0;
          const barWidth = (Math.abs(flow) / maxFlow) * 100;
          return (
            <View key={i} style={s.netFlowRow}>
              <Text style={[s.netFlowLabel, { color: colors.textSecondary }]}>W{i + 1}</Text>
              <View style={s.netFlowBarContainer}>
                <View
                  style={[
                    s.netFlowBar,
                    {
                      width: `${Math.max(barWidth, 8)}%` as any,
                      backgroundColor: isPositive ? colors.success : colors.danger,
                    },
                  ]}
                />
              </View>
              <Text style={[s.netFlowValue, { color: isPositive ? colors.success : colors.danger }]}>
                {isPositive ? '+' : '-'}${Math.abs(flow).toLocaleString()}
              </Text>
            </View>
          );
        })}
      </View>
    );
  }, [report.weeks, colors]);

  const renderAssetPie = useCallback(() => {
    return (
      <View style={s.assetGrid}>
        {report.assetDistribution.map((item, i) => (
          <View key={i} style={s.assetItem}>
            <View style={s.assetBarBg}>
              <View style={[s.assetBarFill, { width: `${item.percent}%` as any, backgroundColor: item.color }]} />
            </View>
            <View style={s.assetInfo}>
              <View style={[s.assetDot, { backgroundColor: item.color }]} />
              <Text style={[s.assetName, { color: colors.text }]}>{item.asset}</Text>
              <Text style={[s.assetPercent, { color: colors.textSecondary }]}>{item.percent}%</Text>
            </View>
          </View>
        ))}
      </View>
    );
  }, [report.assetDistribution, colors]);

  const renderWeek = useCallback((week: ReportWeek, index: number) => {
    return (
      <View key={index} style={[s.weekCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={[s.weekHeader, { borderBottomColor: colors.border }]}>
          <View style={s.weekHeaderLeft}>
            <View style={[s.weekBadge, { backgroundColor: GOLD_BG }]}>
              <Text style={[s.weekBadgeText, { color: GOLD }]}>{week.label}</Text>
            </View>
            <Text style={[s.weekRange, { color: colors.textSecondary }]}>{week.dateRange}</Text>
          </View>
        </View>

        <View style={s.txTable}>
          <View style={[s.txTableHeader, { backgroundColor: colors.surfaceLight }]}>
            <Text style={[s.txTableHeaderText, { color: colors.textMuted, flex: 0.8 }]}>Date</Text>
            <Text style={[s.txTableHeaderText, { color: colors.textMuted, flex: 1 }]}>Type</Text>
            <Text style={[s.txTableHeaderText, { color: colors.textMuted, flex: 0.6 }]}>Asset</Text>
            <Text style={[s.txTableHeaderText, { color: colors.textMuted, flex: 0.8, textAlign: 'right' as const }]}>Amount</Text>
            <Text style={[s.txTableHeaderText, { color: colors.textMuted, flex: 0.7, textAlign: 'right' as const }]}>Status</Text>
          </View>
          {week.transactions.map((tx: ReportTransaction, ti: number) => {
            const Icon = getTypeIcon(tx.type);
            return (
              <View
                key={ti}
                style={[
                  s.txTableRow,
                  { borderBottomColor: colors.border },
                  ti === week.transactions.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <Text style={[s.txTableCell, { color: colors.text, flex: 0.8 }]}>{tx.date}</Text>
                <View style={{ flex: 1, flexDirection: 'row' as const, alignItems: 'center' as const, gap: 4 }}>
                  <Icon size={12} color={tx.isInflow ? colors.success : colors.danger} />
                  <Text style={[s.txTableCell, { color: colors.text }]}>{tx.type}</Text>
                </View>
                <Text style={[s.txTableCell, { color: colors.textSecondary, flex: 0.6 }]}>{tx.asset}</Text>
                <Text style={[s.txTableCell, { color: tx.isInflow ? colors.success : colors.danger, flex: 0.8, textAlign: 'right' as const, fontWeight: '600' as const }]}>
                  {tx.amount}
                </Text>
                <View style={{ flex: 0.7, alignItems: 'flex-end' as const }}>
                  <View style={[s.statusChip, { backgroundColor: colors.success + '15' }]}>
                    <CheckCircle size={8} color={colors.success} />
                    <Text style={[s.statusChipText, { color: colors.success }]}>{tx.status}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <View style={[s.weekSubtotals, { backgroundColor: colors.surfaceLight }]}>
          <View style={s.subtotalRow}>
            <ArrowDownLeft size={12} color={colors.success} />
            <Text style={[s.subtotalLabel, { color: colors.textSecondary }]}>Deposits</Text>
            <Text style={[s.subtotalValue, { color: colors.success }]}>${week.depositsUsd.toLocaleString()}</Text>
          </View>
          <View style={[s.subtotalDivider, { backgroundColor: colors.border }]} />
          <View style={s.subtotalRow}>
            <ArrowUpRight size={12} color={colors.danger} />
            <Text style={[s.subtotalLabel, { color: colors.textSecondary }]}>Withdrawals</Text>
            <Text style={[s.subtotalValue, { color: colors.danger }]}>${week.withdrawalsUsd.toLocaleString()}</Text>
          </View>
        </View>

        <View style={s.stampRow}>
          <Image
            source={{ uri: STAMP_URL }}
            style={s.weekStamp}
            contentFit="contain"
          />
        </View>
      </View>
    );
  }, [colors]);

  return (
    <View style={[s.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Transaction Report',
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          headerRight: () => (
            <View style={s.headerActions}>
              <TouchableOpacity onPress={handlePrint} style={s.headerBtn}>
                <Printer size={20} color={colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleEmail} style={s.headerBtn}>
                <Mail size={20} color={colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleShare} style={s.headerBtn}>
                <Share2 size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
          ),
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll}>
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={[s.reportHeader, { backgroundColor: colors.surface, borderColor: GOLD_BORDER }]}>
            <View style={s.reportHeaderTop}>
              <View style={s.reportBrandSection}>
                <Image
                  source={{ uri: LOGO_URL }}
                  style={s.logoImage}
                  contentFit="contain"
                />
                <View style={s.reportBrand}>
                  <Text style={[s.brandName, { color: GOLD }]}>TENCOINX</Text>
                  <Text style={[s.brandTagline, { color: colors.textSecondary }]}>Secure • Transparent • Global</Text>
                </View>
              </View>
              <Image
                source={{ uri: STAMP_URL }}
                style={s.headerStamp}
                contentFit="contain"
              />
            </View>
            <View style={[s.reportTitleBar, { backgroundColor: GOLD_BG }]}>
              <FileText size={16} color={GOLD} />
              <Text style={[s.reportTitle, { color: GOLD }]}>TRANSACTION STATEMENT</Text>
            </View>
            <Text style={[s.reportSubtitle, { color: colors.textSecondary }]}>Official Financial Report</Text>

            {params.periodType && (
              <View style={[s.periodBadge, { backgroundColor: GOLD + '12', borderColor: GOLD_BORDER }]}>
                <Calendar size={14} color={GOLD} />
                <Text style={[s.periodBadgeText, { color: GOLD }]}>{reportTypeLabel}</Text>
              </View>
            )}
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.info + '15' }]}>
                <Shield size={16} color={colors.info} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Customer Information</Text>
            </View>
            <View style={s.infoGrid}>
              {[
                { label: 'Full Name', value: formatUserName(customerData) },
                { label: 'Address', value: customerData.address },
                { label: 'Username', value: customerData.username },
                { label: 'UID', value: customerData.uid },
                { label: 'Account Type', value: customerData.accountType },
              ].map((item, i) => (
                <View key={i} style={[s.infoRow, { borderBottomColor: colors.border }]}>
                  <Text style={[s.infoLabel, { color: colors.textMuted }]}>{item.label}</Text>
                  <Text style={[s.infoValue, { color: colors.text }]}>{item.value}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.primary + '15' }]}>
                <FileDown size={16} color={colors.primary} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Report Details</Text>
            </View>
            <View style={s.infoGrid}>
              {[
                { label: 'Report Type', value: reportTypeLabel },
                { label: 'Reporting Period', value: periodLabel },
                { label: 'Date Generated', value: report.meta.dateGenerated },
                { label: 'Report ID', value: report.meta.reportId },
              ].map((item, i) => (
                <View key={i} style={[s.infoRow, { borderBottomColor: colors.border }]}>
                  <Text style={[s.infoLabel, { color: colors.textMuted }]}>{item.label}</Text>
                  <Text style={[s.infoValue, { color: colors.text }]}>{item.value}</Text>
                </View>
              ))}
            </View>
          </View>

          <View style={[s.portfolioCard, { backgroundColor: colors.surface, borderColor: GOLD_BORDER }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: GOLD_BG }]}>
                <Banknote size={16} color={GOLD} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Portfolio Summary (USD)</Text>
            </View>

            <View style={s.portfolioGrid}>
              <View style={[s.portfolioItem, { backgroundColor: colors.success + '08' }]}>
                <TrendingUp size={18} color={colors.success} />
                <Text style={[s.portfolioLabel, { color: colors.textSecondary }]}>Total Deposits</Text>
                <Text style={[s.portfolioValue, { color: colors.success }]}>
                  +${report.summary.totalDepositsUsd.toLocaleString()}
                </Text>
              </View>
              <View style={[s.portfolioItem, { backgroundColor: colors.danger + '08' }]}>
                <TrendingDown size={18} color={colors.danger} />
                <Text style={[s.portfolioLabel, { color: colors.textSecondary }]}>Total Withdrawals</Text>
                <Text style={[s.portfolioValue, { color: colors.danger }]}>
                  -${report.summary.totalWithdrawalsUsd.toLocaleString()}
                </Text>
              </View>
            </View>

            <View style={[s.netMovementBar, { backgroundColor: colors.success + '10', borderColor: colors.success + '30' }]}>
              <BarChart3 size={16} color={colors.success} />
              <Text style={[s.netMovementLabel, { color: colors.textSecondary }]}>Net Movement</Text>
              <Text style={[s.netMovementValue, { color: colors.success }]}>
                +${report.summary.netMovementUsd.toLocaleString()}
              </Text>
            </View>

            <Text style={[s.portfolioNote, { color: colors.textMuted }]}>
              This summary reflects all transactions converted to USD for standardization.
            </Text>
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.info + '15' }]}>
                <BarChart3 size={16} color={colors.info} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Cash Flow Overview</Text>
            </View>
            {renderBarChart()}
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.success + '15' }]}>
                <TrendingUp size={16} color={colors.success} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Net Flow Trend</Text>
            </View>
            {renderNetFlowTrend()}
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.primary + '15' }]}>
                <Bitcoin size={16} color={colors.primary} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Asset Distribution</Text>
            </View>
            {renderAssetPie()}
          </View>

          <View style={[s.weeksDivider, { borderColor: GOLD_BORDER }]}>
            <View style={[s.weeksDividerLine, { backgroundColor: GOLD_BORDER }]} />
            <Text style={[s.weeksDividerText, { color: GOLD }]}>WEEKLY TRANSACTIONS</Text>
            <View style={[s.weeksDividerLine, { backgroundColor: GOLD_BORDER }]} />
          </View>

          {report.weeks.map((week, i) => renderWeek(week, i))}

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: GOLD_BORDER }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: GOLD_BG }]}>
                <Banknote size={16} color={GOLD} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Total Summary</Text>
            </View>

            <View style={[s.summaryBlock, { backgroundColor: colors.surfaceLight }]}>
              <Text style={[s.summaryBlockTitle, { color: colors.success }]}>Deposits</Text>
              <View style={s.summaryRow}>
                <Text style={[s.summaryLabel, { color: colors.textSecondary }]}>Crypto (USD)</Text>
                <Text style={[s.summaryValue, { color: colors.success }]}>${report.summary.cryptoDepositsUsd.toLocaleString()}</Text>
              </View>
              <View style={s.summaryRow}>
                <Text style={[s.summaryLabel, { color: colors.textSecondary }]}>Fiat (ZAR)</Text>
                <Text style={[s.summaryValue, { color: colors.text }]}>{report.summary.fiatDepositsLocal}</Text>
              </View>
            </View>

            <View style={[s.summaryBlock, { backgroundColor: colors.surfaceLight }]}>
              <Text style={[s.summaryBlockTitle, { color: colors.danger }]}>Withdrawals</Text>
              <View style={s.summaryRow}>
                <Text style={[s.summaryLabel, { color: colors.textSecondary }]}>Crypto (USD)</Text>
                <Text style={[s.summaryValue, { color: colors.danger }]}>${report.summary.cryptoWithdrawalsUsd.toLocaleString()}</Text>
              </View>
              <View style={s.summaryRow}>
                <Text style={[s.summaryLabel, { color: colors.textSecondary }]}>Fiat (ZAR)</Text>
                <Text style={[s.summaryValue, { color: colors.text }]}>{report.summary.fiatWithdrawalsLocal}</Text>
              </View>
            </View>

            <View style={[s.netBlock, { backgroundColor: colors.success + '08', borderColor: colors.success + '25' }]}>
              <Text style={[s.netBlockLabel, { color: colors.textSecondary }]}>Net Movement</Text>
              <Text style={[s.netBlockValue, { color: colors.success }]}>+${report.summary.netMovementUsd.toLocaleString()}</Text>
            </View>
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.success + '15' }]}>
                <TrendingUp size={16} color={colors.success} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Profit & Loss Summary</Text>
            </View>

            <View style={s.plGrid}>
              <View style={[s.plItem, { backgroundColor: colors.success + '08' }]}>
                <Text style={[s.plLabel, { color: colors.textSecondary }]}>Total Gains</Text>
                <Text style={[s.plValue, { color: colors.success }]}>+${report.summary.totalGains.toLocaleString()}</Text>
              </View>
              <View style={[s.plItem, { backgroundColor: colors.danger + '08' }]}>
                <Text style={[s.plLabel, { color: colors.textSecondary }]}>Total Losses</Text>
                <Text style={[s.plValue, { color: colors.danger }]}>-${report.summary.totalLosses.toLocaleString()}</Text>
              </View>
            </View>

            <View style={[s.netBlock, { backgroundColor: colors.success + '08', borderColor: colors.success + '25' }]}>
              <Text style={[s.netBlockLabel, { color: colors.textSecondary }]}>Net Profit</Text>
              <Text style={[s.netBlockValue, { color: colors.success }]}>+${report.summary.netProfit.toLocaleString()}</Text>
            </View>

            <Text style={[s.plNote, { color: colors.textMuted }]}>
              Calculated based on conversions and asset value changes.
            </Text>
          </View>

          <View style={[s.sectionCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: colors.warning + '15' }]}>
                <AlertTriangle size={16} color={colors.warning} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Tax & Compliance Summary</Text>
            </View>

            <View style={s.taxGrid}>
              <View style={[s.taxRow, { borderBottomColor: colors.border }]}>
                <Text style={[s.taxLabel, { color: colors.textSecondary }]}>Total Inflow (USD)</Text>
                <Text style={[s.taxValue, { color: colors.success }]}>${report.summary.totalDepositsUsd.toLocaleString()}</Text>
              </View>
              <View style={[s.taxRow, { borderBottomColor: colors.border }]}>
                <Text style={[s.taxLabel, { color: colors.textSecondary }]}>Total Outflow (USD)</Text>
                <Text style={[s.taxValue, { color: colors.danger }]}>${report.summary.totalWithdrawalsUsd.toLocaleString()}</Text>
              </View>
              <View style={s.taxRow}>
                <Text style={[s.taxLabel, { color: colors.textSecondary }]}>Net Position</Text>
                <Text style={[s.taxValue, { color: colors.success }]}>+${report.summary.netMovementUsd.toLocaleString()}</Text>
              </View>
            </View>

            <View style={[s.taxNote, { backgroundColor: colors.info + '08', borderColor: colors.info + '20' }]}>
              <FileText size={12} color={colors.info} />
              <Text style={[s.taxNoteText, { color: colors.textSecondary }]}>
                This document can be used for financial reporting and tax purposes.
              </Text>
            </View>
          </View>

          <View style={[s.securityCard, { backgroundColor: colors.surface, borderColor: GOLD_BORDER }]}>
            <View style={s.sectionHeader}>
              <View style={[s.sectionIcon, { backgroundColor: GOLD_BG }]}>
                <Lock size={16} color={GOLD} />
              </View>
              <Text style={[s.sectionTitle, { color: colors.text }]}>Security Verification</Text>
            </View>

            <View style={[s.hashBlock, { backgroundColor: GOLD_BG }]}>
              <View style={s.hashRow}>
                <Hash size={14} color={GOLD} />
                <Text style={[s.hashLabel, { color: colors.textSecondary }]}>Report ID</Text>
                <Text style={[s.hashValue, { color: GOLD }]}>{report.meta.reportId}</Text>
              </View>
              <View style={[s.hashDivider, { backgroundColor: GOLD_BORDER }]} />
              <View style={s.hashRow}>
                <Shield size={14} color={GOLD} />
                <Text style={[s.hashLabel, { color: colors.textSecondary }]}>Verification Hash</Text>
                <Text style={[s.hashValue, { color: GOLD }]}>{report.meta.verificationHash}</Text>
              </View>
            </View>

            <View style={s.qrSection}>
              <View style={s.qrHeader}>
                <QrCode size={16} color={GOLD} />
                <Text style={[s.qrTitle, { color: colors.text }]}>Scan to Verify Report</Text>
              </View>
              <View style={[s.qrContainer, { backgroundColor: '#FFFFFF', borderColor: GOLD_BORDER }]}>
                <Image
                  source={{ uri: qrCodeUrl }}
                  style={s.qrImage}
                  contentFit="contain"
                />
              </View>
              <Text style={[s.qrNote, { color: colors.textMuted }]}>
                Scan this QR code to verify the authenticity of this report
              </Text>
            </View>

            <Text style={[s.securityNote, { color: colors.textMuted }]}>
              This document is officially generated by TENCOINX.{'\n'}
              Any alteration will invalidate this report.
            </Text>

            <View style={s.authStampContainer}>
              <Image
                source={{ uri: STAMP_URL }}
                style={s.authStamp}
                contentFit="contain"
              />
            </View>
          </View>

          <View style={s.actionButtons}>
            <TouchableOpacity
              style={[s.actionBtn, { backgroundColor: colors.primary }]}
              onPress={handleEmail}
              activeOpacity={0.8}
              testID="export-pdf-btn"
            >
              <FileDown size={18} color="#FFF" />
              <Text style={s.actionBtnText}>Save / Share as PDF</Text>
            </TouchableOpacity>
            <View style={s.actionRow}>
              <TouchableOpacity
                style={[s.actionBtnHalf, { backgroundColor: '#25D366' }]}
                onPress={handleWhatsApp}
                activeOpacity={0.8}
                testID="whatsapp-report-btn"
              >
                <MessageCircle size={18} color="#FFF" />
                <Text style={s.actionBtnText}>WhatsApp</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[s.actionBtnHalf, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}
                onPress={handlePrint}
                activeOpacity={0.8}
                testID="print-report-btn"
              >
                <Printer size={18} color={colors.text} />
                <Text style={[s.actionBtnText, { color: colors.text }]}>Print</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[s.actionBtnOutline, { borderColor: colors.primary }]}
              onPress={handleShare}
              activeOpacity={0.8}
              testID="share-report-btn"
            >
              <Share2 size={18} color={colors.primary} />
              <Text style={[s.actionBtnOutlineText, { color: colors.primary }]}>More Sharing Options</Text>
            </TouchableOpacity>
          </View>

          <View style={[s.footer, { borderTopColor: colors.border }]}>
            <Image
              source={{ uri: LOGO_URL }}
              style={s.footerLogo}
              contentFit="contain"
            />
            <Text style={[s.footerBrand, { color: GOLD }]}>TENCOINX</Text>
            <Text style={[s.footerCopy, { color: colors.textMuted }]}>© 2026 All rights reserved</Text>
            <Text style={[s.footerTagline, { color: colors.textMuted }]}>Secure • Transparent • Global</Text>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingBottom: 40 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  headerBtn: { padding: 8 },

  reportHeader: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 20,
    marginTop: 12,
    marginBottom: 12,
  },
  reportHeaderTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  reportBrandSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoImage: {
    width: 48,
    height: 48,
  },
  reportBrand: {},
  brandName: {
    fontSize: 28,
    fontWeight: '900' as const,
    letterSpacing: 2,
  },
  brandTagline: {
    fontSize: 12,
    marginTop: 2,
    letterSpacing: 1,
  },
  headerStamp: {
    width: 70,
    height: 70,
  },
  reportTitleBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 8,
  },
  reportTitle: {
    fontSize: 15,
    fontWeight: '800' as const,
    letterSpacing: 1.5,
  },
  reportSubtitle: {
    fontSize: 13,
    textAlign: 'center' as const,
  },
  periodBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 10,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  periodBadgeText: {
    fontSize: 13,
    fontWeight: '700' as const,
    letterSpacing: 0.5,
  },

  sectionCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
  },

  infoGrid: {},
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  infoLabel: { fontSize: 13 },
  infoValue: { fontSize: 13, fontWeight: '600' as const, flex: 1, textAlign: 'right' as const },

  portfolioCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 12,
  },
  portfolioGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  portfolioItem: {
    flex: 1,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    gap: 6,
  },
  portfolioLabel: { fontSize: 12 },
  portfolioValue: { fontSize: 20, fontWeight: '800' as const },

  netMovementBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  netMovementLabel: { flex: 1, fontSize: 14 },
  netMovementValue: { fontSize: 18, fontWeight: '800' as const },

  portfolioNote: { fontSize: 11, textAlign: 'center' as const, lineHeight: 16 },

  chartContainer: { paddingTop: 8 },
  chartLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginBottom: 16,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 12 },
  chartBars: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 120,
    paddingBottom: 4,
  },
  chartBarGroup: { alignItems: 'center', gap: 6 },
  chartBarPair: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  chartBar: {
    width: 24,
    borderRadius: 4,
    minHeight: 4,
  },
  chartBarLabel: { fontSize: 11, fontWeight: '600' as const },
  chartBaseline: { height: 1, marginTop: 4 },

  netFlowContainer: { gap: 8 },
  netFlowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  netFlowLabel: { fontSize: 12, fontWeight: '600' as const, width: 28 },
  netFlowBarContainer: {
    flex: 1,
    height: 20,
    borderRadius: 4,
    overflow: 'hidden',
  },
  netFlowBar: {
    height: 20,
    borderRadius: 4,
  },
  netFlowValue: { fontSize: 12, fontWeight: '700' as const, width: 70, textAlign: 'right' as const },

  assetGrid: { gap: 10 },
  assetItem: { gap: 6 },
  assetBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(128,128,128,0.1)',
    overflow: 'hidden',
  },
  assetBarFill: { height: 8, borderRadius: 4 },
  assetInfo: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  assetDot: { width: 10, height: 10, borderRadius: 5 },
  assetName: { fontSize: 13, fontWeight: '600' as const },
  assetPercent: { fontSize: 12 },

  weeksDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 8,
    paddingVertical: 12,
  },
  weeksDividerLine: { flex: 1, height: 1 },
  weeksDividerText: {
    fontSize: 13,
    fontWeight: '800' as const,
    letterSpacing: 1.5,
  },

  weekCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
  },
  weekHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 0.5,
  },
  weekHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  weekBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  weekBadgeText: { fontSize: 12, fontWeight: '800' as const, letterSpacing: 0.5 },
  weekRange: { fontSize: 12 },

  txTable: {},
  txTableHeader: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  txTableHeaderText: { fontSize: 10, fontWeight: '700' as const, textTransform: 'uppercase' as const },
  txTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
  },
  txTableCell: { fontSize: 12 },

  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusChipText: { fontSize: 9, fontWeight: '700' as const },

  weekSubtotals: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    marginHorizontal: 14,
    marginVertical: 10,
    borderRadius: 10,
  },
  subtotalRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  subtotalLabel: { fontSize: 11 },
  subtotalValue: { fontSize: 13, fontWeight: '700' as const },
  subtotalDivider: { width: 1, height: 20 },

  stampRow: {
    alignItems: 'center',
    paddingBottom: 10,
  },
  weekStamp: {
    width: 50,
    height: 50,
    opacity: 0.6,
  },

  summaryBlock: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  summaryBlockTitle: {
    fontSize: 13,
    fontWeight: '700' as const,
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  summaryLabel: { fontSize: 13 },
  summaryValue: { fontSize: 14, fontWeight: '700' as const },

  netBlock: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  netBlockLabel: { fontSize: 14, fontWeight: '600' as const },
  netBlockValue: { fontSize: 20, fontWeight: '800' as const },

  plGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  plItem: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    gap: 4,
  },
  plLabel: { fontSize: 12 },
  plValue: { fontSize: 18, fontWeight: '800' as const },
  plNote: { fontSize: 11, textAlign: 'center' as const, marginTop: 8 },

  taxGrid: { marginBottom: 12 },
  taxRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  taxLabel: { fontSize: 13 },
  taxValue: { fontSize: 14, fontWeight: '700' as const },

  taxNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  taxNoteText: { flex: 1, fontSize: 11, lineHeight: 16 },

  securityCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 16,
    marginBottom: 12,
  },
  hashBlock: {
    padding: 14,
    borderRadius: 12,
    marginBottom: 12,
  },
  hashRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  hashLabel: { flex: 1, fontSize: 12 },
  hashValue: { fontSize: 13, fontWeight: '700' as const, fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace' },
  hashDivider: { height: 1, marginVertical: 10 },

  qrSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  qrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  qrTitle: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  qrContainer: {
    padding: 12,
    borderRadius: 16,
    borderWidth: 2,
    marginBottom: 8,
  },
  qrImage: {
    width: 180,
    height: 180,
  },
  qrNote: {
    fontSize: 11,
    textAlign: 'center' as const,
    lineHeight: 16,
  },

  securityNote: {
    fontSize: 11,
    textAlign: 'center' as const,
    lineHeight: 18,
    marginBottom: 12,
  },
  authStampContainer: {
    alignItems: 'center',
  },
  authStamp: {
    width: 100,
    height: 100,
  },

  actionButtons: {
    gap: 10,
    marginTop: 8,
    marginBottom: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
  },
  actionBtnText: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: '#FFF',
  },
  actionRow: { flexDirection: 'row', gap: 10 },
  actionBtnHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  actionBtnOutline: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1.5,
  },
  actionBtnOutlineText: {
    fontSize: 16,
    fontWeight: '700' as const,
  },

  footer: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 10,
    borderTopWidth: 0.5,
  },
  footerLogo: {
    width: 60,
    height: 60,
    marginBottom: 8,
  },
  footerBrand: {
    fontSize: 18,
    fontWeight: '900' as const,
    letterSpacing: 2,
  },
  footerCopy: {
    fontSize: 11,
    marginTop: 4,
  },
  footerTagline: {
    fontSize: 11,
    marginTop: 2,
  },
});
