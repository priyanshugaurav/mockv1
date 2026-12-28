import Storage from 'expo-sqlite/kv-store';
import { INITIAL_MATHS_CHAPTERS } from '../components/TopicsBottomSheet';
import { setHapticsEnabled } from './haptics';
import {
  resetCalcBlitzStats,
  seedCalcBlitzSampleIfEmpty,
} from './calcBlitzStore';
import { resetMistakeLedger } from './mistakeLedgerStore';
import { resetReviseStore } from './reviseStore';
import { saveSprintReminderEnabled } from './sprintReminderStore';

export const TOTAL_FORMULAS = 80;
export const TOTAL_CHAPTERS = INITIAL_MATHS_CHAPTERS.reduce(
  (sum, ch) => sum + ch.subTopics.length,
  0
);

export interface EloPoint {
  date: string; // YYYY-MM-DD
  elo: number;
}

export interface TopicStat {
  questions: number;
  correct: number;
  totalSec: number;
}

export interface MockHistoryRecord {
  id: string;
  title: string;
  score50: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  avgSecPerQ: number;
  eloDelta: number;
  dateLabel: string;
}

export interface ProfilePersistedState {
  displayName: string;
  handle: string;
  soundEnabled: boolean;
  isPro: boolean;
  referralsSent: number;
  solvedToday: number;
  lastSolvedDate: string | null;
  dailyStreak: number;
  totalSolved: number;
  totalCorrect: number;
  totalTimeSec: number;
  eloHistory: EloPoint[];
  mocksCompleted: number;
  bestMockScore: number | null; // scaled out of 50
  mockTotalQuestions: number;
  mockTotalSec: number;
  mockHistory: MockHistoryRecord[];
  duelsPlayed: number;
  duelWins: number;
  duelWinStreak: number;
  sprintsPlayed: number;
  formulasMastered: number;
  topicStats: Record<string, TopicStat>;
}

const PROFILE_KEY = 'profile_state_v2';

const ZERO_PROFILE_STATE: ProfilePersistedState = {
  displayName: 'Aspirant',
  handle: '@aspirant',
  soundEnabled: true,
  isPro: false,
  referralsSent: 0,
  solvedToday: 0,
  lastSolvedDate: null,
  dailyStreak: 0,
  totalSolved: 0,
  totalCorrect: 0,
  totalTimeSec: 0,
  eloHistory: [],
  mocksCompleted: 0,
  bestMockScore: null,
  mockTotalQuestions: 0,
  mockTotalSec: 0,
  mockHistory: [],
  duelsPlayed: 0,
  duelWins: 0,
  duelWinStreak: 0,
  sprintsPlayed: 0,
  formulasMastered: 0,
  topicStats: {},
};

let memoryState: ProfilePersistedState | null = null;

function todayDateKey(offsetDays = 0): string {
  const d = new Date();
  if (offsetDays !== 0) d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function cloneZero(): ProfilePersistedState {
  return {
    ...ZERO_PROFILE_STATE,
    eloHistory: [],
    mockHistory: [],
    topicStats: {},
  };
}

/**
 * Realistic sample dataset loaded once on first run so the user can inspect
 * the full Profile UI, Elo curve, completed mocks, and 43-topic heatmap.
 * Hitting "Reset Data" writes an explicit zeroed state and never re-seeds.
 */
function buildSampleState(): ProfilePersistedState {
  // 30-day Elo climb from 1,352 -> 1,393 (14d ago) -> 1,480 (today)
  const curve = [
    1352, 1360, 1354, 1366, 1372, 1365, 1378, 1381, 1374, 1386,
    1390, 1384, 1396, 1388, 1393, 1401, 1398, 1409, 1416, 1412,
    1424, 1432, 1427, 1441, 1449, 1445, 1458, 1466, 1474, 1480,
  ];
  const eloHistory: EloPoint[] = curve.map((elo, idx) => ({
    date: todayDateKey(-(curve.length - 1 - idx)),
    elo,
  }));

  // 43 subtopics: 11 mastered (L10), 15 strong (L7-9), 11 building (L4-6), 4 weak (L1-3), 2 untouched (L0)
  const MASTERED_IDS = new Set([
    '1-1', '1-3', '2-1', '2-2', '2-5', '3-1', '5-1', '7-1', '7-2', '10-1', '11-1',
  ]);
  const STRONG_IDS = new Set([
    '1-2', '1-4', '2-3', '2-4', '3-2', '4-1', '5-2', '5-3', '6-1',
    '7-3', '9-1', '9-2', '10-2', '11-2', '11-3',
  ]);
  const WEAK_IDS = new Set(['4-3', '6-3', '8-3', '8-5']);
  const UNTOUCHED_IDS = new Set(['1-5', '11-4']);

  const topicStats: Record<string, TopicStat> = {};
  let seed = 0;
  for (const ch of INITIAL_MATHS_CHAPTERS) {
    for (const sub of ch.subTopics) {
      seed += 1;
      if (UNTOUCHED_IDS.has(sub.id)) continue;
      if (MASTERED_IDS.has(sub.id)) {
        const q = 124 + (seed % 34);
        const acc = 0.87 + (seed % 6) * 0.01;
        topicStats[sub.id] = {
          questions: q,
          correct: Math.round(q * acc),
          totalSec: q * (28 + (seed % 9)),
        };
      } else if (STRONG_IDS.has(sub.id)) {
        const q = 74 + (seed % 36);
        const acc = 0.72 + (seed % 11) * 0.01;
        topicStats[sub.id] = {
          questions: q,
          correct: Math.round(q * acc),
          totalSec: q * (37 + (seed % 12)),
        };
      } else if (WEAK_IDS.has(sub.id)) {
        const q = 16 + (seed % 14);
        const acc = 0.36 + (seed % 9) * 0.01;
        topicStats[sub.id] = {
          questions: q,
          correct: Math.round(q * acc),
          totalSec: q * (62 + (seed % 18)),
        };
      } else {
        const q = 42 + (seed % 26);
        const acc = 0.56 + (seed % 12) * 0.01;
        topicStats[sub.id] = {
          questions: q,
          correct: Math.round(q * acc),
          totalSec: q * (46 + (seed % 14)),
        };
      }
    }
  }

  return {
    displayName: 'Aarav Verma',
    handle: '@aarav_cgl',
    soundEnabled: true,
    isPro: false,
    referralsSent: 1,
    solvedToday: 28,
    lastSolvedDate: todayDateKey(0),
    dailyStreak: 9,
    totalSolved: 648,
    totalCorrect: 505, // ~78% accuracy
    totalTimeSec: 648 * 34,
    eloHistory,
    mocksCompleted: 3,
    bestMockScore: 41.5,
    mockTotalQuestions: 75,
    mockTotalSec: 75 * 32,
    mockHistory: [
      {
        id: 'mock-sample-3',
        title: '15m Mini Mock #2',
        score50: 41.5,
        correctCount: 21,
        wrongCount: 1,
        skippedCount: 3,
        avgSecPerQ: 31,
        eloDelta: 14,
        dateLabel: 'Today',
      },
      {
        id: 'mock-sample-2',
        title: '9 PM Sprint',
        score50: 36,
        correctCount: 19,
        wrongCount: 4,
        skippedCount: 2,
        avgSecPerQ: 29,
        eloDelta: 8,
        dateLabel: 'Yesterday',
      },
      {
        id: 'mock-sample-1',
        title: '15m Mini Mock #1',
        score50: 34.5,
        correctCount: 18,
        wrongCount: 3,
        skippedCount: 4,
        avgSecPerQ: 36,
        eloDelta: 6,
        dateLabel: '3 days ago',
      },
    ],
    duelsPlayed: 14,
    duelWins: 10,
    duelWinStreak: 4,
    sprintsPlayed: 3,
    formulasMastered: 46,
    topicStats,
  };
}

function saveState(next: ProfilePersistedState): void {
  memoryState = next;
  try {
    Storage.setItemSync(PROFILE_KEY, JSON.stringify(next));
  } catch {
    // Keep memory state active if device storage fails.
  }
}

export function loadProfileState(): ProfilePersistedState {
  if (memoryState) return memoryState;
  try {
    const raw = Storage.getItemSync(PROFILE_KEY);
    if (!raw) {
      // First load: seed realistic preview data + matching Calc Blitz sample
      const sample = buildSampleState();
      seedCalcBlitzSampleIfEmpty();
      saveState(sample);
      return sample;
    }
    const parsed = JSON.parse(raw) as Partial<ProfilePersistedState>;
    const today = todayDateKey(0);
    const savedToday =
      parsed.lastSolvedDate === today && typeof parsed.solvedToday === 'number'
        ? parsed.solvedToday
        : 0;

    memoryState = {
      displayName:
        typeof parsed.displayName === 'string' && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : 'Aspirant',
      handle:
        typeof parsed.handle === 'string' && parsed.handle.trim()
          ? parsed.handle.trim().startsWith('@')
            ? parsed.handle.trim()
            : `@${parsed.handle.trim()}`
          : '@aspirant',
      soundEnabled:
        typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
      isPro: typeof parsed.isPro === 'boolean' ? parsed.isPro : false,
      referralsSent:
        typeof parsed.referralsSent === 'number' ? parsed.referralsSent : 0,
      solvedToday: savedToday,
      lastSolvedDate:
        typeof parsed.lastSolvedDate === 'string'
          ? parsed.lastSolvedDate
          : null,
      dailyStreak:
        typeof parsed.dailyStreak === 'number' ? parsed.dailyStreak : 0,
      totalSolved:
        typeof parsed.totalSolved === 'number' ? parsed.totalSolved : 0,
      totalCorrect:
        typeof parsed.totalCorrect === 'number' ? parsed.totalCorrect : 0,
      totalTimeSec:
        typeof parsed.totalTimeSec === 'number' ? parsed.totalTimeSec : 0,
      eloHistory: Array.isArray(parsed.eloHistory)
        ? parsed.eloHistory.filter(
            (p): p is EloPoint =>
              Boolean(p) &&
              typeof p.date === 'string' &&
              typeof p.elo === 'number'
          )
        : [],
      mocksCompleted:
        typeof parsed.mocksCompleted === 'number' ? parsed.mocksCompleted : 0,
      bestMockScore:
        typeof parsed.bestMockScore === 'number' ? parsed.bestMockScore : null,
      mockTotalQuestions:
        typeof parsed.mockTotalQuestions === 'number'
          ? parsed.mockTotalQuestions
          : 0,
      mockTotalSec:
        typeof parsed.mockTotalSec === 'number' ? parsed.mockTotalSec : 0,
      mockHistory: Array.isArray(parsed.mockHistory) ? parsed.mockHistory : [],
      duelsPlayed:
        typeof parsed.duelsPlayed === 'number' ? parsed.duelsPlayed : 0,
      duelWins: typeof parsed.duelWins === 'number' ? parsed.duelWins : 0,
      duelWinStreak:
        typeof parsed.duelWinStreak === 'number' ? parsed.duelWinStreak : 0,
      sprintsPlayed:
        typeof parsed.sprintsPlayed === 'number' ? parsed.sprintsPlayed : 0,
      formulasMastered:
        typeof parsed.formulasMastered === 'number'
          ? parsed.formulasMastered
          : 0,
      topicStats:
        parsed.topicStats && typeof parsed.topicStats === 'object'
          ? parsed.topicStats
          : {},
    };
    return memoryState;
  } catch {
    const sample = buildSampleState();
    memoryState = sample;
    return sample;
  }
}

export function loadSampleProfileData(): ProfilePersistedState {
  seedCalcBlitzSampleIfEmpty();
  const sample = buildSampleState();
  saveState(sample);
  return sample;
}

export function updateProfileIdentity(
  displayName: string,
  handle: string
): ProfilePersistedState {
  const prev = loadProfileState();
  const cleanName = displayName.trim().slice(0, 28) || 'Aspirant';
  const rawHandle = handle
    .trim()
    .replace(/^@+/, '')
    .replace(/\s+/g, '_')
    .toLowerCase()
    .slice(0, 20);
  const cleanHandle = rawHandle ? `@${rawHandle}` : '@aspirant';
  const next: ProfilePersistedState = {
    ...prev,
    displayName: cleanName,
    handle: cleanHandle,
  };
  saveState(next);
  return next;
}

export function setSoundEnabled(enabled: boolean): ProfilePersistedState {
  const prev = loadProfileState();
  const next: ProfilePersistedState = {
    ...prev,
    soundEnabled: enabled,
  };
  saveState(next);
  return next;
}

export function incrementReferralShare(): ProfilePersistedState {
  const prev = loadProfileState();
  const nextCount = prev.referralsSent + 1;
  const next: ProfilePersistedState = {
    ...prev,
    referralsSent: nextCount,
    isPro: prev.isPro || nextCount >= 2,
  };
  saveState(next);
  return next;
}

export function recordEloPoint(nextElo: number): ProfilePersistedState {
  const prev = loadProfileState();
  const today = todayDateKey(0);
  const filtered = prev.eloHistory.filter((p) => p.date !== today);
  const nextHistory = [...filtered, { date: today, elo: Math.round(nextElo) }]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);
  const next: ProfilePersistedState = {
    ...prev,
    eloHistory: nextHistory,
  };
  saveState(next);
  return next;
}

export function recordPracticeActivity(input: {
  isCorrect: boolean;
  timeSec: number;
  subTopicId?: string;
}): ProfilePersistedState {
  const prev = loadProfileState();
  const today = todayDateKey(0);
  const yesterday = todayDateKey(-1);

  const solvedToday = prev.lastSolvedDate === today ? prev.solvedToday + 1 : 1;
  let dailyStreak = prev.dailyStreak;
  if (prev.lastSolvedDate === today) {
    dailyStreak = Math.max(1, prev.dailyStreak);
  } else if (prev.lastSolvedDate === yesterday) {
    dailyStreak = prev.dailyStreak + 1;
  } else {
    dailyStreak = 1;
  }

  const nextTopicStats = { ...prev.topicStats };
  if (input.subTopicId) {
    const cur = nextTopicStats[input.subTopicId] ?? {
      questions: 0,
      correct: 0,
      totalSec: 0,
    };
    nextTopicStats[input.subTopicId] = {
      questions: cur.questions + 1,
      correct: cur.correct + (input.isCorrect ? 1 : 0),
      totalSec: cur.totalSec + Math.max(1, Math.round(input.timeSec)),
    };
  }

  const next: ProfilePersistedState = {
    ...prev,
    solvedToday,
    lastSolvedDate: today,
    dailyStreak,
    totalSolved: prev.totalSolved + 1,
    totalCorrect: prev.totalCorrect + (input.isCorrect ? 1 : 0),
    totalTimeSec: prev.totalTimeSec + Math.max(1, Math.round(input.timeSec)),
    topicStats: nextTopicStats,
  };
  saveState(next);
  return next;
}

export function recordMockCompleted(run: {
  title?: string;
  score: number;
  maxScore: number;
  correctCount: number;
  wrongCount: number;
  skippedCount?: number;
  totalQuestions: number;
  totalSec: number;
  eloDelta?: number;
  isSprint: boolean;
  nextElo: number;
}): ProfilePersistedState {
  const prev = loadProfileState();
  const today = todayDateKey(0);
  const yesterday = todayDateKey(-1);

  const scaledScore50 =
    run.maxScore > 0
      ? Math.round((run.score / run.maxScore) * 50 * 10) / 10
      : 0;
  const attempted = run.correctCount + run.wrongCount;

  const solvedToday =
    prev.lastSolvedDate === today
      ? prev.solvedToday + attempted
      : attempted;
  let dailyStreak = prev.dailyStreak;
  if (attempted > 0) {
    if (prev.lastSolvedDate === today) {
      dailyStreak = Math.max(1, prev.dailyStreak);
    } else if (prev.lastSolvedDate === yesterday) {
      dailyStreak = prev.dailyStreak + 1;
    } else {
      dailyStreak = 1;
    }
  }

  const filtered = prev.eloHistory.filter((p) => p.date !== today);
  const nextHistory = [
    ...filtered,
    { date: today, elo: Math.round(run.nextElo) },
  ]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  const entry: MockHistoryRecord = {
    id: `mock-${Date.now()}`,
    title: run.title || (run.isSprint ? '9 PM Sprint' : '15m Mini Mock'),
    score50: scaledScore50,
    correctCount: run.correctCount,
    wrongCount: run.wrongCount,
    skippedCount:
      typeof run.skippedCount === 'number'
        ? run.skippedCount
        : Math.max(0, run.totalQuestions - attempted),
    avgSecPerQ:
      run.totalQuestions > 0
        ? Math.round(run.totalSec / run.totalQuestions)
        : 0,
    eloDelta: run.eloDelta ?? 0,
    dateLabel: 'Today',
  };

  const next: ProfilePersistedState = {
    ...prev,
    solvedToday,
    lastSolvedDate: attempted > 0 ? today : prev.lastSolvedDate,
    dailyStreak,
    totalSolved: prev.totalSolved + attempted,
    totalCorrect: prev.totalCorrect + run.correctCount,
    totalTimeSec: prev.totalTimeSec + Math.max(0, Math.round(run.totalSec)),
    eloHistory: nextHistory,
    mocksCompleted: prev.mocksCompleted + 1,
    bestMockScore:
      prev.bestMockScore === null
        ? scaledScore50
        : Math.max(prev.bestMockScore, scaledScore50),
    mockTotalQuestions: prev.mockTotalQuestions + run.totalQuestions,
    mockTotalSec: prev.mockTotalSec + Math.max(0, Math.round(run.totalSec)),
    mockHistory: [entry, ...prev.mockHistory].slice(0, 12),
    sprintsPlayed: prev.sprintsPlayed + (run.isSprint ? 1 : 0),
  };
  saveState(next);
  return next;
}

export function getEloSeries(
  history: EloPoint[],
  days: 14 | 30,
  currentElo: number
): { points: EloPoint[]; delta: number; minElo: number; maxElo: number } {
  const cutoff = todayDateKey(-(days - 1));
  const filtered = history
    .filter((p) => p.date >= cutoff)
    .sort((a, b) => a.date.localeCompare(b.date));

  if (filtered.length === 0) {
    return { points: [], delta: 0, minElo: currentElo, maxElo: currentElo };
  }
  const points =
    filtered[filtered.length - 1].date === todayDateKey(0)
      ? [
          ...filtered.slice(0, -1),
          { date: todayDateKey(0), elo: Math.round(currentElo) },
        ]
      : [...filtered, { date: todayDateKey(0), elo: Math.round(currentElo) }];
  const vals = points.map((p) => p.elo);
  const delta =
    points.length >= 2
      ? points[points.length - 1].elo - points[0].elo
      : 0;
  return {
    points,
    delta,
    minElo: Math.min(...vals),
    maxElo: Math.max(...vals),
  };
}

/**
 * 10-Level Mastery calculation per subtopic:
 * L10 requires: >= 120 Qs, >= 85% accuracy, <= 40s average.
 */
export function computeSubTopicLevel(stat?: TopicStat): {
  level: number;
  questions: number;
  accuracy: number;
  avgSec: number;
  isMastered: boolean;
} {
  if (!stat || stat.questions <= 0) {
    return {
      level: 0,
      questions: 0,
      accuracy: 0,
      avgSec: 0,
      isMastered: false,
    };
  }
  const questions = stat.questions;
  const accuracy = Math.round((stat.correct / questions) * 100);
  const avgSec = Math.round(stat.totalSec / questions);

  const qRatio = Math.min(1, questions / 120);
  const accRatio = Math.min(1, accuracy / 85);
  const speedRatio =
    avgSec <= 40 ? 1 : Math.max(0, Math.min(1, 1 - (avgSec - 40) / 80));

  const weighted = qRatio * 0.45 + accRatio * 0.35 + speedRatio * 0.2;
  const meetsL10 = questions >= 120 && accuracy >= 85 && avgSec <= 40;
  const level = meetsL10
    ? 10
    : Math.max(1, Math.min(9, Math.floor(weighted * 10)));

  return {
    level,
    questions,
    accuracy,
    avgSec,
    isMastered: meetsL10,
  };
}

export function computeMasterySummary(topicStats: Record<string, TopicStat>): {
  overallLevel: number;
  progressToNext: number;
  masteredChapters: number;
  totalChapters: number;
} {
  let sumLevels = 0;
  let masteredChapters = 0;

  for (const ch of INITIAL_MATHS_CHAPTERS) {
    for (const sub of ch.subTopics) {
      const info = computeSubTopicLevel(topicStats[sub.id]);
      sumLevels += info.level;
      if (info.isMastered) masteredChapters += 1;
    }
  }

  const avgLevel = TOTAL_CHAPTERS > 0 ? sumLevels / TOTAL_CHAPTERS : 0;
  const overallLevel = Math.min(10, Math.floor(avgLevel));
  const progressToNext =
    overallLevel >= 10 ? 1 : Math.max(0, Math.min(1, avgLevel - overallLevel));

  return {
    overallLevel,
    progressToNext,
    masteredChapters,
    totalChapters: TOTAL_CHAPTERS,
  };
}

export function resetAllLocalAppData(): ProfilePersistedState {
  // Explicitly save zeroed state so reloading does not re-seed sample data.
  const clean = cloneZero();
  saveState(clean);
  setHapticsEnabled(true);
  saveSprintReminderEnabled(false);
  resetCalcBlitzStats();
  resetMistakeLedger();
  resetReviseStore();
  return clean;
}
