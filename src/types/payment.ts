import type { SolanaCluster } from '../config/solana';

export interface PaymentIntent {
  version: 1;
  programId?: string;
  cluster: SolanaCluster;
  recipient: string;
  reference: string;
  amount: string;
  mint: string | null;
  expiresAt: number;
  fiatCurrency?: 'INR';
  fiatAmount?: string;
}
export type PaymentStatus = 'pending' | 'confirmed' | 'failed' | 'expired';
export interface PaymentRecord {
  id: string;
  walletAddress: string;
  cluster: SolanaCluster;
  direction: 'sent' | 'received';
  counterparty: string;
  counterpartyUsername?: string;
  amount: string;
  mint: string | null;
  tokenSymbol: string;
  signature: string;
  programReceipt?: string;
  reference: string;
  status: PaymentStatus;
  timestamp: string;
  confirmedAt?: string;
  lastValidBlockHeight?: number;
  intent: PaymentIntent;
  inputAmount?: string;
  inputMint?: string | null;
  fiatAmount?: string;
  feeLamports?: string;
  error?: string;
}
