import Storage from 'expo-sqlite/kv-store';
import { MistakeReason, loadMistakeLedger } from './mistakeLedgerStore';
import { PRACTICE_QUESTIONS, PracticeQuestion } from '../data/practiceQuestions';

export type ReviewStage = 'D1' | 'D3' | 'D7';

export interface ReviseMistakeItem {
  question: PracticeQuestion;
  glyph: string;
  reason: MistakeReason;
  stage: ReviewStage;
  timeSpentSec: number;
  targetSec: number;
  missCount?: number;
  pickedOptionIndex?: number;
  patternTag: string;
  saved: boolean;
}

interface RevisePersistedState {
  clearedIds: string[];
  clearedTotal: number;
  savedIds: string[];
}

const REVISE_KEY = 'revise_state_v2';

const DEFAULT_PERSISTED: RevisePersistedState = {
  clearedIds: [],
  clearedTotal: 14,
  savedIds: ['pyq-trig-1', 'pyq-geo-2'],
};

let memoryState: RevisePersistedState | null = null;

function loadState(): RevisePersistedState {
  if (memoryState) return memoryState;
  try {
    const raw = Storage.getItemSync(REVISE_KEY);
    if (!raw) {
      memoryState = {
        ...DEFAULT_PERSISTED,
        clearedIds: [...DEFAULT_PERSISTED.clearedIds],
        savedIds: [...DEFAULT_PERSISTED.savedIds],
      };
      return memoryState;
    }
    const parsed = JSON.parse(raw) as Partial<RevisePersistedState>;
    memoryState = {
      clearedIds: Array.isArray(parsed.clearedIds) ? parsed.clearedIds : [],
      clearedTotal:
        typeof parsed.clearedTotal === 'number' ? parsed.clearedTotal : 14,
      savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds : [],
    };
    return memoryState;
  } catch {
    memoryState = {
      ...DEFAULT_PERSISTED,
      clearedIds: [],
      savedIds: [...DEFAULT_PERSISTED.savedIds],
    };
    return memoryState;
  }
}

function saveState(next: RevisePersistedState): void {
  memoryState = next;
  try {
    Storage.setItemSync(REVISE_KEY, JSON.stringify(next));
  } catch {
    // Keep memory cache active if storage fails
  }
}

const TOPIC_GLYPH: Record<string, string> = {
  ALGEBRA: 'x³',
  TRIGONOMETRY: 'θ',
  'PROFIT & LOSS': '₹',
  GEOMETRY: '∠',
  'NUMBER SYSTEM': '÷',
  PERCENTAGE: '%',
  'SI & CI': 'CI',
  'TIME & WORK': 'W',
  'TIME, SPEED & DISTANCE': 'v̄',
  MENSURATION: 'π',
  'STATISTICS & DI': '∑',
};

const SEEDED_DUE_ITEMS: {
  questionId: string;
  reason: MistakeReason;
  stage: ReviewStage;
  timeSpentSec: number;
  missCount?: number;
  pickedOptionIndex?: number;
  patternTag: string;
}[] = [
  {
    questionId: 'pyq-trig-1',
    reason: 'wrong',
    stage: 'D1',
    timeSpentSec: 38,
    missCount: 2,
    pickedOptionIndex: 0, // √2 + 1 (tan θ) vs correct √2 − 1 (cot θ)
    patternTag: 'Sign flip: tan θ vs cot θ',
  },
  {
    questionId: 'pyq-geo-2',
    reason: 'wrong',
    stage: 'D1',
    timeSpentSec: 41,
    missCount: 3,
    pickedOptionIndex: 3, // 50° vs correct 25°
    patternTag: 'Half-angle tangent property',
  },
  {
    questionId: 'pyq-si-1',
    reason: 'slow',
    stage: 'D3',
    timeSpentSec: 68,
    missCount: 1,
    patternTag: 'CI–SI difference took 68s',
  },
  {
    questionId: 'pyq-alg-1',
    reason: 'wrong',
    stage: 'D1',
    timeSpentSec: 29,
    missCount: 2,
    pickedOptionIndex: 2, // 125 vs correct 110 (forgot -3k)
    patternTag: 'Forgot subtracting 3k',
  },
  {
    questionId: 'pyq-tsd-1',
    reason: 'slow',
    stage: 'D3',
    timeSpentSec: 58,
    missCount: 1,
    patternTag: 'Relative speed took 58s',
  },
  {
    questionId: 'pyq-mens-1',
    reason: 'wrong',
    stage: 'D7',
    timeSpentSec: 52,
    missCount: 1,
    pickedOptionIndex: 1,
    patternTag: 'R² − r² factoring slip',
  },
  {
    questionId: 'pyq-pct-1',
    reason: 'slow',
    stage: 'D7',
    timeSpentSec: 49,
    missCount: 1,
    patternTag: 'Successive % took 49s',
  },
];

export function getReviseSnapshot(): {
  dueItems: ReviseMistakeItem[];
  savedItems: ReviseMistakeItem[];
  wrongCount: number;
  slowCount: number;
  clearedTotal: number;
} {
  const st = loadState();
  const clearedSet = new Set(st.clearedIds);
  const savedSet = new Set(st.savedIds);
  const qMap = new Map(PRACTICE_QUESTIONS.map((q) => [q.id, q]));

  const merged = new Map<string, ReviseMistakeItem>();

  // 1. Seeded baseline queue (authentic PYQs)
  for (const seed of SEEDED_DUE_ITEMS) {
    if (clearedSet.has(seed.questionId)) continue;
    const q = qMap.get(seed.questionId);
    if (!q) continue;
    merged.set(q.id, {
      question: q,
      glyph: TOPIC_GLYPH[q.topic] ?? '?',
      reason: seed.reason,
      stage: seed.stage,
      timeSpentSec: seed.timeSpentSec,
      targetSec: q.avgSeconds,
      missCount: seed.missCount,
      pickedOptionIndex: seed.pickedOptionIndex,
      patternTag: seed.patternTag,
      saved: savedSet.has(q.id),
    });
  }

  // 2. Real mistakes synced from MiniMockScreen override/append
  for (const entry of loadMistakeLedger()) {
    if (clearedSet.has(entry.questionId)) continue;
    const q = qMap.get(entry.questionId);
    if (!q) continue;
    merged.set(q.id, {
      question: q,
      glyph: TOPIC_GLYPH[q.topic] ?? '?',
      reason: entry.reason,
      stage: 'D1',
      timeSpentSec: entry.timeSpentSec,
      targetSec: entry.targetSec,
      patternTag:
        entry.reason === 'slow'
          ? `Solved in ${entry.timeSpentSec}s (target ${entry.targetSec}s)`
          : q.trapNote,
      saved: savedSet.has(q.id),
    });
  }

  const dueItems = Array.from(merged.values());
  let wrongCount = 0;
  let slowCount = 0;
  for (const item of dueItems) {
    if (item.reason === 'wrong') wrongCount += 1;
    else slowCount += 1;
  }

  // Build separate Saved collection (includes saved items even if already cleared)
  const savedItems: ReviseMistakeItem[] = [];
  for (const sId of st.savedIds) {
    const existing = merged.get(sId);
    if (existing) {
      savedItems.push(existing);
      continue;
    }
    const q = qMap.get(sId);
    if (!q) continue;
    const seed = SEEDED_DUE_ITEMS.find((s) => s.questionId === sId);
    savedItems.push({
      question: q,
      glyph: TOPIC_GLYPH[q.topic] ?? '?',
      reason: seed?.reason ?? 'wrong',
      stage: seed?.stage ?? 'D1',
      timeSpentSec: seed?.timeSpentSec ?? q.avgSeconds,
      targetSec: q.avgSeconds,
      pickedOptionIndex: seed?.pickedOptionIndex,
      patternTag: seed?.patternTag ?? q.trapNote,
      saved: true,
    });
  }

  return {
    dueItems,
    savedItems,
    wrongCount,
    slowCount,
    clearedTotal: st.clearedTotal,
  };
}

export function getDueMistakesCount(): number {
  return getReviseSnapshot().dueItems.length;
}

export function markMistakeCleared(questionId: string): void {
  const st = loadState();
  if (st.clearedIds.includes(questionId)) return;
  saveState({
    ...st,
    clearedIds: [...st.clearedIds, questionId],
    clearedTotal: st.clearedTotal + 1,
  });
}

export function toggleMistakeSaved(questionId: string): boolean {
  const st = loadState();
  const exists = st.savedIds.includes(questionId);
  const nextSaved = exists
    ? st.savedIds.filter((id) => id !== questionId)
    : [...st.savedIds, questionId];
  saveState({ ...st, savedIds: nextSaved });
  return !exists;
}

export function resetClearedMistakes(): void {
  const st = loadState();
  saveState({
    ...st,
    clearedIds: [],
  });
}

export function resetReviseStore(): void {
  const empty: RevisePersistedState = {
    clearedIds: [],
    clearedTotal: 0,
    savedIds: [],
  };
  saveState(empty);
}
