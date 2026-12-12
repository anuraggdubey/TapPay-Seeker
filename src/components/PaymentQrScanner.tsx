import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  AppState,
  Linking,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCodeScanner,
} from 'react-native-vision-camera';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import PressableScale from './PressableScale';
import { decodePaymentQr } from '../utils/paymentQr';
import type { PaymentIntent } from '../types/payment';
export default function PaymentQrScanner({
  visible,
  onClose,
  onRead,
  inline = false,
}: {
  visible: boolean;
  onClose: () => void;
  onRead: (intent: PaymentIntent) => void;
  inline?: boolean;
}) {
  const device = useCameraDevice('back'),
    { colors } = useTheme(),
    insets = useSafeAreaInsets();
  const [permission, setPermission] = useState<
      'loading' | 'granted' | 'denied'
    >('loading'),
    [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [hint, setHint] = useState('Point your camera at a TapPay QR code.'),
    [manual, setManual] = useState(''),
    [cameraError, setCameraError] = useState(false);
  const delivered = useRef(false),
    callbacks = useRef({ onClose, onRead });
  callbacks.current = { onClose, onRead };
  useEffect(() => {
    let live = true;
    if (visible) {
      delivered.current = false;
      setPermission('loading');
      void Camera.requestCameraPermission()
        .then(status => {
          if (live) setPermission(status === 'granted' ? 'granted' : 'denied');
        })
        .catch(() => {
          if (live) setPermission('denied');
        });
    }
    return () => {
      live = false;
    };
  }, [visible]);
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      setForeground(state === 'active');
      if (state === 'active')
        setPermission(
          Camera.getCameraPermissionStatus() === 'granted'
            ? 'granted'
            : 'denied',
        );
    });
    return () => sub.remove();
  }, []);
  const accept = useCallback(
    (value: string) => {
      if (!visible || delivered.current) return false;
      const request = decodePaymentQr(value);
      if (!request) {
        setHint(
          'QR not recognized, expired, or for another network. Try a current TapPay payment or wallet QR.',
        );
        return false;
      }
      delivered.current = true;
      if (!inline) callbacks.current.onClose();
      callbacks.current.onRead(request);
      return true;
    },
    [visible, inline],
  );
  const scanner = useCodeScanner({
    codeTypes: ['qr'],
    onCodeScanned: codes => {
      if (permission !== 'granted' || !foreground) return;
      for (const code of codes) {
        if (code.value && accept(code.value)) break;
      }
    },
  });
  const content = (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: insets.top + 12,
        paddingBottom: insets.bottom + 10,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 20,
          paddingBottom: 16,
        }}
      >
        <Text style={{ fontSize: 19, fontWeight: '700', color: colors.text }}>
          Scan QR code
        </Text>
        <PressableScale
          accessibilityLabel="Close scanner"
          onPress={onClose}
          contentStyle={{ padding: 10 }}
        >
          <Text style={{ fontSize: 21, color: colors.text }}>×</Text>
        </PressableScale>
      </View>
      <View
        style={{
          flex: 1,
          backgroundColor: '#111315',
          marginHorizontal: 18,
          borderRadius: 24,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {visible && device && permission === 'granted' && !cameraError ? (
          <>
            <Camera
              style={StyleSheet.absoluteFill}
              device={device}
              isActive={visible && foreground}
              codeScanner={scanner}
              androidPreviewViewType="texture-view"
              onError={() => {
                setCameraError(true);
                setHint(
                  'Camera preview could not start. You can paste a payment link below.',
                );
              }}
            />
            <View
              pointerEvents="none"
              style={{
                width: 220,
                height: 220,
                borderWidth: 2,
                borderColor: '#FFF',
                borderRadius: 20,
              }}
            />
          </>
        ) : permission === 'loading' ? (
          <ActivityIndicator color="#FFF" />
        ) : (
          <View style={{ padding: 28, alignItems: 'center', gap: 16 }}>
            <Text style={{ color: '#FFF', textAlign: 'center', fontSize: 14 }}>
              {permission === 'denied'
                ? 'Allow camera access to scan a payment.'
                : 'Camera unavailable. Paste a payment link below.'}
            </Text>
            {permission === 'denied' && (
              <PressableScale
                onPress={() => void Linking.openSettings()}
                contentStyle={{
                  backgroundColor: '#FFF',
                  borderRadius: 24,
                  padding: 14,
                }}
              >
                <Text style={{ color: '#0D0F11' }}>Open camera settings</Text>
              </PressableScale>
            )}
          </View>
        )}
      </View>
      <Text
        accessibilityLiveRegion="polite"
        style={{
          fontSize: 12,
          lineHeight: 18,
          color: colors.textMuted,
          textAlign: 'center',
          marginHorizontal: 24,
          marginVertical: 14,
        }}
      >
        {hint}
      </Text>
      <View style={{ flexDirection: 'row', marginHorizontal: 18, gap: 8 }}>
        <TextInput
          value={manual}
          onChangeText={setManual}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Or paste a Solana payment link"
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Paste payment link"
          style={{
            flex: 1,
            minWidth: 0,
            backgroundColor: colors.surfaceSolidElevated,
            borderRadius: 20,
            paddingHorizontal: 14,
            color: colors.text,
            fontSize: 13,
          }}
        />
        <PressableScale
          accessibilityLabel="Read payment link"
          onPress={() => accept(manual)}
          contentStyle={{
            backgroundColor: colors.text,
            padding: 15,
            borderRadius: 22,
          }}
        >
          <Text style={{ color: colors.background, fontSize: 13 }}>
            Continue
          </Text>
        </PressableScale>
      </View>
    </View>
  );
  return inline ? (
    content
  ) : (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {content}
    </Modal>
  );
}
