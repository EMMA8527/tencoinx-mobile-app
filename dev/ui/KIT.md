# The shared kit

All in `@/components/ui/<Name>`. Each file's props are documented in the file. Read-only for screen agents: report what is missing. `docs/design/screens/app/kit/*.png` shows every part in every state.

Already there before: `Screen`, `ScreenBar`, `SectionHeader`, `Card`, `HeroCard`, `NoticeCard`, `Button`, `IconButton`, `ActionTile`, `FilterChip`, `SegmentedControl`, `EmptyState`, `ErrorBanner`, `Skeleton`, `StatusChip` (tones `success | warning | danger | neutral`, optional `icon`), `QrCode`, `Sparkline`, `ChangePill`, `CoinTable`, `Text`, `PressableScale`.

## Lists and details
- **ListGroup** `{ header?, footer?, separatorInset? = 56, children }`: one card with hairlines. Rows must be direct children (a fragment counts as one row). Use `separatorInset={12}` for rows with no icon.
- **ListRow** `{ title, subtitle?, icon?, iconTone?, leading?, value?, valueTone?, subValue?, status?, trailing?, chevron?, destructive?, onPress?, switch?: { value, onValueChange }, accessibilityLabel?, testID? }`. Disabled needs a reason: `disabled disabledReason="Physical cards only."`, with `onPressDisabled?`. Use `subValue` or `status`, not both.
- **TransactionRow** `{ direction: 'in'|'out'|'exchange', title, time, amount, status?, onPress? }`: `amount` and `time` arrive formatted.
- **ListSkeleton** `{ variant?: 'transaction'|'list', rows? = 5, grouped? = true }`
- **DetailRows** `{ rows: { label, value: string|null, copyLabel?, copiedMessage?, overflow?: 'wrap'|'middle', emphasis? }[], card? = true }`: `null` shows a dash; `emphasis` is the one total row, last.
- **SummaryCard** `{ lines: { label, value|null }[], totalLabel, total: string|null, note?, loading? }`: the gold-edged total. One per screen. Never compute in it.
- **CopyField** `{ value, copyLabel, variant?: 'code'|'link', copiedMessage?, onCopied? }`. Also exports `CopyButton`, `useCopyFeedback(value, message)`.
- **StepFlow** `{ steps: { title, description?, meta?, state?: 'done'|'current'|'waiting'|'failed' }[], accessibilityLabel }`: no `state` anywhere for "How it works"; `state` on every step for progress.
- **ProgressBar** `{ value, max? = 100, label, valueText?, showLabel?, tone?: 'gold'|'success'|'danger' }`
- **StatStrip** `{ cells: { label, value: string|null, icon? }[], accessibilityLabel, loading?, variant?: 'card'|'inline' }`, 2 to 4 cells.
- **Avatar** `{ name, imageUri?, size?: 'sm'|'md'|'lg'|'xl', decorative? }`; **IconWell** `{ icon, tone?: 'neutral'|'gold'|'success'|'danger', size? }`; **InfoLine** `{ text, icon?, tone?: 'neutral'|'warning'|'danger' }`
- **PaymentCard** `{ kind: 'virtual'|'physical', last4, holderName, expiry, network, frozen?, hero? }`, and `PaymentCardSkeleton`. No number or CVV prop exists.

## Forms
- **FormScreen** `{ children, header, footer, errorFocusSignal?, contentStyle? }`: the pinned gold button goes in `footer`. Raise `errorFocusSignal` after a failed submit and it scrolls to the first field with an error. No ScrollView inside it.
- **TextField** `{ label, value, onChangeText, required?, optional?, icon?, prefix?, trailing?, clearable?, secure?, readOnly + readOnlyReason?, helper?, error? }` plus all TextInput props.
- **SelectField** `{ label, onPress, value?, placeholder?, required?, icon?, leading?, helper?, error?, disabled?, disabledReason?, onPressDisabled? }`: open a `PickerSheet` from `onPress`.
- **PhoneField** `{ label, country: { code, name, dialCode, flag }, onPressCountry, value, onChangeText, error?, helper?, disabled? }`: `value` is the national number.
- **AmountField** `{ label, value, onChangeValue, maxDecimals, currencySymbol, header?, balance?, onMax?, detail?, error?, disabled?, autoFocus? }`: the value is a decimal string with no commas. From `components/ui/amountText`: `finalizeAmount`, `isPositiveAmount`, `compareAmounts(a, b)`, `parseAmountText(raw, { maxDecimals })`. Use these, never `Number()`.
- **Checkbox** `{ checked, onChange, label, accessibilityLabel (when label is a node), error?, linkActions? }` with `CheckboxLink` for links.
- **SwitchRow** `{ title, value, onValueChange, description?, icon?, disabled?, disabledReason?, busy? }`
- **ChoiceGroup** `{ options: { value, label, description?, icon?, disabled?, disabledReason? }[], value, onChange, accessibilityLabel, columns?, error? }`

## Sheets, PIN and feedback
- **BottomSheet** `{ visible, onClose, onClosed?, title?, footer?, dismissible?, scroll?, size?: 'auto'|'tall', children }`. **Open the next sheet, or navigate, in `onClosed`, never in the same tap**: iOS cannot show a second one while the first is closing. All sheets have `onClosed`.
- **ModalWindow**: React Native's `Modal`, with the same props. Never use `Modal` itself, nor `Alert`: a window of its own could open above the lock, or show under it. `ModalWindow` covers itself while the app is locked and waits for the unlock to open. Nothing inside `components/lock` or the steps it shows may open a sheet.
- **PickerSheet** `{ visible, onClose, title, items, keyOf, titleOf, subtitleOf?, leadingOf?, keywordsOf?, selectedKey?, onSelect, searchLabel?, loading?, error?, onRetry?, emptyTitle? }`
- **ConfirmSheet** `{ visible, onClose, title, body?, confirmLabel, onConfirm (return the promise), cancelLabel?, destructive?, children? }`
- **PinPad** `{ value, onChange, onComplete?, length?, title?, error?, busy?, biometric? }`: to create or change a PIN and to sign in.
- **PinSheet** `{ visible, onClose, onClosed?, title, amount?, recipient?, children?, onSubmit(pin) => Promise, onUnknownOutcome?, onForgotPin? }`: for every money action. **Let errors reject out of `onSubmit`**: it shows the server's refusal, and treats no answer as "being checked". In `onUnknownOutcome` close it and show `ResultState` as `pending`. Leave out biometrics: the server needs the PIN.
- **CodeInput** `{ value, onChange, onComplete?, length?, label?, error?, resend?: { availableAt, onResend, sending? } }`
- **useToast()**: `toast('Saved', { tone?: 'success'|'info'|'error', onPress? })`. It shows under an open sheet, so close the sheet first.
- **OfflineBanner** `{ error, message? }`: always pass the main query's error.
- **ResultState** `{ status: 'success'|'pending'|'failed', title, body?, amount?, children?, primary: { label, onPress }, secondary? }`

## Requests (changed today, in `services/api.ts`)
- A refused request rejects with `ApiError` (`services/apiError.ts`), which has `status`. Use `requestOutcome(error)` (`'rejected' | 'unknown'`) and `requestErrorText(error, fallback)` from `components/ui/requestError`.
- Requests now time out (30 s for reads, 60 s for writes) with an unknown outcome.
- **One idempotency key per action:** keep the same key for every retry of the same details, and make a new one only after a clear success or refusal, or when the details change. `payWithdraw` and `paySend` now require `idempotencyKey`.
- Only the server checks a PIN. Never store or compare one on the phone.
- The server alone ends a session: `services/api.ts` then locks the app, and the request rejects with `SessionEndedError`. Screens do not log out for a 401. Poll with react-query's `refetchInterval`, which stops behind the lock; a timer of your own must check `isLocked()` (`services/lockDevice.ts`).

## Added after the first check
- **Button** takes `icon` and `trailingIcon` (a lucide icon). **IconButton** takes `shape="round"` for the back button on screens with no title bar.
- **PhoneField** now draws the phone icon itself. Password fields show the crossed eye while hidden, as in the design.
- Screenshots now run three at a time, first come first served.
