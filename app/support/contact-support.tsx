import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Linking,
} from 'react-native';
import { Stack } from 'expo-router';
import {
  Mail,
  Phone,
  MessageCircle,
  Send,
  Clock,
  CheckCircle,
  Globe,
  ChevronRight,
} from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { CONTACT_INFO } from '@/constants/contact-info';

export default function ContactSupportScreen() {
  const { colors } = useTheme();
  const contactInfo = CONTACT_INFO;
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState('');

  const categories = [
    'Account Issue',
    'Transaction Problem',
    'Card Issue',
    'Deposit/Withdrawal',
    'Security Concern',
    'KYC/Verification',
    'Feature Request',
    'Other',
  ];

  const supportEmail = contactInfo.email || 'support@tencoinx.com';
  const supportPhone = contactInfo.phone || '+234 800 TCX HELP';
  const supportWhatsapp = contactInfo.whatsapp || '';
  const supportHours = contactInfo.supportHours || 'Mon-Fri, 8AM - 8PM WAT';
  const twitterHandle = contactInfo.twitter || '@tencoinx';

  const contactMethods = [
    {
      icon: Mail,
      title: 'Email Support',
      sub: supportEmail,
      detail: 'Response within 2 hours',
      color: colors.primary,
      onPress: () => Linking.openURL(`mailto:${supportEmail}`),
    },
    {
      icon: MessageCircle,
      title: 'WhatsApp / Live Chat',
      sub: supportWhatsapp || 'Available 24/7',
      detail: 'Instant response',
      color: colors.success,
      onPress: () => {
        if (supportWhatsapp) {
          Linking.openURL(`https://wa.me/${supportWhatsapp.replace(/[^0-9]/g, '')}`);
        } else {
          Alert.alert('Live Chat', 'Live chat would open here in production. Our agents are available 24/7.');
        }
      },
    },
    {
      icon: Globe,
      title: 'Social Media',
      sub: twitterHandle ? `${twitterHandle} on Twitter/X` : '@tencoinx on Twitter/X',
      detail: 'DM us anytime',
      color: '#1DA1F2',
      onPress: () => {
        if (contactInfo.twitter) {
          Linking.openURL(contactInfo.twitter);
        } else {
          Alert.alert('Social', 'Follow us @tencoinx on Twitter, Instagram, and Telegram for updates and support.');
        }
      },
    },
  ];

  const handleSubmit = () => {
    if (!category) {
      Alert.alert('Select Category', 'Please select a support category.');
      return;
    }
    if (!subject.trim()) {
      Alert.alert('Subject Required', 'Please enter a subject for your ticket.');
      return;
    }
    if (!message.trim()) {
      Alert.alert('Message Required', 'Please describe your issue.');
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert(
      'Ticket Submitted',
      'Your support ticket has been submitted successfully. Our team will respond within 2 hours.\n\nTicket #TCX-' + Math.floor(100000 + Math.random() * 900000),
    );
    setSubject('');
    setMessage('');
    setCategory('');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerStyle: { backgroundColor: colors.headerBg }, headerTintColor: colors.text, title: 'Contact Support' }} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <View style={[styles.responseCard, { backgroundColor: colors.success + '12' }]}>
          <Clock size={20} color={colors.success} />
          <View style={styles.responseInfo}>
            <Text style={[styles.responseTitle, { color: colors.success }]}>Average Response Time</Text>
            <Text style={[styles.responseValue, { color: colors.text }]}>Under 2 hours</Text>
          </View>
          <CheckCircle size={20} color={colors.success} />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>CONTACT METHODS</Text>
        {contactMethods.map((method, i) => {
          const IconComp = method.icon;
          return (
            <TouchableOpacity
              key={i}
              style={[styles.methodCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
              onPress={method.onPress}
              activeOpacity={0.7}
            >
              <View style={[styles.methodIcon, { backgroundColor: method.color + '20' }]}>
                <IconComp size={22} color={method.color} />
              </View>
              <View style={styles.methodInfo}>
                <Text style={[styles.methodTitle, { color: colors.text }]}>{method.title}</Text>
                <Text style={[styles.methodSub, { color: colors.textSecondary }]}>{method.sub}</Text>
                <Text style={[styles.methodDetail, { color: colors.textMuted }]}>{method.detail}</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>
          );
        })}

        <Text style={[styles.sectionLabel, { color: colors.textSecondary, marginTop: 28 }]}>SUBMIT A TICKET</Text>

        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Category</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          {categories.map((cat, i) => (
            <TouchableOpacity
              key={i}
              style={[
                styles.categoryChip,
                {
                  backgroundColor: category === cat ? colors.primary : colors.surface,
                  borderColor: category === cat ? colors.primary : colors.border,
                },
              ]}
              onPress={() => { setCategory(cat); Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); }}
            >
              <Text style={[styles.categoryText, { color: category === cat ? '#FFF' : colors.text }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Subject</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          placeholder="Brief description of your issue"
          placeholderTextColor={colors.textMuted}
          value={subject}
          onChangeText={setSubject}
        />

        <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Message</Text>
        <TextInput
          style={[styles.textArea, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          placeholder="Describe your issue in detail..."
          placeholderTextColor={colors.textMuted}
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={5}
          textAlignVertical="top"
        />

        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: colors.primary, opacity: subject && message && category ? 1 : 0.5 }]}
          onPress={handleSubmit}
          disabled={!subject || !message || !category}
        >
          <Send size={18} color="#FFF" />
          <Text style={styles.submitText}>Submit Ticket</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: 20, paddingBottom: 40 },
  responseCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 14, marginBottom: 24 },
  responseInfo: { flex: 1 },
  responseTitle: { fontSize: 12, fontWeight: '600' as const },
  responseValue: { fontSize: 18, fontWeight: '800' as const, marginTop: 2 },
  sectionLabel: { fontSize: 12, fontWeight: '700' as const, letterSpacing: 1.5, marginBottom: 12, marginLeft: 4 },
  methodCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 10 },
  methodIcon: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  methodInfo: { flex: 1 },
  methodTitle: { fontSize: 15, fontWeight: '600' as const },
  methodSub: { fontSize: 13, marginTop: 2 },
  methodDetail: { fontSize: 11, marginTop: 2 },
  fieldLabel: { fontSize: 13, fontWeight: '600' as const, marginBottom: 8, marginTop: 16, marginLeft: 4 },
  categoryScroll: { marginBottom: 8 },
  categoryChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1, marginRight: 8 },
  categoryText: { fontSize: 13, fontWeight: '500' as const },
  input: { height: 52, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, fontSize: 15 },
  textArea: { minHeight: 120, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, paddingTop: 14, fontSize: 15 },
  submitBtn: { flexDirection: 'row', height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center', gap: 10, marginTop: 24 },
  submitText: { color: '#FFF', fontSize: 17, fontWeight: '700' as const },
});
