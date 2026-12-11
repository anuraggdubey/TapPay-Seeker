import { Buffer } from 'buffer';
import {
  Connection,
  PublicKey,
  SystemProgram,
  SystemInstruction,
  TransactionInstruction,
  TransactionMessage,
  VersionedTransaction,
} from '@solana/web3.js';
import {
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddressSync,
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  getMint,
  unpackAccount,
  decodeTransferCheckedInstruction,
} from '@solana/spl-token';
import { MEMO_PROGRAM } from '../config/solana';
import { parseAtomic, formatAtomic } from '../utils/amounts';
import type { PaymentIntent } from '../types/payment';
export interface BuiltPayment {
  transaction: VersionedTransaction;
  blockhash: string;
  lastValidBlockHeight: number;
  feeLamports: bigint;
  rentLamports: bigint;
}
export function referenceInstruction(
  ix: TransactionInstruction,
  reference: string,
): TransactionInstruction {
  const key = new PublicKey(reference);
  if (
    key.equals(ix.programId) ||
    ix.keys.some(account => account.pubkey.equals(key))
  )
    throw new Error(
      'Payment reference must be distinct from transfer accounts',
    );
  ix.keys.push({
    pubkey: new PublicKey(reference),
    isSigner: false,
    isWritable: false,
  });
  return ix;
}
export async function transferInstructions(
  rpc: Connection,
  owner: PublicKey,
  intent: PaymentIntent,
): Promise<{ instructions: TransactionInstruction[]; rent: bigint }> {
  const recipient = new PublicKey(intent.recipient);
  if (owner.equals(recipient)) throw new Error('Cannot pay your own account');
  const memo = () =>
    new TransactionInstruction({
      programId: MEMO_PROGRAM,
      keys: [],
      data: Buffer.from(`tappay:${intent.reference}`),
    });
  if (!intent.mint)
    return {
      instructions: [
        memo(),
        referenceInstruction(
          SystemProgram.transfer({
            fromPubkey: owner,
            toPubkey: recipient,
            lamports: parseAtomic(intent.amount, 9),
          }),
          intent.reference,
        ),
      ],
      rent: 0n,
    };
  const mint = new PublicKey(intent.mint);
  const info = await getMint(rpc, mint, 'confirmed', TOKEN_PROGRAM_ID);
  if (!info.isInitialized) throw new Error('Token mint is not initialized');
  const amount = parseAtomic(intent.amount, info.decimals);
  const destination = getAssociatedTokenAddressSync(
    mint,
    recipient,
    false,
    TOKEN_PROGRAM_ID,
  );
  const exists = await rpc.getAccountInfo(destination, 'confirmed');
  const instructions: TransactionInstruction[] = [
    createAssociatedTokenAccountIdempotentInstruction(
      owner,
      destination,
      recipient,
      mint,
    ),
  ];
  const rent = exists
    ? 0n
    : BigInt(await rpc.getMinimumBalanceForRentExemption(165));
  const sources = await rpc.getTokenAccountsByOwner(owner, { mint });
  let remaining = amount;
  for (const item of sources.value) {
    const account = unpackAccount(item.pubkey, item.account, TOKEN_PROGRAM_ID);
    if (account.isFrozen || account.amount === 0n || remaining === 0n) continue;
    const take = account.amount < remaining ? account.amount : remaining;
    instructions.push(
      memo(),
      referenceInstruction(
        createTransferCheckedInstruction(
          item.pubkey,
          mint,
          destination,
          owner,
          take,
          info.decimals,
        ),
        intent.reference,
      ),
    );
    remaining -= take;
  }
  if (remaining > 0n) throw new Error('Insufficient unfrozen token balance');
  return { instructions, rent };
}
export async function compilePayment(
  rpc: Connection,
  owner: PublicKey,
  instructions: TransactionInstruction[],
  rent = 0n,
  lookupTables: Parameters<TransactionMessage['compileToV0Message']>[0] = [],
): Promise<BuiltPayment> {
  const lifetime = await rpc.getLatestBlockhash('confirmed');
  const message = new TransactionMessage({
    payerKey: owner,
    recentBlockhash: lifetime.blockhash,
    instructions,
  }).compileToV0Message(lookupTables);
  const transaction = new VersionedTransaction(message);
  if (transaction.serialize().length > 1232)
    throw new Error('Payment route is too large. Choose another token.');
  const fee = await rpc.getFeeForMessage(message, 'confirmed');
  if (fee.value === null) throw new Error('Could not estimate transaction fee');
  const simulation = await rpc.simulateTransaction(transaction, {
    sigVerify: false,
    commitment: 'confirmed',
  });
  if (simulation.value.err)
    throw new Error(
      `Payment simulation failed: ${JSON.stringify(simulation.value.err)}`,
    );
  return {
    transaction,
    ...lifetime,
    feeLamports: BigInt(fee.value),
    rentLamports: rent,
  };
}
export async function buildDirectPayment(
  rpc: Connection,
  owner: string,
  intent: PaymentIntent,
): Promise<BuiltPayment> {
  const payer = new PublicKey(owner);
  const { instructions, rent } = await transferInstructions(rpc, payer, intent);
  const built = await compilePayment(rpc, payer, instructions, rent);
  const balance = BigInt(await rpc.getBalance(payer));
  if (
    balance <
    built.feeLamports +
      rent +
      (intent.mint ? 0n : parseAtomic(intent.amount, 9))
  )
    throw new Error('Insufficient SOL for payment, fee and account creation');
  return built;
}
export interface VerifiedPayment {
  sender: string;
  slot: number;
  feeLamports: string;
  amount: string;
}
export async function verifyPayment(
  rpc: Connection,
  signature: string,
  intent: PaymentIntent,
): Promise<VerifiedPayment | null> {
  const result = await rpc.getTransaction(signature, {
    commitment: 'confirmed',
    maxSupportedTransactionVersion: 0,
  });
  if (!result?.meta || result.meta.err) return null;
  const message = TransactionMessage.decompile(result.transaction.message, {
    accountKeysFromLookups: result.meta.loadedAddresses || {
      writable: [],
      readonly: [],
    },
  });
  if (message.payerKey.toBase58() === intent.recipient) return null;
  const ref = new PublicKey(intent.reference);
  const recipient = new PublicKey(intent.recipient);
  let expected: bigint;
  let total = 0n;
  let netCredit: bigint | undefined;
  let sender: string | undefined;
  let decimals = 9;
  if (intent.mint) {
    const destination = getAssociatedTokenAddressSync(
      new PublicKey(intent.mint),
      recipient,
    );
    const accountKeys = result.transaction.message.getAccountKeys({
      accountKeysFromLookups: result.meta.loadedAddresses || {
        writable: [],
        readonly: [],
      },
    });
    const index = accountKeys
      .keySegments()
      .flat()
      .findIndex(k => k.equals(destination));
    const post = result.meta.postTokenBalances?.find(
      b =>
        b.accountIndex === index &&
        b.mint === intent.mint &&
        b.owner === intent.recipient,
    );
    if (!post) return null;
    const pre = result.meta.preTokenBalances?.find(
      b =>
        b.accountIndex === index &&
        b.mint === intent.mint &&
        b.owner === intent.recipient,
    );
    decimals = post.uiTokenAmount.decimals;
    try {
      netCredit =
        BigInt(post.uiTokenAmount.amount) -
        BigInt(pre?.uiTokenAmount.amount || '0');
    } catch {
      return null;
    }
  }
  try {
    expected = intent.amount ? parseAtomic(intent.amount, decimals) : 0n;
  } catch {
    return null;
  }
  for (const ix of message.instructions) {
    if (
      !ix.keys.some(k => k.pubkey.equals(ref) && !k.isSigner && !k.isWritable)
    )
      continue;
    try {
      if (!intent.mint && ix.programId.equals(SystemProgram.programId)) {
        const transfer = SystemInstruction.decodeTransfer(ix);
        if (
          !transfer.toPubkey.equals(recipient) ||
          !transfer.fromPubkey.equals(message.payerKey)
        )
          continue;
        total += BigInt(transfer.lamports);
        sender = transfer.fromPubkey.toBase58();
      } else if (intent.mint && ix.programId.equals(TOKEN_PROGRAM_ID)) {
        const transfer = decodeTransferCheckedInstruction(ix);
        if (
          !transfer.keys.mint.pubkey.equals(new PublicKey(intent.mint)) ||
          !transfer.keys.destination.pubkey.equals(
            getAssociatedTokenAddressSync(
              new PublicKey(intent.mint),
              recipient,
            ),
          ) ||
          !transfer.keys.owner.pubkey.equals(message.payerKey) ||
          transfer.data.decimals !== decimals
        )
          continue;
        total += transfer.data.amount;
        sender = transfer.keys.owner.pubkey.toBase58();
      }
    } catch {
      /* An unrelated instruction is not evidence of settlement. */
    }
  }
  if (!intent.mint) {
    const keys = result.transaction.message.getAccountKeys({
      accountKeysFromLookups: result.meta.loadedAddresses || {
        writable: [],
        readonly: [],
      },
    });
    const index = keys
      .keySegments()
      .flat()
      .findIndex(k => k.equals(recipient));
    if (
      index < 0 ||
      BigInt(result.meta.postBalances[index]) -
        BigInt(result.meta.preBalances[index]) <
        (intent.amount ? expected : total)
    )
      return null;
  }
  if (!intent.amount) expected = total;
  if (expected <= 0n || (netCredit !== undefined && netCredit < expected))
    return null;
  return total === expected && sender
    ? {
        sender,
        slot: result.slot,
        feeLamports: String(result.meta.fee),
        amount: formatAtomic(total, decimals),
      }
    : null;
}
export async function findPayment(
  rpc: Connection,
  intent: PaymentIntent,
): Promise<{ signature: string; payment: VerifiedPayment } | null> {
  const signatures = await rpc.getSignaturesForAddress(
    new PublicKey(intent.reference),
    { limit: 20 },
    'confirmed',
  );
  for (const entry of signatures) {
    if (entry.err) continue;
    const payment = await verifyPayment(rpc, entry.signature, intent);
    if (payment) return { signature: entry.signature, payment };
  }
  return null;
}
