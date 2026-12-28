import Storage from 'expo-sqlite/kv-store';

export type TimedBlitzDuration = 30 | 60 | 90;
export type BlitzDuration = TimedBlitzDuration | 'infinite';

export interface CalcBlitzStats {
  bestQpmByDuration: Partial<Record<TimedBlitzDuration, number>>;
  bestQpmOverall: number;
  bestCombo: number;
  bestInfiniteStreak: number;
  bestInfiniteSolved: number;
  totalSolved: number;
  totalRuns: number;
  xp: number;
  level: number;
  dailyStreak: number;
  lastPlayedDate: string | null;
}

export interface CalcBlitzRunInput {
  durationSec: BlitzDuration;
  elapsedSec: number;
  solved: number;
  qpm: number;
  accuracy: number;
  bestCombo: number;
  score: number;
}

export interface CalcBlitzRecordResult {
  stats: CalcBlitzStats;
  isNewPb: boolean;
  xpEarned: number;
  leveledUp: boolean;
}

const STORAGE_KEY = 'calc_blitz_stats_v1';

const DEFAULT_STATS: CalcBlitzStats = {
  bestQpmByDuration: {},
  bestQpmOverall: 0,
  bestCombo: 0,
  bestInfiniteStreak: 0,
  bestInfiniteSolved: 0,
  totalSolved: 0,
  totalRuns: 0,
  xp: 0,
  level: 1,
  dailyStreak: 0,
  lastPlayedDate: null,
};

let memoryFallback: CalcBlitzStats | null = null;

function todayKey(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getBlitzLevelInfo(xp: number): {
  level: number;
  xpIntoLevel: number;
  xpForNext: number;
  progress: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  const level = Math.floor(Math.sqrt(safeXp / 120)) + 1;
  const floorXp = (level - 1) * (level - 1) * 120;
  const ceilXp = level * level * 120;
  const span = Math.max(120, ceilXp - floorXp);
  const xpIntoLevel = safeXp - floorXp;
  return {
    level,
    xpIntoLevel,
    xpForNext: span,
    progress: Math.min(1, Math.max(0, xpIntoLevel / span)),
  };
}

export function loadCalcBlitzStats(): CalcBlitzStats {
  if (memoryFallback) return memoryFallback;
  try {
    const raw = Storage.getItemSync(STORAGE_KEY);
    if (!raw) {
      memoryFallback = { ...DEFAULT_STATS, bestQpmByDuration: {} };
      return memoryFallback;
    }
    const parsed = JSON.parse(raw) as Partial<CalcBlitzStats>;
    const stats: CalcBlitzStats = {
      bestQpmByDuration: parsed.bestQpmByDuration ?? {},
      bestQpmOverall:
        typeof parsed.bestQpmOverall === 'number' ? parsed.bestQpmOverall : 0,
      bestCombo: typeof parsed.bestCombo === 'number' ? parsed.bestCombo : 0,
      bestInfiniteStreak:
        typeof parsed.bestInfiniteStreak === 'number'
          ? parsed.bestInfiniteStreak
          : 0,
      bestInfiniteSolved:
        typeof parsed.bestInfiniteSolved === 'number'
          ? parsed.bestInfiniteSolved
          : 0,
      totalSolved:
        typeof parsed.totalSolved === 'number' ? parsed.totalSolved : 0,
      totalRuns: typeof parsed.totalRuns === 'number' ? parsed.totalRuns : 0,
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      level: typeof parsed.level === 'number' ? parsed.level : 1,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      lastPlayedDate:
        typeof parsed.lastPlayedDate === 'string'
          ? parsed.lastPlayedDate
          : null,
    };
    memoryFallback = stats;
    return stats;
  } catch {
    memoryFallback = { ...DEFAULT_STATS, bestQpmByDuration: {} };
    return memoryFallback;
  }
}

/**
 * Persists Blitz PB, level, XP, and daily Blitz streak locally via expo-sqlite/kv-store.
 * Intentionally never touches Solo PYQ Elo.
 */
export function recordCalcBlitzRun(
  run: CalcBlitzRunInput
): CalcBlitzRecordResult {
  const prev = loadCalcBlitzStats();
  const isInfinite = run.durationSec === 'infinite';

  const prevDurBest =
    run.durationSec === 'infinite'
      ? prev.bestInfiniteStreak
      : (prev.bestQpmByDuration[run.durationSec] ?? 0);

  const isNewPb = isInfinite
    ? run.solved > 0 && run.bestCombo > prev.bestInfiniteStreak
    : run.solved > 0 && run.qpm > prevDurBest;

  const xpEarned =
    run.solved * 10 +
    Math.round(run.score * 0.25) +
    (run.accuracy >= 90 && run.solved >= 5 ? 35 : 0) +
    (isNewPb ? 50 : 0);

  const nextXp = prev.xp + xpEarned;
  const prevLevel = getBlitzLevelInfo(prev.xp).level;
  const nextLevel = getBlitzLevelInfo(nextXp).level;

  const today = todayKey(0);
  const yesterday = todayKey(-1);
  let nextDailyStreak = prev.dailyStreak;
  if (run.solved > 0) {
    if (prev.lastPlayedDate === today) {
      nextDailyStreak = Math.max(1, prev.dailyStreak);
    } else if (prev.lastPlayedDate === yesterday) {
      nextDailyStreak = prev.dailyStreak + 1;
    } else {
      nextDailyStreak = 1;
    }
  }

  const nextBestByDuration = isInfinite
    ? prev.bestQpmByDuration
    : {
        ...prev.bestQpmByDuration,
        [run.durationSec]: Math.max(prevDurBest, run.qpm),
      };

  const nextStats: CalcBlitzStats = {
    bestQpmByDuration: nextBestByDuration,
    bestQpmOverall: isInfinite
      ? prev.bestQpmOverall
      : Math.max(prev.bestQpmOverall, run.qpm),
    bestCombo: Math.max(prev.bestCombo, run.bestCombo),
    bestInfiniteStreak: isInfinite
      ? Math.max(prev.bestInfiniteStreak, run.bestCombo)
      : prev.bestInfiniteStreak,
    bestInfiniteSolved: isInfinite
      ? Math.max(prev.bestInfiniteSolved, run.solved)
      : prev.bestInfiniteSolved,
    totalSolved: prev.totalSolved + run.solved,
    totalRuns: prev.totalRuns + 1,
    xp: nextXp,
    level: nextLevel,
    dailyStreak: nextDailyStreak,
    lastPlayedDate: run.solved > 0 ? today : prev.lastPlayedDate,
  };

  memoryFallback = nextStats;
  try {
    Storage.setItemSync(STORAGE_KEY, JSON.stringify(nextStats));
  } catch {
    // Keep updated in-memory state if device storage is unavailable.
  }

  return {
    stats: nextStats,
    isNewPb,
    xpEarned,
    leveledUp: nextLevel > prevLevel,
  };
}

export function seedCalcBlitzSampleIfEmpty(): CalcBlitzStats {
  const prev = loadCalcBlitzStats();
  if (prev.totalRuns > 0 || prev.totalSolved > 0) return prev;
  const sample: CalcBlitzStats = {
    bestQpmByDuration: { 30: 26, 60: 24, 90: 21 },
    bestQpmOverall: 24,
    bestCombo: 14,
    bestInfiniteStreak: 19,
    bestInfiniteSolved: 31,
    totalSolved: 198,
    totalRuns: 11,
    xp: 1320, // LV 4
    level: 4,
    dailyStreak: 6,
    lastPlayedDate: todayKey(0),
  };
  memoryFallback = sample;
  try {
    Storage.setItemSync(STORAGE_KEY, JSON.stringify(sample));
  } catch {
    // Keep memory cache if device storage fails
  }
  return sample;
}

export function resetCalcBlitzStats(): void {
  const empty: CalcBlitzStats = {
    ...DEFAULT_STATS,
    bestQpmByDuration: {},
  };
  memoryFallback = empty;
  try {
    Storage.removeItemSync(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}
