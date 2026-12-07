import React, { useRef, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';
import {
  Shield, Lock, Fingerprint, Eye, AlertTriangle, Bug,
  CheckCircle, Zap, Server, Users, Key, Smartphone, Bell, Mail,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

export default function SecuritySafetyScreen() {
  const { colors } = useTheme();
  const { section } = useLocalSearchParams<{ section?: string }>();
  const scrollRef = useRef<ScrollView>(null);
  const sectionPositions = useRef<Record<string, number>>({});

  const onSectionLayout = useCallback((key: string, y: number) => {
    sectionPositions.current[key] = y;
  }, []);

  useEffect(() => {
    if (section) {
      const timer = setTimeout(() => {
        const y = sectionPositions.current[section];
        if (y !== undefined) {
          scrollRef.current?.scrollTo({ y: y - 20, animated: true });
        }
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [section]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: 'Security & Safety', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text }} />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <LinearGradient colors={['#E5484D15', 'transparent']} style={styles.hero}>
          <View style={[styles.heroIconWrap, { backgroundColor: '#E5484D18' }]}>
            <Shield size={36} color="#E5484D" />
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Security & Safety</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            Your security is our top priority. Learn how we protect your funds, data, and account.
          </Text>
        </LinearGradient>

        {/* SECURITY OVERVIEW */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('security-overview', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#E5484D18' }]}>
            <Shield size={14} color="#E5484D" />
            <Text style={[styles.badgeText, { color: '#E5484D' }]}>SECURITY OVERVIEW</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>How We Protect You</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            TENCOINX employs industry-leading security measures to ensure your assets and personal information are always protected. Our security infrastructure is built with multiple layers of protection, combining advanced encryption, real-time monitoring, and strict access controls.
          </Text>
          {[
            { icon: Lock, color: '#E5484D', title: 'AES-256 Encryption', desc: 'All data is encrypted at rest and in transit using bank-grade AES-256 encryption.' },
            { icon: Server, color: '#1E90FF', title: 'Cold Storage', desc: '95% of digital assets are stored in air-gapped cold storage wallets, completely offline.' },
            { icon: Zap, color: '#0ECB81', title: 'Real-Time Monitoring', desc: '24/7 automated threat detection and anomaly monitoring across all systems.' },
            { icon: Key, color: '#F7931A', title: 'Multi-Signature Wallets', desc: 'Critical transactions require multiple authorized signatures for execution.' },
          ].map(item => {
            const Icon = item.icon;
            return (
              <View key={item.title} style={[styles.featureCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.featureIcon, { backgroundColor: item.color + '18' }]}>
                  <Icon size={22} color={item.color} />
                </View>
                <View style={styles.featureInfo}>
                  <Text style={[styles.featureTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.featureDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* SESSION PROTECTION */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('session-protection', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#F7931A18' }]}>
            <Lock size={14} color="#F7931A" />
            <Text style={[styles.badgeText, { color: '#F7931A' }]}>SESSION PROTECTION</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Single Active Session</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            For your safety, TENCOINX allows only one active session per account at any time. If you log in from a new device, your previous session is automatically terminated. This prevents unauthorized access even if someone obtains your credentials.
          </Text>
          <View style={[styles.infoCard, { backgroundColor: '#F7931A08', borderColor: '#F7931A20' }]}>
            <Lock size={18} color="#F7931A" />
            <Text style={[styles.infoCardText, { color: colors.textSecondary }]}>
              Only one active session per account for your safety. Logging in from a new device will log you out of all other devices.
            </Text>
          </View>
        </View>

        {/* ACCOUNT PROTECTION */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('account-protection', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#0ECB8118' }]}>
            <Fingerprint size={14} color="#0ECB81" />
            <Text style={[styles.badgeText, { color: '#0ECB81' }]}>ACCOUNT PROTECTION</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Account Protection Guide</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Follow these best practices to keep your TENCOINX account secure:
          </Text>
          {[
            { icon: Key, text: 'Use a strong, unique password that you don\'t use anywhere else' },
            { icon: Smartphone, text: 'Enable biometric authentication (fingerprint or face ID) for quick and secure access' },
            { icon: Lock, text: 'Set up a 6-digit transaction PIN to authorize all transactions' },
            { icon: Bell, text: 'Enable real-time notifications for all account activities' },
            { icon: Mail, text: 'Verify your email address and keep your recovery options up to date' },
            { icon: AlertTriangle, text: 'Never share your password, PIN, or verification codes with anyone' },
            { icon: Eye, text: 'Regularly review your transaction history for any unauthorized activity' },
            { icon: Smartphone, text: 'Keep your app updated to the latest version for security patches' },
          ].map((tip, i) => {
            const TipIcon = tip.icon;
            return (
              <View key={i} style={[styles.tipRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.tipIconWrap, { backgroundColor: '#0ECB8115' }]}>
                  <TipIcon size={16} color="#0ECB81" />
                </View>
                <Text style={[styles.tipText, { color: colors.text }]}>{tip.text}</Text>
              </View>
            );
          })}
        </View>

        {/* ANTI-FRAUD */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('anti-fraud', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#1E90FF18' }]}>
            <Eye size={14} color="#1E90FF" />
            <Text style={[styles.badgeText, { color: '#1E90FF' }]}>ANTI-FRAUD SYSTEM</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Anti-Fraud Protection</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Our advanced anti-fraud system uses machine learning and behavioral analysis to detect and prevent fraudulent activities in real-time. Suspicious transactions are flagged and reviewed before processing.
          </Text>
          <View style={[styles.fraudFeatures, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            {[
              'AI-powered transaction monitoring',
              'Behavioral anomaly detection',
              'IP and device fingerprinting',
              'Velocity checks on all transactions',
              'Automated account freezing for suspicious activity',
              'Dedicated fraud investigation team',
            ].map((f, i) => (
              <View key={i} style={[styles.fraudFeatureRow, i < 5 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <CheckCircle size={14} color="#0ECB81" />
                <Text style={[styles.fraudFeatureText, { color: colors.text }]}>{f}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* REPORT ACTIVITY */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('report-activity', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#FF6B6B18' }]}>
            <AlertTriangle size={14} color="#FF6B6B" />
            <Text style={[styles.badgeText, { color: '#FF6B6B' }]}>REPORT SUSPICIOUS ACTIVITY</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Report Activity</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            If you notice any suspicious activity on your account or encounter a potential security threat, report it immediately. Our security team will investigate and take action within 24 hours.
          </Text>
          <View style={[styles.reportCard, { backgroundColor: colors.surface, borderColor: '#FF6B6B30' }]}>
            <Text style={[styles.reportTitle, { color: colors.text }]}>How to Report:</Text>
            <Text style={[styles.reportStep, { color: colors.textSecondary }]}>1. Go to Settings → Security → Report Activity</Text>
            <Text style={[styles.reportStep, { color: colors.textSecondary }]}>2. Or email security@tencoinx.com with details</Text>
            <Text style={[styles.reportStep, { color: colors.textSecondary }]}>3. Include your UID, transaction ID (if applicable), and a description</Text>
            <Text style={[styles.reportStep, { color: colors.textSecondary }]}>4. Our team will respond within 24 hours</Text>
          </View>
        </View>

        {/* BUG BOUNTY */}
        <View style={[styles.section, { marginBottom: 40 }]} onLayout={(e) => onSectionLayout('bug-bounty', e.nativeEvent.layout.y)}>
          <View style={[styles.badge, { backgroundColor: '#A855F718' }]}>
            <Bug size={14} color="#A855F7" />
            <Text style={[styles.badgeText, { color: '#A855F7' }]}>BUG BOUNTY PROGRAM</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Bug Bounty</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            We believe in the power of the security community. Our Bug Bounty Program rewards responsible disclosure of security vulnerabilities. If you discover a potential security issue, we want to hear from you.
          </Text>
          <View style={[styles.bountyCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.bountyTitle, { color: colors.text }]}>Reward Tiers</Text>
            {[
              { severity: 'Critical', reward: 'Up to $5,000', color: '#E5484D' },
              { severity: 'High', reward: 'Up to $2,500', color: '#F7931A' },
              { severity: 'Medium', reward: 'Up to $1,000', color: '#FCD535' },
              { severity: 'Low', reward: 'Up to $250', color: '#0ECB81' },
            ].map(tier => (
              <View key={tier.severity} style={styles.bountyTier}>
                <View style={[styles.bountyDot, { backgroundColor: tier.color }]} />
                <Text style={[styles.bountySeverity, { color: colors.text }]}>{tier.severity}</Text>
                <Text style={[styles.bountyReward, { color: tier.color }]}>{tier.reward}</Text>
              </View>
            ))}
            <Text style={[styles.bountyNote, { color: colors.textMuted }]}>
              Submit findings to security@tencoinx.com with a detailed description and proof of concept.
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  hero: { alignItems: 'center', paddingTop: 24, paddingBottom: 32, paddingHorizontal: 20 },
  heroIconWrap: { width: 72, height: 72, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  heroTitle: { fontSize: 28, fontWeight: '900' as const, marginBottom: 10, textAlign: 'center' as const },
  heroSub: { fontSize: 15, lineHeight: 22, textAlign: 'center' as const, maxWidth: 340 },
  section: { paddingHorizontal: 20, marginTop: 32 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, alignSelf: 'flex-start', marginBottom: 12 },
  badgeText: { fontSize: 11, fontWeight: '800' as const, letterSpacing: 1 },
  sectionTitle: { fontSize: 24, fontWeight: '900' as const, marginBottom: 10 },
  sectionDesc: { fontSize: 14, lineHeight: 22, marginBottom: 16 },
  featureCard: { flexDirection: 'row', padding: 16, borderRadius: 16, borderWidth: 1, gap: 14, marginBottom: 10 },
  featureIcon: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  featureInfo: { flex: 1 },
  featureTitle: { fontSize: 15, fontWeight: '700' as const, marginBottom: 4 },
  featureDesc: { fontSize: 13, lineHeight: 19 },
  infoCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14, borderWidth: 1 },
  infoCardText: { fontSize: 13, lineHeight: 19, flex: 1 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  tipIconWrap: { width: 36, height: 36, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  tipText: { fontSize: 13, lineHeight: 19, flex: 1 },
  fraudFeatures: { borderRadius: 16, borderWidth: 1, overflow: 'hidden' },
  fraudFeatureRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  fraudFeatureText: { fontSize: 14, fontWeight: '500' as const },
  reportCard: { padding: 20, borderRadius: 16, borderWidth: 1 },
  reportTitle: { fontSize: 16, fontWeight: '800' as const, marginBottom: 12 },
  reportStep: { fontSize: 14, lineHeight: 22, marginBottom: 4 },
  bountyCard: { padding: 20, borderRadius: 16, borderWidth: 1 },
  bountyTitle: { fontSize: 16, fontWeight: '800' as const, marginBottom: 16 },
  bountyTier: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  bountyDot: { width: 10, height: 10, borderRadius: 5 },
  bountySeverity: { fontSize: 14, fontWeight: '700' as const, flex: 1 },
  bountyReward: { fontSize: 14, fontWeight: '800' as const },
  bountyNote: { fontSize: 12, lineHeight: 18, marginTop: 8, fontStyle: 'italic' as const },
});
