import React, { useEffect, useRef, useState } from 'react';
import { Modal, type ModalProps } from 'react-native';
import { useIsLocked } from '@/hooks/useAppLock';
import { Cover } from './Cover';

/**
 * React Native's `Modal` for everything in the app; never use that one directly. A modal has a window of its own, so it
 * needs two things the screens under the lock get for free:
 * - It covers its content while the app is locked or in the app switcher.
 * - One asked for while the app is locked waits for the unlock: a later window would open above the lock.
 */
export function ModalWindow({ visible = true, onDismiss, children, ...rest }: ModalProps) {
  const locked = useIsLocked();
  const waiting = visible && locked;
  const [shown, setShown] = useState(visible && !locked);
  if (shown !== visible && !waiting) setShown(visible);

  // Asked for and closed again while locked: it was never on screen, so iOS does not report its end
  const wasWaiting = useRef(false);
  useEffect(() => {
    const neverShown = wasWaiting.current && !visible;
    wasWaiting.current = waiting && !shown;
    if (neverShown) onDismiss?.();
  }, [onDismiss, shown, visible, waiting]);

  return (
    <Modal {...rest} visible={shown} onDismiss={onDismiss}>
      {children}
      <Cover />
    </Modal>
  );
}
