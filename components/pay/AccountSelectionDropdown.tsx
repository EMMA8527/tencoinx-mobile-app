import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, ScrollView } from 'react-native';
import { Building2, Smartphone, CheckCircle, ChevronDown, X } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { maskNumber } from '@/utils/helper';
import { PaymentMethod } from '@/types/general';
import { PaymentMethods } from '@/types/pay.types';

interface Props {
  accounts: PaymentMethod[];
  selectedAccount: PaymentMethod | null;
  onSelect: (acc: PaymentMethod) => void;
  onAddMethod: () => void;
  type: PaymentMethods.BANK | PaymentMethods.MOBILE_MONEY;
}

export default function AccountSelectionDropdown({ accounts, selectedAccount, onSelect, onAddMethod, type }: Props) {
  const { colors } = useTheme();
  const [modalVisible, setModalVisible] = useState(false);

  const Icon = type === PaymentMethods.BANK ? Building2 : Smartphone;
  const iconColor = type === PaymentMethods.BANK ? colors.info : colors.warning;
  const title = type === PaymentMethods.BANK ? 'Bank Account' : 'Mobile Money Account';

  if (accounts.length === 0) {
    return (
      <View style={[styles.noBanksBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Icon size={32} color={colors.textMuted} />
        <Text style={[styles.noBanksText, { color: colors.textSecondary }]}>
          You haven't linked any {title.toLowerCase()}s yet.
        </Text>
        <TouchableOpacity style={[styles.addMethodBtnPrimary, { backgroundColor: colors.primary }]} onPress={onAddMethod}>
          <Text style={styles.addMethodBtnPrimaryText}>Add {title}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      <TouchableOpacity
        style={[styles.dropdownTrigger, { backgroundColor: colors.surface, borderColor: colors.border }]}
        onPress={() => setModalVisible(true)}
      >
        {selectedAccount ? (
          <View style={styles.dropdownContent}>
            <View style={[styles.savedIcon, { backgroundColor: iconColor + "15" }]}>
              <Icon size={20} color={iconColor} />
            </View>
            <View style={styles.savedInfo}>
              <Text style={[styles.savedName, { color: colors.text }]}>{selectedAccount.bankName}</Text>
              <Text style={[styles.savedDetails, { color: colors.textSecondary }]}>{maskNumber(selectedAccount.accountNumber)}</Text>
            </View>
          </View>
        ) : (
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>Select {title}</Text>
        )}
        <ChevronDown size={20} color={colors.textMuted} />
      </TouchableOpacity>

      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <TouchableOpacity
          style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}
          activeOpacity={1}
          onPress={() => setModalVisible(false)}
        >
          <View style={{ backgroundColor: colors.background, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, paddingBottom: 40, maxHeight: '80%' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <Text style={{ fontSize: 18, fontWeight: '700', color: colors.text }}>Select {title}</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <X size={24} color={colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {accounts.map((acc) => (
                <TouchableOpacity
                  key={acc.id}
                  style={[
                    styles.savedMethod,
                    { backgroundColor: colors.surface, borderColor: selectedAccount?.id === acc.id ? colors.primary : colors.border },
                  ]}
                  onPress={() => {
                    onSelect(acc);
                    setModalVisible(false);
                  }}
                >
                  <View style={[styles.savedIcon, { backgroundColor: iconColor + "15" }]}>
                    <Icon size={20} color={iconColor} />
                  </View>
                  <View style={styles.savedInfo}>
                    <Text style={[styles.savedName, { color: colors.text }]}>{acc.bankName}</Text>
                    <Text style={[styles.savedDetails, { color: colors.textSecondary }]}>{maskNumber(acc.accountNumber)}</Text>
                  </View>
                  {selectedAccount?.id === acc.id && (
                    <CheckCircle size={20} color={colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
              <TouchableOpacity style={[styles.addMethodBtn, { borderColor: colors.primary }]} onPress={() => { setModalVisible(false); onAddMethod(); }}>
                <Text style={[styles.addMethodText, { color: colors.primary }]}>+ Add New {title}</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  noBanksBox: { padding: 24, borderRadius: 16, borderWidth: 1, alignItems: "center", gap: 12, marginBottom: 16 },
  noBanksText: { fontSize: 14, textAlign: "center" },
  addMethodBtnPrimary: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 4 },
  addMethodBtnPrimaryText: { color: "#FFF", fontSize: 15, fontWeight: "600" as const },
  dropdownTrigger: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 16 },
  dropdownContent: { flexDirection: "row", alignItems: "center", flex: 1 },
  placeholderText: { fontSize: 15 },
  savedMethod: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  savedIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginRight: 12 },
  savedInfo: { flex: 1 },
  savedName: { fontSize: 15, fontWeight: "700" as const, marginBottom: 4 },
  savedDetails: { fontSize: 13 },
  addMethodBtn: { paddingVertical: 16, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", alignItems: "center", marginTop: 4, marginBottom: 12 },
  addMethodText: { fontSize: 15, fontWeight: "600" as const },
});
