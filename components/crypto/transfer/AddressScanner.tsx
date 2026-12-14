import React, { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { CameraOff } from 'lucide-react-native';
import { useTheme } from '@/contexts/ThemeContext';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { layout, radii, spacing } from '@/constants/layout';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Screen } from '@/components/ui/Screen';
import { ScreenBar } from '@/components/ui/ScreenBar';
import { ModalWindow } from '@/components/ui/ModalWindow';
import { Text } from '@/components/ui/Text';

export interface AddressScannerProps {
  visible: boolean;
  /** "Tron": said under the camera. */
  networkName: string;
  onClose: () => void;
  /** Takes the code's text. Return why it cannot be used, or null when it was taken (and close the scanner). */
  onCode: (text: string) => string | null;
}

/** The camera, full screen, reading one QR code. Nothing is photographed or stored. */
export function AddressScanner({ visible, networkName, onClose, onCode }: AddressScannerProps) {
  const reduceMotion = useReduceMotion();
  return (
    <ModalWindow visible={visible} animationType={reduceMotion ? 'none' : 'slide'} onRequestClose={onClose}>
      {/* Its own component, so each opening starts fresh */}
      <ScannerBody networkName={networkName} onClose={onClose} onCode={onCode} />
    </ModalWindow>
  );
}

function ScannerBody({ networkName, onClose, onCode }: Omit<AddressScannerProps, 'visible'>) {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [answered, setAnswered] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // The camera reports the same code many times a second; each text is handled once
  const lastText = useRef<string | null>(null);
  const asked = useRef(false);

  useEffect(() => {
    if (!permission || permission.granted || !permission.canAskAgain || asked.current) return;
    asked.current = true;
    void requestPermission()
      .catch(() => undefined)
      .finally(() => setAnswered(true));
  }, [permission, requestPermission]);

  const read = (text: string) => {
    if (text === lastText.current) return;
    lastText.current = text;
    const refusal = onCode(text);
    setProblem(refusal);
    void Haptics.notificationAsync(
      refusal ? Haptics.NotificationFeedbackType.Error : Haptics.NotificationFeedbackType.Success,
    ).catch(() => undefined);
  };

  const refused = permission !== null && !permission.granted && (answered || !permission.canAskAgain);

  return (
    <Screen scroll={false} header={<ScreenBar title="Scan address" onBack={onClose} />} testID="address-scanner">
      {permission?.granted ? (
        <View style={styles.body}>
          <View
            accessible
            accessibilityLabel="Camera. Point it at the address QR code."
            style={[styles.camera, { backgroundColor: colors.surface, borderColor: colors.borderStrong }]}
          >
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
              onBarcodeScanned={({ data }) => read(data)}
            />
          </View>
          <Text color="textSecondary" align="center">
            {`Point the camera at the recipient's ${networkName} address QR code.`}
          </Text>
          {problem ? <ErrorBanner message={problem} /> : null}
        </View>
      ) : null}
      {refused ? (
        <View style={styles.body}>
          <Card>
            <EmptyState
              icon={CameraOff}
              title="Camera access is off"
              body="Allow the camera in your phone's settings to scan a code, or paste the address instead."
              actionLabel="Paste instead"
              onAction={onClose}
            />
            <Button
              label="Open settings"
              variant="text"
              onPress={() => void Linking.openSettings().catch(() => undefined)}
              style={styles.settings}
            />
          </Card>
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.lg, paddingTop: spacing.sm },
  camera: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radii.hero,
    borderWidth: layout.hairline,
    overflow: 'hidden',
  },
  settings: { alignSelf: 'center', marginBottom: spacing.sm },
});
