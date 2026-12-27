import {
  FeedCard,
  FeedRotationMode,
  GameFeedCard,
  isGameCard,
  PyqMcqCard,
} from '../types/feedCards';

/**
 * Interleaves game cards so consecutive drills vary by type whenever possible.
 */
function spreadGameCardsByType(games: GameFeedCard[]): GameFeedCard[] {
  const buckets = new Map<GameFeedCard['type'], GameFeedCard[]>();
  for (const g of games) {
    const arr = buckets.get(g.type) ?? [];
    arr.push(g);
    buckets.set(g.type, arr);
  }

  const ordered: GameFeedCard[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const arr of buckets.values()) {
      const next = arr.shift();
      if (next) {
        ordered.push(next);
        added = true;
      }
    }
  }
  return ordered;
}

/**
 * Builds the ordered vertical feed queue for `mix`, `pyq`, or `drills`.
 * In `mix` mode, places 2–3 `PYQ_MCQ` cards between every game card and
 * guarantees two game cards are never placed back-to-back.
 */
export function buildFeedQueue(
  cards: FeedCard[],
  mode: FeedRotationMode
): FeedCard[] {
  const mcqs: PyqMcqCard[] = [];
  const rawGames: GameFeedCard[] = [];

  for (const card of cards) {
    if (isGameCard(card)) rawGames.push(card);
    else mcqs.push(card);
  }

  if (mode === 'pyq') return mcqs;

  const games = spreadGameCardsByType(rawGames);
  if (mode === 'drills') return games;

  // Mix mode: strictly 2–3 MCQs between every game card
  if (mcqs.length === 0) return games.slice(0, 1);
  if (games.length === 0) return mcqs;

  const queue: FeedCard[] = [];
  let mcqIdx = 0;
  let gameIdx = 0;
  let gapPattern = 0;

  while (mcqIdx < mcqs.length || gameIdx < games.length) {
    const gap = gapPattern % 2 === 0 ? 2 : 3;
    gapPattern += 1;

    for (let i = 0; i < gap; i += 1) {
      if (mcqIdx < mcqs.length) {
        queue.push(mcqs[mcqIdx]);
        mcqIdx += 1;
      } else if (gameIdx < games.length) {
        // Recycle an MCQ cleanly so two game cards never sit back-to-back
        queue.push(mcqs[mcqIdx % mcqs.length]);
        mcqIdx += 1;
      }
    }

    if (gameIdx < games.length) {
      const last = queue[queue.length - 1];
      if (!last || !isGameCard(last)) {
        queue.push(games[gameIdx]);
        gameIdx += 1;
      }
    }
  }

  return queue;
}
