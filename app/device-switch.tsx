import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Stack, useRouter } from 'expo-router';
import {
  ShieldCheck,
  Smartphone,
  ChevronLeft,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Lock,
  Mail,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

type Step = 'session_active' | 'verify_method' | 'enter_otp' | 'confirm_pin' | 'success';
type OtpMethod = 'sms' | 'email';

export default function DeviceSwitchScreen() {
  const { colors } = useTheme();
  const { user, verifyPin, completeDeviceSwitch, registerDevice } = useAuth();
  const router = useRouter();

  const [step, setStep] = useState<Step>('session_active');
  const [otpMethod, setOtpMethod] = useState<OtpMethod>('sms');
  const [otp, setOtp] = useState<string>('');
  const [pin, setPin] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [resendTimer, setResendTimer] = useState<number>(0);
  const [maskedPhone, setMaskedPhone] = useState<string>('');
  const [maskedEmail, setMaskedEmail] = useState<string>('');

  const otpRefs = useRef<(TextInput | null)[]>([]);
  const pinRefs = useRef<(TextInput | null)[]>([]);

  const fadeAnim = useRef(new Animated.Value(1)).current;
  const slideAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (user?.phone) {
      const phone = user.phone;
      setMaskedPhone(phone.slice(0, 4) + '****' + phone.slice(-4));
    }
    if (user?.email) {
      const email = user.email;
      const [local, domain] = email.split('@');
      setMaskedEmail(local.slice(0, 2) + '***@' + domain);
    }
  }, [user]);

  useEffect(() => {
    const stepIndex: Record<Step, number> = { session_active: 0, verify_method: 1, enter_otp: 2, confirm_pin: 3, success: 4 };
    Animated.timing(progressAnim, {
      toValue: (stepIndex[step] + 1) / 5,
      duration: 400,
      useNativeDriver: false,
    }).start();
  }, [step, progressAnim]);

  useEffect(() => {
    if (resendTimer > 0) {
      const interval = setInterval(() => setResendTimer(t => t - 1), 1000);
      return () => clearInterval(interval);
    }
  }, [resendTimer]);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1200, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1200, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  const animateTransition = useCallback((next: Step) => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 0, duration: 150, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: -30, duration: 150, useNativeDriver: true }),
    ]).start(() => {
      setStep(next);
      slideAnim.setValue(30);
      Animated.parallel([
        Animated.timing(fadeAnim, { toValue: 1, duration: 250, useNativeDriver: true }),
        Animated.timing(slideAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
      ]).start();
    });
  }, [fadeAnim, slideAnim]);

  const handleContinueSecureLogin = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    animateTransition('verify_method');
  }, [animateTransition]);

  const handleSendOtp = useCallback(async (method: OtpMethod) => {
    setOtpMethod(method);
    setIsLoading(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise(resolve => setTimeout(resolve, 1500));
    setIsLoading(false);
    setResendTimer(60);
    console.log('[DeviceSwitch] OTP sent via', method);
    animateTransition('enter_otp');
  }, [animateTransition]);

  const handleResendOtp = useCallback(async () => {
    if (resendTimer > 0) return;
    setIsLoading(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsLoading(false);
    setResendTimer(60);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('OTP Resent', `A new verification code has been sent via ${otpMethod === 'sms' ? 'SMS' : 'Email'}.`);
  }, [resendTimer, otpMethod]);

  const handleVerifyOtp = useCallback(async () => {
    if (otp.length !== 6) {
      Alert.alert('Error', 'Please enter the complete 6-digit code.');
      return;
    }
    setIsLoading(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await new Promise(resolve => setTimeout(resolve, 1200));
    setIsLoading(false);
    console.log('[DeviceSwitch] OTP verified');
    animateTransition('confirm_pin');
  }, [otp, animateTransition]);

  const handleConfirmPin = useCallback(async () => {
    if (pin.length !== 4) {
      Alert.alert('Error', 'Please enter your 4-digit transaction PIN.');
      return;
    }
    setIsLoading(true);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    const valid = await verifyPin(pin);
    if (!valid) {
      setIsLoading(false);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      Alert.alert('Invalid PIN', 'The PIN you entered is incorrect. Please try again.');
      setPin('');
      return;
    }

    await completeDeviceSwitch();
    const deviceName = Platform.OS === 'ios' ? 'iPhone' : Platform.OS === 'android' ? 'Android Device' : 'Web Browser';
    await registerDevice(deviceName, 'Current Location');

    setIsLoading(false);
    animateTransition('success');

    Animated.spring(successScale, {
      toValue: 1,
      friction: 4,
      tension: 60,
      useNativeDriver: true,
      delay: 200,
    }).start();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    console.log('[DeviceSwitch] Device switch complete, 24hr withdrawal lock active');
  }, [pin, verifyPin, completeDeviceSwitch, registerDevice, animateTransition, successScale]);

  const handleOtpChange = useCallback((text: string, index: number) => {
    const newOtp = otp.split('');
    newOtp[index] = text;
    const joined = newOtp.join('').slice(0, 6);
    setOtp(joined);
    if (text && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }, [otp]);

  const handleOtpKeyPress = useCallback((key: string, index: number) => {
    if (key === 'Backspace' && !otp[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }, [otp]);

  const handlePinChange = useCallback((text: string, index: number) => {
    const arr = pin.split('');
    arr[index] = text;
    const joined = arr.join('').slice(0, 4);
    setPin(joined);
    if (text && index < 3) {
      pinRefs.current[index + 1]?.focus();
    }
  }, [pin]);

  const handlePinKeyPress = useCallback((key: string, index: number) => {
    if (key === 'Backspace' && !pin[index] && index > 0) {
      pinRefs.current[index - 1]?.focus();
    }
  }, [pin]);

  const renderCodeInputs = (
    length: number,
    value: string,
    refs: React.MutableRefObject<(TextInput | null)[]>,
    onChange: (text: string, index: number) => void,
    onKeyPress: (key: string, index: number) => void,
    secure: boolean
  ) => (
    <View style={styles.codeRow}>
      {Array.from({ length }).map((_, i) => (
        <View
          key={i}
          style={[
            styles.codeCell,
            {
              backgroundColor: colors.surface,
              borderColor: value[i] ? colors.primary : colors.border,
              borderWidth: value[i] ? 2 : 1,
            },
          ]}
        >
          <TextInput
            ref={ref => { refs.current[i] = ref; }}
            style={[styles.codeInput, { color: colors.text }]}
            value={value[i] || ''}
            onChangeText={text => onChange(text.replace(/[^0-9]/g, ''), i)}
            onKeyPress={({ nativeEvent }) => onKeyPress(nativeEvent.key, i)}
            keyboardType="number-pad"
            maxLength={1}
            secureTextEntry={secure}
            selectTextOnFocus
            testID={`device-code-input-${i}`}
          />
        </View>
      ))}
    </View>
  );

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  const renderSessionActive = () => (
    <View style={styles.stepContent}>
      <Animated.View style={[styles.iconCircle, { backgroundColor: colors.warning + '15', transform: [{ scale: pulseAnim }] }]}>
        <ShieldAlert size={40} color={colors.warning} />
      </Animated.View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>Session Already Active</Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Your account is currently active on another device. To continue, you must securely log out from your existing device.
      </Text>

      <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View style={styles.infoRow}>
          <Smartphone size={18} color={colors.info} />
          <View style={styles.infoText}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Active Device</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>iPhone 15 Pro</Text>
          </View>
        </View>
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <View style={styles.infoRow}>
          <Clock size={18} color={colors.textSecondary} />
          <View style={styles.infoText}>
            <Text style={[styles.infoLabel, { color: colors.textSecondary }]}>Last Active</Text>
            <Text style={[styles.infoValue, { color: colors.text }]}>2 minutes ago • Lagos, Nigeria</Text>
          </View>
        </View>
      </View>

      <View style={[styles.warningCard, { backgroundColor: colors.danger + '08', borderColor: colors.danger + '25' }]}>
        <AlertTriangle size={16} color={colors.danger} />
        <Text style={[styles.warningText, { color: colors.danger }]}>
          After switching devices, withdrawals will be locked for 24 hours to protect your account.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        onPress={handleContinueSecureLogin}
        activeOpacity={0.8}
        testID="continue-secure-login-btn"
      >
        <ShieldCheck size={20} color="#FFF" />
        <Text style={styles.primaryBtnText}>Continue Secure Login</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.secondaryBtn, { borderColor: colors.border }]}
        onPress={() => router.back()}
        activeOpacity={0.7}
      >
        <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );

  const renderVerifyMethod = () => (
    <View style={styles.stepContent}>
      <View style={[styles.iconCircle, { backgroundColor: colors.info + '15' }]}>
        <ShieldCheck size={36} color={colors.info} />
      </View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>Verify Your Identity</Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        For your security, please confirm this action using a verification code sent to your registered contact.
      </Text>

      <TouchableOpacity
        style={[styles.methodCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => handleSendOtp('sms')}
        activeOpacity={0.7}
        disabled={isLoading}
        testID="otp-sms-btn"
      >
        <View style={[styles.methodIcon, { backgroundColor: colors.success + '15' }]}>
          <MessageSquare size={22} color={colors.success} />
        </View>
        <View style={styles.methodInfo}>
          <Text style={[styles.methodTitle, { color: colors.text }]}>Send OTP via SMS</Text>
          <Text style={[styles.methodSub, { color: colors.textSecondary }]}>{maskedPhone || '+234****0000'}</Text>
        </View>
        {isLoading && otpMethod === 'sms' ? (
          <ActivityIndicator color={colors.primary} size="small" />
        ) : (
          <View style={[styles.methodArrow, { backgroundColor: colors.primary + '15' }]}>
            <Text style={[styles.methodArrowText, { color: colors.primary }]}>→</Text>
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.methodCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => handleSendOtp('email')}
        activeOpacity={0.7}
        disabled={isLoading}
        testID="otp-email-btn"
      >
        <View style={[styles.methodIcon, { backgroundColor: colors.info + '15' }]}>
          <Mail size={22} color={colors.info} />
        </View>
        <View style={styles.methodInfo}>
          <Text style={[styles.methodTitle, { color: colors.text }]}>Send OTP via Email</Text>
          <Text style={[styles.methodSub, { color: colors.textSecondary }]}>{maskedEmail || 'em***@mail.com'}</Text>
        </View>
        {isLoading && otpMethod === 'email' ? (
          <ActivityIndicator color={colors.primary} size="small" />
        ) : (
          <View style={[styles.methodArrow, { backgroundColor: colors.primary + '15' }]}>
            <Text style={[styles.methodArrowText, { color: colors.primary }]}>→</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderEnterOtp = () => (
    <View style={styles.stepContent}>
      <View style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
        <ShieldCheck size={36} color={colors.primary} />
      </View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>Enter Verification Code</Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Enter the 6-digit code sent to {otpMethod === 'sms' ? maskedPhone : maskedEmail}
      </Text>
      {renderCodeInputs(6, otp, otpRefs, handleOtpChange, handleOtpKeyPress, false)}
      <TouchableOpacity
        onPress={handleResendOtp}
        disabled={resendTimer > 0}
        style={styles.resendRow}
      >
        <Text style={[styles.resendText, { color: resendTimer > 0 ? colors.textMuted : colors.primary }]}>
          {resendTimer > 0 ? `Resend code in ${resendTimer}s` : 'Resend Code'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: otp.length === 6 ? colors.primary : colors.surfaceLight }]}
        onPress={handleVerifyOtp}
        disabled={isLoading || otp.length !== 6}
        activeOpacity={0.8}
        testID="verify-device-otp-btn"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={[styles.primaryBtnText, { opacity: otp.length === 6 ? 1 : 0.5 }]}>Verify Code</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderConfirmPin = () => (
    <View style={styles.stepContent}>
      <View style={[styles.iconCircle, { backgroundColor: colors.warning + '15' }]}>
        <Lock size={36} color={colors.warning} />
      </View>
      <Text style={[styles.stepTitle, { color: colors.text }]}>Confirm Transaction PIN</Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        Enter your 4-digit transaction PIN to complete the device switch.
      </Text>
      {renderCodeInputs(4, pin, pinRefs, handlePinChange, handlePinKeyPress, true)}
      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: pin.length === 4 ? colors.primary : colors.surfaceLight }]}
        onPress={handleConfirmPin}
        disabled={isLoading || pin.length !== 4}
        activeOpacity={0.8}
        testID="confirm-device-pin-btn"
      >
        {isLoading ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <Text style={[styles.primaryBtnText, { opacity: pin.length === 4 ? 1 : 0.5 }]}>Complete Device Switch</Text>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderSuccess = () => (
    <View style={styles.stepContent}>
      <Animated.View
        style={[
          styles.successCircle,
          { backgroundColor: colors.success + '15', transform: [{ scale: successScale }] },
        ]}
      >
        <CheckCircle2 size={56} color={colors.success} />
      </Animated.View>
      <Text style={[styles.stepTitle, { color: colors.text, marginTop: 24 }]}>Device Switch Successful</Text>
      <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
        You have successfully logged in on this device. Your previous device has been logged out.
      </Text>

      <View style={[styles.lockCard, { backgroundColor: colors.warning + '10', borderColor: colors.warning + '30' }]}>
        <Clock size={28} color={colors.warning} />
        <View style={styles.lockInfo}>
          <Text style={[styles.lockTitle, { color: colors.warning }]}>24-Hour Withdrawal Lock</Text>
          <Text style={[styles.lockDesc, { color: colors.textSecondary }]}>
            For your security, withdrawals are disabled for 24 hours after switching devices. Deposits and trading are still available.
          </Text>
        </View>
      </View>

      <View style={[styles.securityNotice, { backgroundColor: colors.info + '08', borderColor: colors.info + '20' }]}>
        <ShieldCheck size={16} color={colors.info} />
        <Text style={[styles.securityText, { color: colors.info }]}>
          TENCOINX applies temporary withdrawal restrictions after device changes to prevent unauthorized access.
        </Text>
      </View>

      <TouchableOpacity
        style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        onPress={() => router.replace('/(tabs)' as any)}
        activeOpacity={0.8}
        testID="device-switch-done-btn"
      >
        <Text style={styles.primaryBtnText}>Continue to App</Text>
      </TouchableOpacity>
    </View>
  );

  const renderStep = () => {
    switch (step) {
      case 'session_active': return renderSessionActive();
      case 'verify_method': return renderVerifyMethod();
      case 'enter_otp': return renderEnterOtp();
      case 'confirm_pin': return renderConfirmPin();
      case 'success': return renderSuccess();
    }
  };

  const canGoBack = step !== 'session_active' && step !== 'success';
  const handleBack = () => {
    const prev: Record<string, Step> = {
      verify_method: 'session_active',
      enter_otp: 'verify_method',
      confirm_pin: 'enter_otp',
    };
    if (prev[step]) {
      animateTransition(prev[step]);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerShown: true,
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          title: 'Secure Device Switch',
          headerShadowVisible: false,
          headerLeft: () =>
            canGoBack ? (
              <TouchableOpacity onPress={handleBack} style={styles.headerBack}>
                <ChevronLeft size={24} color={colors.text} />
              </TouchableOpacity>
            ) : undefined,
        }}
      />
      <View style={[styles.progressBar, { backgroundColor: colors.surfaceLight }]}>
        <Animated.View style={[styles.progressFill, { backgroundColor: colors.primary, width: progressWidth }]} />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={100}
      >
        <Animated.View
          style={[styles.flex, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}
        >
          {renderStep()}
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  headerBack: { padding: 4, marginLeft: -4 },
  progressBar: { height: 3, marginHorizontal: 20, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 2 },
  stepContent: { flex: 1, paddingHorizontal: 24, paddingTop: 32, alignItems: 'center' },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  stepTitle: { fontSize: 22, fontWeight: '700' as const, textAlign: 'center', marginBottom: 10 },
  stepDesc: { fontSize: 15, textAlign: 'center', lineHeight: 22, marginBottom: 28, paddingHorizontal: 8 },
  infoCard: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 4,
  },
  infoText: { flex: 1 },
  infoLabel: { fontSize: 12, fontWeight: '500' as const },
  infoValue: { fontSize: 15, fontWeight: '600' as const, marginTop: 2 },
  divider: { height: 1, marginVertical: 12 },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    width: '100%',
    marginBottom: 28,
  },
  warningText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '500' as const },
  primaryBtn: {
    width: '100%',
    height: 54,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  primaryBtnText: { color: '#FFF', fontSize: 17, fontWeight: '700' as const },
  secondaryBtn: {
    width: '100%',
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    marginTop: 12,
  },
  secondaryBtnText: { fontSize: 16, fontWeight: '600' as const },
  methodCard: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
    gap: 14,
  },
  methodIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  methodInfo: { flex: 1 },
  methodTitle: { fontSize: 16, fontWeight: '600' as const },
  methodSub: { fontSize: 13, marginTop: 3 },
  methodArrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  methodArrowText: { fontSize: 18, fontWeight: '700' as const },
  codeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 24,
    width: '100%',
  },
  codeCell: {
    width: 48,
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  codeInput: {
    fontSize: 22,
    fontWeight: '700' as const,
    textAlign: 'center',
    width: '100%',
    height: '100%',
  },
  resendRow: { marginBottom: 20, paddingVertical: 8 },
  resendText: { fontSize: 14, fontWeight: '600' as const },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
    width: '100%',
    marginBottom: 16,
    marginTop: 8,
  },
  lockInfo: { flex: 1 },
  lockTitle: { fontSize: 16, fontWeight: '700' as const, marginBottom: 6 },
  lockDesc: { fontSize: 13, lineHeight: 19 },
  securityNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
    width: '100%',
    marginBottom: 28,
  },
  securityText: { flex: 1, fontSize: 13, lineHeight: 19, fontWeight: '500' as const },
});
