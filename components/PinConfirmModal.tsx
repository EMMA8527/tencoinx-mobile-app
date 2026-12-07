import React, { useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  Animated,
  Alert,
} from 'react-native';
import { ShieldCheck, X, Fingerprint, Loader2 } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';

interface PinConfirmModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: (pin: string) => Promise<void>;
  title?: string;
  subtitle?: string;
}

export default React.memo(function PinConfirmModal({
  visible,
  onClose,
  onConfirm,
  title = 'Enter Transaction PIN',
  subtitle = 'Enter your 4-digit PIN to confirm this transaction',
}: PinConfirmModalProps) {
  const { colors } = useTheme();
  const { verifyPin, loginWithBiometric } = useAuth();
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setPin('');
      setAttempts(0);
    }
  }, [visible]);

  const shake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const handlePinPress = useCallback(async (digit: string) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (pin.length >= 4) return;
    const newPin = pin + digit;
    setPin(newPin);
    if (newPin.length === 4) {
      const valid = await verifyPin(newPin);
      if (valid) {
        setLoading(true)
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onConfirm(newPin).then(() => {
          setPin('');
        }).catch(() => {
          shake();
          setPin('');
        }).finally(() => {
          setPin('');
          setLoading(false)
        });
      } else {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        shake();
        setPin('');
        const newAttempts = attempts + 1;
        setAttempts(newAttempts);
        if (newAttempts >= 5) {
          Alert.alert('Too Many Attempts', 'You have exceeded the maximum number of PIN attempts. Please try again later.');
          onClose();
        }
      }
    }
  }, [pin, verifyPin, onConfirm, shake, attempts, onClose]);

  const handleDelete = useCallback(() => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPin(prev => prev.slice(0, -1));
  }, []);

  const handleBiometric = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const success = await loginWithBiometric();
    if (success) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // onConfirm(pin); // TODO -- add biometrics
    }
  }, [loginWithBiometric, onConfirm]);

  const pinDots = [0, 1, 2, 3];
  const padRows = [['1', '2', '3'], ['4', '5', '6'], ['7', '8', '9'], ['bio', '0', 'del']];

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> :
          <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { borderBottomColor: colors.border }]}>
              <Text style={[styles.headerTitle, { color: colors.text }]}>{title}</Text>
              <TouchableOpacity onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.body}>
              <View style={[styles.shieldCircle, { backgroundColor: colors.primary + '15' }]}>
                <ShieldCheck size={32} color={colors.primary} />
              </View>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>

              {attempts > 0 && (
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  Incorrect PIN. {5 - attempts} attempts remaining.
                </Text>
              )}

              <Animated.View style={[styles.dotsRow, { transform: [{ translateX: shakeAnim }] }]}>
                {pinDots.map(i => (
                  <View
                    key={i}
                    style={[
                      styles.dot,
                      {
                        backgroundColor: i < pin.length ? colors.primary : 'transparent',
                        borderColor: i < pin.length ? colors.primary : colors.border,
                      },
                    ]}
                  />
                ))}
              </Animated.View>

              <View style={styles.padGrid}>
                {padRows.map((row, ri) => (
                  <View key={ri} style={styles.padRow}>
                    {row.map(key => {
                      if (key === 'bio') {
                        return (
                          <TouchableOpacity
                            key={key}
                            style={[styles.padKey, { backgroundColor: 'transparent' }]}
                            onPress={handleBiometric}
                          >
                            <Fingerprint size={26} color={colors.primary} />
                          </TouchableOpacity>
                        );
                      }
                      if (key === 'del') {
                        return (
                          <TouchableOpacity
                            key={key}
                            style={[styles.padKey, { backgroundColor: 'transparent' }]}
                            onPress={handleDelete}
                          >
                            <Text style={[styles.padDelText, { color: colors.textSecondary }]}>⌫</Text>
                          </TouchableOpacity>
                        );
                      }
                      return (
                        <TouchableOpacity
                          key={key}
                          style={[styles.padKey, { backgroundColor: colors.surface }]}
                          onPress={() => handlePinPress(key)}
                          activeOpacity={0.6}
                        >
                          <Text style={[styles.padKeyText, { color: colors.text }]}>{key}</Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          </View>}
      </View>
    </Modal>
  );
});

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  container: { borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingBottom: 40 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1 },
  headerTitle: { fontSize: 18, fontWeight: '700' as const },
  body: { alignItems: 'center', paddingHorizontal: 24, paddingTop: 24 },
  shieldCircle: { width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  subtitle: { fontSize: 14, textAlign: 'center' as const, marginBottom: 8, lineHeight: 20 },
  errorText: { fontSize: 13, fontWeight: '600' as const, marginBottom: 8 },
  dotsRow: { flexDirection: 'row', gap: 20, marginBottom: 32, marginTop: 16 },
  dot: { width: 16, height: 16, borderRadius: 8, borderWidth: 2 },
  padGrid: { width: '100%', maxWidth: 280, alignSelf: 'center' },
  padRow: { flexDirection: 'row', justifyContent: 'center', gap: 20, marginBottom: 14 },
  padKey: { width: 64, height: 64, borderRadius: 32, justifyContent: 'center', alignItems: 'center' },
  padKeyText: { fontSize: 26, fontWeight: '600' as const },
  padDelText: { fontSize: 22 },
});
