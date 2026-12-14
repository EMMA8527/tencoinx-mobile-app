import React, { useEffect, useRef } from 'react';
import { BackHandler } from 'react-native';
import { Stack } from 'expo-router';

export interface StepBackProps {
  /** A step inside the screen is showing, so "back" means the step before and not the screen before. */
  active: boolean;
  onBack: () => void;
}

/**
 * Keeps Android's back button inside a screen that has steps, and turns the iOS swipe off while a step is open (the
 * swipe always leaves the whole screen). Keep it mounted: the swipe is only restored by rendering it with `active` false.
 */
export function StepBack({ active, onBack }: StepBackProps) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });

  useEffect(() => {
    if (!active) return undefined;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      latest.current();
      return true;
    });
    return () => subscription.remove();
  }, [active]);

  return <Stack.Screen options={{ gestureEnabled: !active }} />;
}
