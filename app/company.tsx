import React, { useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router';
import { Image } from 'expo-image';
import {
  Users,
  Heart,
  Briefcase,
  Newspaper,
  Radio,
  Handshake,
  Gift,
  Target,
  Globe,
  Shield,
  Zap,
  ChevronRight,
  ArrowRight,
} from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { LinearGradient } from 'expo-linear-gradient';

const TEAM_VALUES = [
  { icon: Shield, color: '#0ECB81', title: 'Security First', desc: 'Every decision we make starts with the question: "Is this safe for our users?"' },
  { icon: Zap, color: '#F7931A', title: 'Speed & Innovation', desc: 'We push boundaries to deliver the fastest, most reliable experience possible.' },
  { icon: Globe, color: '#1E90FF', title: 'African Focus', desc: 'We deeply understand Africa\'s financial landscape and build solutions tailored to it.' },
  { icon: Heart, color: '#E5484D', title: 'User Obsession', desc: 'Our users are at the center of everything. Every feature is built with you in mind.' },
];

const CAREER_OPENINGS = [
  { title: 'Senior Backend Engineer', location: 'Remote (Africa)', type: 'Full-time' },
  { title: 'Mobile Developer (React Native)', location: 'Lagos, Nigeria', type: 'Full-time' },
  { title: 'Product Designer', location: 'Remote', type: 'Full-time' },
  { title: 'Customer Support Lead', location: 'Nairobi, Kenya', type: 'Full-time' },
  { title: 'Marketing Manager', location: 'Accra, Ghana', type: 'Full-time' },
  { title: 'Compliance Officer', location: 'Lagos, Nigeria', type: 'Full-time' },
];

const PRESS_MENTIONS = [
  { outlet: 'TechCabal', headline: 'TENCOINX raises the bar for African crypto platforms', date: 'Mar 2026' },
  { outlet: 'Disrupt Africa', headline: 'How TENCOINX is making crypto accessible to millions', date: 'Feb 2026' },
  { outlet: 'Nairametrics', headline: 'TENCOINX launches virtual cards for African users', date: 'Jan 2026' },
  { outlet: 'CoinDesk Africa', headline: 'The rise of TENCOINX in the African crypto space', date: 'Dec 2025' },
];

const MILESTONES = [
  { year: '2024', event: 'TENCOINX founded with a vision to democratize crypto in Africa' },
  { year: '2025', event: 'Launched in 10 African countries, surpassed 20K users' },
  { year: '2025', event: 'Introduced fiat deposits/withdrawals and multi-currency support' },
  { year: '2026', event: 'Expanded to 18+ countries, launched virtual cards, 50K+ active users' },
];

const SECTION_ORDER = ['about', 'mission', 'values', 'milestones', 'careers', 'blog', 'press', 'partnerships', 'affiliate'];

export default function CompanyScreen() {
  const { colors } = useTheme();
  const router = useRouter();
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
      <Stack.Screen options={{ title: 'Company', headerStyle: { backgroundColor: colors.background }, headerTintColor: colors.text }} />
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

        <LinearGradient colors={['#F7931A15', 'transparent']} style={styles.heroGradient} onLayout={(e) => onSectionLayout('about', e.nativeEvent.layout.y)}>
          <Image
            source={{ uri: 'https://pub-e001eb4506b145aa938b5d3badbff6a5.r2.dev/attachments/o6ea5g8dtdwyti6qxi78d.jpeg' }}
            style={styles.logo}
            contentFit="contain"
          />
          <Text style={[styles.heroTitle, { color: colors.text }]}>About TENCOINX</Text>
          <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
            TENCOINX is a next-generation fintech platform focused on bridging the gap between traditional finance and digital assets across Africa and beyond.
          </Text>
        </LinearGradient>

        {/* OUR MISSION */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('mission', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#E5484D18' }]}>
            <Target size={14} color="#E5484D" />
            <Text style={[styles.sectionBadgeText, { color: '#E5484D' }]}>OUR MISSION</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Financial Freedom{'\n'}for Everyone</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Our mission is to provide fast, secure, and accessible financial services for everyone — starting with Africa. We believe that every person deserves access to modern financial tools, regardless of their location, background, or economic status.
          </Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            We are building the infrastructure that enables millions of Africans to participate in the global digital economy — from buying their first Bitcoin to managing their everyday finances.
          </Text>
          <View style={[styles.quoteCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.quoteBar} />
            <Text style={[styles.quoteText, { color: colors.text }]}>
              "Your Crypto. Your Control.{'\n'}Finance Without Limits."
            </Text>
          </View>
        </View>

        {/* CORE VALUES */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('values', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#0ECB8118' }]}>
            <Heart size={14} color="#0ECB81" />
            <Text style={[styles.sectionBadgeText, { color: '#0ECB81' }]}>OUR VALUES</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>What Drives Us</Text>
          {TEAM_VALUES.map(item => {
            const Icon = item.icon;
            return (
              <View key={item.title} style={[styles.valueCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.valueIconWrap, { backgroundColor: item.color + '18' }]}>
                  <Icon size={22} color={item.color} />
                </View>
                <View style={styles.valueInfo}>
                  <Text style={[styles.valueTitle, { color: colors.text }]}>{item.title}</Text>
                  <Text style={[styles.valueDesc, { color: colors.textSecondary }]}>{item.desc}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* MILESTONES */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('milestones', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#1E90FF18' }]}>
            <Zap size={14} color="#1E90FF" />
            <Text style={[styles.sectionBadgeText, { color: '#1E90FF' }]}>OUR JOURNEY</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Key Milestones</Text>
          {MILESTONES.map((m, i) => (
            <View key={i} style={styles.milestoneRow}>
              <View style={styles.milestoneLeft}>
                <View style={[styles.milestoneDot, { backgroundColor: '#F7931A' }]} />
                {i < MILESTONES.length - 1 && <View style={[styles.milestoneLine, { backgroundColor: colors.border }]} />}
              </View>
              <View style={[styles.milestoneCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Text style={[styles.milestoneYear, { color: '#F7931A' }]}>{m.year}</Text>
                <Text style={[styles.milestoneEvent, { color: colors.text }]}>{m.event}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* CAREERS */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('careers', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#A855F718' }]}>
            <Briefcase size={14} color="#A855F7" />
            <Text style={[styles.sectionBadgeText, { color: '#A855F7' }]}>CAREERS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Join Our Team</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            We're always looking for talented individuals who are passionate about crypto, fintech, and building products that matter. Join us in shaping the future of finance in Africa.
          </Text>
          {CAREER_OPENINGS.map(job => (
            <TouchableOpacity key={job.title} style={[styles.jobCard, { backgroundColor: colors.surface, borderColor: colors.border }]} activeOpacity={0.7}>
              <View style={styles.jobInfo}>
                <Text style={[styles.jobTitle, { color: colors.text }]}>{job.title}</Text>
                <Text style={[styles.jobMeta, { color: colors.textSecondary }]}>{job.location} · {job.type}</Text>
              </View>
              <ChevronRight size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
          <View style={[styles.careerNote, { backgroundColor: '#A855F710', borderColor: '#A855F720' }]}>
            <Text style={[styles.careerNoteText, { color: colors.textSecondary }]}>
              Don't see a role that fits? Send your CV to careers@tencoinx.com — we're always open to exceptional talent.
            </Text>
          </View>
        </View>

        {/* BLOG / INSIGHTS */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('blog', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#FCD53518' }]}>
            <Newspaper size={14} color="#FCD535" />
            <Text style={[styles.sectionBadgeText, { color: '#FCD535' }]}>BLOG & INSIGHTS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Latest from TCX</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Stay updated with the latest news, product updates, market insights, and educational content from the TENCOINX team.
          </Text>
          {[
            { title: 'How to Buy Your First Bitcoin on TENCOINX', date: 'Apr 2, 2026', tag: 'Guide' },
            { title: 'Understanding Crypto Market Cycles', date: 'Mar 28, 2026', tag: 'Education' },
            { title: 'TENCOINX Virtual Cards: Everything You Need to Know', date: 'Mar 15, 2026', tag: 'Product' },
            { title: 'Crypto Regulation in Africa: 2026 Update', date: 'Mar 5, 2026', tag: 'News' },
          ].map(post => (
            <TouchableOpacity key={post.title} style={[styles.blogCard, { backgroundColor: colors.surface, borderColor: colors.border }]} activeOpacity={0.7}>
              <View style={styles.blogInfo}>
                <View style={[styles.blogTag, { backgroundColor: '#F7931A18' }]}>
                  <Text style={styles.blogTagText}>{post.tag}</Text>
                </View>
                <Text style={[styles.blogTitle, { color: colors.text }]}>{post.title}</Text>
                <Text style={[styles.blogDate, { color: colors.textMuted }]}>{post.date}</Text>
              </View>
              <ArrowRight size={16} color={colors.textMuted} />
            </TouchableOpacity>
          ))}
        </View>

        {/* PRESS & MEDIA */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('press', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#00D4AA18' }]}>
            <Radio size={14} color="#00D4AA" />
            <Text style={[styles.sectionBadgeText, { color: '#00D4AA' }]}>PRESS & MEDIA</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>In The News</Text>
          {PRESS_MENTIONS.map(item => (
            <View key={item.headline} style={[styles.pressCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text style={[styles.pressOutlet, { color: '#F7931A' }]}>{item.outlet}</Text>
              <Text style={[styles.pressHeadline, { color: colors.text }]}>{item.headline}</Text>
              <Text style={[styles.pressDate, { color: colors.textMuted }]}>{item.date}</Text>
            </View>
          ))}
          <Text style={[styles.pressNote, { color: colors.textSecondary }]}>
            For press inquiries, contact press@tencoinx.com
          </Text>
        </View>

        {/* PARTNERSHIPS */}
        <View style={styles.section} onLayout={(e) => onSectionLayout('partnerships', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#1E90FF18' }]}>
            <Handshake size={14} color="#1E90FF" />
            <Text style={[styles.sectionBadgeText, { color: '#1E90FF' }]}>PARTNERSHIPS</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Partner With Us</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            We partner with banks, payment processors, blockchain networks, and businesses across Africa to bring the best financial experience to our users. Interested in partnering with TENCOINX? Reach out to partnerships@tencoinx.com.
          </Text>
          <View style={[styles.partnerTypes, { borderColor: colors.border }]}>
            {[
              { label: 'Banks & FIs', desc: 'Integration for fiat on/off ramps' },
              { label: 'Blockchain Networks', desc: 'Multi-chain support & collaboration' },
              { label: 'Payment Providers', desc: 'Mobile money & card networks' },
              { label: 'Enterprises', desc: 'Custom B2B crypto solutions' },
            ].map((p, i) => (
              <View key={p.label} style={[styles.partnerType, i < 3 && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
                <Text style={[styles.partnerTypeLabel, { color: colors.text }]}>{p.label}</Text>
                <Text style={[styles.partnerTypeDesc, { color: colors.textSecondary }]}>{p.desc}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* AFFILIATE PROGRAM */}
        <View style={[styles.section, { marginBottom: 40 }]} onLayout={(e) => onSectionLayout('affiliate', e.nativeEvent.layout.y)}>
          <View style={[styles.sectionBadge, { backgroundColor: '#F7931A18' }]}>
            <Gift size={14} color="#F7931A" />
            <Text style={[styles.sectionBadgeText, { color: '#F7931A' }]}>AFFILIATE PROGRAM</Text>
          </View>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Earn With TCX</Text>
          <Text style={[styles.sectionDesc, { color: colors.textSecondary }]}>
            Join our affiliate program and earn commissions for every user you refer to TENCOINX. Share your unique referral link, and earn up to 30% of trading fees from your referrals — for life.
          </Text>
          <View style={[styles.affiliateCard, { backgroundColor: colors.surface, borderColor: '#F7931A30' }]}>
            <Text style={[styles.affiliateTitle, { color: colors.text }]}>How It Works</Text>
            {[
              'Sign up and get your unique referral link',
              'Share with friends, family, or your audience',
              'Earn up to 30% commission on their trading fees',
              'Withdraw your earnings anytime to your wallet',
            ].map((step, i) => (
              <View key={i} style={styles.affiliateStep}>
                <View style={[styles.affiliateStepNum, { backgroundColor: '#F7931A' }]}>
                  <Text style={styles.affiliateStepNumText}>{i + 1}</Text>
                </View>
                <Text style={[styles.affiliateStepText, { color: colors.textSecondary }]}>{step}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity style={styles.affiliateBtn} activeOpacity={0.8} onPress={() => router.push('/invite' as never)}>
            <Text style={styles.affiliateBtnText}>Join Affiliate Program</Text>
            <ArrowRight size={16} color="#FFF" />
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { paddingBottom: 40 },
  heroGradient: { alignItems: 'center', paddingTop: 24, paddingBottom: 32, paddingHorizontal: 20 },
  logo: { width: 64, height: 64, borderRadius: 20, marginBottom: 16 },
  heroTitle: { fontSize: 28, fontWeight: '900' as const, marginBottom: 10, textAlign: 'center' as const },
  heroSub: { fontSize: 15, lineHeight: 22, textAlign: 'center' as const, maxWidth: 340 },
  section: { paddingHorizontal: 20, marginTop: 32 },
  sectionBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, alignSelf: 'flex-start', marginBottom: 12 },
  sectionBadgeText: { fontSize: 11, fontWeight: '800' as const, letterSpacing: 1 },
  sectionTitle: { fontSize: 24, fontWeight: '900' as const, lineHeight: 32, marginBottom: 10 },
  sectionDesc: { fontSize: 14, lineHeight: 22, marginBottom: 16 },
  quoteCard: { flexDirection: 'row', gap: 14, padding: 20, borderRadius: 16, borderWidth: 1, marginTop: 8 },
  quoteBar: { width: 4, borderRadius: 2, backgroundColor: '#F7931A' },
  quoteText: { fontSize: 16, fontWeight: '700' as const, lineHeight: 24, fontStyle: 'italic' as const, flex: 1 },
  valueCard: { flexDirection: 'row', padding: 16, borderRadius: 16, borderWidth: 1, gap: 14, marginBottom: 10 },
  valueIconWrap: { width: 48, height: 48, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  valueInfo: { flex: 1 },
  valueTitle: { fontSize: 16, fontWeight: '700' as const, marginBottom: 4 },
  valueDesc: { fontSize: 13, lineHeight: 19 },
  milestoneRow: { flexDirection: 'row', minHeight: 80 },
  milestoneLeft: { width: 28, alignItems: 'center' },
  milestoneDot: { width: 14, height: 14, borderRadius: 7, zIndex: 1 },
  milestoneLine: { width: 2, flex: 1, marginTop: -2 },
  milestoneCard: { flex: 1, marginLeft: 12, padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  milestoneYear: { fontSize: 13, fontWeight: '800' as const, marginBottom: 4 },
  milestoneEvent: { fontSize: 14, lineHeight: 20 },
  jobCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  jobInfo: { flex: 1 },
  jobTitle: { fontSize: 15, fontWeight: '700' as const, marginBottom: 4 },
  jobMeta: { fontSize: 12 },
  careerNote: { padding: 14, borderRadius: 12, borderWidth: 1, marginTop: 8 },
  careerNoteText: { fontSize: 13, lineHeight: 19, textAlign: 'center' as const },
  blogCard: { flexDirection: 'row', alignItems: 'center', padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8, gap: 12 },
  blogInfo: { flex: 1 },
  blogTag: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, alignSelf: 'flex-start', marginBottom: 6 },
  blogTagText: { fontSize: 10, fontWeight: '700' as const, color: '#F7931A' },
  blogTitle: { fontSize: 14, fontWeight: '700' as const, lineHeight: 20, marginBottom: 4 },
  blogDate: { fontSize: 11 },
  pressCard: { padding: 16, borderRadius: 14, borderWidth: 1, marginBottom: 8 },
  pressOutlet: { fontSize: 11, fontWeight: '800' as const, marginBottom: 6, letterSpacing: 0.5 },
  pressHeadline: { fontSize: 15, fontWeight: '600' as const, lineHeight: 22, marginBottom: 4 },
  pressDate: { fontSize: 11 },
  pressNote: { fontSize: 13, marginTop: 8, fontStyle: 'italic' as const },
  partnerTypes: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  partnerType: { padding: 16 },
  partnerTypeLabel: { fontSize: 15, fontWeight: '700' as const, marginBottom: 4 },
  partnerTypeDesc: { fontSize: 13 },
  affiliateCard: { padding: 20, borderRadius: 16, borderWidth: 1, marginBottom: 16 },
  affiliateTitle: { fontSize: 17, fontWeight: '800' as const, marginBottom: 16 },
  affiliateStep: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  affiliateStepNum: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  affiliateStepNumText: { color: '#FFF', fontSize: 13, fontWeight: '800' as const },
  affiliateStepText: { fontSize: 14, flex: 1, lineHeight: 20 },
  affiliateBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: '#F7931A', paddingVertical: 16, borderRadius: 14 },
  affiliateBtnText: { color: '#FFF', fontSize: 16, fontWeight: '800' as const },
});
