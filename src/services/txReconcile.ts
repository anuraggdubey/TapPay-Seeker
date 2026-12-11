import { getTransactionHistory, initHistory } from './history';
import { recoverProgramHistory } from './onchainHistory';
import { reconcileRecord } from './tapPayment';
const runs = new Map<string, Promise<void>>();
export function reconcilePendingTransactions(owner: string): Promise<void> {
  const current = runs.get(owner);
  if (current) return current;
  const run = (async () => {
    await initHistory(owner);
    for (const row of getTransactionHistory(owner).filter(
      r =>
        r.status === 'pending' ||
        (r.direction === 'received' &&
          r.status === 'expired' &&
          Date.now() - Date.parse(r.timestamp) < 86400000),
    ))
      await reconcileRecord(row);
    await recoverProgramHistory(owner);
  })().finally(() => runs.delete(owner));
  runs.set(owner, run);
  return run;
}
