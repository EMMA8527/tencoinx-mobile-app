import React, { useCallback, useState } from 'react';
import { Stack, useLocalSearchParams } from 'expo-router';
import { AddBankAccount } from '@/components/pay/methods/AddBankAccount';
import { AddMobileMoney } from '@/components/pay/methods/AddMobileMoney';
import { MethodList } from '@/components/pay/methods/MethodList';
import type { PayoutKind } from '@/components/pay/methods/payoutAccount';
import { useIdentityGate, usePayoutAccounts, usePayoutCountry } from '@/components/pay/methods/usePayout';
import { useLeave, useStepBack } from '@/components/pay/methods/useStepBack';
import { useToast } from '@/hooks/useToast';

/** `?add=bank` or `?add=mobile_money` opens that form straight away and returns to the caller once it is saved. */
function kindFromParam(add: string | undefined): PayoutKind | null {
  return add === 'bank' || add === 'mobile_money' ? add : null;
}

/** The bank accounts and mobile money numbers a customer withdraws to. */
export default function PaymentMethodsScreen() {
  const params = useLocalSearchParams<{ add?: string }>();
  const leave = useLeave();
  const toast = useToast();
  const gate = useIdentityGate();
  const saved = usePayoutAccounts();
  const { rules, currencyCode } = usePayoutCountry();
  const requested = kindFromParam(params.add);
  const [adding, setAdding] = useState<PayoutKind | null>(requested);

  const closeForm = useCallback(() => {
    if (requested) leave();
    else setAdding(null);
  }, [requested, leave]);

  const onSaved = async (message: string) => {
    await saved.refresh();
    closeForm();
    toast(message, { tone: 'success' });
  };

  // The server refuses a new account until the identity and the phone are verified; the list says what is missing
  const form = gate || !currencyCode ? null : adding;
  useStepBack(form ? closeForm : null);

  const shared = {
    currencyCode: currencyCode ?? '',
    isFirst: saved.accounts?.length === 0,
    onBack: closeForm,
    onSaved: (message: string) => void onSaved(message),
    onUncertain: () => void saved.refresh(),
  };

  return (
    <>
      <Stack.Screen options={{ gestureEnabled: form === null || requested !== null }} />
      {form === 'bank' ? <AddBankAccount {...shared} /> : null}
      {form === 'mobile_money' ? <AddMobileMoney {...shared} phonePrefix={rules?.phonePrefix ?? null} /> : null}
      {form === null ? <MethodList saved={saved} rules={rules} gate={gate} onBack={leave} onAdd={setAdding} /> : null}
    </>
  );
}
