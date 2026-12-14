import React, { useEffect } from 'react';
import { appLock } from '@/services/lockDevice';

const CUSTOMER_INPUT = ['pointerdown', 'keydown', 'wheel'] as const;

/** Tells the lock about the customer's own input, in the browser. */
export function InputWatch({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    for (const type of CUSTOMER_INPUT) window.addEventListener(type, appLock.input, { capture: true, passive: true });
    return () => {
      for (const type of CUSTOMER_INPUT) window.removeEventListener(type, appLock.input, { capture: true });
    };
  }, []);
  return <>{children}</>;
}
