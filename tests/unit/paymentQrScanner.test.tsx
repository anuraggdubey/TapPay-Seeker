jest.mock('rpc-websockets', () => ({
  CommonClient: class {},
  WebSocket: class {},
}));
jest.mock('../../src/context/ThemeContext', () => ({
  useTheme: () => ({
    colors: {
      background: '#fff',
      text: '#111',
      textMuted: '#777',
      surfaceSolidElevated: '#eee',
    },
  }),
}));
jest.mock('react-native-vision-camera', () => ({
  Camera: Object.assign(
    (props: unknown) =>
      require('react').createElement(require('react-native').View, props),
    {
      requestCameraPermission: jest.fn().mockResolvedValue('granted'),
      getCameraPermissionStatus: jest.fn(() => 'granted'),
    },
  ),
  useCameraDevice: () => ({ id: 'back' }),
  useCodeScanner: jest.fn(options => options),
}));
import React from 'react';
import { AppState } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { Camera, useCodeScanner } from 'react-native-vision-camera';
import Scanner from '../../src/components/PaymentQrScanner';
import { accountQrPayload } from '../../src/utils/paymentQr';
import { Keypair } from '@solana/web3.js';
const address = Keypair.generate().publicKey.toBase58();
beforeEach(() => {
  jest.clearAllMocks();
  AppState.currentState = 'active';
  (Camera.requestCameraPermission as jest.Mock).mockResolvedValue('granted');
});
it('accepts one valid account QR and delivers it only once even when frames repeat', async () => {
  const onRead = jest.fn(),
    onClose = jest.fn();
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <Scanner inline visible onRead={onRead} onClose={onClose} />,
    );
  });
  const callback = (useCodeScanner as jest.Mock).mock.calls.at(-1)[0]
    .onCodeScanned;
  await act(async () => {
    callback([{ value: accountQrPayload(address) }]);
    callback([{ value: accountQrPayload(address) }]);
  });
  expect(onRead).toHaveBeenCalledTimes(1);
  expect(onRead.mock.calls[0][0].recipient).toBe(address);
  expect(onClose).not.toHaveBeenCalled();
  await act(async () => tree!.unmount());
});
it('keeps the scanner open with recovery controls when camera permission is denied', async () => {
  (Camera.requestCameraPermission as jest.Mock).mockResolvedValue('denied');
  const close = jest.fn();
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <Scanner inline visible onRead={jest.fn()} onClose={close} />,
    );
  });
  expect(close).not.toHaveBeenCalled();
  expect(JSON.stringify(tree!.toJSON())).toContain('Open camera settings');
  await act(async () => tree!.unmount());
});
it('ignores invalid codes instead of closing or starting a payment', async () => {
  const onRead = jest.fn();
  let tree: renderer.ReactTestRenderer;
  await act(async () => {
    tree = renderer.create(
      <Scanner inline visible onRead={onRead} onClose={jest.fn()} />,
    );
  });
  const callback = (useCodeScanner as jest.Mock).mock.calls.at(-1)[0]
    .onCodeScanned;
  await act(async () => {
    callback([{ value: 'https://unrelated.example/' }]);
  });
  expect(onRead).not.toHaveBeenCalled();
  await act(async () => tree!.unmount());
});
