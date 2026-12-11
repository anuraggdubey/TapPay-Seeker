jest.mock('../src/config/solana', () => ({ CLUSTER: 'devnet' }));
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  loadHistoryJson,
  saveHistoryJson,
} from '../src/services/secureHistoryStore';
import {
  initHistory,
  recordTransaction,
  getTransactionHistory,
} from '../src/services/history';
const owner = '11111111111111111111111111111111';
it('encrypts history and binds its authentication tag to the exact case-sensitive scope', async () => {
  const a = 'devnet:AbC',
    b = 'devnet:abc';
  await saveHistoryJson(a, '{"private":"payment details"}');
  const stored = await AsyncStorage.getItem(`tappay:solana:history:v1:${a}`);
  expect(stored).not.toContain('payment details');
  expect(await loadHistoryJson(a)).toBe('{"private":"payment details"}');
  await AsyncStorage.setItem(`tappay:solana:history:v1:${b}`, stored!);
  await expect(loadHistoryJson(b)).rejects.toThrow();
});
it('hydrates before simultaneous mutations and scopes rows to wallet and cluster', async () => {
  const row: any = {
    id: 'a',
    walletAddress: owner,
    cluster: 'devnet',
    status: 'pending',
    timestamp: new Date().toISOString(),
  };
  await Promise.all([
    recordTransaction(row),
    recordTransaction({ ...row, id: 'b' }),
  ]);
  await initHistory(owner);
  expect(
    getTransactionHistory(owner)
      .map(r => r.id)
      .sort(),
  ).toEqual(['a', 'b']);
  expect(getTransactionHistory('anotherWallet')).toEqual([]);
});
it('does not overwrite an unreadable history envelope', async () => {
  const scope = 'devnet:corrupt';
  await AsyncStorage.setItem(`tappay:solana:history:v1:${scope}`, 'not-json');
  await expect(initHistory('corrupt')).rejects.toThrow();
  await expect(
    recordTransaction({ id: 'unsafe', walletAddress: 'corrupt' } as any),
  ).rejects.toThrow();
  expect(await AsyncStorage.getItem(`tappay:solana:history:v1:${scope}`)).toBe(
    'not-json',
  );
});

it('never regresses a verified receipt when an older reconciliation finishes later', async () => {
  const record: any = {
    id: 'verified',
    walletAddress: 'receiptOwner',
    cluster: 'devnet',
    status: 'confirmed',
    signature: 'settled',
  };
  await recordTransaction(record);
  await recordTransaction({ ...record, status: 'pending', signature: '' });
  expect(getTransactionHistory('receiptOwner')[0].status).toBe('confirmed');
  expect(getTransactionHistory('receiptOwner')[0].signature).toBe('settled');
});

it('preserves a resolved handle when an earlier RPC snapshot confirms later', async () => {
  const row: any = {
    id: 'named',
    walletAddress: 'namedOwner',
    cluster: 'devnet',
    status: 'pending',
    signature: 'sig',
    counterpartyUsername: 'recipient',
  };
  await recordTransaction(row);
  await recordTransaction({
    ...row,
    status: 'confirmed',
    counterpartyUsername: undefined,
  });
  expect(getTransactionHistory('namedOwner')[0].counterpartyUsername).toBe(
    'recipient',
  );
});

it('never rewrites the amount or recipient of a confirmed receipt', async () => {
  const row: any = {
    id: 'immutable',
    walletAddress: 'immutableOwner',
    cluster: 'devnet',
    status: 'confirmed',
    signature: 'verified',
    counterparty: 'recipient',
    amount: '1',
    mint: null,
    reference: 'ref',
    direction: 'sent',
  };
  await recordTransaction(row);
  await recordTransaction({
    ...row,
    amount: '10',
    counterparty: 'differentRecipient',
  });
  expect(getTransactionHistory('immutableOwner')[0].amount).toBe('1');
  expect(getTransactionHistory('immutableOwner')[0].counterparty).toBe(
    'recipient',
  );
});
