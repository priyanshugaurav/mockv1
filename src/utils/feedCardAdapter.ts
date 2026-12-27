import { PracticeQuestion } from '../data/practiceQuestions';
import {
  FeedCard,
  GameFeedCard,
  gameVisualStepsToSolutionSteps,
  isGameCard,
} from '../types/feedCards';

const TYPE_LABELS: Record<GameFeedCard['type'], string> = {
  MATCH_PAIRS: 'MATCH PAIRS',
  FILL_BLANK: 'FILL BLANK',
  SPOT_MISTAKE: 'SPOT MISTAKE',
  COMPARE: 'COMPARE',
  ORDER_ASC: 'ORDER ASC',
};

const TYPE_BENCHMARKS: Record<
  GameFeedCard['type'],
  { topper: number; avg: number; accuracy: number; difficulty: 'Easy' | 'Moderate' | 'Tricky' }
> = {
  MATCH_PAIRS: { topper: 9, avg: 18, accuracy: 74, difficulty: 'Easy' },
  FILL_BLANK: { topper: 7, avg: 15, accuracy: 69, difficulty: 'Easy' },
  SPOT_MISTAKE: { topper: 10, avg: 22, accuracy: 58, difficulty: 'Tricky' },
  COMPARE: { topper: 6, avg: 13, accuracy: 72, difficulty: 'Moderate' },
  ORDER_ASC: { topper: 11, avg: 21, accuracy: 64, difficulty: 'Moderate' },
};

export function getGameCardTypeLabel(type: GameFeedCard['type']): string {
  return TYPE_LABELS[type];
}

export function getGameCardPromptText(card: GameFeedCard): string {
  switch (card.type) {
    case 'MATCH_PAIRS':
    case 'ORDER_ASC':
      return card.prompt;
    case 'FILL_BLANK':
      return (
        card.prompt ??
        card.formulaParts
          .map((p) => (typeof p === 'string' ? p : '___'))
          .join('')
      );
    case 'SPOT_MISTAKE':
      return card.question;
    case 'COMPARE':
      return card.prompt ?? `${card.leftExpr} vs ${card.rightExpr}`;
  }
}

export function getGameCardAnswerSummary(card: GameFeedCard): string {
  switch (card.type) {
    case 'MATCH_PAIRS':
      return `${card.pairs.length} pairs matched`;
    case 'FILL_BLANK':
      return card.formulaParts
        .map((p) => (typeof p === 'string' ? p : card.correctMap[p.blankId]))
        .join('');
    case 'SPOT_MISTAKE': {
      const idx = card.steps.findIndex((s) => s.isWrong);
      return idx >= 0 ? `Step ${idx + 1} has the error` : 'Check every step';
    }
    case 'COMPARE':
      return `${card.leftExpr} ${card.answer} ${card.rightExpr}`;
    case 'ORDER_ASC':
      return [...card.items]
        .sort((a, b) => a.value - b.value)
        .map((it) => it.label)
        .join(' < ');
  }
}

/**
 * Adapts a GameFeedCard into a PracticeQuestion shape so QuestionStatsPanel,
 * OverallStatsModal, ReportQuestionModal, and SolvedRecord work identically
 * across MCQs and interactive drills.
 */
export function gameCardToStatsQuestion(card: GameFeedCard): PracticeQuestion {
  const bench = TYPE_BENCHMARKS[card.type];
  const promptText = getGameCardPromptText(card);
  const answerSummary = getGameCardAnswerSummary(card);

  return {
    id: card.id,
    chapterId: card.chapterId ?? 'ch-num',
    topic: card.tag,
    pyqTag: `${TYPE_LABELS[card.type]} · DRILL`,
    avgSeconds: bench.avg,
    topperSeconds: bench.topper,
    crowdAccuracy: bench.accuracy,
    difficulty: bench.difficulty,
    optionShare: [
      bench.accuracy,
      Math.round((100 - bench.accuracy) * 0.5),
      Math.round((100 - bench.accuracy) * 0.3),
      Math.max(
        0,
        100 -
          bench.accuracy -
          Math.round((100 - bench.accuracy) * 0.5) -
          Math.round((100 - bench.accuracy) * 0.3)
      ),
    ],
    trapNote: card.shortcutNote,
    prompt: {
      ENG: promptText,
      HIN: promptText,
      HING: promptText,
    },
    options: [answerSummary, '—', '—', '—'],
    correctIndex: 0,
    trick: card.shortcutNote,
    solutionSteps: gameVisualStepsToSolutionSteps(card.visualSteps),
  };
}

export function feedCardToStatsQuestion(card: FeedCard): PracticeQuestion {
  return isGameCard(card) ? gameCardToStatsQuestion(card) : card;
}
