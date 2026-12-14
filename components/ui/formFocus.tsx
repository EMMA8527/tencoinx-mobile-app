import React, { createContext, useContext, useEffect, useId, useRef } from 'react';
import type { View } from 'react-native';

/** What a field tells the FormScreen so it can scroll to, and focus, the first field with an error. */
export interface FormFieldEntry {
  getView: () => View | null;
  hasError: () => boolean;
  focus?: () => void;
}

export interface FormFocusRegistry {
  /** Returns the function that removes the field again. */
  register: (id: string, entry: FormFieldEntry) => () => void;
}

export const FormFocusContext = createContext<FormFocusRegistry | null>(null);

/**
 * Every form field calls this with its error state and puts the returned ref on its outer View. Outside a FormScreen it
 * does nothing, so a field also works in a sheet or a plain screen.
 */
export function useFormFieldTarget(hasError: boolean, focus?: () => void): React.RefObject<View | null> {
  const registry = useContext(FormFocusContext);
  const id = useId();
  const viewRef = useRef<View | null>(null);
  const errorRef = useRef(hasError);
  const focusRef = useRef(focus);
  errorRef.current = hasError;
  focusRef.current = focus;

  useEffect(() => {
    if (!registry) return undefined;
    return registry.register(id, {
      getView: () => viewRef.current,
      hasError: () => errorRef.current,
      focus: () => focusRef.current?.(),
    });
  }, [registry, id]);

  return viewRef;
}
