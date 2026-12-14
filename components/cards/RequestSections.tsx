import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CircleX, Coins, CreditCard, Globe, Laptop, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { spacing } from '@/constants/layout';
import { ChoiceGroup, type ChoiceOption } from '@/components/ui/ChoiceTile';
import { FilterChip } from '@/components/ui/FilterChip';
import { InfoLine } from '@/components/ui/InfoLine';
import { ListGroup } from '@/components/ui/ListGroup';
import { ListRow } from '@/components/ui/ListRow';
import { NoticeCard } from '@/components/ui/NoticeCard';
import { PickerSheet } from '@/components/ui/PickerSheet';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { SelectField } from '@/components/ui/SelectField';
import { StatStrip } from '@/components/ui/StatStrip';
import { Text } from '@/components/ui/Text';
import { TextField } from '@/components/ui/TextField';
import { showToast } from '@/components/ui/Toast';
import { compareAmounts, finalizeAmount, formatAmountDisplay } from '@/components/ui/amountText';
import { formatMoney } from './cardFormat';
import type { FundingProblem } from './cardRules';
import type { RequestDraftState } from './useRequestDraft';
import type { CardKind, CardRequestOptions } from './types';

const KIND_COPY: Record<CardKind, { label: string; description: string }> = {
  virtual: { label: 'Virtual card', description: 'Get it instantly. Online payments only.' },
  physical: { label: 'Physical card', description: 'Delivered to your address. Use it in stores and online.' },
};

/** The fee strip's marks, by position: creation, funding, declined payment. Decoration only. */
const FEE_ICONS: readonly LucideIcon[] = [CreditCard, Coins, CircleX];

/** The fee schedule as the server wrote it, and any sentences it wants shown under it. */
export function FeesSection({ options }: { options: CardRequestOptions }) {
  return (
    <View style={styles.section}>
      <SectionHeader title="Fees" />
      <StatStrip cells={options.fees.map((fee, index) => ({ label: fee.label, value: fee.value, icon: FEE_ICONS[index] }))} accessibilityLabel="Card fees" />
      {options.feeNotes.map((note) => (
        <Text key={note} variant="caption" color="textSecondary" style={styles.note}>
          {note}
        </Text>
      ))}
    </View>
  );
}

export interface VerificationNoticeProps {
  verified: boolean;
  onVerify: () => void;
}

export function VerificationNotice({ verified, onVerify }: VerificationNoticeProps) {
  if (!verified) {
    return (
      <NoticeCard
        icon={ShieldCheck}
        title="Verify your identity to get a card"
        body="We check who you are before we can issue a card."
        onPress={onVerify}
        testID="request-verify"
      />
    );
  }
  return (
    <ListGroup>
      <ListRow icon={ShieldCheck} iconTone="gold" title="Identity verified" subtitle="You can request a card." status={{ label: 'Verified', tone: 'success' }} />
    </ListGroup>
  );
}

type Sheet = 'country' | 'currency' | null;

/** Country, currency, network and card type: the choices that decide what a card is and what it costs. */
export function ChoicesSection({ options, draft }: { options: CardRequestOptions; draft: RequestDraftState }) {
  const [sheet, setSheet] = useState<Sheet>(null);
  const { country, currency } = draft;

  const networkOptions: ChoiceOption<string>[] = draft.networks.map((network) => ({
    value: network.id,
    label: network.name,
    disabled: network.unavailableReason !== null,
    disabledReason: network.unavailableReason ?? undefined,
  }));
  const kindOptions: ChoiceOption<CardKind>[] = draft.kinds.map((entry) => ({
    value: entry.kind,
    label: KIND_COPY[entry.kind].label,
    description: KIND_COPY[entry.kind].description,
    icon: entry.kind === 'virtual' ? Laptop : CreditCard,
    disabled: entry.unavailableReason !== null,
    disabledReason: entry.unavailableReason ?? undefined,
  }));

  return (
    <>
      <View style={styles.fields}>
        <SelectField
          label="Card country"
          icon={Globe}
          value={country ? `${country.name} (${country.code})` : undefined}
          placeholder="Choose a country"
          onPress={() => setSheet('country')}
          testID="request-country"
        />
        <SelectField
          label="Card currency"
          icon={Coins}
          value={currency ? `${currency.name} (${currency.code})` : undefined}
          placeholder="Choose a currency"
          helper="The currency decides which networks you can choose."
          onPress={() => setSheet('currency')}
          testID="request-currency"
        />
      </View>

      <View style={styles.section}>
        <SectionHeader title="Card network" />
        <ChoiceGroup
          options={networkOptions}
          value={draft.networkId}
          onChange={(id) => {
            const picked = draft.networks.find((network) => network.id === id);
            if (picked) draft.chooseNetwork(picked);
          }}
          onPressDisabled={(option) => option.disabledReason && showToast(option.disabledReason)}
          accessibilityLabel="Card network"
          columns={2}
          testID="request-network"
        />
        {draft.networkNotice ? (
          <View accessibilityLiveRegion="polite">
            <InfoLine text={draft.networkNotice} />
          </View>
        ) : null}
      </View>

      <View style={styles.section}>
        <SectionHeader title="Card type" />
        <ChoiceGroup
          options={kindOptions}
          value={draft.kind}
          onChange={draft.chooseKind}
          onPressDisabled={(option) => option.disabledReason && showToast(option.disabledReason)}
          accessibilityLabel="Card type"
          testID="request-kind"
        />
      </View>

      <PickerSheet
        visible={sheet === 'country'}
        onClose={() => setSheet(null)}
        title="Card country"
        items={options.countries}
        keyOf={(entry) => entry.code}
        titleOf={(entry) => entry.name}
        subtitleOf={(entry) => entry.code}
        selectedKey={country?.code ?? null}
        onSelect={(entry) => draft.chooseCountry(entry.code)}
        searchable={options.countries.length > 8}
        searchLabel="Search countries"
      />
      <PickerSheet
        visible={sheet === 'currency'}
        onClose={() => setSheet(null)}
        title="Card currency"
        items={country?.currencies ?? []}
        keyOf={(entry) => entry.code}
        titleOf={(entry) => entry.name}
        subtitleOf={(entry) => entry.code}
        selectedKey={currency?.code ?? null}
        onSelect={(entry) => draft.chooseCurrency(entry.code)}
        searchable={false}
      />
    </>
  );
}

/** What the funding rule says in words, with the server's own limits. */
export function fundingMessage(problem: FundingProblem): string {
  switch (problem.kind) {
    case 'empty':
      return 'Enter the amount to put on the card.';
    case 'below_min':
      return `The least you can put on a card is ${formatMoney(problem.min) ?? 'more'}.`;
    case 'above_balance': {
      const available = formatMoney(problem.available) ?? 'your balance';
      return `You have ${available} available. Enter ${available} or less.`;
    }
    case 'above_max':
      return `The most you can put on a card is ${formatMoney(problem.max) ?? 'less'}.`;
  }
}

export interface FundingSectionProps {
  options: CardRequestOptions;
  draft: RequestDraftState;
  /** Show the amount's rule now (after the field was left, or Continue was pressed). */
  showError: boolean;
  onBlur: () => void;
}

/** The amount to put on the card: a field with a `$` prefix, the server's one-tap amounts, and its funding note. */
export function FundingSection({ options, draft, showError, onBlur }: FundingSectionProps) {
  const currency = options.funding.min.currency;
  const available = formatMoney(options.availableBalance);
  const canonical = finalizeAmount(draft.amount);

  return (
    <View style={styles.section}>
      <SectionHeader title="Fund your card" />
      <TextField
        label={`Amount to fund (${currency})`}
        prefix={currency === 'USD' ? '$' : undefined}
        value={formatAmountDisplay(draft.amount)}
        onChangeText={draft.typeAmount}
        onBlur={onBlur}
        keyboardType="decimal-pad"
        placeholder="0.00"
        helper={available ? `Available balance ${available}` : undefined}
        error={showError && draft.fundingProblem ? fundingMessage(draft.fundingProblem) : undefined}
        testID="request-amount"
      />
      <View accessibilityRole="radiogroup" accessibilityLabel="Quick amounts" style={styles.chips}>
        {options.funding.quickAmounts.map((quick) => (
          <FilterChip
            key={quick}
            role="radio"
            label={formatMoney({ amount: quick, currency })?.replace(/\.00$/, '') ?? quick}
            selected={canonical !== '' && compareAmounts(canonical, quick) === 0}
            onPress={() => draft.setAmount(quick)}
          />
        ))}
      </View>
      {options.funding.note ? <InfoLine text={options.funding.note} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.xs },
  fields: { gap: spacing.md },
  note: { marginTop: spacing.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
