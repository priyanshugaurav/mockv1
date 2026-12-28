import Storage from 'expo-sqlite/kv-store';

export interface SkipOrSolveStats {
  bestJudgmentPct: number;
  totalRuns: number;
  totalTrapsDodged: number;
  totalTimeSavedSec: number;
}

const STORAGE_KEY = 'skip_or_solve_stats_v1';

const DEFAULT_STATS: SkipOrSolveStats = {
  bestJudgmentPct: 0,
  totalRuns: 0,
  totalTrapsDodged: 0,
  totalTimeSavedSec: 0,
};

let memoryFallback: SkipOrSolveStats | null = null;

export function loadSkipStats(): SkipOrSolveStats {
  if (memoryFallback) return memoryFallback;
  try {
    const raw = Storage.getItemSync(STORAGE_KEY);
    if (!raw) {
      memoryFallback = { ...DEFAULT_STATS };
      return memoryFallback;
    }
    const parsed = JSON.parse(raw) as Partial<SkipOrSolveStats>;
    const stats: SkipOrSolveStats = {
      bestJudgmentPct:
        typeof parsed.bestJudgmentPct === 'number' ? parsed.bestJudgmentPct : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      totalTrapsDodged:
        typeof parsed.totalTrapsDodged === 'number'
          ? parsed.totalTrapsDodged
          : 0,
      totalTimeSavedSec:
        typeof parsed.totalTimeSavedSec === 'number'
          ? parsed.totalTimeSavedSec
          : 0,
    };
    memoryFallback = stats;
    return stats;
  } catch {
    memoryFallback = { ...DEFAULT_STATS };
    return memoryFallback;
  }
}

export function recordSkipRun(run: {
  judgmentPct: number;
  trapsDodged: number;
  timeSavedSec: number;
}): { stats: SkipOrSolveStats; isNewPb: boolean; prevPb: number } {
  const prev = loadSkipStats();
  const prevPb = prev.bestJudgmentPct;
  const isNewPb = run.judgmentPct > prevPb;

  const nextStats: SkipOrSolveStats = {
    bestJudgmentPct: Math.max(prevPb, run.judgmentPct),
    totalRuns: prev.totalRuns + 1,
    totalTrapsDodged: prev.totalTrapsDodged + run.trapsDodged,
    totalTimeSavedSec: prev.totalTimeSavedSec + run.timeSavedSec,
  };

  memoryFallback = nextStats;
  try {
    Storage.setItemSync(STORAGE_KEY, JSON.stringify(nextStats));
  } catch {
    // Keep updated in-memory fallback if storage fails.
  }

  return { stats: nextStats, isNewPb, prevPb };
}
