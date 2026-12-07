import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  TextInput,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X, Star, Send } from 'lucide-react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/contexts/ThemeContext';

interface AppReviewModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (rating: number, comment: string) => void;
}

const STAR_LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

export default React.memo(function AppReviewModal({
  visible,
  onClose,
  onSubmit,
}: AppReviewModalProps) {
  const { colors } = useTheme();
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const logoRotate = useRef(new Animated.Value(0)).current;
  const starAnims = useRef([
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
    new Animated.Value(0),
  ]).current;
  const successScale = useRef(new Animated.Value(0)).current;
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setRating(0);
      setComment('');
      setSubmitted(false);
      scaleAnim.setValue(0);
      fadeAnim.setValue(0);
      logoRotate.setValue(0);
      successScale.setValue(0);
      starAnims.forEach(a => a.setValue(0));

      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 60,
          friction: 8,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(logoRotate, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.back(1.5)),
          useNativeDriver: true,
        }),
      ]).start(() => {
        Animated.stagger(80, starAnims.map(a =>
          Animated.spring(a, {
            toValue: 1,
            tension: 120,
            friction: 6,
            useNativeDriver: true,
          })
        )).start();
      });

      const shimmer = Animated.loop(
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 2000,
          easing: Easing.linear,
          useNativeDriver: true,
        })
      );
      shimmer.start();
      return () => shimmer.stop();
    }
  }, [visible]);

  const handleStarPress = useCallback((star: number) => {
    setRating(star);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, []);

  const handleSubmit = useCallback(() => {
    if (rating === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSubmitted(true);
    Animated.spring(successScale, {
      toValue: 1,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start();
    onSubmit(rating, comment);
    setTimeout(() => {
      onClose();
    }, 1800);
  }, [rating, comment, onSubmit, onClose, successScale]);

  const logoSpin = logoRotate.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const shimmerTranslate = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-200, 200],
  });

  return (
    <Modal visible={visible} animationType="none" transparent>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Animated.View style={[styles.overlay, { backgroundColor: 'rgba(0,0,0,0.65)', opacity: fadeAnim }]}>
          <Animated.View
            style={[
              styles.container,
              {
                backgroundColor: colors.background,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.shimmerOverlay,
                {
                  transform: [{ translateX: shimmerTranslate }],
                  opacity: 0.06,
                },
              ]}
            />

            <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
              <X size={20} color={colors.textMuted} />
            </TouchableOpacity>

            {!submitted ? (
              <>
                <View style={styles.logoSection}>
                  <Animated.View
                    style={[
                      styles.logoBg,
                      {
                        backgroundColor: colors.primary,
                        transform: [{ rotate: logoSpin }],
                      },
                    ]}
                  >
                    <View style={styles.logoInner}>
                      <Text style={styles.logoLetter}>T</Text>
                    </View>
                  </Animated.View>
                  <Text style={[styles.brandName, { color: colors.text }]}>TencoinX</Text>
                  <View style={[styles.brandTagline, { backgroundColor: colors.primary + '12' }]}>
                    <Text style={[styles.taglineText, { color: colors.primary }]}>Your Crypto Companion</Text>
                  </View>
                </View>

                <Text style={[styles.title, { color: colors.text }]}>Enjoying TencoinX?</Text>
                <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                  We'd love to hear your feedback. Rate your experience!
                </Text>

                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((star, index) => (
                    <Animated.View
                      key={star}
                      style={{
                        transform: [
                          { scale: starAnims[index] },
                          {
                            translateY: starAnims[index].interpolate({
                              inputRange: [0, 1],
                              outputRange: [20, 0],
                            }),
                          },
                        ],
                      }}
                    >
                      <TouchableOpacity
                        onPress={() => handleStarPress(star)}
                        style={styles.starBtn}
                        activeOpacity={0.7}
                      >
                        <Star
                          size={40}
                          color={star <= rating ? '#FFB800' : colors.border}
                          fill={star <= rating ? '#FFB800' : 'transparent'}
                          strokeWidth={1.5}
                        />
                      </TouchableOpacity>
                    </Animated.View>
                  ))}
                </View>

                {rating > 0 && (
                  <View style={[styles.ratingLabel, { backgroundColor: '#FFB800' + '15' }]}>
                    <Text style={[styles.ratingLabelText, { color: '#FFB800' }]}>
                      {STAR_LABELS[rating]}
                    </Text>
                  </View>
                )}

                <View style={[styles.commentBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <TextInput
                    style={[styles.commentInput, { color: colors.text }]}
                    placeholder="Tell us more about your experience..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    maxLength={300}
                    value={comment}
                    onChangeText={setComment}
                    textAlignVertical="top"
                  />
                  <Text style={[styles.charCount, { color: colors.textMuted }]}>{comment.length}/300</Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.submitBtn,
                    {
                      backgroundColor: rating > 0 ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={handleSubmit}
                  disabled={rating === 0}
                  activeOpacity={0.8}
                >
                  <Send size={18} color="#FFFFFF" />
                  <Text style={styles.submitBtnText}>Submit Review</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={onClose}>
                  <Text style={[styles.skipText, { color: colors.textMuted }]}>Maybe Later</Text>
                </TouchableOpacity>
              </>
            ) : (
              <Animated.View style={[styles.successView, { transform: [{ scale: successScale }] }]}>
                <View style={[styles.successCircle, { backgroundColor: colors.success + '15' }]}>
                  <View style={[styles.successCircleInner, { backgroundColor: colors.success }]}>
                    <Text style={styles.successEmoji}>🎉</Text>
                  </View>
                </View>
                <Text style={[styles.successTitle, { color: colors.text }]}>Thank You!</Text>
                <Text style={[styles.successSub, { color: colors.textSecondary }]}>
                  Your review helps us improve TencoinX for everyone.
                </Text>
                <View style={styles.successStars}>
                  {[1, 2, 3, 4, 5].map(star => (
                    <Star
                      key={star}
                      size={28}
                      color={star <= rating ? '#FFB800' : colors.border}
                      fill={star <= rating ? '#FFB800' : 'transparent'}
                      strokeWidth={1.5}
                    />
                  ))}
                </View>
              </Animated.View>
            )}
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

const styles = StyleSheet.create({
  keyboardView: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  container: {
    width: '100%',
    borderRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    alignItems: 'center',
    overflow: 'hidden',
  },
  shimmerOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: 100,
    backgroundColor: '#FFFFFF',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 10,
  },
  logoSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoBg: {
    width: 72,
    height: 72,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  logoInner: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoLetter: {
    fontSize: 32,
    fontWeight: '900' as const,
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800' as const,
    letterSpacing: -0.5,
  },
  brandTagline: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 12,
  },
  taglineText: {
    fontSize: 12,
    fontWeight: '600' as const,
  },
  title: {
    fontSize: 20,
    fontWeight: '700' as const,
    textAlign: 'center' as const,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center' as const,
    lineHeight: 20,
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  starsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
  },
  starBtn: {
    padding: 4,
  },
  ratingLabel: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 20,
  },
  ratingLabelText: {
    fontSize: 14,
    fontWeight: '700' as const,
  },
  commentBox: {
    width: '100%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 20,
    minHeight: 100,
  },
  commentInput: {
    fontSize: 14,
    lineHeight: 20,
    minHeight: 70,
  },
  charCount: {
    fontSize: 11,
    textAlign: 'right' as const,
    marginTop: 4,
  },
  submitBtn: {
    flexDirection: 'row',
    width: '100%',
    height: 52,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700' as const,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '500' as const,
    paddingVertical: 6,
  },
  successView: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  successCircleInner: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successEmoji: {
    fontSize: 36,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800' as const,
    marginBottom: 8,
  },
  successSub: {
    fontSize: 14,
    textAlign: 'center' as const,
    lineHeight: 20,
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  successStars: {
    flexDirection: 'row',
    gap: 6,
  },
});
