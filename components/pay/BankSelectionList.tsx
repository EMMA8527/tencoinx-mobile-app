import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Building2, CheckCircle } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { maskNumber } from '@/utils/helper';
import { PaymentMethod } from '@/types/general';

interface Props {
  accounts: PaymentMethod[];
  selectedAccount: PaymentMethod | null;
  onSelect: (acc: PaymentMethod) => void;
  onAddMethod: () => void;
}

export default function BankSelectionList({ accounts, selectedAccount, onSelect, onAddMethod }: Props) {
  const { colors } = useTheme();

  if (accounts.length === 0) {
    return (
      <View style={[styles.noBanksBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Building2 size={32} color={colors.textMuted} />
        <Text style={[styles.noBanksText, { color: colors.textSecondary }]}>
          You haven't linked any bank accounts yet.
        </Text>
        <TouchableOpacity style={[styles.addMethodBtnPrimary, { backgroundColor: colors.primary }]} onPress={onAddMethod}>
          <Text style={styles.addMethodBtnPrimaryText}>Add Bank Account</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <>
      {accounts.map((acc) => (
        <TouchableOpacity
          key={acc.id}
          style={[
            styles.savedMethod,
            { backgroundColor: colors.surface, borderColor: selectedAccount?.id === acc.id ? colors.primary : colors.border },
          ]}
          onPress={() => onSelect(acc)}
        >
          <View style={[styles.savedIcon, { backgroundColor: colors.primary + "15" }]}>
            <Building2 size={20} color={colors.primary} />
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
      <TouchableOpacity style={[styles.addMethodBtn, { borderColor: colors.primary }]} onPress={onAddMethod}>
        <Text style={[styles.addMethodText, { color: colors.primary }]}>+ Add New Payment Method</Text>
      </TouchableOpacity>
    </>
  );
}

const styles = StyleSheet.create({
  noBanksBox: { padding: 24, borderRadius: 16, borderWidth: 1, alignItems: "center", gap: 12 },
  noBanksText: { fontSize: 14, textAlign: "center" },
  addMethodBtnPrimary: { paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, marginTop: 4 },
  addMethodBtnPrimaryText: { color: "#FFF", fontSize: 15, fontWeight: "600" as const },
  savedMethod: { flexDirection: "row", alignItems: "center", padding: 16, borderRadius: 16, borderWidth: 1, marginBottom: 12 },
  savedIcon: { width: 44, height: 44, borderRadius: 22, justifyContent: "center", alignItems: "center", marginRight: 12 },
  savedInfo: { flex: 1 },
  savedName: { fontSize: 15, fontWeight: "700" as const, marginBottom: 4 },
  savedDetails: { fontSize: 13 },
  addMethodBtn: { paddingVertical: 16, borderRadius: 16, borderWidth: 1, borderStyle: "dashed", alignItems: "center", marginTop: 4, marginBottom: 12 },
  addMethodText: { fontSize: 15, fontWeight: "600" as const },
});
