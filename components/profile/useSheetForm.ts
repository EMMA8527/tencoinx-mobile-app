import { useRef, useState } from 'react';
import { sortErrors, type SortedErrors, type SortOptions } from './profileErrors';

type Problems<Field extends string> = Partial<Record<Field, string | null>>;

/**
 * One form in a sheet: its errors, its running state, and a lock that a double tap cannot pass.
 * `reset` runs each time the sheet opens or closes, so nothing typed (a password least of all) outlives it.
 */
export function useSheetForm<Field extends string>(visible: boolean, reset: () => void) {
  const [errors, setErrors] = useState<SortedErrors<Field>>({ fields: {}, form: null });
  const [busy, setBusy] = useState(false);
  // State lags a fast double tap by a render; the ref does not
  const lock = useRef(false);

  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    setErrors({ fields: {}, form: null });
    reset();
  }

  const clearError = (field: Field) =>
    setErrors(({ fields }) => ({ fields: { ...fields, [field]: undefined }, form: null }));

  /** Stops at the first `problems`; otherwise runs `task` and sorts its rejection onto the fields. */
  const submit = async (problems: Problems<Field>, task: () => Promise<void>, options: SortOptions<Field>) => {
    if (lock.current) return;
    const found: Partial<Record<Field, string>> = {};
    let blocked = false;
    for (const field in problems) {
      const problem = problems[field];
      if (!problem) continue;
      found[field] = problem;
      blocked = true;
    }
    setErrors({ fields: found, form: null });
    if (blocked) return;

    lock.current = true;
    setBusy(true);
    try {
      await task();
    } catch (error) {
      setErrors(sortErrors(error, options));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  };

  return { errors, busy, clearError, submit };
}
