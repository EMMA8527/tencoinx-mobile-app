import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { useAuth } from '@/contexts/AuthContext';
import NoticeModal from '@/components/NoticeModal';

type PromptLoginFn = (message?: string) => void;

const LoginPromptContext = createContext<PromptLoginFn | null>(null);

export function LoginPromptProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [visible, setVisible] = useState(false);
  const [message, setMessage] = useState('');

  const promptLogin = useCallback((msg?: string) => {
    setMessage(msg ?? 'Sign in to use this feature.');
    setVisible(true);
  }, []);

  const handlePrimary = useCallback(() => {
    setVisible(false);
    router.push('/auth/login' as never);
  }, [router]);

  const handleSecondary = useCallback(() => {
    setVisible(false);
  }, []);

  const value = useMemo(() => promptLogin, [promptLogin]);

  return (
    <LoginPromptContext.Provider value={value}>
      {children}
      <NoticeModal
        visible={visible}
        onClose={handleSecondary}
        title="Sign in required"
        message={message}
        variant="info"
        primaryLabel="Sign in"
        onPrimary={handlePrimary}
        secondaryLabel="Not now"
        onSecondary={handleSecondary}
        showDismiss={false}
      />
    </LoginPromptContext.Provider >
  );
}

export function useLoginPrompt(): PromptLoginFn {
  const ctx = useContext(LoginPromptContext);
  if (!ctx) {
    throw new Error('useLoginPrompt must be used within LoginPromptProvider');
  }
  return ctx;
}

/**
 * Returns a guard function: call with an optional message; returns true if authenticated,
 * otherwise opens the sign-in modal and returns false.
 */
export function useLoginGuard() {
  const { isAppMember } = useAuth();
  const promptLogin = useLoginPrompt();

  return useCallback(
    (message?: string) => {
      if (isAppMember) return true;
      promptLogin(message);
      return false;
    },
    [isAppMember, promptLogin]
  );
}
