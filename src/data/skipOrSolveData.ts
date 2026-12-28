export interface SkipQuestion {
  id: string;
  examTag: string;
  topic: string;
  text: string;
  shouldSkip: boolean;
  estTimeSec: number;
  reason: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
}

export type SkipSetSize = 5 | 10 | 15;
export type SkipTimerSec = 5 | 8;

/**
 * 10 mathematically verified SSC CGL Tier-1 Maths judgment items:
 * - 5 fast Round-1 scorers (shouldSkip: false, ~12–18s)
 * - 5 nasty time-traps (shouldSkip: true, ~95–130s) with real 4-option choices
 *   so players who gamble on SOLVE actually have to crack them under pressure.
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
    options: ['32', '34', '36', '38'],
    correctIndex: 1,
  },
  {
    id: 'sos-fast-2',
    examTag: 'SSC CGL 2023 · Shift 1',
    topic: 'PERCENTAGE',
    text: 'A price rises by 20% and then falls by 20%. Find the net % change.',
    shouldSkip: false,
    estTimeSec: 14,
    reason: 'Successive −x²/100 gives 4% loss in 2 seconds.',
    options: ['No change', '2% loss', '4% loss', '4% gain'],
    correctIndex: 2,
  },
  {
    id: 'sos-fast-3',
    examTag: 'SSC CGL 2024 · Shift 3',
    topic: 'RATIO & PROP.',
    text: 'If A : B = 3 : 4 and B : C = 2 : 5, find A : B : C.',
    shouldSkip: false,
    estTimeSec: 15,
    reason: 'Double B : C to match 4 → 3 : 4 : 10.',
    options: ['3 : 4 : 10', '3 : 8 : 20', '6 : 4 : 10', '3 : 2 : 5'],
    correctIndex: 0,
  },
  {
    id: 'sos-fast-4',
    examTag: 'SSC CGL 2022 · Shift 4',
    topic: 'NUMBER SYSTEM',
    text: 'Find the unit digit of 7⁴⁵ + 3²¹.',
    shouldSkip: false,
    estTimeSec: 18,
    reason: 'Power mod 4 gives 7 + 3 = 10 → unit digit 0.',
    options: ['0', '2', '4', '8'],
    correctIndex: 0,
  },
  {
    id: 'sos-fast-5',
    examTag: 'SSC CGL 2023 · Shift 2',
    topic: 'TRIGONOMETRY',
    text: 'If sin θ + cos θ = √2, find sin θ · cos θ.',
    shouldSkip: false,
    estTimeSec: 16,
    reason: 'Square both sides; 1 + 2sinθcosθ = 2 → 1/2.',
    options: ['1/4', '1/2', '1', '√2/2'],
    correctIndex: 1,
  },

  // NASTY TIER-1 TIME TRAPS (5)
  {
    id: 'sos-trap-1',
    examTag: 'SSC CGL 2024 · Shift 1',
    topic: 'COMPOUND INTEREST',
    text: 'Find the CI on ₹18,750 at 13.4% p.a. compounded half-yearly for 1.5 years (nearest rupee).',
    shouldSkip: true,
    estTimeSec: 120,
    reason: '6.7% cubed decimals with close options wreck Tier-1 pace.',
    options: ['₹3,984', '₹4,012', '₹4,027', '₹4,043'],
    correctIndex: 2,
  },
  {
    id: 'sos-trap-2',
    examTag: 'SSC CGL 2023 · Shift 3',
    topic: 'DATA ANALYSIS',
    text: 'Sales (₹L): A = 412, 389, 447, 503, 468 and B = 395, 421, 388, 464, 491. By what % does A’s mean exceed B’s?',
    shouldSkip: true,
    estTimeSec: 130,
    reason: '10-number sums plus ugly division by 2,159 steal 2 minutes.',
    options: ['2.64%', '2.78%', '2.91%', '3.12%'],
    correctIndex: 1,
  },
  {
    id: 'sos-trap-3',
    examTag: 'SSC CGL 2024 · Shift 4',
    topic: 'MENSURATION',
    text: 'Find the TSA of a frustum with radii 13 cm, 7 cm and height 11.5 cm (π = 3.14, nearest integer).',
    shouldSkip: true,
    estTimeSec: 115,
    reason: 'Non-integer √168.25 slant height eats two full minutes.',
    options: ['1,472 cm²', '1,488 cm²', '1,499 cm²', '1,516 cm²'],
    correctIndex: 2,
  },
  {
    id: 'sos-trap-4',
    examTag: 'SSC CGL 2022 · Shift 2',
    topic: 'CI & SI MIX',
    text: 'One sum amounts to ₹14,641 at 10% CI in 4 yrs. Another ₹17,320 earns 8.25% SI for 3.5 yrs. Find the difference in amounts.',
    shouldSkip: true,
    estTimeSec: 105,
    reason: 'Multi-decimal SI product (17320 × 0.28875) invites slip-ups.',
    options: ['₹7,642.85', '₹7,680.15', '₹7,714.40', '₹7,738.65'],
    correctIndex: 1,
  },
  {
    id: 'sos-trap-5',
    examTag: 'SSC CGL 2023 · Shift 4',
    topic: 'PIPES & CISTERNS',
    text: 'Pipe A fills in 17.5 min, B in 22.5 min, and C empties in 35 min. Together, find exact time to fill (nearest 0.01 min).',
    shouldSkip: true,
    estTimeSec: 110,
    reason: 'Decimal rates and 315/23 division slow Round-1 momentum.',
    options: ['13.42 min', '13.70 min', '14.08 min', '14.35 min'],
    correctIndex: 1,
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
