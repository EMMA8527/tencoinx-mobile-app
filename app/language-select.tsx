import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Animated,
  NativeModules,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { Globe, Check, ChevronRight } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { supportedLanguages } from '@/constants/translations';

const LANGUAGE_FLAGS: Record<string, string> = {
  en: '🇬🇧',
  fr: '🇫🇷',
  ar: '🇸🇦',
  sw: '🇰🇪',
  pt: '🇵🇹',
  am: '🇪🇹',
};

const LANGUAGE_NATIVE: Record<string, string> = {
  en: 'English',
  fr: 'Français',
  ar: 'العربية',
  sw: 'Kiswahili',
  pt: 'Português',
  am: 'አማርኛ',
};

function detectDeviceLanguage(): string {
  try {
    if (Platform.OS === 'web') {
      const nav = typeof navigator !== 'undefined' ? navigator.language : 'en';
      return nav?.split('-')[0] || 'en';
    }
    const locale =
      NativeModules.SettingsManager?.settings?.AppleLocale ||
      NativeModules.SettingsManager?.settings?.AppleLanguages?.[0] ||
      NativeModules.I18nManager?.localeIdentifier ||
      'en';
    return locale.split(/[-_]/)[0] || 'en';
  } catch {
    return 'en';
  }
}

export default function LanguageSelectScreen() {
  const { colors, setLanguage, language } = useTheme();
  const { setHasSeenLanguageSelect } = useAuth();
  const router = useRouter();
  const [selected, setSelected] = useState<string>(language);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    const deviceLang = detectDeviceLanguage();
    const supported = supportedLanguages.find(l => l.locale === deviceLang);
    if (supported) {
      setSelected(supported.locale);
    }
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  const handleSelect = useCallback((locale: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected(locale);
  }, []);

  const handleContinue = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLanguage(selected);
    setHasSeenLanguageSelect(true);
    router.replace('/auth/onboarding' as any);
  }, [selected, setLanguage, setHasSeenLanguageSelect, router]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.header}>
          <Image
            source={require('@/assets/images/logo.png')}
            style={styles.logo}
            contentFit="contain"
          />
          <View style={[styles.globeIcon, { backgroundColor: colors.primary + '15' }]}>
            <Globe size={28} color={colors.primary} />
          </View>
        </View>

        <Text style={[styles.title, { color: colors.text }]}>Choose Your Language</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Select your preferred language. You can change this later in settings.
        </Text>

        <View style={styles.languageList}>
          {supportedLanguages.map((lang) => {
            const isSelected = selected === lang.locale;
            return (
              <TouchableOpacity
                key={lang.locale}
                style={[
                  styles.languageItem,
                  {
                    backgroundColor: isSelected ? colors.primary + '12' : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    borderWidth: isSelected ? 1.5 : 1,
                  },
                ]}
                onPress={() => handleSelect(lang.locale)}
                activeOpacity={0.7}
                testID={`lang-${lang.locale}`}
              >
                <Text style={styles.langFlag}>{LANGUAGE_FLAGS[lang.locale] || '🌐'}</Text>
                <View style={styles.langInfo}>
                  <Text style={[styles.langName, { color: colors.text }]}>
                    {LANGUAGE_NATIVE[lang.locale] || lang.name}
                  </Text>
                  {lang.locale !== 'en' && (
                    <Text style={[styles.langNameEn, { color: colors.textSecondary }]}>{lang.name}</Text>
                  )}
                </View>
                {isSelected && (
                  <View style={[styles.checkCircle, { backgroundColor: colors.primary }]}>
                    <Check size={14} color="#FFF" strokeWidth={3} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.continueBtn, { backgroundColor: colors.primary }]}
            onPress={handleContinue}
            activeOpacity={0.8}
            testID="language-continue"
          >
            <Text style={styles.continueBtnText}>Continue</Text>
            <ChevronRight size={20} color="#FFF" />
          </TouchableOpacity>

          <Text style={[styles.autoDetect, { color: colors.textMuted }]}>
            Auto-detected from your device
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 70 : 50,
    paddingBottom: Platform.OS === 'ios' ? 48 : 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 32,
  },
  logo: {
    width: 48,
    height: 48,
    borderRadius: 14,
  },
  globeIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 30,
    fontWeight: '900' as const,
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: 28,
  },
  languageList: {
    flex: 1,
    gap: 10,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 16,
    gap: 14,
  },
  langFlag: {
    fontSize: 28,
  },
  langInfo: {
    flex: 1,
  },
  langName: {
    fontSize: 17,
    fontWeight: '700' as const,
  },
  langNameEn: {
    fontSize: 13,
    marginTop: 2,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
  },
  footer: {
    marginTop: 20,
    gap: 12,
  },
  continueBtn: {
    flexDirection: 'row',
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  continueBtnText: {
    color: '#FFF',
    fontSize: 17,
    fontWeight: '700' as const,
  },
  autoDetect: {
    fontSize: 13,
    textAlign: 'center' as const,
  },
});
