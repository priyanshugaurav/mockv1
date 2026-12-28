export interface SkipQuestion {
  id: string;
  examTag: string;
  topic: string;
  text: string;
  shouldSkip: boolean;
  estTimeSec: number;
  reason: string;
}

export type SkipSetSize = 5 | 10 | 15;
export type SkipTimerSec = 5 | 8;

/**
 * 10 realistic SSC CGL Tier-1 Maths judgment items:
 * - 5 fast Round-1 scorers (shouldSkip: false, ~14–22s)
 * - 5 nasty time-traps (shouldSkip: true, ~95–130s)
 */
export const SKIP_OR_SOLVE_BANK: SkipQuestion[] = [
  // FAST ROUND-1 SCORERS (5)
  {
    id: 'sos-fast-1',
    examTag: 'SSC CGL 2024 · Shift 2',
    topic: 'ALGEBRA',
    text: 'If x + 1/x = 6, find the value of x² + 1/x².',
    shouldSkip: false,
    estTimeSec: 12,
    reason: 'Instant k² − 2 shortcut gives 34.',
  },
  {
    id: 'sos-fast-2',
    examTag: 'SSC CGL 2023 · Shift 1',
    topic: 'PERCENTAGE',
    text: 'A price rises by 20% and then falls by 20%. Find the net % change.',
    shouldSkip: false,
    estTimeSec: 14,
    reason: 'Successive −x²/100 formula gives 4% loss.',
  },
  {
    id: 'sos-fast-3',
    examTag: 'SSC CGL 2024 · Shift 3',
    topic: 'RATIO & PROP.',
    text: 'If A:B = 3:4 and B:C = 2:5, find A:B:C.',
    shouldSkip: false,
    estTimeSec: 15,
    reason: 'Scale B:C by 2 to get 3:4:10.',
  },
  {
    id: 'sos-fast-4',
    examTag: 'SSC CGL 2022 · Shift 4',
    topic: 'NUMBER SYSTEM',
    text: 'Find the unit digit of 7⁴⁵ + 3²¹.',
    shouldSkip: false,
    estTimeSec: 18,
    reason: 'Cyclicity of 4 solves powers in seconds.',
  },
  {
    id: 'sos-fast-5',
    examTag: 'SSC CGL 2023 · Shift 2',
    topic: 'TRIGONOMETRY',
    text: 'If sin θ + cos θ = √2, find sin θ · cos θ.',
    shouldSkip: false,
    estTimeSec: 16,
    reason: 'Square both sides; 2sinθcosθ equals 1.',
  },

  // NASTY TIER-1 TIME TRAPS (5)
  {
    id: 'sos-trap-1',
    examTag: 'SSC CGL 2024 · Shift 1',
    topic: 'COMPOUND INTEREST',
    text: 'Find the CI on ₹18,750 at 13.4% p.a. compounded half-yearly for 1.5 years, rounded to the nearest rupee.',
    shouldSkip: true,
    estTimeSec: 120,
    reason: 'Ugly 6.7% cubed decimals wreck Tier-1 pace.',
  },
  {
    id: 'sos-trap-2',
    examTag: 'SSC CGL 2023 · Shift 3',
    topic: 'DATA INTERPRETATION',
    text: 'Given 5-year imports and exports across 6 companies, find the exact % difference between average surplus of A, C, F in 2019–21 vs B, D, E in 2020–23.',
    shouldSkip: true,
    estTimeSec: 130,
    reason: 'Heavy 18-value aggregation; save for Round 2.',
  },
  {
    id: 'sos-trap-3',
    examTag: 'SSC CGL 2024 · Shift 4',
    topic: 'GEOMETRY',
    text: 'Two unequal circles of radii 11 cm and 7 cm intersect such that the common chord splits the line of centres in ratio 5:3. Find the length of a transverse tangent touching an inscribed third circle.',
    shouldSkip: true,
    estTimeSec: 115,
    reason: 'Multi-case diagram drains two full minutes.',
  },
  {
    id: 'sos-trap-4',
    examTag: 'SSC CGL 2022 · Shift 2',
    topic: 'ALGEBRA',
    text: 'If x³ + y³ + z³ = 99, xy + yz + zx = 17, and x + y + z = 7, find 1/(x+y) + 1/(y+z) + 1/(z+x) given x, y, z are distinct real roots.',
    shouldSkip: true,
    estTimeSec: 105,
    reason: 'Requires cubic root solving and long fractions.',
  },
  {
    id: 'sos-trap-5',
    examTag: 'SSC CGL 2023 · Shift 4',
    topic: 'MIXTURE & TIME',
    text: 'Pipe A fills in 17.5 min, B in 23 min, C empties at 14 L/min. A starts, B joins after 4 min, C toggles every 3 min; tank fills in 19.2 min. Find exact capacity.',
    shouldSkip: true,
    estTimeSec: 110,
    reason: 'Toggle cycles plus decimal LCM eat time.',
  },
];

function shuffle<T>(arr: readonly T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Builds a balanced randomized Skip-or-Solve deck of the requested length
 * with no immediate duplicate back-to-back items.
 */
export function buildSkipSession(setSize: SkipSetSize): SkipQuestion[] {
  const fast = shuffle(SKIP_OR_SOLVE_BANK.filter((q) => !q.shouldSkip));
  const traps = shuffle(SKIP_OR_SOLVE_BANK.filter((q) => q.shouldSkip));

  if (setSize === 5) {
    const pickFast = fast.slice(0, Math.random() < 0.5 ? 2 : 3);
    const pickTraps = traps.slice(0, 5 - pickFast.length);
    return shuffle([...pickFast, ...pickTraps]);
  }

  if (setSize === 10) {
    return shuffle([...fast, ...traps]);
  }

  // 15 Qs: full 10 + 5 extra distinct-from-tail items
  const firstTen = shuffle([...fast, ...traps]);
  const lastId = firstTen[firstTen.length - 1]?.id;
  const extraFast = shuffle(fast).slice(0, 3);
  const extraTraps = shuffle(traps).slice(0, 2);
  let tail = shuffle([...extraFast, ...extraTraps]);
  if (tail[0]?.id === lastId && tail.length > 1) {
    const first = tail.shift();
    if (first) tail.push(first);
  }
  return [...firstTen, ...tail];
}
