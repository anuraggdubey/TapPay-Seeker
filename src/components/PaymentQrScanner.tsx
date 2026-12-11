import React, { useEffect, useState } from 'react';
import { Modal, View, Text, Alert, AppState } from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
} from 'react-native-vision-camera';
import { useTheme } from '../context/ThemeContext';
import PressableScale from './PressableScale';
import { decodePaymentRequest } from '../utils/apdu';
import type { PaymentIntent } from '../types/payment';
export default function PaymentQrScanner({
  visible,
  onClose,
  onRead,
}: {
  visible: boolean;
  onClose: () => void;
  onRead: (intent: PaymentIntent) => void;
}) {
  const device = useCameraDevice('back'),
    { colors } = useTheme();
  const [allowed, setAllowed] = useState(false),
    [foreground, setForeground] = useState(AppState.currentState === 'active');
  useEffect(() => {
    const sub = AppState.addEventListener('change', state =>
      setForeground(state === 'active'),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    let live = true;
    if (visible)
      void Camera.requestCameraPermission().then(status => {
        if (!live) return;
        if (status === 'granted') setAllowed(true);
        else {
          Alert.alert(
            'Camera permission',
            'Allow camera access to scan a payment request.',
          );
          onClose();
        }
      });
    return () => {
      live = false;
    };
  }, [visible, onClose]);
  const scanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: codes => {
      if (!visible) return;
      const request = decodePaymentRequest(codes[0]?.value || '');
      if (request) {
        onClose();
        onRead(request);
      }
    },
  });
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: colors.background,
          paddingTop: 50,
          paddingBottom: 30,
        }}
      >
        <Text
          style={{
            color: colors.text,
            fontSize: 22,
            fontWeight: '700',
            textAlign: 'center',
            marginBottom: 20,
          }}
        >
          Scan Payment Request
        </Text>
        {device && allowed ? (
          <Camera
            style={{ flex: 1 }}
            device={device}
            isActive={visible && foreground}
            codeScanner={scanner}
          />
        ) : (
          <Text style={{ color: colors.text, textAlign: 'center' }}>
            Camera unavailable. Paste the Solana payment link in the address
            field.
          </Text>
        )}
        <PressableScale
          onPress={onClose}
          contentStyle={{ padding: 20, alignItems: 'center' }}
        >
          <Text style={{ color: colors.accent, fontSize: 17 }}>Close</Text>
        </PressableScale>
      </View>
    </Modal>
  );
}
