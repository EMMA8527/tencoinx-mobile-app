import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Stack, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  ShieldCheck,
  ShieldAlert,
  Clock,
  Phone,
  ArrowRight,
  RefreshCw,
  HelpCircle,
  ChevronLeft,
  Lock,
  CheckCircle2,
  AlertTriangle,
  X,
  ExternalLink,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { DojahVerificationModal } from "@/components/verification";

export default function VerificationScreen() {
  const { colors } = useTheme();
  const { user, userProfile, verification, isVerified: authIsVerified, refreshUserProfile } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [showDojahModal, setShowDojahModal] = useState(false);
  const [showPhoneRequiredModal, setShowPhoneRequiredModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Phone verification status (KYC Level 1)
  const isPhoneVerified = useMemo(() => {
    return Boolean(
      userProfile?.profile?.phoneVerified ||
      (userProfile?.profile?.kycLevel ?? 0) >= 1
    )
  }, [userProfile]);

  // Determine effective KYC status
  const normalizedStatus = useMemo(() => {
    if (userProfile?.profile?.identityVerified || authIsVerified) {
      return "verified";
    }
    if (userProfile?.profile?.idVerificationIsProcessing) {
      return "pending";
    }
    if (userProfile?.profile?.kycStatus === "FAILED" || userProfile?.profile?.kycStatus === "REJECTED") {
      return "failed";
    }
    return "unverified";
  }, [userProfile, verification, authIsVerified]);

  console.log({
    normalizedStatus
  })

  // Specific failure reason from backend
  const failureReason = useMemo(() => {
    return (
      userProfile?.profile?.reviewMessage ||
      userProfile?.profile?.idVerificationMsg ||
      "Your documents could not be verified. Please ensure the information on your ID matches your registered account details and try again."
    );
  }, [userProfile]);

  // Pull to refresh user status
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await refreshUserProfile();
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshUserProfile]);

  // Start verification handler
  const handleStartVerification = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Enforce Level 1 Phone verification first
    if (!isPhoneVerified) {
      setShowPhoneRequiredModal(true);
      return;
    }

    setShowDojahModal(true);
  }, [isPhoneVerified]);

  // Navigate to phone verification
  const handleGoToPhoneVerification = useCallback(() => {
    setShowPhoneRequiredModal(false);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/profile/verify-phone" as any);
  }, [router]);

  // Navigate to support
  const handleContactSupport = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push("/support/contact-support" as any);
  }, [router]);

  // Auto-show phone popup on initial mount if phone is not verified and user hasn't verified KYC
  useEffect(() => {
    if (!isPhoneVerified && normalizedStatus === "unverified") {
      const timer = setTimeout(() => {
        setShowPhoneRequiredModal(true);
      }, 400);
      return () => clearTimeout(timer);
    }
  }, [isPhoneVerified, normalizedStatus]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ headerShown: false }} />

      {/* Header Bar */}
      <View style={[styles.headerBar, { paddingTop: Math.max(insets.top, 16) }]}>
        <TouchableOpacity
          style={[styles.backBtn, { backgroundColor: colors.surface }]}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <ChevronLeft size={22} color={colors.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: colors.text }]}>Identity Verification</Text>
        <TouchableOpacity
          style={[styles.helpBtn, { backgroundColor: colors.surface }]}
          onPress={handleContactSupport}
          activeOpacity={0.7}
        >
          <HelpCircle size={20} color={colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Step 1 Indicator: Phone Verification (KYC Level 1) */}
        <View
          style={[
            styles.stepCard,
            {
              backgroundColor: colors.surface,
              borderColor: isPhoneVerified ? `${colors.success}30` : colors.border,
            },
          ]}
        >
          <View style={styles.stepHeader}>
            <View
              style={[
                styles.stepIconBox,
                { backgroundColor: isPhoneVerified ? `${colors.success}15` : `${colors.warning}15` },
              ]}
            >
              <Phone size={18} color={isPhoneVerified ? colors.success : colors.warning} />
            </View>
            <View style={styles.stepInfo}>
              <View style={styles.stepTitleRow}>
                <Text style={[styles.stepTitle, { color: colors.text }]}>Level 1: Phone Verification</Text>
                {isPhoneVerified ? (
                  <View style={[styles.statusPill, { backgroundColor: `${colors.success}15` }]}>
                    <CheckCircle2 size={12} color={colors.success} />
                    <Text style={[styles.statusPillText, { color: colors.success }]}>Verified</Text>
                  </View>
                ) : (
                  <View style={[styles.statusPill, { backgroundColor: `${colors.warning}15` }]}>
                    <AlertTriangle size={12} color={colors.warning} />
                    <Text style={[styles.statusPillText, { color: colors.warning }]}>Required</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.stepDesc, { color: colors.textSecondary }]}>
                {isPhoneVerified
                  ? "Your mobile number has been verified."
                  : "Required before advancing to identity verification."}
              </Text>
            </View>
          </View>

          {!isPhoneVerified && (
            <TouchableOpacity
              style={[styles.stepActionBtn, { backgroundColor: colors.primary }]}
              onPress={handleGoToPhoneVerification}
              activeOpacity={0.85}
            >
              <Text style={styles.stepActionBtnText}>Verify Phone Number</Text>
              <ArrowRight size={16} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>

        {isPhoneVerified && (
          <View>
            {/* ==================================================================== */}
            {/* CASE 1: VERIFICATION FAILED */}
            {/* ==================================================================== */}
            {normalizedStatus === "failed" && (
              <View style={[styles.card, styles.failedCard, { backgroundColor: colors.surface, borderColor: `${colors.danger}40` }]}>
                <View style={[styles.statusIconCircle, { backgroundColor: `${colors.danger}15` }]}>
                  <ShieldAlert size={36} color={colors.danger} />
                </View>

                <Text style={[styles.cardTitle, { color: colors.text }]}>Verification Failed</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                  Action Required to Complete Verification
                </Text>

                <View style={[styles.reasonBox, { backgroundColor: `${colors.danger}08`, borderColor: `${colors.danger}20` }]}>
                  <Text style={[styles.reasonLabel, { color: colors.danger }]}>Reason for Rejection:</Text>
                  <Text style={[styles.reasonText, { color: colors.text }]}>{failureReason}</Text>
                </View>

                <View style={styles.actionsContainer}>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                    onPress={handleStartVerification}
                    activeOpacity={0.85}
                  >
                    <RefreshCw size={18} color="#FFF" />
                    <Text style={styles.primaryBtnText}>Try Again</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.secondaryBtn, { borderColor: colors.border }]}
                    onPress={handleContactSupport}
                    activeOpacity={0.7}
                  >
                    <HelpCircle size={18} color={colors.textSecondary} />
                    <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>Contact Support</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* ==================================================================== */}
            {/* CASE 2: VERIFICATION PENDING */}
            {/* ==================================================================== */}
            {normalizedStatus === "pending" && (
              <View style={[styles.card, styles.pendingCard, { backgroundColor: colors.surface, borderColor: `${colors.warning}40` }]}>
                <View style={[styles.statusIconCircle, { backgroundColor: `${colors.warning}15` }]}>
                  <Clock size={36} color={colors.warning} />
                </View>

                <Text style={[styles.cardTitle, { color: colors.text }]}>Verification Pending</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                  Your documents are currently being processed
                </Text>

                <View style={[styles.noticeBox, { backgroundColor: `${colors.warning}08`, borderColor: `${colors.warning}20` }]}>
                  <Text style={[styles.noticeText, { color: colors.text }]}>
                    Verifications are usually processed within minutes. If it&apos;s taking too long, please contact support.
                  </Text>
                </View>

                <View style={styles.actionsContainer}>
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
                    onPress={handleContactSupport}
                    activeOpacity={0.85}
                  >
                    <HelpCircle size={18} color="#FFF" />
                    <Text style={styles.primaryBtnText}>Contact Support</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.secondaryBtn, { borderColor: colors.border }]}
                    onPress={handleRefresh}
                    activeOpacity={0.7}
                    disabled={isRefreshing}
                  >
                    {isRefreshing ? (
                      <ActivityIndicator size="small" color={colors.textSecondary} />
                    ) : (
                      <>
                        <RefreshCw size={18} color={colors.textSecondary} />
                        <Text style={[styles.secondaryBtnText, { color: colors.textSecondary }]}>Refresh Status</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* ==================================================================== */}
            {/* CASE 3: VERIFICATION VERIFIED */}
            {/* ==================================================================== */}
            {normalizedStatus === "verified" && (
              <View style={[styles.card, styles.verifiedCard, { backgroundColor: colors.surface, borderColor: `${colors.success}40` }]}>
                <View style={[styles.statusIconCircle, { backgroundColor: `${colors.success}15` }]}>
                  <ShieldCheck size={36} color={colors.success} />
                </View>

                <Text style={[styles.cardTitle, { color: colors.text }]}>Identity Verified</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                  Level 2 KYC Verification Complete
                </Text>

                <View style={[styles.noticeBox, { backgroundColor: `${colors.success}08`, borderColor: `${colors.success}20` }]}>
                  <Text style={[styles.noticeText, { color: colors.text }]}>
                    Your identity has been verified. All Tier 2 features, high limits, and virtual accounts are active.
                  </Text>
                </View>

                <TouchableOpacity
                  style={[styles.primaryBtn, { backgroundColor: colors.primary, marginTop: 20 }]}
                  onPress={() => router.back()}
                  activeOpacity={0.85}
                >
                  <Text style={styles.primaryBtnText}>Back to Dashboard</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* ==================================================================== */}
            {/* CASE 4: UNVERIFIED (Ready to start) */}
            {/* ==================================================================== */}
            {normalizedStatus === "unverified" && (
              <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <View style={[styles.statusIconCircle, { backgroundColor: `${colors.primary}15` }]}>
                  <ShieldCheck size={36} color={colors.primary} />
                </View>

                <Text style={[styles.cardTitle, { color: colors.text }]}>Level 2: Identity Verification</Text>
                <Text style={[styles.cardSubtitle, { color: colors.textSecondary }]}>
                  Verify with Government ID &amp; Selfie Liveness
                </Text>

                <View style={styles.bulletList}>
                  <View style={styles.bulletItem}>
                    <CheckCircle2 size={16} color={colors.primary} />
                    <Text style={[styles.bulletText, { color: colors.text }]}>
                      Valid Government-issued ID (Passport, NIN, Voter&apos;s Card, Driver&apos;s License)
                    </Text>
                  </View>
                  <View style={styles.bulletItem}>
                    <CheckCircle2 size={16} color={colors.primary} />
                    <Text style={[styles.bulletText, { color: colors.text }]}>
                      Quick 10-second selfie liveness check
                    </Text>
                  </View>
                  <View style={styles.bulletItem}>
                    <CheckCircle2 size={16} color={colors.primary} />
                    <Text style={[styles.bulletText, { color: colors.text }]}>
                      Instant automated verification
                    </Text>
                  </View>
                </View>

                <View style={styles.securityRow}>
                  <Lock size={12} color={colors.success} />
                  <Text style={[styles.securityText, { color: colors.textSecondary }]}>
                    256-Bit SSL Encrypted · Bank-Grade Security
                  </Text>
                </View>

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: isPhoneVerified ? colors.primary : colors.textMuted },
                  ]}
                  onPress={handleStartVerification}
                  activeOpacity={0.85}
                >
                  <ShieldCheck size={18} color="#FFF" />
                  <Text style={styles.primaryBtnText}>Start Verification</Text>
                </TouchableOpacity>

                {!isPhoneVerified && (
                  <Text style={[styles.footnoteText, { color: colors.warning }]}>
                    * Complete Level 1 Phone Verification first to enable identity verification.
                  </Text>
                )}
              </View>
            )}

          </View>
        )}
      </ScrollView>

      {/* ==================================================================== */}
      {/* PHONE VERIFICATION REQUIRED POPUP MODAL */}
      {/* ==================================================================== */}
      <Modal
        visible={showPhoneRequiredModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowPhoneRequiredModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setShowPhoneRequiredModal(false)}
              activeOpacity={0.7}
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <View style={[styles.modalIconCircle, { backgroundColor: `${colors.warning}15` }]}>
              <Phone size={32} color={colors.warning} />
            </View>

            <Text style={[styles.modalTitle, { color: colors.text }]}>Phone Verification Required</Text>
            <Text style={[styles.modalDesc, { color: colors.textSecondary }]}>
              Level 1 Phone Verification is required before you can start identity verification (Level 2). Please verify your phone number first.
            </Text>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: colors.primary, width: "100%" }]}
                onPress={handleGoToPhoneVerification}
                activeOpacity={0.85}
              >
                <Text style={styles.primaryBtnText}>Verify Phone Number</Text>
                <ArrowRight size={18} color="#FFF" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.modalDismissBtn]}
                onPress={() => setShowPhoneRequiredModal(false)}
                activeOpacity={0.7}
              >
                <Text style={[styles.modalDismissText, { color: colors.textSecondary }]}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================================================================== */}
      {/* DOJAH VERIFICATION MODAL */}
      {/* ==================================================================== */}
      <DojahVerificationModal
        visible={showDojahModal}
        onClose={() => setShowDojahModal(false)}
        onSuccess={() => {
          setShowDojahModal(false);
          void refreshUserProfile();
        }}
        onError={() => {
          setShowDojahModal(false);
          void refreshUserProfile();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "700",
  },
  helpBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  stepCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 20,
  },
  stepHeader: {
    flexDirection: "row",
    alignItems: "center",
  },
  stepIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  stepInfo: {
    flex: 1,
  },
  stepTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 15,
    fontWeight: "600",
  },
  stepDesc: {
    fontSize: 13,
    lineHeight: 18,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  stepActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    marginTop: 14,
  },
  stepActionBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "600",
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  failedCard: {},
  pendingCard: {},
  verifiedCard: {},
  statusIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 6,
  },
  cardSubtitle: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
  },
  reasonBox: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 24,
  },
  reasonLabel: {
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    marginBottom: 4,
  },
  reasonText: {
    fontSize: 14,
    lineHeight: 20,
  },
  noticeBox: {
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    marginBottom: 24,
  },
  noticeText: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
  },
  bulletList: {
    width: "100%",
    gap: 12,
    marginBottom: 20,
  },
  bulletItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  securityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 22,
  },
  securityText: {
    fontSize: 12,
    fontWeight: "500",
  },
  actionsContainer: {
    width: "100%",
    gap: 12,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 52,
    borderRadius: 14,
    width: "100%",
  },
  primaryBtnText: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    width: "100%",
  },
  secondaryBtnText: {
    fontSize: 15,
    fontWeight: "600",
  },
  footnoteText: {
    fontSize: 12,
    textAlign: "center",
    marginTop: 12,
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalContent: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
  },
  modalCloseBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  modalIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    marginTop: 8,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    marginBottom: 24,
  },
  modalActions: {
    width: "100%",
    alignItems: "center",
    gap: 12,
  },
  modalDismissBtn: {
    paddingVertical: 8,
  },
  modalDismissText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
