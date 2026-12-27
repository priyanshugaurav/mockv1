import { PracticeQuestion, SolutionStep } from '../data/practiceQuestions';

export type FeedRotationMode = 'mix' | 'pyq' | 'drills';

export interface GameVisualStep {
  title: string;
  detail: string;
}

export interface PyqMcqCard extends PracticeQuestion {
  type: 'PYQ_MCQ';
}

export interface MatchPairItem {
  id: string;
  left: string;
  right: string;
}

export interface MatchPairsCardData {
  id: string;
  type: 'MATCH_PAIRS';
  tag: string;
  chapterId?: string;
  prompt: string;
  pairs: MatchPairItem[]; // 4 pairs max
  shortcutNote: string;
  visualSteps: GameVisualStep[];
}

export type FormulaPart = string | { blankId: string };

export interface FillBlankCardData {
  id: string;
  type: 'FILL_BLANK';
  tag: string;
  chapterId?: string;
  prompt?: string;
  formulaParts: FormulaPart[];
  bank: string[]; // 3-4 chips
  correctMap: Record<string, string>;
  shortcutNote: string;
  visualSteps: GameVisualStep[];
}

export interface MistakeStepItem {
  id: string;
  text: string;
  isWrong?: boolean;
  fix?: string;
}

export interface SpotMistakeCardData {
  id: string;
  type: 'SPOT_MISTAKE';
  tag: string;
  chapterId?: string;
  question: string;
  steps: MistakeStepItem[];
  shortcutNote: string;
  visualSteps: GameVisualStep[];
}

export type CompareOperator = '<' | '=' | '>';

export interface CompareCardData {
  id: string;
  type: 'COMPARE';
  tag: string;
  chapterId?: string;
  prompt?: string;
  leftExpr: string;
  rightExpr: string;
  answer: CompareOperator;
  shortcutNote: string;
  visualSteps: GameVisualStep[];
}

export interface OrderAscItem {
  id: string;
  label: string;
  value: number;
}

export interface OrderAscCardData {
  id: string;
  type: 'ORDER_ASC';
  tag: string;
  chapterId?: string;
  prompt: string;
  items: OrderAscItem[]; // 4 items
  shortcutNote: string;
  visualSteps: GameVisualStep[];
}

export type GameFeedCard =
  | MatchPairsCardData
  | FillBlankCardData
  | SpotMistakeCardData
  | CompareCardData
  | OrderAscCardData;

export type FeedCard = PyqMcqCard | GameFeedCard;

export interface FeedCardCompletion {
  isCorrect: boolean;
  elapsedMs: number;
  cardId: string;
}

export function isGameCard(card: FeedCard): card is GameFeedCard {
  return card.type !== 'PYQ_MCQ';
}

/**
 * Adapts any FeedCard into the SolutionStep[] format used by existing helpers.
 */
export function gameVisualStepsToSolutionSteps(
  visualSteps: GameVisualStep[]
): SolutionStep[] {
  return visualSteps.map((s) => ({
    title: s.title,
    math: s.detail,
    note: '',
  }));
}
