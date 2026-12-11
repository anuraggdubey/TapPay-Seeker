import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Keychain from 'react-native-keychain';
import {NativeModules, Platform} from 'react-native';
import {addressOfLocalSecret, type LocalWalletSecret} from './localWalletKeys';

const SERVICE = 'tappay.solana.local-wallet.v1';
const META = '@tappay_local_wallet_v1';
export interface LocalWalletInfo {
  address: string;
  kind: LocalWalletSecret['kind'];
  biometricProtected: true;
  keyService?: string;
}
const keyService = (info?: LocalWalletInfo | null) => {
  const service = info?.keyService || SERVICE;
  if (![SERVICE, `${SERVICE}.stage1`, `${SERVICE}.stage2`].includes(service))
    throw new Error('Invalid secure wallet storage reference');
  return service;
};
let saving = false;

export async function localWalletInfo(): Promise<LocalWalletInfo | null> {
  const raw = await AsyncStorage.getItem(META);
  if (!raw) {
    // A metadata write interrupted after Keychain creation must not permit overwrite.
    if (await Keychain.hasGenericPassword({service: SERVICE}))
      throw new Error(
        'A protected wallet exists. Unlock it before creating another wallet.'
      );
    return null;
  }
  return JSON.parse(raw) as LocalWalletInfo;
}

export async function saveLocalWallet(
  secret: LocalWalletSecret,
  expectedAddress?: string,
  restoreSameAccount = false
): Promise<LocalWalletInfo> {
  if (saving) throw new Error('A wallet operation is already running');
  saving = true;
  try {
    const existing = await localWalletInfo();
    if (existing && !restoreSameAccount)
      throw new Error(
        'A wallet already exists on this device. Log in to it or explicitly remove it first.'
      );
    if (
      Platform.OS === 'android' &&
      !(await NativeModules.DeviceAuth?.isDeviceSecure())
    )
      throw new Error(
        'Set a phone screen lock and enroll fingerprint or face unlock before storing a wallet.'
      );
    const address = addressOfLocalSecret(secret);
    if (expectedAddress && expectedAddress !== address)
      throw new Error('Recovered wallet does not match the backup account');
    if (existing && existing.address !== address)
      throw new Error(
        'Another wallet exists on this device. Remove it explicitly before importing a different account.'
      );
    const previousService = keyService(existing);
    const nextService = restoreSameAccount
      ? previousService === `${SERVICE}.stage1`
        ? `${SERVICE}.stage2`
        : `${SERVICE}.stage1`
      : SERVICE;
    const saved = await Keychain.setGenericPassword(
      'solana-wallet',
      JSON.stringify({address, secret}),
      {
        service: nextService,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        accessControl:
          Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
        storage: Keychain.STORAGE_TYPE.AES_GCM,
        authenticationPrompt: {title: 'Protect your TapPay wallet'},
      }
    );
    if (!saved)
      throw new Error('Could not protect this wallet in secure storage');
    const info: LocalWalletInfo = {
      address,
      kind: secret.kind,
      biometricProtected: true,
      keyService: nextService,
    };
    await AsyncStorage.setItem(META, JSON.stringify(info));
    // Commit the new protected entry before retiring an old/inaccessible one.
    if (existing && previousService !== nextService)
      await Keychain.resetGenericPassword({service: previousService});
    return info;
  } finally {
    saving = false;
  }
}

export async function readLocalWallet(
  title: string,
  expectedAddress?: string
): Promise<{address: string; secret: LocalWalletSecret}> {
  const raw = await AsyncStorage.getItem(META);
  const service = keyService(raw ? JSON.parse(raw) : null);
  const stored = await Keychain.getGenericPassword({
    service,
    accessControl:
      Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET_OR_DEVICE_PASSCODE,
    authenticationPrompt: {title, cancel: 'Cancel'},
  });
  if (!stored) throw new Error('No protected TapPay wallet found');
  const value = JSON.parse(stored.password) as {
    address: string;
    secret: LocalWalletSecret;
  };
  if (
    addressOfLocalSecret(value.secret) !== value.address ||
    (expectedAddress && value.address !== expectedAddress)
  )
    throw new Error('Wallet account does not match this operation');
  // Also repairs metadata if the initial installation was interrupted.
  await AsyncStorage.setItem(
    META,
    JSON.stringify({
      address: value.address,
      kind: value.secret.kind,
      biometricProtected: true,
      keyService: service,
    })
  );
  return value;
}

/** Explicit forget only. Normal logout must not delete keys, backups or history. */
export async function forgetLocalWallet(): Promise<void> {
  await readLocalWallet('Confirm removal of this device wallet');
  for (const service of [SERVICE, `${SERVICE}.stage1`, `${SERVICE}.stage2`])
    await Keychain.resetGenericPassword({service});
  await AsyncStorage.removeItem(META);
}
