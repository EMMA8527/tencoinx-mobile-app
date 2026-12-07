import React, { useState, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Animated,
  Platform,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import {
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Clock,
  CheckCircle2,
  ChevronDown,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';

const GOLD = '#C5A028';
const GOLD_LIGHT = '#D4AF37';
const GOLD_BG = 'rgba(197, 160, 40, 0.08)';
const GOLD_BORDER = 'rgba(197, 160, 40, 0.25)';

type PeriodType = 'custom' | 'week' | 'month' | 'sixmonth' | 'year';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const YEARS = [2024, 2025, 2026];

interface WeekOption {
  label: string;
  range: string;
  weekNum: number;
}

function getWeeksInMonth(month: number, year: number): WeekOption[] {
  const weeks: WeekOption[] = [];
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  let weekStart = new Date(firstDay);
  let weekNum = 1;

  while (weekStart <= lastDay) {
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    if (weekEnd > lastDay) {
      weekEnd.setTime(lastDay.getTime());
    }

    const startStr = `${weekStart.getDate()} ${MONTHS[month].substring(0, 3)}`;
    const endStr = `${weekEnd.getDate()} ${MONTHS[month].substring(0, 3)} ${year}`;

    weeks.push({
      label: `Week ${weekNum}`,
      range: `${startStr} – ${endStr}`,
      weekNum,
    });

    weekStart = new Date(weekEnd);
    weekStart.setDate(weekStart.getDate() + 1);
    weekNum++;
  }

  return weeks;
}

export default function ReportExportScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [periodType, setPeriodType] = useState<PeriodType>('month');
  const [selectedYear, setSelectedYear] = useState<number>(2026);
  const [selectedMonth, setSelectedMonth] = useState<number>(2);
  const [selectedWeek, setSelectedWeek] = useState<number | null>(null);
  const [showYearPicker, setShowYearPicker] = useState(false);
  const [selectedMonths, setSelectedMonths] = useState<number[]>([2]);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, [fadeAnim]);

  const weeks = useMemo(() => {
    return getWeeksInMonth(selectedMonth, selectedYear);
  }, [selectedMonth, selectedYear]);

  const periodOptions: { key: PeriodType; label: string; icon: typeof Calendar; desc: string }[] = [
    { key: 'week', label: 'Weekly', icon: Calendar, desc: 'Single week report' },
    { key: 'month', label: 'Monthly', icon: CalendarDays, desc: '1-3 months report' },
    { key: 'sixmonth', label: '6 Months', icon: CalendarDays, desc: 'Last 6 months' },
    { key: 'year', label: 'Yearly', icon: CalendarRange, desc: 'Full year report' },
  ];

  const handleMonthToggle = useCallback((monthIdx: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedMonths(prev => {
      if (prev.includes(monthIdx)) {
        if (prev.length === 1) return prev;
        return prev.filter(m => m !== monthIdx);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), monthIdx].sort((a, b) => a - b);
      }
      return [...prev, monthIdx].sort((a, b) => a - b);
    });
    setSelectedMonth(monthIdx);
  }, []);

  const handleWeekSelect = useCallback((weekNum: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedWeek(weekNum === selectedWeek ? null : weekNum);
  }, [selectedWeek]);

  const getPeriodLabel = useCallback((): string => {
    switch (periodType) {
      case 'week':
        if (selectedWeek) {
          const week = weeks.find(w => w.weekNum === selectedWeek);
          return week ? `${week.label} of ${MONTHS[selectedMonth]} ${selectedYear}` : '';
        }
        return `${MONTHS[selectedMonth]} ${selectedYear} — Select a week`;
      case 'month':
        if (selectedMonths.length === 1) {
          return `${MONTHS[selectedMonths[0]]} ${selectedYear}`;
        }
        return `${MONTHS[selectedMonths[0]]} – ${MONTHS[selectedMonths[selectedMonths.length - 1]]} ${selectedYear}`;
      case 'sixmonth':
        return `Last 6 Months · ${selectedYear}`;
      case 'year':
        return `Full Year ${selectedYear}`;
      default:
        return '';
    }
  }, [periodType, selectedWeek, selectedMonth, selectedMonths, selectedYear, weeks]);

  const canProceed = useMemo(() => {
    switch (periodType) {
      case 'week':
        return selectedWeek !== null;
      case 'month':
        return selectedMonths.length > 0;
      case 'sixmonth':
      case 'year':
        return true;
      default:
        return false;
    }
  }, [periodType, selectedWeek, selectedMonths]);

  const handleGenerate = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    const monthsParam = periodType === 'sixmonth'
      ? Array.from({ length: 6 }, (_, i) => (selectedMonth - i + 12) % 12).reverse().join(',')
      : selectedMonths.join(',');
    router.push({
      pathname: '/transaction/transaction-report',
      params: {
        periodType: periodType === 'sixmonth' ? 'month' : periodType,
        year: selectedYear.toString(),
        month: selectedMonth.toString(),
        months: monthsParam,
        week: selectedWeek?.toString() ?? '',
      },
    } as any);
  }, [router, periodType, selectedYear, selectedMonth, selectedMonths, selectedWeek]);

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const handleDisabledPress = useCallback(() => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          title: 'Export Report',
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Animated.View style={{ opacity: fadeAnim }}>
          <View style={[styles.headerCard, { backgroundColor: colors.surface, borderColor: GOLD_BORDER }]}>
            <View style={[styles.headerIconWrap, { backgroundColor: GOLD_BG }]}>
              <FileDown size={28} color={GOLD} />
            </View>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Generate Transaction Report</Text>
            <Text style={[styles.headerDesc, { color: colors.textSecondary }]}>
              Select the time period for your PDF transaction statement
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>REPORT PERIOD</Text>
          <View style={styles.periodRow}>
            {periodOptions.map(opt => {
              const Icon = opt.icon;
              const isActive = periodType === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[
                    styles.periodCard,
                    {
                      backgroundColor: isActive ? GOLD + '15' : colors.surface,
                      borderColor: isActive ? GOLD : colors.border,
                    },
                  ]}
                  onPress={() => {
                    setPeriodType(opt.key);
                    setSelectedWeek(null);
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                  activeOpacity={0.7}
                >
                  <View style={[styles.periodIconWrap, { backgroundColor: isActive ? GOLD + '20' : colors.surfaceLight }]}>
                    <Icon size={20} color={isActive ? GOLD : colors.textSecondary} />
                  </View>
                  <Text style={[styles.periodLabel, { color: isActive ? GOLD : colors.text }]}>{opt.label}</Text>
                  <Text style={[styles.periodDesc, { color: colors.textMuted }]}>{opt.desc}</Text>
                  {isActive && (
                    <View style={[styles.periodCheck, { backgroundColor: GOLD }]}>
                      <CheckCircle2 size={12} color="#FFF" />
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>SELECT YEAR</Text>
          <TouchableOpacity
            style={[styles.yearSelector, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => {
              setShowYearPicker(!showYearPicker);
              void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }}
            activeOpacity={0.7}
          >
            <CalendarRange size={18} color={GOLD} />
            <Text style={[styles.yearText, { color: colors.text }]}>{selectedYear}</Text>
            <ChevronDown
              size={18}
              color={colors.textMuted}
              style={{ transform: [{ rotate: showYearPicker ? '180deg' : '0deg' }] }}
            />
          </TouchableOpacity>

          {showYearPicker && (
            <View style={[styles.yearGrid, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              {YEARS.map(year => (
                <TouchableOpacity
                  key={year}
                  style={[
                    styles.yearChip,
                    {
                      backgroundColor: selectedYear === year ? GOLD : colors.surfaceLight,
                      borderColor: selectedYear === year ? GOLD : colors.border,
                    },
                  ]}
                  onPress={() => {
                    setSelectedYear(year);
                    setShowYearPicker(false);
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <Text style={[styles.yearChipText, { color: selectedYear === year ? '#FFF' : colors.text }]}>
                    {year}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {(periodType === 'month' || periodType === 'week') && (
            <>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
                {periodType === 'month' ? 'SELECT MONTHS (UP TO 3)' : 'SELECT MONTH'}
              </Text>
              <View style={[styles.monthGrid, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {MONTHS.map((month, idx) => {
                  const isSelected = periodType === 'month'
                    ? selectedMonths.includes(idx)
                    : selectedMonth === idx;
                  return (
                    <TouchableOpacity
                      key={month}
                      style={[
                        styles.monthChip,
                        {
                          backgroundColor: isSelected ? GOLD : colors.surfaceLight,
                          borderColor: isSelected ? GOLD : colors.border,
                        },
                      ]}
                      onPress={() => {
                        if (periodType === 'month') {
                          handleMonthToggle(idx);
                        } else {
                          setSelectedMonth(idx);
                          setSelectedWeek(null);
                          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                        }
                      }}
                    >
                      <Text style={[styles.monthChipText, { color: isSelected ? '#FFF' : colors.text }]}>
                        {month.substring(0, 3)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          {periodType === 'week' && (
            <>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>SELECT WEEK</Text>
              <View style={[styles.weekList, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                {weeks.map(week => {
                  const isSelected = selectedWeek === week.weekNum;
                  return (
                    <TouchableOpacity
                      key={week.weekNum}
                      style={[
                        styles.weekItem,
                        {
                          backgroundColor: isSelected ? GOLD + '12' : 'transparent',
                          borderBottomColor: colors.border,
                        },
                      ]}
                      onPress={() => handleWeekSelect(week.weekNum)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.weekRadio, { borderColor: isSelected ? GOLD : colors.textMuted }]}>
                        {isSelected && <View style={[styles.weekRadioInner, { backgroundColor: GOLD }]} />}
                      </View>
                      <View style={styles.weekInfo}>
                        <Text style={[styles.weekLabel, { color: isSelected ? GOLD : colors.text }]}>{week.label}</Text>
                        <Text style={[styles.weekRange, { color: colors.textSecondary }]}>{week.range}</Text>
                      </View>
                      {isSelected && <CheckCircle2 size={18} color={GOLD} />}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderColor: GOLD_BORDER }]}>
            <View style={styles.summaryRow}>
              <Clock size={16} color={GOLD} />
              <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Selected Period</Text>
            </View>
            <Text style={[styles.summaryValue, { color: colors.text }]}>{getPeriodLabel()}</Text>
          </View>

          <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
            <TouchableOpacity
              style={[
                styles.generateBtn,
                {
                  backgroundColor: canProceed ? GOLD : colors.surfaceLight,
                  opacity: canProceed ? 1 : 0.6,
                },
              ]}
              onPress={canProceed ? handleGenerate : handleDisabledPress}
              activeOpacity={0.8}
              testID="generate-report-btn"
            >
              <FileDown size={20} color={canProceed ? '#FFF' : colors.textMuted} />
              <Text style={[styles.generateBtnText, { color: canProceed ? '#FFF' : colors.textMuted }]}>
                Generate PDF Report
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
            Your report will include transaction details, analytics, QR verification code, and official TENCOINX stamp.
          </Text>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { paddingHorizontal: 16, paddingBottom: 40 },

  headerCard: {
    borderRadius: 20,
    borderWidth: 1.5,
    padding: 24,
    marginTop: 12,
    marginBottom: 20,
    alignItems: 'center',
  },
  headerIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800' as const,
    marginBottom: 6,
    textAlign: 'center' as const,
  },
  headerDesc: {
    fontSize: 14,
    textAlign: 'center' as const,
    lineHeight: 20,
  },

  sectionLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    letterSpacing: 1,
    marginBottom: 10,
    marginLeft: 4,
  },

  periodRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 20,
  },
  periodCard: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 14,
    alignItems: 'center',
    gap: 8,
  },
  periodIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  periodLabel: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  periodDesc: {
    fontSize: 10,
    textAlign: 'center' as const,
  },
  periodCheck: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  yearSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  yearText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700' as const,
  },
  yearGrid: {
    flexDirection: 'row',
    gap: 10,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 20,
  },
  yearChip: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  yearChipText: {
    fontSize: 15,
    fontWeight: '700' as const,
  },

  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 20,
  },
  monthChip: {
    width: '30%' as any,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    flexGrow: 1,
    minWidth: 90,
  },
  monthChipText: {
    fontSize: 14,
    fontWeight: '600' as const,
  },

  weekList: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 20,
  },
  weekItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    gap: 14,
    borderBottomWidth: 0.5,
  },
  weekRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  weekRadioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  weekInfo: { flex: 1 },
  weekLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
  },
  weekRange: {
    fontSize: 12,
    marginTop: 2,
  },

  summaryCard: {
    borderRadius: 16,
    borderWidth: 1.5,
    padding: 18,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
  },
  summaryValue: {
    fontSize: 17,
    fontWeight: '800' as const,
  },

  generateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
    marginBottom: 12,
  },
  generateBtnText: {
    fontSize: 17,
    fontWeight: '800' as const,
  },

  disclaimer: {
    fontSize: 12,
    textAlign: 'center' as const,
    lineHeight: 18,
    paddingHorizontal: 20,
  },
});
