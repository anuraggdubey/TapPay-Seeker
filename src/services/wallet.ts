import {
  transact,
  type Web3MobileWallet,
} from '@solana-mobile/mobile-wallet-adapter-protocol-web3js';
import { PublicKey, type VersionedTransaction } from '@solana/web3.js';
import * as Keychain from 'react-native-keychain';
import nacl from 'tweetnacl';
import bs58 from 'bs58';
import { APP_IDENTITY, CLUSTER } from '../config/solana';
import { base64, fromBase64, utf8 } from '../utils/bytes';
const SERVICE = `tappay.solana.authorization.${CLUSTER}`;
export interface WalletSession {
  address: string;
  accountBase64: string;
  authToken: string;
  walletUri?: string;
}
let session: WalletSession | null = null;
let epoch = 0;
let associating = false;
const listeners = new Set<() => void>();
let storageWrites: Promise<unknown> = Promise.resolve();
function serializeStorage<T>(operation: () => Promise<T>): Promise<T> {
  const result = storageWrites.catch(() => {}).then(operation);
  storageWrites = result;
  return result;
}
export const subscribeWallet = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
export const getWalletSession = (): WalletSession | null => session;
const emit = () => listeners.forEach(listener => listener());
async function persist(
  value: WalletSession,
  generation = epoch,
): Promise<void> {
  return serializeStorage(async () => {
    if (generation !== epoch) throw new Error('Wallet connection changed');
    const saved = await Keychain.setGenericPassword(
      'authorization',
      JSON.stringify(value),
      {
        service: SERVICE,
        accessible: Keychain.ACCESSIBLE.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
        storage: Keychain.STORAGE_TYPE.AES_GCM_NO_AUTH,
      },
    );
    if (!saved)
      throw new Error('Could not securely store wallet authorization');
    if (generation !== epoch) {
      await Keychain.resetGenericPassword({ service: SERVICE });
      throw new Error('Wallet connection changed');
    }
    session = value;
    emit();
  });
}
export async function restoreAuthorization(): Promise<void> {
  const stored = await Keychain.getGenericPassword({ service: SERVICE });
  if (!stored) return;
  try {
    const value = JSON.parse(stored.password) as WalletSession;
    if (
      !value.authToken ||
      new PublicKey(fromBase64(value.accountBase64)).toBase58() !==
        value.address
    )
      throw new Error('Invalid authorization');
    session = value;
    emit();
  } catch {
    await Keychain.resetGenericPassword({ service: SERVICE });
  }
}
async function association<T>(
  operation: (wallet: Web3MobileWallet) => Promise<T>,
): Promise<T> {
  if (associating) throw new Error('A wallet request is already open');
  associating = true;
  try {
    return await transact(
      operation,
      session?.walletUri ? { baseUri: session.walletUri } : undefined,
    );
  } finally {
    associating = false;
  }
}
async function authorize(
  wallet: Web3MobileWallet,
  expected?: string,
): Promise<WalletSession> {
  const generation = epoch;
  let authorization;
  try {
    authorization = await wallet.authorize({
      chain: `solana:${CLUSTER === 'mainnet-beta' ? 'mainnet' : 'devnet'}`,
      identity: APP_IDENTITY,
      ...(session ? { auth_token: session.authToken } : {}),
    });
  } catch (error) {
    // Revoked sessions must be explicitly reconnected; never silently switch accounts during payment.
    throw new Error(
      `Wallet authorization failed. Reconnect your wallet. ${
        (error as Error).message
      }`,
    );
  }
  const accounts = authorization.accounts;
  const account = expected
    ? accounts.find(
        a => new PublicKey(fromBase64(a.address)).toBase58() === expected,
      )
    : accounts[0];
  if (!account || generation !== epoch)
    throw new Error(
      'Wallet account changed. Reconnect and review the payment again.',
    );
  const value: WalletSession = {
    address: new PublicKey(fromBase64(account.address)).toBase58(),
    accountBase64: account.address,
    authToken: authorization.auth_token,
    walletUri: authorization.wallet_uri_base,
  };
  return value;
}
export async function connectWallet(): Promise<WalletSession> {
  const generation = epoch;
  const value = await association(wallet => authorize(wallet));
  if (generation !== epoch) throw new Error('Wallet connection changed');
  // Close the wallet association before touching device storage or notifying UI.
  await persist(value, generation);
  return value;
}
export async function disconnectWallet(): Promise<void> {
  const old = session;
  epoch++;
  // Deauthorization can require wallet UI; local disconnect still succeeds if that wallet is gone.
  try {
    if (old)
      await association(wallet =>
        wallet.deauthorize({ auth_token: old.authToken }),
      );
  } finally {
    await serializeStorage(async () => {
      await Keychain.resetGenericPassword({ service: SERVICE });
      session = null;
      emit();
    });
  }
}
export async function withAuthorizedWallet<T>(
  expected: string,
  action: (wallet: Web3MobileWallet) => Promise<T>,
): Promise<T> {
  if (session?.address !== expected)
    throw new Error('Wallet changed. Review the payment again.');
  const generation = epoch;
  let authorization: WalletSession | undefined;
  try {
    return await association(async wallet => {
      authorization = await authorize(wallet, expected);
      return action(wallet);
    });
  } finally {
    if (authorization && generation === epoch && session?.address === expected)
      await persist(authorization, generation);
  }
}
export async function signMessage(
  message: string,
  expected = session?.address,
): Promise<string> {
  if (!expected) throw new Error('Connect a wallet first');
  return withAuthorizedWallet(expected, async wallet => {
    const payload = utf8(message);
    const [signed] = await wallet.signMessages({
      addresses: [base64(new PublicKey(expected).toBytes())],
      payloads: [payload],
    });
    // MWA sign_messages returns the original payload followed by one signature per address.
    const signature = signed?.slice(payload.length);
    if (
      !signature ||
      signature.length !== 64 ||
      !signed
        .slice(0, payload.length)
        .every((value, index) => value === payload[index]) ||
      !nacl.sign.detached.verify(
        payload,
        signature,
        new PublicKey(expected).toBytes(),
      )
    )
      throw new Error('Wallet returned an invalid message signature');
    return base64(signature);
  });
}
export async function signAndSend(
  transaction: VersionedTransaction,
  owner: string,
  beforeSigning?: () => Promise<void>,
): Promise<string> {
  return withAuthorizedWallet(owner, async wallet => {
    await beforeSigning?.();
    const [signature] = await wallet.signAndSendTransactions({
      transactions: [transaction],
      skipPreflight: false,
      commitment: 'confirmed',
    });
    if (!signature || bs58.decode(signature).length !== 64)
      throw new Error('Wallet returned an invalid transaction signature');
    return signature;
  });
}
