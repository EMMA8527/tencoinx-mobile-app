import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Animated,
  Switch,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import {
  ShieldOff,
  ShieldCheck,
  Lock,
  AlertTriangle,
  Phone,
  CreditCard,
  Wallet,
  ArrowRightLeft,
  Send,
  Clock,
  CheckCircle,
  XCircle,
  Info,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

type FreezeScope = 'all' | 'withdrawals' | 'cards' | 'trading' | 'transfers';

interface FreezeOption {
  id: FreezeScope;
  icon: typeof Lock;
  label: string;
  description: string;
}

const FREEZE_OPTIONS: FreezeOption[] = [
  { id: 'all', icon: ShieldOff, label: 'Freeze Everything', description: 'Block all account activity including logins, trading, and transfers' },
  { id: 'withdrawals', icon: Wallet, label: 'Block Withdrawals', description: 'Prevent all fiat and crypto withdrawals from your account' },
  { id: 'cards', icon: CreditCard, label: 'Freeze Cards', description: 'Disable all virtual card transactions immediately' },
  { id: 'trading', icon: ArrowRightLeft, label: 'Pause Trading', description: 'Block all buy, sell, and conversion operations' },
  { id: 'transfers', icon: Send, label: 'Block Transfers', description: 'Prevent sending crypto or fiat to other users' },
];

export default function EmergencyFreezeScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const router = useRouter();

  const [isFrozen, setIsFrozen] = useState(false);
  const [selectedScopes, setSelectedScopes] = useState<FreezeScope[]>([]);
  const [showConfirm, setShowConfirm] = useState(false);
  const [pin, setPin] = useState('');
  const [freezeReason, setFreezeReason] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [notifyContacts, setNotifyContacts] = useState(true);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isFrozen) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 1000, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        ])
      ).start();
    } else {
      pulseAnim.setValue(1);
    }
  }, [isFrozen, pulseAnim]);

  const toggleScope = useCallback((scope: FreezeScope) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedScopes(prev => {
      if (scope === 'all') {
        return prev.includes('all') ? [] : ['all'];
      }
      const without = prev.filter(s => s !== 'all' && s !== scope);
      if (prev.includes(scope)) {
        return without;
      }
      return [...without, scope];
    });
  }, []);

  const handleFreeze = useCallback(() => {
    if (selectedScopes.length === 0) {
      Alert.alert('Select Options', 'Please select at least one freeze option.');
      return;
    }
    setShowConfirm(true);
  }, [selectedScopes]);

  const handleUnfreeze = useCallback(() => {
    Alert.alert(
      'Unfreeze Account',
      'Are you sure you want to restore all account operations? You will need to verify your identity.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unfreeze',
          onPress: () => {
            setIsProcessing(true);
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            setTimeout(() => {
              setIsProcessing(false);
              setIsFrozen(false);
              setSelectedScopes([]);
              setFreezeReason('');
              setPin('');
              Alert.alert('Account Restored', 'All account operations have been restored successfully. A 24-hour withdrawal cooldown is now active for your protection.');
            }, 1500);
          },
        },
      ]
    );
  }, []);

  const confirmFreeze = useCallback(() => {
    if (pin.length !== 4) {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
      Alert.alert('Invalid PIN', 'Please enter your 4-digit transaction PIN.');
      return;
    }

    setIsProcessing(true);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);

    setTimeout(() => {
      setIsProcessing(false);
      setShowConfirm(false);
      setIsFrozen(true);
      setPin('');
      Alert.alert(
        'Account Frozen',
        'Your account has been frozen. Selected operations are now blocked. Contact support or unfreeze from this screen when you are ready.'
      );
    }, 2000);
  }, [pin, shakeAnim]);

  const frozenScopeLabels = selectedScopes.includes('all')
    ? 'All Operations'
    : selectedScopes.map(s => FREEZE_OPTIONS.find(o => o.id === s)?.label ?? s).join(', ');

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text, title: 'Emergency Freeze' }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.heroSection, { backgroundColor: isFrozen ? colors.danger + '12' : colors.warning + '12' }]}>
          <Animated.View style={[styles.heroIconWrap, { backgroundColor: isFrozen ? colors.danger + '20' : colors.warning + '20', transform: [{ scale: pulseAnim }] }]}>
            {isFrozen ? <ShieldOff size={40} color={colors.danger} /> : <ShieldCheck size={40} color={colors.warning} />}
          </Animated.View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>
            {isFrozen ? 'Account is Frozen' : 'Emergency Freeze'}
          </Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            {isFrozen
              ? `Frozen operations: ${frozenScopeLabels}`
              : 'Instantly freeze your account if you suspect unauthorized access or loss of device.'}
          </Text>
        </View>

        {isFrozen && (
          <View style={[styles.frozenBanner, { backgroundColor: colors.danger + '15', borderColor: colors.danger + '30' }]}>
            <AlertTriangle size={18} color={colors.danger} />
            <View style={{ flex: 1 }}>
              <Text style={[styles.frozenBannerTitle, { color: colors.danger }]}>Account operations are blocked</Text>
              <Text style={[styles.frozenBannerSub, { color: colors.textSecondary }]}>
                {freezeReason ? `Reason: ${freezeReason}` : 'Your selected operations have been suspended for your protection.'}
              </Text>
            </View>
          </View>
        )}

        {!isFrozen && (
          <>
            <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>SELECT WHAT TO FREEZE</Text>
            {FREEZE_OPTIONS.map(option => {
              const IconComp = option.icon;
              const isSelected = selectedScopes.includes(option.id) || (option.id !== 'all' && selectedScopes.includes('all'));
              return (
                <TouchableOpacity
                  key={option.id}
                  style={[
                    styles.optionCard,
                    { backgroundColor: colors.surface, borderColor: isSelected ? colors.danger : colors.border },
                    isSelected && { borderWidth: 1.5 },
                  ]}
                  onPress={() => toggleScope(option.id)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.optionIcon, { backgroundColor: isSelected ? colors.danger + '20' : colors.surfaceLight }]}>
                    <IconComp size={22} color={isSelected ? colors.danger : colors.textSecondary} />
                  </View>
                  <View style={styles.optionInfo}>
                    <Text style={[styles.optionLabel, { color: colors.text }]}>{option.label}</Text>
                    <Text style={[styles.optionDesc, { color: colors.textSecondary }]}>{option.description}</Text>
                  </View>
                  <View style={[styles.optionCheck, { backgroundColor: isSelected ? colors.danger : colors.surfaceLight }]}>
                    {isSelected ? <CheckCircle size={18} color="#FFF" /> : <View style={{ width: 18, height: 18 }} />}
                  </View>
                </TouchableOpacity>
              );
            })}

            <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 24 }]}>REASON (OPTIONAL)</Text>
            <TextInput
              style={[styles.reasonInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              placeholder="e.g. Lost my phone, suspicious login detected..."
              placeholderTextColor={colors.textMuted}
              value={freezeReason}
              onChangeText={setFreezeReason}
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={[styles.notifyRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.notifyInfo}>
                <Phone size={18} color={colors.info} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.notifyLabel, { color: colors.text }]}>Notify via SMS</Text>
                  <Text style={[styles.notifyDesc, { color: colors.textSecondary }]}>Send confirmation SMS to your registered number</Text>
                </View>
              </View>
              <Switch
                value={notifyContacts}
                onValueChange={setNotifyContacts}
                trackColor={{ false: colors.surfaceLight, true: colors.success }}
                thumbColor="#FFF"
              />
            </View>

            <TouchableOpacity
              style={[styles.freezeBtn, { backgroundColor: selectedScopes.length > 0 ? colors.danger : colors.textMuted }]}
              onPress={handleFreeze}
              disabled={selectedScopes.length === 0}
              activeOpacity={0.8}
            >
              <ShieldOff size={20} color="#FFF" />
              <Text style={styles.freezeBtnText}>FREEZE NOW</Text>
            </TouchableOpacity>
          </>
        )}

        {isFrozen && (
          <TouchableOpacity
            style={[styles.unfreezeBtn, { backgroundColor: colors.success }]}
            onPress={handleUnfreeze}
            activeOpacity={0.8}
          >
            <ShieldCheck size={20} color="#FFF" />
            <Text style={styles.freezeBtnText}>UNFREEZE ACCOUNT</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.infoHeader}>
            <Info size={18} color={colors.info} />
            <Text style={[styles.infoTitle, { color: colors.text }]}>How Emergency Freeze Works</Text>
          </View>
          <View style={styles.infoItems}>
            {[
              { icon: Lock, text: 'All selected operations are instantly blocked' },
              { icon: Clock, text: 'Freeze stays active until you manually unfreeze' },
              { icon: Phone, text: 'SMS notification sent to your registered number' },
              { icon: AlertTriangle, text: '24-hour withdrawal cooldown after unfreeze' },
            ].map((item, i) => {
              const ItemIcon = item.icon;
              return (
                <View key={i} style={styles.infoItem}>
                  <ItemIcon size={16} color={colors.textSecondary} />
                  <Text style={[styles.infoItemText, { color: colors.textSecondary }]}>{item.text}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.supportCard, { backgroundColor: colors.warning + '10', borderColor: colors.warning + '25' }]}>
          <AlertTriangle size={18} color={colors.warning} />
          <Text style={[styles.supportText, { color: colors.warning }]}>
            If you believe your account has been compromised, freeze your account immediately and contact our support team at support@tencoinx.com
          </Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {showConfirm && (
        <View style={[styles.confirmOverlay, { backgroundColor: colors.overlay }]}>
          <Animated.View style={[styles.confirmCard, { backgroundColor: colors.background, transform: [{ translateX: shakeAnim }] }]}>
            <View style={[styles.confirmIconWrap, { backgroundColor: colors.danger + '15' }]}>
              <ShieldOff size={32} color={colors.danger} />
            </View>
            <Text style={[styles.confirmTitle, { color: colors.text }]}>Confirm Emergency Freeze</Text>
            <Text style={[styles.confirmSub, { color: colors.textSecondary }]}>
              Enter your 4-digit transaction PIN to freeze: {frozenScopeLabels}
            </Text>
            <TextInput
              style={[styles.pinInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
              placeholder="• • • •"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              keyboardType="number-pad"
              maxLength={4}
              value={pin}
              onChangeText={setPin}
              textAlign="center"
            />
            <View style={styles.confirmButtons}>
              <TouchableOpacity
                style={[styles.confirmCancelBtn, { backgroundColor: colors.surfaceLight }]}
                onPress={() => { setShowConfirm(false); setPin(''); }}
              >
                <Text style={[styles.confirmCancelText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmFreezeBtn, { backgroundColor: colors.danger, opacity: isProcessing ? 0.6 : 1 }]}
                onPress={confirmFreeze}
                disabled={isProcessing}
              >
                <Text style={styles.confirmFreezeText}>{isProcessing ? 'Processing...' : 'Freeze Account'}</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  heroSection: { borderRadius: 20, padding: 28, alignItems: 'center', marginBottom: 24 },
  heroIconWrap: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  heroTitle: { fontSize: 22, fontWeight: '800' as const, marginBottom: 8 },
  heroSub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  frozenBanner: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 24 },
  frozenBannerTitle: { fontSize: 15, fontWeight: '700' as const },
  frozenBannerSub: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  sectionLabel: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 1.5, marginBottom: 12, marginLeft: 4 },
  optionCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  optionIcon: { width: 46, height: 46, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  optionInfo: { flex: 1 },
  optionLabel: { fontSize: 15, fontWeight: '600' as const },
  optionDesc: { fontSize: 12, marginTop: 3, lineHeight: 17 },
  optionCheck: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  reasonInput: { borderRadius: 14, borderWidth: 1, padding: 16, fontSize: 14, minHeight: 80, marginBottom: 16 },
  notifyRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 24 },
  notifyInfo: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 12 },
  notifyLabel: { fontSize: 14, fontWeight: '600' as const },
  notifyDesc: { fontSize: 11, marginTop: 2 },
  freezeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18, borderRadius: 16, marginBottom: 24 },
  unfreezeBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 18, borderRadius: 16, marginBottom: 24 },
  freezeBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' as const, letterSpacing: 1 },
  infoCard: { borderRadius: 16, borderWidth: 1, padding: 20, marginBottom: 16 },
  infoHeader: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 },
  infoTitle: { fontSize: 16, fontWeight: '700' as const },
  infoItems: { gap: 14 },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  infoItemText: { flex: 1, fontSize: 13, lineHeight: 18 },
  supportCard: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 16, borderRadius: 14, borderWidth: 1 },
  supportText: { flex: 1, fontSize: 13, lineHeight: 20, fontWeight: '500' as const },
  confirmOverlay: { position: 'absolute' as const, top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center', padding: 24 },
  confirmCard: { borderRadius: 24, padding: 28, width: '100%', maxWidth: 380, alignItems: 'center' },
  confirmIconWrap: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  confirmTitle: { fontSize: 20, fontWeight: '800' as const, marginBottom: 8, textAlign: 'center' },
  confirmSub: { fontSize: 14, textAlign: 'center', lineHeight: 20, marginBottom: 20 },
  pinInput: { width: '100%', height: 56, borderRadius: 14, borderWidth: 1, fontSize: 28, letterSpacing: 16, fontWeight: '700' as const },
  confirmButtons: { flexDirection: 'row', gap: 12, marginTop: 20, width: '100%' },
  confirmCancelBtn: { flex: 1, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  confirmCancelText: { fontSize: 15, fontWeight: '600' as const },
  confirmFreezeBtn: { flex: 1, paddingVertical: 16, borderRadius: 14, alignItems: 'center' },
  confirmFreezeText: { color: '#FFF', fontSize: 15, fontWeight: '700' as const },
});
