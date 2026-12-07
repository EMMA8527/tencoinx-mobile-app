import React, { useState, useMemo, useCallback, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { Stack } from "expo-router";
import {
  Building2,
  Smartphone,
  Plus,
  Trash2,
  CheckCircle,
  X,
  Search,
  ChevronDown,
  ShieldCheck,
  AlertCircle,
} from "lucide-react-native";
import * as Haptics from "expo-haptics";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import { formatUserName } from "@/utils";
import { BankInfo, PaymentMethod } from "@/types/general";
import NoticeModal from "@/components/NoticeModal";
import { capitalizeWords } from "@/utils/helper";
import { showMessage } from "react-native-flash-message";
import { isNameMatch } from "@/utils/profile";
import { usePayApi } from "@/contexts/app/PayApiContext";
import { PaymentMethods } from "@/types/pay.types";

export default function PaymentMethodsScreen() {
  const { colors } = useTheme();
  const { userProfile, userLocation } = useAuth();
  const {
    userPayoutAccountsQuery,
    getBanksList,
    getMobileMoneyList,
    banksResolve,
    addBank,
    addBankLoading,
    deleteBank,
    addMobileMoney,
    addMobileMoneyLoading,
  } = usePayApi();

  const [methods, setMethods] = useState<PaymentMethod[]>([]);
  const [showAdd, setShowAdd] = useState(false);
  const [addType, setAddType] = useState<PaymentMethods>(PaymentMethods.BANK);
  const [selectedBank, setSelectedBank] = useState<BankInfo | null>(null);
  const [selectedMobileMoneyNetwork, setSelectedMobileMoneyNetwork] = useState<any>(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [showBankPicker, setShowBankPicker] = useState(false);
  const [showMobileMoneyPicker, setShowMobileMoneyPicker] = useState(false);
  const [banks, setBanks] = useState<any>(null);
  const [mobileMoneyNetworks, setMobileMoneyNetworks] = useState<any>(null);
  const [bankSearch, setBankSearch] = useState("");
  const [mobileMoneySearch, setMobileMoneySearch] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifiedName, setVerifiedName] = useState("");
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [isAccountVerified, setIsAccountVerified] = useState(false);

  const [verifyGateVisible, setVerifyGateVisible] = useState(false);
  const [msgRes, setMsgRes] = useState<any | null>(null);

  const fetchAccounts = useCallback(async () => {
    try {
      const res = await userPayoutAccountsQuery() as any;
      const accounts = res?.data ?? res ?? [];
      if (Array.isArray(accounts)) {
        setMethods(accounts.map((obj: any) => ({ ...obj, verified: true })));
      }
    } catch (err) {
      console.error("Failed to fetch payout accounts:", err);
    }
  }, [userPayoutAccountsQuery]);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  useEffect(() => {
    let active = true;
    if (addType === PaymentMethods.BANK) {
      getBanksList()
        .then((result) => {
          if (!active) return;
          setBanks(result?.data ?? result ?? []);
        })
        .catch((err) => {
          if (active) setBanks([]);
        })
    } else if (addType === PaymentMethods.MOBILE_MONEY) {
      getMobileMoneyList()
        .then((result) => {
          if (!active) return;
          setMobileMoneyNetworks(result?.data ?? result ?? []);
        })
        .catch((err) => {
          if (active) setMobileMoneyNetworks([]);
        })
    }
    return () => {
      active = false;
    };
  }, [addType]);

  const filteredBanks = useMemo(() => {
    if (!bankSearch.trim()) return banks;
    const q = bankSearch.toLowerCase();
    return banks?.filter((b: any) => b?.name?.toLowerCase().includes(q));
  }, [banks, bankSearch]);

  const filteredMobileMoney = useMemo(() => {
    if (!mobileMoneySearch.trim()) return mobileMoneyNetworks;
    const q = mobileMoneySearch.toLowerCase();
    return mobileMoneyNetworks?.filter((b: any) => b?.name?.toLowerCase().includes(q));
  }, [mobileMoneyNetworks, mobileMoneySearch]);

  const handleDelete = useCallback(
    async (id: string) => {
      setDeleteLoading(true);
      try {
        const result = await deleteBank.mutateAsync(id);
        if (result?.success) {
          setMethods((prev) => prev.filter((m) => m.id !== id));
        }
      } catch (error: any) {
        setMsgRes({
          success: false,
          message: error?.message,
          title: "Unsuccessful",
        });
        setTimeout(() => {
          setVerifyGateVisible(true);
        }, 100);
      } finally {
        setDeleteLoading(false);
      }
    },
    [deleteBank],
  );

  const handleSetDefault = useCallback((id: string) => {
    setMethods((prev) => prev.map((m) => ({ ...m, isDefault: m.id === id })));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }, []);

  const handleVerifyAccount = useCallback(async () => {
    if (!selectedBank || !accountNumber.trim()) {
      Alert.alert(
        "Missing Info",
        "Please select a bank and enter account number.",
      );
      return;
    }

    if (accountNumber.length < 10) {
      Alert.alert(
        "Invalid Account",
        "Please enter a valid account number (minimum 10 digits).",
      );
      return;
    }

    setVerifying(true);
    setIsAccountVerified(false);
    setVerifiedName("");

    try {
      const result = await banksResolve.mutateAsync({
        accountNumber,
        bankCode: selectedBank.code,
      });
      if (result?.success && result?.data) {
        const { accountName } = result?.data;
        setVerifiedName(accountName);
        setIsAccountVerified(true);
      }
    } catch (error: any) {
      setIsAccountVerified(false);
      setVerifiedName("");
      showMessage({
        message: error?.message || error?.Message,
        type: "danger",
      });
    } finally {
      setVerifying(false);
    }
  }, [selectedBank, accountNumber, banksResolve]);

  const handleVerifyMobileMoneyAccount = useCallback(async () => {
    if (!accountNumber.trim()) {
      Alert.alert("Missing Info", "Please enter phone number.");
      return;
    }

    if (accountNumber.length < 10) {
      Alert.alert(
        "Invalid Phone Number",
        "Please enter a valid phone number (minimum 11 digits).",
      );
      return;
    }

    setVerifying(true);
    setIsAccountVerified(false);

    try {
      setIsAccountVerified(true);
    } catch (error: any) {
      setIsAccountVerified(false);
      showMessage({
        message: error?.message || error?.Message,
        type: "danger",
      });
    } finally {
      setVerifying(false);
    }
  }, [selectedMobileMoneyNetwork, accountNumber]);

  const handleAdd = useCallback(async () => {
    if (!isAccountVerified) {
      Alert.alert(
        "Verify First",
        "Please verify the account number before adding.",
      );
      return;
    }

    let isSuccessful = false;

    try {
      if (addType === PaymentMethods.BANK) {
        const userName = formatUserName(userProfile);
        if (!isNameMatch(verifiedName, userName || "")) {
          Alert.alert(
            "Name Mismatch",
            `The account name "${verifiedName}" does not match your profile name "${capitalizeWords(userName || "")}". Account must match your registered name.`,
            [{ text: "OK" }],
          );
          return;
        }
        const payload = {
          accountNumber,
          bankCode: selectedBank?.code || "",
          bankName: selectedBank?.name || "",
          accountName: verifiedName,
          currency: userProfile?.profile?.defaultCurrency || "",
          isDefault: methods?.length === 0, // for first added bank
        };

        await addBank(payload);

        isSuccessful = true;

      } else {

        const payload = {
          network: selectedMobileMoneyNetwork?.network,
          phoneNumber: accountNumber,
          isDefault: methods?.length === 0, // for first added bank
        };

        await addMobileMoney(payload);

        isSuccessful = true;

      }

      if (isSuccessful) {
        await fetchAccounts();
        resetAddForm();
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
        setShowAdd(false);
        setAccountNumber("");
        setSelectedMobileMoneyNetwork(null);
        setSelectedBank(null);
        showMessage({
          message: "Payment method added successfully.",
          type: "success",
        });

      }

    } catch (error: any) {
      setMsgRes({
        success: false,
        message: error?.message,
        title: "Unsuccessful",
      });
      setTimeout(() => {
        setVerifyGateVisible(true);
      }, 100);
    }
  }, [
    methods,
    isAccountVerified,
    verifiedName,
    userProfile,
    addType,
    selectedBank,
    accountNumber,
    selectedMobileMoneyNetwork,
    addBank,
    addMobileMoney,
  ]);

  const resetAddForm = () => {
    setShowAdd(false);
    setSelectedBank(null);
    setAccountNumber("");
    setBankSearch("");
    setVerifiedName("");
    setIsAccountVerified(false);
    setVerifying(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Stack.Screen
        options={{
          headerStyle: { backgroundColor: colors.headerBg },
          headerTintColor: colors.text,
          title: "Payment Methods",
        }}
      />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Bank Accounts
        </Text>
        {methods
          ?.filter((m: any) => m?.paymentMethod === PaymentMethods.BANK)
          ?.map((m: any) => (
            <TouchableOpacity
              key={m?.id}
              style={[
                styles.methodCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: m.isDefault
                    ? colors.primary + "60"
                    : colors.border,
                },
              ]}
              // onPress={() => handleSetDefault(m.id)}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.methodIcon,
                  { backgroundColor: colors.info + "15" },
                ]}
              >
                <Building2 size={20} color={colors.info} />
              </View>
              <View style={styles.methodInfo}>
                <Text style={[styles.methodName, { color: colors.text }]}>
                  {m?.bankName}
                </Text>
                <Text
                  style={[styles.methodAcct, { color: colors.textSecondary }]}
                >
                  {m?.accountName}
                </Text>
                <Text
                  style={[styles.methodDetails, { color: colors.textMuted }]}
                >
                  ****{m?.accountNumber.slice(-4)}
                </Text>
              </View>
              <View style={styles.methodRight}>
                {m?.verified && (
                  <View
                    style={[
                      styles.verifiedBadge,
                      { backgroundColor: colors.success + "15" },
                    ]}
                  >
                    <ShieldCheck size={12} color={colors.success} />
                    <Text
                      style={[styles.verifiedText, { color: colors.success }]}
                    >
                      Verified
                    </Text>
                  </View>
                )}
                {m?.isDefault && (
                  <View
                    style={[
                      styles.defaultBadge,
                      { backgroundColor: colors.primary + "15" },
                    ]}
                  >
                    <CheckCircle size={12} color={colors.primary} />
                    <Text
                      style={[styles.defaultText, { color: colors.primary }]}
                    >
                      Default
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                onPress={() => {
                  Alert.alert(
                    "Remove Method",
                    "Are you sure you want to remove this payment method?",
                    [
                      { text: "Cancel", style: "cancel" },
                      {
                        text: "Remove",
                        style: "destructive",
                        onPress: () => {
                          console.log("ID", m.id);
                          handleDelete(m.id);
                        },
                      },
                    ],
                  );
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {deleteLoading ? (
                  <ActivityIndicator color="#ff0000" size="small" />
                ) : (
                  <Trash2 size={18} color={colors.danger} />
                )}
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        {methods?.filter((m) => m?.paymentMethod === PaymentMethods.BANK).length === 0 && (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              No bank account accounts linked
            </Text>
          </View>
        )}

        <Text
          style={[styles.sectionTitle, { color: colors.text, marginTop: 24 }]}
        >
          Mobile Money
        </Text>
        {methods
          ?.filter((m: any) => m?.paymentMethod === "MOBILE_MONEY")
          ?.map((m: any) => (
            <TouchableOpacity
              key={m.id}
              style={[
                styles.methodCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: m.isDefault
                    ? colors.primary + "60"
                    : colors.border,
                },
              ]}
              // onPress={() => handleSetDefault(m.id)} // TODO
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.methodIcon,
                  { backgroundColor: colors.warning + "15" },
                ]}
              >
                <Smartphone size={20} color={colors.warning} />
              </View>
              <View style={styles.methodInfo}>
                <Text style={[styles.methodName, { color: colors.text }]}>
                  {m.bankName}
                </Text>
                <Text
                  style={[styles.methodAcct, { color: colors.textSecondary }]}
                >
                  {m.accountName}
                </Text>
                <Text
                  style={[styles.methodDetails, { color: colors.textMuted }]}
                >
                  {m.accountNumber}
                </Text>
              </View>
              <View style={styles.methodRight}>
                {m.verified && (
                  <View
                    style={[
                      styles.verifiedBadge,
                      { backgroundColor: colors.success + "15" },
                    ]}
                  >
                    <ShieldCheck size={12} color={colors.success} />
                    <Text
                      style={[styles.verifiedText, { color: colors.success }]}
                    >
                      Verified
                    </Text>
                  </View>
                )}
                {m.isDefault && (
                  <View
                    style={[
                      styles.defaultBadge,
                      { backgroundColor: colors.primary + "15" },
                    ]}
                  >
                    <CheckCircle size={12} color={colors.primary} />
                    <Text
                      style={[styles.defaultText, { color: colors.primary }]}
                    >
                      Default
                    </Text>
                  </View>
                )}
              </View>
              <TouchableOpacity
                onPress={() => handleDelete(m.id)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Trash2 size={18} color={colors.danger} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}

        {methods?.filter((m) => m?.paymentMethod === "MOBILE_MONEY").length === 0 && (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              No mobile money accounts linked
            </Text>
          </View>
        )}

        {!showAdd ? (
          <TouchableOpacity
            style={[styles.addBtn, { borderColor: colors.primary }]}
            onPress={() => setShowAdd(true)}
          >
            <Plus size={18} color={colors.primary} />
            <Text style={[styles.addBtnText, { color: colors.primary }]}>
              Add Payment Method
            </Text>
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.addForm,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={styles.addFormHeader}>
              <Text style={[styles.addFormTitle, { color: colors.text }]}>
                Add New Method
              </Text>
              <TouchableOpacity onPress={resetAddForm}>
                <X size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={styles.typeRow}>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  {
                    backgroundColor:
                      addType == PaymentMethods.BANK ? colors.primary : colors.surfaceLight,
                  },
                ]}
                onPress={() => {
                  setAddType(PaymentMethods.BANK);
                  setSelectedBank(null);
                  setIsAccountVerified(false);
                }}
              // disabled
              >
                <Building2
                  size={16}
                  color={addType === PaymentMethods.BANK ? "#FFF" : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.typeText,
                    {
                      color: addType === PaymentMethods.BANK ? "#FFF" : colors.textSecondary,
                    },
                  ]}
                >
                  Bank Account
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.typeBtn,
                  {
                    backgroundColor:
                      addType === PaymentMethods.MOBILE_MONEY ? colors.primary : colors.surfaceLight,
                  },
                ]}
                onPress={() => {
                  setAddType(PaymentMethods.MOBILE_MONEY);
                  setSelectedBank(null);
                  setIsAccountVerified(false);
                }}
              >
                <Smartphone
                  size={16}
                  color={addType === PaymentMethods.MOBILE_MONEY ? "#FFF" : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.typeText,
                    {
                      color: addType === PaymentMethods.MOBILE_MONEY ? "#FFF" : colors.textSecondary,
                    },
                  ]}
                >
                  Mobile Money
                </Text>
              </TouchableOpacity>
            </View>

            {addType == PaymentMethods.BANK ? (
              <>
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Select Bank
                </Text>
                <TouchableOpacity
                  style={[
                    styles.bankSelector,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setShowBankPicker(true)}
                >
                  <Text
                    style={[
                      styles.bankSelectorText,
                      { color: selectedBank ? colors.text : colors.textMuted },
                    ]}
                  >
                    {selectedBank ? selectedBank.name : "Choose your bank..."}
                  </Text>
                  <ChevronDown size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Network
                </Text>
                <TouchableOpacity
                  style={[
                    styles.bankSelector,
                    {
                      backgroundColor: colors.inputBg,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => setShowMobileMoneyPicker(true)}
                >
                  <Text
                    style={[
                      styles.bankSelectorText,
                      { color: selectedMobileMoneyNetwork ? colors.text : colors.textMuted },
                    ]}
                  >
                    {selectedMobileMoneyNetwork ? selectedMobileMoneyNetwork.name : "Choose your network..."}
                  </Text>
                  <ChevronDown size={18} color={colors.textMuted} />
                </TouchableOpacity>
              </>
            )}

            <Text
              style={[
                styles.fieldLabel,
                { color: colors.textSecondary, marginTop: 12 },
              ]}
            >
              {addType === PaymentMethods.BANK ? "Account Number" : "Phone Number"}
            </Text>
            <TextInput
              style={[
                styles.formInput,
                {
                  backgroundColor: colors.inputBg,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              placeholder={
                addType == PaymentMethods.BANK
                  ? "Enter 10-digit account number"
                  : "e.g 8123456789 without (0)"
              }
              placeholderTextColor={colors.textMuted}
              value={accountNumber}
              onChangeText={(text) => {
                setAccountNumber(text);
                setIsAccountVerified(false);
                setVerifiedName("");
              }}
              keyboardType="number-pad"
              maxLength={addType == PaymentMethods.BANK ? 10 : 15}
            />

            {!isAccountVerified && (
              <TouchableOpacity
                style={[
                  styles.verifyAccountBtn,
                  {
                    backgroundColor: colors.info,
                    opacity:
                      (selectedBank || addType === PaymentMethods.MOBILE_MONEY) &&
                        accountNumber.length >= 10
                        ? 1
                        : 0.4,
                  },
                ]}
                onPress={() => {
                  if (addType == PaymentMethods.BANK) {
                    handleVerifyAccount();
                  } else {
                    handleVerifyMobileMoneyAccount();
                  }
                }}
                disabled={
                  verifying ||
                  (!selectedBank && addType == PaymentMethods.BANK) ||
                  accountNumber.length < 10
                }
              >
                {verifying ? (
                  <ActivityIndicator color="#FFF" size="small" />
                ) : (
                  <>
                    <Search size={16} color="#FFF" />
                    <Text style={styles.verifyAccountBtnText}>
                      Verify Account
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}

            {(isAccountVerified && addType == PaymentMethods.BANK) && (
              <View
                style={[
                  styles.verifiedResult,
                  {
                    backgroundColor: colors.success + "10",
                    borderColor: colors.success + "40",
                  },
                ]}
              >
                <ShieldCheck size={20} color={colors.success} />
                <View style={styles.verifiedResultInfo}>
                  <Text
                    style={[
                      styles.verifiedResultName,
                      { color: colors.success },
                    ]}
                  >
                    {verifiedName}
                  </Text>
                  <Text
                    style={[
                      styles.verifiedResultHint,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Account name verified
                  </Text>
                </View>
                <CheckCircle size={18} color={colors.success} />
              </View>
            )}

            {(isAccountVerified && addType == PaymentMethods.BANK && !isNameMatch(verifiedName, formatUserName(userProfile))) && (
              <View
                style={[
                  styles.mismatchWarning,
                  {
                    backgroundColor: colors.danger + "10",
                    borderColor: colors.danger + "30",
                  },
                ]}
              >
                <AlertCircle size={18} color={colors.danger} />
                <Text
                  style={[
                    styles.mismatchText,
                    { color: colors.danger, textTransform: "capitalize" },
                  ]}
                >
                  Account name must match your profile name (
                  {formatUserName(userProfile)})
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: isAccountVerified ? 1 : 0.4,
                },
              ]}
              onPress={handleAdd}
              disabled={!isAccountVerified || addMobileMoneyLoading || addBankLoading}
            >
              {(addMobileMoneyLoading || addBankLoading) ? (
                <ActivityIndicator color="#FFF" size="small" />
              ) : (
                <Text style={styles.saveBtnText}>Save Method</Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <NoticeModal
        visible={verifyGateVisible}
        onClose={() => setVerifyGateVisible(false)}
        title={msgRes?.title}
        message={msgRes?.message}
        variant="danger"
        secondaryLabel="Cancel"
        onSecondary={() => setVerifyGateVisible(false)}
        showDismiss={false}
      />

      <Modal visible={showBankPicker} animationType="slide" transparent>
        <View style={[styles.modalOverlay]}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.background, height: "80%" },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Select Bank
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowBankPicker(false);
                  setBankSearch("");
                }}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.modalSearch,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <Search size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.modalSearchInput, { color: colors.text }]}
                placeholder="Search bank name..."
                placeholderTextColor={colors.textMuted}
                value={bankSearch}
                onChangeText={setBankSearch}
                autoFocus
              />
            </View>

            <FlatList
              data={filteredBanks}
              keyExtractor={(item) => item.code}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.bankList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.bankItem,
                    {
                      backgroundColor:
                        selectedBank?.code === item.code
                          ? colors.primary + "10"
                          : "transparent",
                      borderColor:
                        selectedBank?.code === item.code
                          ? colors.primary
                          : colors.border,
                    },
                  ]}
                  onPress={() => {
                    setSelectedBank(item);
                    setShowBankPicker(false);
                    setBankSearch("");
                    setIsAccountVerified(false);
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <View
                    style={[
                      styles.bankItemIcon,
                      { backgroundColor: colors.info + "12" },
                    ]}
                  >
                    <Building2 size={18} color={colors.info} />
                  </View>
                  <Text style={[styles.bankItemName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  {selectedBank?.code === item.code && (
                    <CheckCircle size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                addBankLoading ? (
                  <View style={styles.emptyBanks}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                ) : (
                  <View style={styles.emptyBanks}>
                    <Text
                      style={[
                        styles.emptyBanksText,
                        { color: colors.textMuted },
                      ]}
                    >
                      No banks found
                    </Text>
                  </View>
                )
              }
            />
          </View>
        </View>
      </Modal>

      <Modal visible={showMobileMoneyPicker} animationType="slide" transparent>
        <View style={[styles.modalOverlay]}>
          <View
            style={[
              styles.modalContent,
              { backgroundColor: colors.background, height: "80%" },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                Select Mobile Network
              </Text>
              <TouchableOpacity
                onPress={() => {
                  setShowMobileMoneyPicker(false);
                  setMobileMoneySearch("");
                }}
              >
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <View
              style={[
                styles.modalSearch,
                { backgroundColor: colors.inputBg, borderColor: colors.border },
              ]}
            >
              <Search size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.modalSearchInput, { color: colors.text }]}
                placeholder="Search mobile network..."
                placeholderTextColor={colors.textMuted}
                value={mobileMoneySearch}
                onChangeText={setMobileMoneySearch}
                autoFocus
              />
            </View>

            <FlatList
              data={filteredMobileMoney}
              keyExtractor={(item) => item.network}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.bankList}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.bankItem,
                    {
                      backgroundColor:
                        selectedMobileMoneyNetwork?.network === item.network
                          ? colors.primary + "10"
                          : "transparent",
                      borderColor:
                        selectedMobileMoneyNetwork?.network === item.network
                          ? colors.primary
                          : colors.border,
                    },
                  ]}
                  onPress={() => {
                    setSelectedMobileMoneyNetwork(item);
                    setShowMobileMoneyPicker(false);
                    setMobileMoneySearch("");
                    setIsAccountVerified(false);
                    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }}
                >
                  <View
                    style={[
                      styles.bankItemIcon,
                      { backgroundColor: colors.info + "12" },
                    ]}
                  >
                    <Building2 size={18} color={colors.info} />
                  </View>
                  <Text style={[styles.bankItemName, { color: colors.text }]}>
                    {item.name}
                  </Text>
                  {selectedMobileMoneyNetwork?.network === item.network && (
                    <CheckCircle size={18} color={colors.primary} />
                  )}
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                addMobileMoneyLoading ? (
                  <View style={styles.emptyBanks}>
                    <ActivityIndicator color={colors.primary} />
                  </View>
                ) : (
                  <View style={styles.emptyBanks}>
                    <Text
                      style={[
                        styles.emptyBanksText,
                        { color: colors.textMuted },
                      ]}
                    >
                      No Network found
                    </Text>
                  </View>
                )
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
  scroll: { padding: 20, paddingBottom: 40 },
  sectionTitle: { fontSize: 18, fontWeight: "700" as const, marginBottom: 12 },
  methodCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  methodIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  methodInfo: { flex: 1 },
  methodName: { fontSize: 15, fontWeight: "600" as const },
  methodAcct: { fontSize: 13, marginTop: 1 },
  methodDetails: { fontSize: 12, marginTop: 1 },
  methodRight: { gap: 4, alignItems: "flex-end" as const, marginRight: 8 },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  verifiedText: { fontSize: 10, fontWeight: "600" as const },
  defaultBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  defaultText: { fontSize: 10, fontWeight: "600" as const },
  emptyCard: {
    padding: 20,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    marginBottom: 10,
  },
  emptyText: { fontSize: 14 },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    marginTop: 20,
  },
  addBtnText: { fontSize: 15, fontWeight: "600" as const },
  addForm: { borderRadius: 16, borderWidth: 1, padding: 20, marginTop: 20 },
  addFormHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  addFormTitle: { fontSize: 17, fontWeight: "700" as const },
  typeRow: { flexDirection: "row", gap: 10, marginBottom: 16 },
  typeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
  },
  typeText: { fontSize: 13, fontWeight: "600" as const },
  fieldLabel: { fontSize: 13, fontWeight: "600" as const, marginBottom: 6 },
  bankSelector: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
  },
  bankSelectorText: { fontSize: 15 },
  formInput: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 16,
  },
  verifyAccountBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 46,
    borderRadius: 12,
    marginTop: 12,
  },
  verifyAccountBtnText: {
    color: "#FFF",
    fontSize: 14,
    fontWeight: "700" as const,
  },
  verifiedResult: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 12,
  },
  verifiedResultInfo: { flex: 1 },
  verifiedResultName: { fontSize: 16, fontWeight: "700" as const },
  verifiedResultHint: { fontSize: 12, marginTop: 1 },
  mismatchWarning: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginTop: 8,
  },
  mismatchText: { flex: 1, fontSize: 12, lineHeight: 17 },
  saveBtn: {
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 16,
  },
  saveBtnText: { color: "#FFF", fontSize: 16, fontWeight: "700" as const },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: "80%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: "800" as const },
  modalSearch: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 12,
  },
  modalSearchInput: { flex: 1, fontSize: 15 },
  bankList: { paddingBottom: 20 },
  bankItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 6,
  },
  bankItemIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
  },
  bankItemName: { flex: 1, fontSize: 15, fontWeight: "500" as const },
  emptyBanks: { alignItems: "center", paddingTop: 30 },
  emptyBanksText: { fontSize: 14 },
});
