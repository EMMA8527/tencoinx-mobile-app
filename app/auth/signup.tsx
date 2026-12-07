import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Modal,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { Image } from "expo-image";
import {
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ChevronLeft,
  CheckSquare,
  Square,
  ChevronDown,
  Search,
  MapPin,
  Gift,
  ShieldCheck,
  AtSign,
  AlertCircle,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { useApi } from "@/contexts/ApiContext";
import NoticeModal from "@/components/NoticeModal";
import { FiatCurrenciesInfo } from "@/types/general";

export default function SignupScreen() {
  const { colors, setCurrency, setLanguage, t } = useTheme();
  const { signup, setPin, clearLocalAppData } = useAuth();
  const {
    fiatCurrencies,
    fiatCurrenciesLoading,
    fiatCurrenciesError,
    refetchFiatCurrencies,
  } = useApi();
  const router = useRouter();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [invitationCode, setInvitationCode] = useState("");
  const [username, setUsername] = useState("");
  const [usernameError, setUsernameError] = useState("");

  const [signupStep, setSignupStep] = useState<
    "form" | "email" | "phone" | "pin" | "confirmPin" | "done"
  >("form");
  const [emailCode, setEmailCode] = useState("");
  const [securityPin, setSecurityPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [selectedCountry, setSelectedCountry] =
    useState<FiatCurrenciesInfo | null>(null);

  // fiatCurrencies loads asynchronously (React Query). Seed the default
  // selection once data arrives, instead of reading fiatCurrencies[0] during
  // the initial render when the list is still empty.
  useEffect(() => {
    if (!selectedCountry && fiatCurrencies.length > 0) {
      setSelectedCountry(fiatCurrencies[0]);
    }
  }, [fiatCurrencies, selectedCountry]);
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");

  const [verifyGateVisible, setVerifyGateVisible] = useState(false);
  const [msgRes, setMsgRes] = useState<any | null>(null);
  const [stateSearch, setStateSearch] = useState("");

  const [otpPin, setOtpPin] = useState("");
  const [otpVerifying, setOtpVerifying] = useState(false);


  const filteredCountries = useMemo(
    () =>
      fiatCurrencies?.filter(
        (c: any) =>
          c.country.toLowerCase().includes(countrySearch.toLowerCase()) ||
          c.countryCode.toLowerCase().includes(countrySearch.toLowerCase()),
      ),
    [countrySearch, fiatCurrencies],
  );

  const handleCountrySelect = useCallback(
    (country: FiatCurrenciesInfo) => {
      setSelectedCountry(country);
      setPhone("");
      setCurrency({
        code: country.currencyCode,
        name: country.currencyName,
        symbol: country.symbol,
        flag: country.flag,
      });
      setLanguage(country.lang);
      setShowCountryPicker(false);
      setCountrySearch("");
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    },
    [setCurrency, setLanguage],
  );

  const fullPhone = selectedCountry?.phonePrefix + phone.replace(/\D/g, "");

  const handleSignup = useCallback(async () => {
    if (!selectedCountry) {
      Alert.alert("Select Country", "Please select your country.");
      return;
    }
    if (!firstName.trim()) {
      Alert.alert("Missing First Name", "Please enter your first name.");
      return;
    }
    if (!lastName.trim()) {
      Alert.alert("Missing Last Name", "Please enter your last name.");
      return;
    }
    if (!email.trim()) {
      Alert.alert("Missing Email", "Please enter your email address.");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("Missing Phone", "Please enter your phone number.");
      return;
    }
    if (!username.trim() || username.length < 4) {
      Alert.alert(
        "Invalid Username",
        "Username must be at least 4 characters.",
      );
      return;
    }
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
      Alert.alert(
        "Invalid Username",
        "Only letters, numbers, and underscores allowed.",
      );
      return;
    }
    if (password.length < 8) {
      Alert.alert("Weak Password", "Password must be at least 8 characters.");
      return;
    }
    if (password.length > 72) {
      Alert.alert("Weak Password", "Password must be no more than 72 characters.");
      return;
    }
    if (!/^(?=.*[A-Za-z])(?=.*\d).+$/.test(password)) {
      Alert.alert(
        "Weak Password",
        "Password must include at least one letter and one number.",
      );
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert("Password Mismatch", "Passwords do not match.");
      return;
    }
    if (!agreeTerms) {
      Alert.alert("Terms Required", "Please accept the Terms & Conditions.");
      return;
    }

    await clearLocalAppData();
    setSignupStep("pin"); // email
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [
    selectedCountry,
    firstName,
    lastName,
    email,
    phone,
    username,
    password,
    confirmPassword,
    agreeTerms,
    clearLocalAppData,
  ]);

  const handleVerifyEmail = useCallback(() => {
    if (emailCode.length !== 6) {
      Alert.alert(
        "Invalid Code",
        "Please enter the 6-digit code sent to your email.",
      );
      return;
    }
    setSignupStep("pin");
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [emailCode.length]);

  const handleVerifyPhone = useCallback(async () => {
    if (otpPin.length !== 6) {
      Alert.alert(
        "Invalid Code",
        "Please enter the 6-digit SMS verification code.",
      );
      return;
    }
    Alert.alert(
      "Phone Verification",
      "Complete phone verification from your profile after account creation.",
    );
  }, [otpPin]);

  const renderCountryItem = useCallback(
    ({ item }: { item: FiatCurrenciesInfo }) => (
      <TouchableOpacity
        style={[styles.pickerItem, { borderBottomColor: colors.border }]}
        onPress={() => handleCountrySelect(item)}
      >
        <Text style={styles.pickerFlag}>{item.flag}</Text>
        <View style={styles.pickerItemInfo}>
          <Text style={[styles.pickerItemName, { color: colors.text }]}>
            {item.country}
          </Text>
          <Text
            style={[styles.pickerItemCode, { color: colors.textSecondary }]}
          >
            {item.phonePrefix} · {item.currencyCode}
          </Text>
        </View>
        {selectedCountry?.countryCode === item.countryCode && (
          <View
            style={[styles.pickerCheck, { backgroundColor: colors.primary }]}
          >
            <Text style={styles.pickerCheckText}>✓</Text>
          </View>
        )}
      </TouchableOpacity>
    ),
    [colors, selectedCountry, handleCountrySelect],
  );

  const handleSetPin = useCallback(async () => {
    if (securityPin.length !== 4) {
      setPinError("PIN must be 4 digits");
      return;
    }
    setPinError("");
    setSignupStep("confirmPin");
  }, [securityPin]);

  const handleConfirmPin = useCallback(async () => {
    if (confirmPin.length !== 4) {
      setPinError("PIN must be 4 digits");
      return;
    }
    if (securityPin !== confirmPin) {
      setPinError("PINs do not match");
      return;
    }
    setPinError("");
    setIsSubmitting(true);
    try {
      const result = await signup({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email,
        phone: fullPhone,
        username: username.toLowerCase(),
        password,
        confirmPassword,
        country_id: selectedCountry?.id!,
        invitationCode,
        pin: securityPin,
        confirmPin,
      });

      if (result?.success) {
        // await setPin(securityPin);
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        setSignupStep("done");
      } else {
        setPinError(
          typeof result?.message === "string" && result.message.trim()
            ? result.message
            : "Unable to create your account. Please try again.",
        );
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error
          ? error.message
          : typeof error === "string"
            ? error
            : "An error occurred. Please try again.";
      setPinError(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }, [
    securityPin,
    confirmPin,
    firstName,
    lastName,
    email,
    fullPhone,
    password,
    confirmPassword,
    username,
    invitationCode,
    selectedCountry?.id,
    signup,
    // setPin,
  ]);

  if (signupStep === "pin") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              onPress={() => setSignupStep("phone")}
              style={styles.backBtn}
            >
              <ChevronLeft size={24} color={colors.text} />
            </TouchableOpacity>

            <View style={styles.headerSection}>
              <View
                style={[
                  styles.pinIconCircle,
                  { backgroundColor: colors.primary + "15" },
                ]}
              >
                <ShieldCheck size={40} color={colors.primary} />
              </View>
              <Text style={[styles.title, { color: colors.text }]}>
                Create Your Security PIN
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Set a 4-digit PIN to secure your TENCOINX account and authorize
                transactions.
              </Text>
            </View>

            <View
              style={[
                styles.inputGroup,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Lock size={20} color={colors.textMuted} />
              <TextInput
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    textAlign: "center" as const,
                    fontSize: 24,
                    letterSpacing: 12,
                  },
                ]}
                placeholder="• • • •"
                placeholderTextColor={colors.textMuted}
                value={securityPin}
                onChangeText={(t) => {
                  setSecurityPin(t.replace(/\D/g, ""));
                  setPinError("");
                }}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
                autoFocus
              />
            </View>

            {pinError ? (
              <Text style={[styles.pinErrorText, { color: colors.danger }]}>
                {pinError}
              </Text>
            ) : null}

            <View style={{ display: "none" }}>
              <Text style={[styles.pinInfoText, { color: colors.warning }]}>
                This PIN will be required for all transactions that move funds.
                Do not share it with anyone.
              </Text>
            </View>

            <TouchableOpacity
              style={[
                styles.signupBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: securityPin.length < 4 ? 0.6 : 1,
                },
              ]}
              onPress={handleSetPin}
              disabled={securityPin.length < 4}
            >
              <Text style={styles.signupBtnText}>Continue</Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  if (signupStep === "confirmPin") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.flex}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <TouchableOpacity
              onPress={() => setSignupStep("pin")}
              style={styles.backBtn}
            >
              <ChevronLeft size={24} color={colors.text} />
            </TouchableOpacity>
            <View style={styles.headerSection}>
              <View
                style={[
                  styles.pinIconCircle,
                  { backgroundColor: colors.primary + "15" },
                ]}
              >
                <ShieldCheck size={40} color={colors.primary} />
              </View>
              <Text style={[styles.title, { color: colors.text }]}>
                Confirm Your Security PIN
              </Text>
              <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
                Please re-enter your 4-digit PIN to confirm.
              </Text>
            </View>
            <View
              style={[
                styles.inputGroup,
                {
                  backgroundColor: colors.surface,
                  borderColor: pinError ? colors.danger + "80" : colors.border,
                },
              ]}
            >
              <Lock size={20} color={colors.textMuted} />
              <TextInput
                style={[
                  styles.input,
                  {
                    color: colors.text,
                    textAlign: "center" as const,
                    fontSize: 24,
                    letterSpacing: 12,
                  },
                ]}
                placeholder="• • • •"
                placeholderTextColor={colors.textMuted}
                value={confirmPin}
                onChangeText={(t) => {
                  setConfirmPin(t.replace(/\D/g, ""));
                  setPinError("");
                }}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry
                autoFocus
              />
            </View>
            {pinError ? (
              <Text style={[styles.pinErrorText, { color: colors.danger }]}>
                {pinError}
              </Text>
            ) : null}
            <TouchableOpacity
              style={[
                styles.signupBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isSubmitting || confirmPin.length < 4 ? 0.6 : 1,
                },
              ]}
              onPress={handleConfirmPin}
              disabled={isSubmitting || confirmPin.length < 4}
            >
              <Text style={styles.signupBtnText}>
                {isSubmitting ? "Creating Account..." : "Confirm PIN"}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  if (signupStep === "done") {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.doneWrap, { padding: 24 }]}>
          <View
            style={[
              styles.pinIconCircle,
              { backgroundColor: colors.success + "15" },
            ]}
          >
            <ShieldCheck size={42} color={colors.success} />
          </View>
          <Text
            style={[
              styles.title,
              { color: colors.text, textAlign: "center" as const },
            ]}
          >
            Account Successfully Created
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Welcome to TENCOINX. Your account is now active and ready to use.
          </Text>
          <TouchableOpacity
            style={[
              styles.signupBtn,
              { backgroundColor: colors.primary, width: "100%", marginTop: 25 },
            ]}
            onPress={() => router.replace("/auth/login" as any)}
          // onPress={() => router.replace("/(tabs)" as any)}
          >
            <Text style={styles.signupBtnText}>Go to Login</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[styles.scroll, { paddingBottom: 200 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.headerSection}>
            <Image
              source={require("@/assets/images/logo.png")}
              style={styles.logo}
              contentFit="contain"
            />
            <Text style={[styles.title, { color: colors.text }]}>
              {t("createAccount")}
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {t("joinTcx")}
            </Text>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
            {t("selectCountry")}
          </Text>
          <TouchableOpacity
            style={[
              styles.selector,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => setShowCountryPicker(true)}
          >
            <Text style={styles.selectorFlag}>{selectedCountry?.flag}</Text>
            <View style={styles.selectorInfo}>
              <Text style={[styles.selectorName, { color: colors.text }]}>
                {selectedCountry?.country ??
                  (fiatCurrenciesLoading ? "Loading countries..." : "Select Country")}
              </Text>
              {selectedCountry ? (
                <Text
                  style={[styles.selectorSub, { color: colors.textSecondary }]}
                >
                  {selectedCountry.currencyCode} · {selectedCountry.symbol} ·{" "}
                  {selectedCountry.phonePrefix}
                </Text>
              ) : null}
            </View>
            <ChevronDown size={20} color={colors.textMuted} />
          </TouchableOpacity>

          {selectedCountry && (
            <View
              style={[
                styles.currencyBadge,
                {
                  backgroundColor: colors.primary + "10",
                  borderColor: colors.primary + "30",
                },
              ]}
            >
              <Text
                style={[styles.currencyBadgeText, { color: colors.primary }]}
              >
                Currency: {selectedCountry.symbol} {selectedCountry.currencyCode} (
                {selectedCountry.currencyName})
              </Text>
            </View>
          )}

          <View style={{ height: 8 }} />

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Gift size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Invitation Code (optional)"
              placeholderTextColor={colors.textMuted}
              value={invitationCode}
              onChangeText={setInvitationCode}
              autoCapitalize="characters"
            />
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <User size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={t("firstName")}
              placeholderTextColor={colors.textMuted}
              value={firstName}
              onChangeText={setFirstName}
              autoComplete="given-name"
              autoCapitalize="words"
            />
          </View>
          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <User size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={t("lastName")}
              placeholderTextColor={colors.textMuted}
              value={lastName}
              onChangeText={setLastName}
              autoComplete="family-name"
              autoCapitalize="words"
            />
          </View>

          <View
            style={[
              styles.inputGroup,
              {
                backgroundColor: colors.surface,
                borderColor: usernameError
                  ? colors.danger + "80"
                  : colors.border,
              },
            ]}
          >
            <AtSign size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder="Create a Username"
              placeholderTextColor={colors.textMuted}
              value={username}
              onChangeText={(val) => {
                const cleaned = val.replace(/[^a-zA-Z0-9_]/g, "").toLowerCase();
                setUsername(cleaned);
                if (cleaned.length > 0 && cleaned.length < 4) {
                  setUsernameError("Username must be at least 4 characters");
                } else {
                  setUsernameError("");
                }
              }}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
            />
          </View>
          {usernameError ? (
            <View style={styles.usernameErrorRow}>
              <AlertCircle size={12} color={colors.danger} />
              <Text
                style={[styles.usernameErrorText, { color: colors.danger }]}
              >
                {usernameError}
              </Text>
            </View>
          ) : username.length >= 4 ? (
            <View style={styles.usernameWarningRow}>
              <AlertCircle size={12} color={colors.warning} />
              <Text
                style={[styles.usernameWarningText, { color: colors.warning }]}
              >
                This username is permanent and cannot be changed later.
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Mail size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={t("email")}
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Phone size={20} color={colors.textMuted} />
            <View
              style={[styles.phonePrefix, { borderRightColor: colors.border }]}
            >
              <Text style={styles.phonePrefixFlag}>
                {selectedCountry?.flag}
              </Text>
              <Text
                style={[
                  styles.phonePrefixText,
                  { color: colors.textSecondary },
                ]}
              >
                {selectedCountry?.phonePrefix}
              </Text>
            </View>
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={t("phone")}
              placeholderTextColor={colors.textMuted}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
            />
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Lock size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={`${t("password")} (min 8)`}
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              maxLength={72}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
              {showPassword ? (
                <EyeOff size={20} color={colors.textMuted} />
              ) : (
                <Eye size={20} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          <View
            style={[
              styles.inputGroup,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Lock size={20} color={colors.textMuted} />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              placeholder={t("confirmPassword")}
              placeholderTextColor={colors.textMuted}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showConfirmPassword}
            />
            <TouchableOpacity
              onPress={() => setShowConfirmPassword(!showConfirmPassword)}
            >
              {showConfirmPassword ? (
                <EyeOff size={20} color={colors.textMuted} />
              ) : (
                <Eye size={20} color={colors.textMuted} />
              )}
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.termsRow}
            onPress={() => setAgreeTerms(!agreeTerms)}
          >
            {agreeTerms ? (
              <CheckSquare size={22} color={colors.primary} />
            ) : (
              <Square size={22} color={colors.textMuted} />
            )}
            <Text style={[styles.termsText, { color: colors.textSecondary }]}>
              {t("termsAgree")}{" "}
              <Text style={{ color: colors.primary }}>
                {t("termsConditions")}
              </Text>{" "}
              &{" "}
              <Text style={{ color: colors.primary }}>
                {t("privacyPolicy")}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.signupBtn,
              {
                backgroundColor: colors.primary,
                opacity: isSubmitting ? 0.6 : 1,
              },
            ]}
            onPress={handleSignup}
            // onPress={() => setVerifyGateVisible(true)}
            disabled={isSubmitting}
          >
            <Text style={styles.signupBtnText}>
              {isSubmitting
                ? "Creating..."
                : t("createAccount")}
            </Text>
          </TouchableOpacity>

          <View style={styles.loginRow}>
            <Text style={[styles.loginText, { color: colors.textSecondary }]}>
              {t("alreadyAccount")}{" "}
            </Text>
            <TouchableOpacity onPress={() => router.push('/auth/login')}>
              <Text style={[styles.loginLink, { color: colors.primary }]}>
                {t("signIn")}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>

      <View style={{ display: "none" }}>
        <View
          style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}
        >
          <View
            style={[
              styles.otpModalContent,
              { backgroundColor: colors.background },
            ]}
          >
            <Text style={[styles.otpTitle, { color: colors.text }]}>
              Verify Your Phone
            </Text>
            <Text style={[styles.otpSub, { color: colors.textSecondary }]}>
              Enter the 6-digit code sent to {fullPhone}.
            </Text>
            <TextInput
              style={[
                styles.otpInput,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder="Enter OTP"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={6}
              value={otpPin}
              onChangeText={setOtpPin}
              autoFocus
            />
            <TouchableOpacity
              style={[
                styles.otpVerifyBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: otpPin.length >= 4 ? 1 : 0.5,
                },
              ]}
              onPress={handleVerifyPhone}
              disabled={otpPin.length < 4 || otpVerifying}
            >
              <Text style={styles.otpVerifyText}>
                {otpVerifying ? "Verifying..." : "Verify & Create Account"}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.otpResendBtn}
              onPress={() => {
                void handleSignup();
              }}
            >
              <Text style={[styles.otpResendText, { color: colors.primary }]}>
                Resend Code
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setOtpPin("");
              }}
            >
              <Text
                style={[styles.otpCancelText, { color: colors.textSecondary }]}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <NoticeModal
        visible={verifyGateVisible}
        onClose={() => setVerifyGateVisible(false)}
        title={msgRes?.title}
        message={msgRes?.message}
        variant="danger"
        // primaryLabel="Verify now"
        // onPrimary={() => {
        //   setVerifyGateVisible(false);
        //   // router.push('/kyc-verification/verify-country' as never);
        // }}
        secondaryLabel="Try again"
        onSecondary={() => setVerifyGateVisible(false)}
        showDismiss={false}
      />

      <Modal visible={showCountryPicker} animationType="slide" transparent>
        <View
          style={[styles.modalOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}
        >
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.background },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {t("selectCountry")}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowCountryPicker(false);
                  setCountrySearch("");
                }}
              >
                <Text style={[styles.modalClose, { color: colors.primary }]}>
                  Done
                </Text>
              </TouchableOpacity>
            </View>
            <View
              style={[
                styles.searchBar,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <Search size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                placeholder="Search country..."
                placeholderTextColor={colors.textMuted}
                value={countrySearch}
                onChangeText={setCountrySearch}
                autoCorrect={false}
              />
            </View>
            <FlatList
              data={filteredCountries}
              renderItem={renderCountryItem}
              keyExtractor={(item) => item.id ?? item.countryCode}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={styles.pickerEmpty}>
                  <Text style={[styles.pickerEmptyText, { color: colors.textSecondary }]}>
                    {fiatCurrenciesLoading
                      ? "Loading countries..."
                      : fiatCurrenciesError
                        ? "Couldn't load countries."
                        : "No countries found."}
                  </Text>
                  {fiatCurrenciesError && !fiatCurrenciesLoading ? (
                    <TouchableOpacity onPress={() => void refetchFiatCurrencies()}>
                      <Text style={[styles.otpResendText, { color: colors.primary }]}>
                        Try again
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              }
            />
          </View>
        </View>
      </Modal>

    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  flex: { flex: 1 },
  scroll: { padding: 24, paddingTop: 60 },
  backBtn: { width: 44, height: 44, justifyContent: "center", marginBottom: 8 },
  headerSection: { alignItems: "center", marginBottom: 24 },
  logo: { width: 80, height: 80, borderRadius: 20, marginBottom: 16 },
  title: { fontSize: 28, fontWeight: "800" as const },
  subtitle: {
    fontSize: 15,
    marginTop: 8,
    lineHeight: 22,
    textAlign: "center" as const,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: "600" as const,
    marginBottom: 8,
    marginTop: 4,
  },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    marginBottom: 10,
  },
  selectorFlag: { fontSize: 28 },
  selectorDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  selectorInfo: { flex: 1 },
  selectorName: { fontSize: 16, fontWeight: "700" as const },
  selectorSub: { fontSize: 13, marginTop: 2 },
  currencyBadge: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 4,
  },
  currencyBadgeText: {
    fontSize: 13,
    fontWeight: "600" as const,
    textAlign: "center" as const,
  },
  inputGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 14,
  },
  input: { flex: 1, fontSize: 16 },
  phonePrefix: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingRight: 12,
    borderRightWidth: 1,
    marginRight: 4,
  },
  phonePrefixFlag: { fontSize: 16 },
  phonePrefixText: { fontSize: 14, fontWeight: "600" as const },
  termsRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    marginVertical: 20,
  },
  termsText: { flex: 1, fontSize: 14, lineHeight: 20 },
  signupBtn: {
    height: 56,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  signupBtnText: { color: "#FFFFFF", fontSize: 17, fontWeight: "700" as const },
  otpModalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 28,
    alignItems: "center",
  },
  otpTitle: { fontSize: 22, fontWeight: "800" as const, marginBottom: 8 },
  otpSub: {
    fontSize: 14,
    textAlign: "center" as const,
    lineHeight: 20,
    marginBottom: 24,
  },
  otpInput: {
    width: "100%",
    height: 56,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 20,
    fontSize: 24,
    fontWeight: "700" as const,
    textAlign: "center" as const,
    letterSpacing: 8,
  },
  otpVerifyBtn: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 20,
  },
  otpVerifyText: { color: "#FFF", fontSize: 16, fontWeight: "700" as const },
  otpResendBtn: { paddingVertical: 14 },
  otpResendText: { fontSize: 15, fontWeight: "600" as const },
  otpCancelText: { fontSize: 14, paddingVertical: 8 },
  loginRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
  loginText: { fontSize: 15 },
  loginLink: { fontSize: 15, fontWeight: "700" as const },
  modalOverlay: { flex: 1, justifyContent: "flex-end" },
  modalContent: {
    maxHeight: "80%",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  modalTitle: { fontSize: 18, fontWeight: "700" as const },
  modalClose: { fontSize: 16, fontWeight: "600" as const },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 20,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  searchInput: { flex: 1, fontSize: 15 },
  pickerItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: 0.5,
  },
  pickerFlag: { fontSize: 28 },
  pickerDot: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: "center",
    alignItems: "center",
  },
  pickerItemInfo: { flex: 1 },
  pickerItemName: { fontSize: 16, fontWeight: "600" as const },
  pickerItemCode: { fontSize: 13, marginTop: 2 },
  pickerCheck: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
  },
  pickerCheckText: { color: "#FFF", fontSize: 14, fontWeight: "700" as const },
  pickerEmpty: { alignItems: "center", paddingVertical: 32, gap: 8 },
  pickerEmptyText: { fontSize: 14 },
  pinIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  pinErrorText: {
    fontSize: 13,
    fontWeight: "600" as const,
    marginTop: -6,
    marginBottom: 8,
    marginLeft: 4,
  },
  pinInfoBox: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    marginBottom: 8,
  },
  pinInfoText: { fontSize: 13, lineHeight: 18 },
  doneWrap: { flex: 1, justifyContent: "center", alignItems: "center" },
  usernameErrorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
  },
  usernameErrorText: { fontSize: 12, fontWeight: "500" as const },
  usernameWarningRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: -8,
    marginBottom: 8,
    marginLeft: 4,
  },
  usernameWarningText: { fontSize: 11, fontWeight: "500" as const },
});
