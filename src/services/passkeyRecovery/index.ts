import AsyncStorage from '@react-native-async-storage/async-storage';
import {supabase} from '../../config/supabase';
import {CLUSTER} from '../../config/solana';
import {PASSKEY_RP_ID} from '../../config/passkey';
import {readLocalWallet, localWalletInfo} from '../localWalletStore';
import {
  getWalletSession,
  installLocalWallet,
  signMessage,
  restoreLocalWalletFromBackup,
} from '../wallet';
import {
  encryptRecovery,
  decryptRecovery,
  blobDigest,
  type RecoveryBlob,
} from './crypto';
import {createRecoveryPasskey, getRecoveryPasskey} from './provider';
import {recoveryProofMessage, type RecoveryProof} from './proof';

export interface PasskeyStatus {
  linked: boolean;
  credentialId?: string;
  updatedAt?: string;
}
const statusKey = (address: string) =>
  `@tappay_recovery_v2:${CLUSTER}:${address}`;
export async function getPasskeyStatus(
  address: string
): Promise<PasskeyStatus> {
  const value = await AsyncStorage.getItem(statusKey(address));
  return value ? JSON.parse(value) : {linked: false};
}
async function api(
  body: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const {data, error} = await supabase.functions.invoke('passkey-recovery', {
    body,
  });
  if (error) {
    let message = 'Recovery service unavailable';
    try {
      message = (await error.context?.json())?.error || message;
    } catch {
      /* Generic error only. */
    }
    throw new Error(message);
  }
  return data;
}
async function updateBackup(
  action: 'put' | 'delete',
  address: string,
  credentialId: string,
  blob?: RecoveryBlob
): Promise<void> {
  if (
    getWalletSession()?.kind !== 'embedded' ||
    getWalletSession()?.address !== address
  )
    throw new Error('Unlock this TapPay wallet first');
  const response = await api({
    action: 'challenge',
    requestedAction: action,
    credentialId,
    walletAddress: address,
    cluster: CLUSTER,
    ...(blob ? {blob} : {}),
  });
  const proof = response.proof as RecoveryProof;
  if (
    !proof ||
    proof.action !== action ||
    proof.walletAddress !== address ||
    proof.credentialId !== credentialId ||
    proof.cluster !== CLUSTER ||
    proof.digest !== (blob ? blobDigest(blob) : 'delete') ||
    Date.parse(proof.expiresAt) <= Date.now() ||
    Date.parse(proof.expiresAt) > Date.now() + 310000 ||
    response.message !== recoveryProofMessage(proof)
  )
    throw new Error('Invalid recovery ownership challenge');
  const signature = await signMessage(response.message as string, address);
  if (getWalletSession()?.address !== address)
    throw new Error('Wallet changed during recovery setup');
  await api({action: 'prove', nonce: proof.nonce, signature});
}
export async function linkPasskeyBackup(): Promise<PasskeyStatus> {
  const owner = getWalletSession();
  if (owner?.kind !== 'embedded')
    throw new Error(
      'Passkey backup is available for wallets created or imported into TapPay'
    );
  const wallet = await readLocalWallet(
    'Authenticate to back up this wallet',
    owner.address
  );
  const credential = await createRecoveryPasskey(owner.address);
  try {
    if (getWalletSession()?.address !== owner.address)
      throw new Error('Wallet changed');
    const blob = encryptRecovery(
      wallet.secret,
      credential.prf,
      credential.credentialId,
      owner.address
    );
    await updateBackup('put', owner.address, credential.credentialId, blob);
    // Confirm durable upload, not merely successful credential creation.
    const stored = await api({
      action: 'get',
      credentialId: credential.credentialId,
    });
    if (stored.walletAddress !== owner.address || stored.rpId !== PASSKEY_RP_ID)
      throw new Error('Backup verification failed');
    decryptRecovery(
      stored.blob as RecoveryBlob,
      credential.prf,
      credential.credentialId,
      owner.address
    );
    const status = {
      linked: true,
      credentialId: credential.credentialId,
      updatedAt: new Date().toISOString(),
    };
    await AsyncStorage.setItem(
      statusKey(owner.address),
      JSON.stringify(status)
    );
    return status;
  } finally {
    credential.prf.fill(0);
  }
}
export async function recoverWithPasskey(): Promise<void> {
  if (getWalletSession()) throw new Error('Log out before recovering a wallet');
  const credential = await getRecoveryPasskey();
  try {
    const stored = await api({
      action: 'get',
      credentialId: credential.credentialId,
    });
    if (
      typeof stored.walletAddress !== 'string' ||
      stored.rpId !== PASSKEY_RP_ID
    )
      throw new Error('Invalid recovery backup');
    const secret = decryptRecovery(
      stored.blob as RecoveryBlob,
      credential.prf,
      credential.credentialId,
      stored.walletAddress
    );
    const existing = await localWalletInfo();
    if (existing && existing.address !== stored.walletAddress)
      throw new Error(
        'Another wallet exists on this device. Remove it explicitly before restoring this account.'
      );
    if (existing)
      await restoreLocalWalletFromBackup(secret, stored.walletAddress);
    else await installLocalWallet(secret, stored.walletAddress);
    await AsyncStorage.setItem(
      statusKey(stored.walletAddress),
      JSON.stringify({
        linked: true,
        credentialId: credential.credentialId,
        updatedAt: new Date().toISOString(),
      })
    );
  } finally {
    credential.prf.fill(0);
  }
}
export async function removePasskeyBackup(address: string): Promise<void> {
  const status = await getPasskeyStatus(address);
  if (!status.credentialId)
    throw new Error('No recovery credential is linked on this device');
  await updateBackup('delete', address, status.credentialId);
  await AsyncStorage.removeItem(statusKey(address));
}
