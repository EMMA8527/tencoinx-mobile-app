import React, { useCallback, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import {
  ArrowDownToLine,
  Check,
  CheckCircle,
  ChevronRight,
  Clock,
  Copy,
  Facebook,
  Gift,
  HelpCircle,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  Twitter,
  Users,
  Wallet,
  X,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useReferral, type ReferralTransaction } from '@/contexts/ReferralContext';

type ReferralHistoryTab = 'all' | 'withdrawals';

const REFERRAL_BANNER_URL = 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/gr5afpzmm942qfvuwnlph.png';

export default function InviteScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { stats: referralStats, formattedBalance, formattedReward, withdrawRewards } = useReferral();
  const router = useRouter();
  const [toastVisible, setToastVisible] = useState(false);
  const [showWithdrawConfirm, setShowWithdrawConfirm] = useState(false);
  const [historyTab, setHistoryTab] = useState<ReferralHistoryTab>('all');

  const referralCode = useMemo((): string => {
    const username = (user?.username ?? 'JAMES').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    return `TCX${username || 'JAMES'}`;
  }, [user?.username]);

  const referralLink = useMemo((): string => `https://tencoinx.com/auth/signup?ref=${referralCode}`, [referralCode]);

  const history = useMemo((): ReferralTransaction[] => {
    if (historyTab === 'withdrawals') return referralStats.history.filter((item) => item.type === 'withdrawal');
    return referralStats.history;
  }, [historyTab, referralStats.history]);

  const showToast = useCallback((): void => {
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 1800);
  }, []);

  const copyReferralCode = useCallback(async (): Promise<void> => {
    await Clipboard.setStringAsync(referralCode);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    showToast();
  }, [referralCode, showToast]);

  const copyReferralLink = useCallback(async (): Promise<void> => {
    await Clipboard.setStringAsync(referralLink);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Copied', 'Referral link copied successfully');
  }, [referralLink]);

  const shareReferral = useCallback(async (channel?: string): Promise<void> => {
    const prefix = channel ? `${channel}: ` : '';
    await Share.share({
      message: `${prefix}Join TENCOINX with my referral code ${referralCode}. Earn with crypto, cards, wallets and fiat payments. Sign up here: ${referralLink}`,
    });
  }, [referralCode, referralLink]);

  const confirmWithdrawal = useCallback((): void => {
    setShowWithdrawConfirm(false);
    const ok = withdrawRewards();
    if (!ok) {
      Alert.alert('No Balance', 'You have no referral rewards to withdraw.');
      return;
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Withdrawal Confirmed', 'Your referral rewards have been transferred to your TCX Wallet.');
  }, [withdrawRewards]);

  const getHistoryColor = useCallback((item: ReferralTransaction): string => {
    if (item.type === 'withdrawal') return colors.info;
    if (item.status === 'pending') return '#7C3AED';
    return colors.success;
  }, [colors.info, colors.success]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, title: 'Refer & Earn' }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.heroCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroTextWrap}>
              <View style={[styles.eyebrowPill, { backgroundColor: colors.primary + '16' }]}>
                <Sparkles size={13} color={colors.primary} />
                <Text style={[styles.eyebrowText, { color: colors.primary }]}>TENCOINX Rewards</Text>
              </View>
              <Text style={[styles.heroTitle, { color: colors.text }]}>Refer a Friend & Earn ${formattedReward}</Text>
              <Text style={[styles.heroDescription, { color: colors.textSecondary }]}>Share your referral link or code and earn ${formattedReward} when your friend signs up, completes verification, and performs crypto transactions worth $500 or more on TENCOINX.</Text>
            </View>
            <Image source={{ uri: REFERRAL_BANNER_URL }} style={styles.heroImage} resizeMode="contain" />
          </View>
          <TouchableOpacity style={[styles.guideButton, { backgroundColor: colors.primary }]} activeOpacity={0.8} onPress={() => Alert.alert('Referral Guide', `Invite friends, help them verify, and earn $${formattedReward} after they complete $500+ in crypto transactions.`)}>
            <HelpCircle size={17} color="#FFF" />
            <Text style={styles.guideButtonText}>Referral Guide</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Your Referral Code</Text>
          <View style={styles.codeRow}>
            <Text style={[styles.codeText, { color: colors.text }]}>{referralCode}</Text>
            <TouchableOpacity style={[styles.iconButton, { backgroundColor: colors.primary + '16' }]} onPress={copyReferralCode} activeOpacity={0.75}>
              <Copy size={18} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Referral Link</Text>
          <View style={[styles.linkBox, { backgroundColor: colors.surfaceLight }]}>
            <Text style={[styles.linkText, { color: colors.text }]} numberOfLines={1}>{referralLink}</Text>
          </View>
          <View style={styles.actionRow}>
            <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.border }]} onPress={copyReferralLink} activeOpacity={0.75}>
              <Copy size={16} color={colors.text} />
              <Text style={[styles.secondaryButtonText, { color: colors.text }]}>Copy Link</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.secondaryButton, { borderColor: colors.primary, backgroundColor: colors.primary + '10' }]} onPress={() => shareReferral()} activeOpacity={0.75}>
              <Share2 size={16} color={colors.primary} />
              <Text style={[styles.secondaryButtonText, { color: colors.primary }]}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.socialRow}>
          {[
            { label: 'WhatsApp', icon: MessageCircle, color: '#25D366' },
            { label: 'Telegram', icon: Send, color: '#229ED9' },
            { label: 'Facebook', icon: Facebook, color: '#1877F2' },
            { label: 'X', icon: Twitter, color: colors.text },
            { label: 'More', icon: Share2, color: colors.primary },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <TouchableOpacity key={item.label} style={[styles.socialButton, { backgroundColor: colors.surface, borderColor: colors.border }]} onPress={() => shareReferral(item.label)} activeOpacity={0.75}>
                <Icon size={18} color={item.color} />
                <Text style={[styles.socialText, { color: colors.textSecondary }]}>{item.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.balanceCard, { backgroundColor: colors.primary }]}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={styles.balanceLabel}>Referral Balance</Text>
              <Text style={styles.balanceAmount}>{formattedBalance}</Text>
            </View>
            <View style={styles.balanceIconWrap}>
              <Wallet size={24} color="#FFF" />
            </View>
          </View>
          <View style={styles.balanceGrid}>
            <BalanceMetric label="Total Earned" value={`$${referralStats.totalEarned.toFixed(2)}`} />
            <BalanceMetric label="Available Rewards" value={`$${referralStats.balance.toFixed(2)}`} />
            <BalanceMetric label="Pending Rewards" value={`$${referralStats.pendingRewards.toFixed(2)}`} />
          </View>
          <TouchableOpacity style={styles.withdrawButton} onPress={() => setShowWithdrawConfirm(true)} activeOpacity={0.82}>
            <ArrowDownToLine size={18} color={colors.primary} />
            <Text style={[styles.withdrawButtonText, { color: colors.primary }]}>Withdraw to TCX Wallet</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.statsGrid}>
          <StatCard title="Total Invited" value={`${referralStats.totalInvited}`} icon={Users} color={colors.info} bg={colors.surface} border={colors.border} text={colors.text} muted={colors.textSecondary} />
          <StatCard title="Completed" value={`${referralStats.completedReferrals}`} icon={CheckCircle} color={colors.success} bg={colors.surface} border={colors.border} text={colors.text} muted={colors.textSecondary} />
          <StatCard title="Rewards Earned" value={`$${referralStats.totalEarned.toFixed(0)}`} icon={Gift} color={colors.success} bg={colors.surface} border={colors.border} text={colors.text} muted={colors.textSecondary} />
          <StatCard title="Pending Rewards" value={`$${referralStats.pendingRewards.toFixed(0)}`} icon={Clock} color="#7C3AED" bg={colors.surface} border={colors.border} text={colors.text} muted={colors.textSecondary} />
        </View>

        <View style={[styles.historyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Referral Reward History</Text>
            <TouchableOpacity onPress={() => router.push({ pathname: '/transaction/transactions', params: { category: 'referral' } } as any)}>
              <Text style={[styles.viewAllText, { color: colors.primary }]}>View All Transactions</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.segmentedControl, { backgroundColor: colors.surfaceLight }]}>
            {([
              ['all', 'Reward & Withdrawal History'],
              ['withdrawals', 'Withdrawals'],
            ] as const).map(([key, label]) => (
              <TouchableOpacity key={key} style={[styles.segmentButton, historyTab === key && { backgroundColor: colors.primary }]} onPress={() => setHistoryTab(key)} activeOpacity={0.75}>
                <Text style={[styles.segmentText, { color: historyTab === key ? '#FFF' : colors.textSecondary }]}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {history.map((item, index) => {
            const color = getHistoryColor(item);
            return (
              <View key={item.id} style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View style={[styles.timelineDot, { backgroundColor: color }]} />
                  {index < history.length - 1 && <View style={[styles.timelineLine, { backgroundColor: colors.border }]} />}
                </View>
                <View style={[styles.historyItem, { backgroundColor: colors.background, borderColor: colors.border }]}>
                  <View style={styles.historyItemTop}>
                    <Text style={[styles.historyTitle, { color: colors.text }]}>{item.title}</Text>
                    <Text style={[styles.historyAmount, { color }]}>{item.amount}</Text>
                  </View>
                  <Text style={[styles.historyDesc, { color: colors.textSecondary }]}>{item.description}</Text>
                  <View style={styles.historyMetaRow}>
                    <View style={[styles.statusPill, { backgroundColor: color + '16' }]}>
                      {item.status === 'completed' ? <Check size={11} color={color} /> : <Clock size={11} color={color} />}
                      <Text style={[styles.statusText, { color }]}>{item.status === 'completed' ? 'Completed' : 'Pending'}</Text>
                    </View>
                    <Text style={[styles.historyDate, { color: colors.textMuted }]}>{item.date} · {item.time}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        <View style={[styles.footerBanner, { backgroundColor: colors.success + '12', borderColor: colors.success + '30' }]}>
          <Gift size={22} color={colors.success} />
          <Text style={[styles.footerBannerText, { color: colors.text }]}>There is no limit to how many friends you can refer. Keep sharing and keep earning with TENCOINX.</Text>
        </View>
      </ScrollView>

      {toastVisible && (
        <View style={[styles.toast, { backgroundColor: colors.success }]}>
          <CheckCircle size={18} color="#FFF" />
          <Text style={styles.toastText}>Referral code copied successfully</Text>
        </View>
      )}

      <Modal visible={showWithdrawConfirm} transparent animationType="fade">
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View style={[styles.confirmModal, { backgroundColor: colors.background }]}>
            <TouchableOpacity style={styles.modalClose} onPress={() => setShowWithdrawConfirm(false)}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
            <View style={[styles.confirmIcon, { backgroundColor: colors.primary + '16' }]}>
              <Wallet size={32} color={colors.primary} />
            </View>
            <Text style={[styles.confirmTitle, { color: colors.text }]}>Withdraw Referral Rewards?</Text>
            <Text style={[styles.confirmDescription, { color: colors.textSecondary }]}>{formattedBalance} will be transferred directly to your TCX Wallet and recorded in your referral history.</Text>
            <TouchableOpacity style={[styles.confirmButton, { backgroundColor: colors.primary }]} onPress={confirmWithdrawal} activeOpacity={0.8}>
              <Text style={styles.confirmButtonText}>Confirm Withdrawal</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function BalanceMetric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.balanceMetric}>
      <Text style={styles.balanceMetricValue}>{value}</Text>
      <Text style={styles.balanceMetricLabel}>{label}</Text>
    </View>
  );
}

function StatCard({ title, value, icon: Icon, color, bg, border, text, muted }: { title: string; value: string; icon: typeof Gift; color: string; bg: string; border: string; text: string; muted: string }) {
  return (
    <View style={[styles.statCard, { backgroundColor: bg, borderColor: border }]}>
      <View style={[styles.statIcon, { backgroundColor: color + '14' }]}>
        <Icon size={18} color={color} />
      </View>
      <Text style={[styles.statValue, { color: text }]}>{value}</Text>
      <Text style={[styles.statTitle, { color: muted }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 16, paddingBottom: 42 },
  heroCard: { borderRadius: 28, borderWidth: 1, padding: 18, marginBottom: 14, overflow: 'hidden' },
  heroTopRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  heroTextWrap: { flex: 1 },
  eyebrowPill: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 12 },
  eyebrowText: { fontSize: 11, fontWeight: '800' as const, letterSpacing: 0.3 },
  heroTitle: { fontSize: 30, lineHeight: 34, fontWeight: '900' as const, letterSpacing: -0.8 },
  heroDescription: { fontSize: 13.5, lineHeight: 20, marginTop: 10 },
  heroImage: { width: 104, height: 132, borderRadius: 22 },
  guideButton: { marginTop: 18, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  guideButtonText: { color: '#FFF', fontWeight: '800' as const, fontSize: 15 },
  card: { borderWidth: 1, borderRadius: 22, padding: 16, marginBottom: 12 },
  sectionLabel: { fontSize: 12, fontWeight: '700' as const, textTransform: 'uppercase' as const, letterSpacing: 0.5, marginBottom: 10 },
  codeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  codeText: { fontSize: 28, fontWeight: '900' as const, letterSpacing: 1.6 },
  iconButton: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  linkBox: { height: 46, borderRadius: 14, justifyContent: 'center', paddingHorizontal: 12, marginBottom: 12 },
  linkText: { fontSize: 13.5, fontWeight: '600' as const },
  actionRow: { flexDirection: 'row', gap: 10 },
  secondaryButton: { flex: 1, height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  secondaryButtonText: { fontSize: 14, fontWeight: '800' as const },
  socialRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  socialButton: { flex: 1, minHeight: 64, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center', gap: 5 },
  socialText: { fontSize: 10, fontWeight: '700' as const },
  balanceCard: { borderRadius: 28, padding: 18, marginBottom: 14 },
  balanceHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 },
  balanceLabel: { color: 'rgba(255,255,255,0.78)', fontSize: 14, fontWeight: '700' as const },
  balanceAmount: { color: '#FFF', fontSize: 38, fontWeight: '900' as const, marginTop: 3 },
  balanceIconWrap: { width: 52, height: 52, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  balanceGrid: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  balanceMetric: { flex: 1, borderRadius: 16, padding: 10, backgroundColor: 'rgba(255,255,255,0.13)' },
  balanceMetricValue: { color: '#FFF', fontSize: 15, fontWeight: '900' as const },
  balanceMetricLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 10, fontWeight: '700' as const, marginTop: 4 },
  withdrawButton: { height: 50, borderRadius: 16, backgroundColor: '#FFF', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  withdrawButtonText: { fontSize: 15, fontWeight: '900' as const },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 14 },
  statCard: { width: '48.5%', borderRadius: 20, borderWidth: 1, padding: 15 },
  statIcon: { width: 38, height: 38, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  statValue: { fontSize: 24, fontWeight: '900' as const },
  statTitle: { fontSize: 12.5, fontWeight: '700' as const, marginTop: 3 },
  historyCard: { borderRadius: 24, borderWidth: 1, padding: 14, marginBottom: 14 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 12 },
  sectionTitle: { fontSize: 18, fontWeight: '900' as const, flex: 1 },
  viewAllText: { fontSize: 12.5, fontWeight: '800' as const },
  segmentedControl: { flexDirection: 'row', borderRadius: 16, padding: 4, marginBottom: 12 },
  segmentButton: { flex: 1, minHeight: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  segmentText: { fontSize: 11.5, fontWeight: '800' as const, textAlign: 'center' as const },
  timelineRow: { flexDirection: 'row' },
  timelineRail: { width: 26, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 20 },
  timelineLine: { flex: 1, width: 2, marginTop: 4 },
  historyItem: { flex: 1, borderWidth: 1, borderRadius: 18, padding: 13, marginBottom: 10 },
  historyItemTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  historyTitle: { fontSize: 14.5, fontWeight: '900' as const, flex: 1 },
  historyAmount: { fontSize: 14.5, fontWeight: '900' as const },
  historyDesc: { fontSize: 12.5, lineHeight: 18, marginTop: 5 },
  historyMetaRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 10 },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 5 },
  statusText: { fontSize: 10.5, fontWeight: '900' as const },
  historyDate: { fontSize: 11.5, fontWeight: '700' as const },
  footerBanner: { borderWidth: 1, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  footerBannerText: { flex: 1, fontSize: 13.5, lineHeight: 20, fontWeight: '700' as const },
  toast: { position: 'absolute', left: 16, right: 16, bottom: 30, borderRadius: 16, paddingVertical: 14, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  toastText: { color: '#FFF', fontSize: 14, fontWeight: '800' as const },
  modalOverlay: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  confirmModal: { width: '100%', borderRadius: 28, padding: 22, alignItems: 'center' },
  modalClose: { alignSelf: 'flex-end', padding: 4 },
  confirmIcon: { width: 72, height: 72, borderRadius: 24, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  confirmTitle: { fontSize: 21, fontWeight: '900' as const, textAlign: 'center' as const },
  confirmDescription: { fontSize: 14, lineHeight: 21, textAlign: 'center' as const, marginTop: 8, marginBottom: 20 },
  confirmButton: { width: '100%', height: 52, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  confirmButtonText: { color: '#FFF', fontSize: 15, fontWeight: '900' as const },
});
