import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { Connection, Keypair } from '@solana/web3.js';
import {
  buildDirectPayment,
  verifyPayment,
} from '../src/services/solanaTransactions';
import { getMint } from '@solana/spl-token';
import { USDC_MINT } from '../src/config/solana';
import type { PaymentIntent } from '../src/types/payment';
async function main() {
  if (process.env.SOLANA_CLUSTER && process.env.SOLANA_CLUSTER !== 'devnet')
    throw new Error('Smoke test refuses non-devnet');
  const rpc = new Connection(
    process.env.SOLANA_RPC_URL || 'https://api.devnet.solana.com',
    'confirmed',
  );
  assert.equal(
    await rpc.getGenesisHash(),
    'EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG',
  );
  const usdc = await getMint(rpc, USDC_MINT);
  assert.equal(usdc.decimals, 6);
  assert.ok(usdc.isInitialized);
  console.log('PASS live devnet genesis and Circle USDC mint (6 decimals)');
  mkdirSync('.secrets', { recursive: true });
  const path = '.secrets/devnet-payer.json';
  if (!existsSync(path)) {
    const key = Keypair.generate();
    writeFileSync(path, JSON.stringify(Array.from(key.secretKey)));
  }
  const payer = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(readFileSync(path, 'utf8'))),
  );
  const balance = await rpc.getBalance(payer.publicKey);
  if (balance < 3000000)
    throw new Error(
      `Devnet test account ${payer.publicKey.toBase58()} needs at least 0.003 SOL. Fund only this devnet address with the official faucet.`,
    );
  const receiverPath = '.secrets/devnet-receiver.json';
  if (!existsSync(receiverPath)) {
    writeFileSync(
      receiverPath,
      JSON.stringify(Array.from(Keypair.generate().secretKey)),
    );
  }
  const receiver = Keypair.fromSecretKey(
    Uint8Array.from(JSON.parse(readFileSync(receiverPath, 'utf8'))),
  );
  const intent: PaymentIntent = {
    version: 1,
    cluster: 'devnet',
    recipient: receiver.publicKey.toBase58(),
    reference: Keypair.generate().publicKey.toBase58(),
    amount: '0.001',
    mint: null,
    expiresAt: Date.now() + 120000,
  };
  const built = await buildDirectPayment(
    rpc,
    payer.publicKey.toBase58(),
    intent,
  );
  built.transaction.sign([payer]);
  const signature = await rpc.sendRawTransaction(built.transaction.serialize());
  await rpc.confirmTransaction({ ...built, signature }, 'confirmed');
  assert.ok(await verifyPayment(rpc, signature, intent));
  console.log(
    JSON.stringify({
      cluster: 'devnet',
      signature,
      recipient: intent.recipient,
      amount: intent.amount,
      explorer: `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
    }),
  );
}
main().catch(e => {
  console.error(e.message);
  process.exitCode = 1;
});
