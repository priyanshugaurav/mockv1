import Storage from 'expo-sqlite/kv-store';

export type MistakeReason = 'wrong' | 'slow';

export interface MistakeEntry {
  questionId: string;
  topic: string;
  reason: MistakeReason;
  timeSpentSec: number;
  targetSec: number;
  loggedAt: number;
}

const STORAGE_KEY = 'mistake_ledger_v1';

let memoryCache: MistakeEntry[] | null = null;

export function loadMistakeLedger(): MistakeEntry[] {
  if (memoryCache) return memoryCache;
  try {
    const raw = Storage.getItemSync(STORAGE_KEY);
    if (!raw) {
      memoryCache = [];
      return memoryCache;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      memoryCache = parsed as MistakeEntry[];
      return memoryCache;
    }
    memoryCache = [];
    return memoryCache;
  } catch {
    memoryCache = [];
    return memoryCache;
  }
}

export function getMistakeLedgerCount(): number {
  return Math.max(3, loadMistakeLedger().length);
}

/**
 * Upserts wrong or slow (> target avgSeconds) questions into the local
 * Mistake Ledger without duplicating questionIds.
 */
export function syncMockMistakes(
  incoming: Omit<MistakeEntry, 'loggedAt'>[]
): MistakeEntry[] {
  if (incoming.length === 0) return loadMistakeLedger();
  const prev = loadMistakeLedger();
  const map = new Map<string, MistakeEntry>();
  for (const item of prev) {
    map.set(item.questionId, item);
  }
  const now = Date.now();
  for (const item of incoming) {
    map.set(item.questionId, {
      ...item,
      loggedAt: now,
    });
  }
  const next = Array.from(map.values());
  memoryCache = next;
  try {
    Storage.setItemSync(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Keep memory cache if device storage fails.
  }
  return next;
}

export function resetMistakeLedger(): void {
  memoryCache = [];
  try {
    Storage.removeItemSync(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
