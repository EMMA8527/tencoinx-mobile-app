import React, { useCallback, useMemo, useRef, useState } from 'react';
import { useFocusEffect, useRouter } from 'expo-router';
import { DojahVerificationModal } from '@/components/verification';
import { AddressForm } from '@/components/verification/flow/AddressForm';
import { IdentityForm } from '@/components/verification/flow/IdentityForm';
import { NameSheet } from '@/components/verification/flow/NameSheet';
import { Overview } from '@/components/verification/flow/Overview';
import { StepBack } from '@/components/verification/flow/StepBack';
import { useResultWatch } from '@/components/verification/flow/useResultWatch';
import { readVerification } from '@/components/verification/flow/verificationState';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';

type Section = 'overview' | 'identity' | 'address';

/**
 * Where the customer stands with their phone, identity and address. The status is always GET /user/me: the Dojah widget
 * only says that the customer finished, and the server decides the result.
 */
export default function VerificationScreen() {
  const { userProfile, refreshUserProfile } = useAuth();
  const router = useRouter();
  const toast = useToast();
  const [view, setView] = useState<Section>('overview');
  const [widgetOpen, setWidgetOpen] = useState(false);
  const [nameOpen, setNameOpen] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshFailed, setRefreshFailed] = useState(false);
  const submitted = useRef(false);

  const snapshot = useMemo(() => (userProfile ? readVerification(userProfile) : null), [userProfile]);

  const refresh = useCallback(async () => {
    // Null means the request failed; the profile already on screen is kept
    const fresh = await refreshUserProfile();
    setRefreshFailed(fresh === null);
    return fresh;
  }, [refreshUserProfile]);

  const settled = snapshot?.identity === 'verified' || snapshot?.identity === 'checking';
  const answer = `${snapshot?.identity ?? ''}:${snapshot?.message ?? ''}`;
  const { waiting, start: watchForResult } = useResultWatch(answer, refresh);

  // Coming back from the phone screen, or from a notification, shows the server's current answer
  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  const toOverview = useCallback(() => setView('overview'), []);

  const pullToRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      await refresh();
    } finally {
      setRefreshing(false);
    }
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const closeWidget = () => {
    setWidgetOpen(false);
    toOverview();
    void refresh();
  };

  return (
    <>
      <StepBack active={view !== 'overview'} onBack={toOverview} />
      {view === 'address' && snapshot ? (
        <AddressForm
          saved={snapshot.address}
          country={snapshot.country}
          onBack={toOverview}
          onSaved={() => {
            toOverview();
            toast('Address saved');
          }}
        />
      ) : view === 'identity' && snapshot ? (
        <IdentityForm
          snapshot={snapshot}
          onBack={toOverview}
          onCorrectName={() => setNameOpen(true)}
          onStart={() => {
            submitted.current = false;
            setStopped(false);
            setWidgetOpen(true);
          }}
        />
      ) : (
        <Overview
          snapshot={snapshot}
          waiting={waiting}
          stopped={stopped && !waiting && !settled}
          refreshing={refreshing}
          refreshFailed={refreshFailed}
          onRefresh={() => void pullToRefresh()}
          onBack={leave}
          onSupport={() => router.push('/support/contact-support')}
          onVerifyPhone={() => router.push('/profile/verify-phone')}
          onVerifyIdentity={() => setView('identity')}
          onAddress={() => setView('address')}
          onCorrectName={() => setNameOpen(true)}
        />
      )}

      <NameSheet
        visible={nameOpen}
        fullName={snapshot?.fullName ?? ''}
        onClose={() => setNameOpen(false)}
        onSaved={refresh}
      />
      <DojahVerificationModal
        visible={widgetOpen}
        onClose={closeWidget}
        onSubmitted={() => {
          // The widget can report the same end more than once
          if (submitted.current) return;
          submitted.current = true;
          watchForResult();
          closeWidget();
        }}
        onError={() => {
          if (submitted.current) return;
          setStopped(true);
          closeWidget();
        }}
      />
    </>
  );
}
