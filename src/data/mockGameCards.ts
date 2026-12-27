import { GameFeedCard } from '../types/feedCards';

/**
 * 10 SSC CGL Maths interactive drill cards (2 per game type).
 * Clean sans-friendly copy & symbols so percentages/decimals stay crisp.
 */
export const MOCK_GAME_CARDS: GameFeedCard[] = [
  // --- MATCH_PAIRS (2) ---
  {
    id: 'game-match-1',
    type: 'MATCH_PAIRS',
    tag: 'PERCENTAGE',
    chapterId: 'ch-pct',
    prompt: 'Match each fraction to its exact % value.',
    pairs: [
      { id: 'mp1-a', left: '1/6', right: '16.67%' },
      { id: 'mp1-b', left: '1/7', right: '14.28%' },
      { id: 'mp1-c', left: '1/8', right: '12.5%' },
      { id: 'mp1-d', left: '3/8', right: '37.5%' },
    ],
    shortcutNote:
      'Memorize 1/8 = 12.5%, then multiply by 3 for 3/8 = 37.5%. For 1/7, think 14-28-57 repeating.',
    visualSteps: [
      { title: '1/6 to %', detail: '100 ÷ 6 = 16 with remainder 4 → 16.67%' },
      { title: '1/7 to %', detail: '100 ÷ 7 = 14 with remainder 2 → 14.28%' },
      { title: '1/8 to %', detail: 'Half of 25% (1/4) = 12.5%' },
      { title: '3/8 to %', detail: '3 × 12.5% = 37.5%' },
    ],
  },
  {
    id: 'game-match-2',
    type: 'MATCH_PAIRS',
    tag: 'TRIGONOMETRY',
    chapterId: 'ch-trig',
    prompt: 'Match each trig ratio to its standard value.',
    pairs: [
      { id: 'mp2-a', left: 'sin 30°', right: '1/2' },
      { id: 'mp2-b', left: 'cos 30°', right: '√3/2' },
      { id: 'mp2-c', left: 'tan 60°', right: '√3' },
      { id: 'mp2-d', left: 'sin 45°', right: '1/√2' },
    ],
    shortcutNote:
      'Sine ascends √0/2, √1/2, √2/2, √3/2, √4/2 at 0°–90°. Cosine simply reverses the row.',
    visualSteps: [
      { title: 'sin 30°', detail: '√1 / 2 = 1/2' },
      { title: 'cos 30°', detail: 'Equals sin 60° = √3 / 2' },
      { title: 'tan 60°', detail: 'sin 60° ÷ cos 60° = (√3/2) ÷ (1/2) = √3' },
      { title: 'sin 45°', detail: '√2 / 2 simplifies to 1/√2' },
    ],
  },

  // --- FILL_BLANK (2) ---
  {
    id: 'game-fill-1',
    type: 'FILL_BLANK',
    tag: 'CI & SI',
    chapterId: 'ch-si',
    prompt: 'Complete the 2-year CI − SI difference formula.',
    formulaParts: [
      'D = P × ( ',
      { blankId: 'b1' },
      ' / ',
      { blankId: 'b2' },
      ' )²',
    ],
    bank: ['R', '100', '2R', '200'],
    correctMap: { b1: 'R', b2: '100' },
    shortcutNote:
      'For 2 years, CI earns extra interest only on Year 1 SI: (P × R/100) × R/100 = P(R/100)².',
    visualSteps: [
      { title: 'Year 1 SI & CI', detail: 'Both earn P × R / 100 in the first year.' },
      { title: 'Year 2 extra interest', detail: 'CI adds R% on Year 1 interest only.' },
      { title: 'Combine terms', detail: 'D = (PR/100) × (R/100) = P × (R / 100)²' },
    ],
  },
  {
    id: 'game-fill-2',
    type: 'FILL_BLANK',
    tag: 'DISCOUNT',
    chapterId: 'ch-pl',
    prompt: 'Complete the equivalent successive discount formula.',
    formulaParts: [
      'Net % = ',
      { blankId: 'b1' },
      ' + ',
      { blankId: 'b2' },
      ' − ab/100',
    ],
    bank: ['a', 'b', '2a', 'ab'],
    correctMap: { b1: 'a', b2: 'b' },
    shortcutNote:
      'Add both discounts, then subtract their overlap (a×b)/100. Example: 20% & 10% → 30 − 2 = 28%.',
    visualSteps: [
      { title: 'Start at MRP = 100', detail: 'Apply a% discount → 100 − a.' },
      { title: 'Apply b% on remaining', detail: 'Second cut = b − ab/100.' },
      { title: 'Sum both cuts', detail: 'Total discount = a + b − ab/100.' },
    ],
  },

  // --- SPOT_MISTAKE (2) ---
  {
    id: 'game-spot-1',
    type: 'SPOT_MISTAKE',
    tag: 'PERCENTAGE',
    chapterId: 'ch-pct',
    question: 'A price rises 20%, then drops 20%. Find the net % change.',
    steps: [
      { id: 's1-1', text: 'Assume original price = 100' },
      { id: 's1-2', text: 'After 20% increase: 100 + 20 = 120' },
      {
        id: 's1-3',
        text: 'After 20% drop: 120 − 20 = 100 (0% change)',
        isWrong: true,
        fix: 'Drop is 20% of 120 (= 24), not 100. New price = 120 − 24 = 96 (−4% net).',
      },
      { id: 's1-4', text: 'Net % change = (Final − Initial)' },
    ],
    shortcutNote:
      'Equal +x% then −x% always gives a net loss of x²/100%. Here 20²/100 = 4% loss.',
    visualSteps: [
      { title: 'Step 1: Base 100', detail: '100 → +20% = 120' },
      { title: 'Step 2: Shift base to 120', detail: '20% of 120 = 24' },
      { title: 'Step 3: Net change', detail: '120 − 24 = 96 → −4% loss' },
    ],
  },
  {
    id: 'game-spot-2',
    type: 'SPOT_MISTAKE',
    tag: 'SPEED & TIME',
    chapterId: 'ch-tsd',
    question: 'Go at 60 km/h and return at 40 km/h (same distance). Find avg speed.',
    steps: [
      { id: 's2-1', text: 'Let one-way distance = D km' },
      {
        id: 's2-2',
        text: 'Avg speed = (60 + 40) ÷ 2 = 50 km/h',
        isWrong: true,
        fix: 'Equal distance needs harmonic mean: 2ab/(a+b) = (2×60×40)/100 = 48 km/h.',
      },
      { id: 's2-3', text: 'Going time = D/60, return time = D/40' },
      { id: 's2-4', text: 'Total distance covered = 2D' },
    ],
    shortcutNote:
      'Average speed is NEVER the plain mean when distances match. Always fire 2ab/(a + b) mentally.',
    visualSteps: [
      { title: 'Pick LCM distance', detail: 'LCM(60, 40) = 120 km one way.' },
      { title: 'Compute total time', detail: '120/60 + 120/40 = 2 + 3 = 5 hrs.' },
      { title: 'Divide total distance', detail: '240 ÷ 5 = 48 km/h.' },
    ],
  },

  // --- COMPARE (2) ---
  {
    id: 'game-cmp-1',
    type: 'COMPARE',
    tag: 'PERCENTAGE',
    chapterId: 'ch-pct',
    prompt: 'Compare both quantities without a pen.',
    leftExpr: '20% of 250',
    rightExpr: '25% of 200',
    answer: '=',
    shortcutNote:
      'x% of y is always identical to y% of x. Flip percentages whenever the swapped base is easier.',
    visualSteps: [
      { title: 'Left side', detail: '20% of 250 = 1/5 × 250 = 50' },
      { title: 'Right side', detail: '25% of 200 = 1/4 × 200 = 50' },
      { title: 'Result', detail: '50 = 50 → Both sides are equal.' },
    ],
  },
  {
    id: 'game-cmp-2',
    type: 'COMPARE',
    tag: 'NUMBER SYSTEM',
    chapterId: 'ch-num',
    prompt: 'Which expression is greater?',
    leftExpr: '1/6 + 1/12',
    rightExpr: '1/5',
    answer: '>',
    shortcutNote:
      'Convert fast: 1/6 is 2/12, so 2/12 + 1/12 = 3/12 = 1/4 (25%), which beats 1/5 (20%).',
    visualSteps: [
      { title: 'Simplify left', detail: '1/6 + 1/12 = 2/12 + 1/12 = 3/12 = 1/4' },
      { title: 'Convert to %', detail: '1/4 = 25% vs 1/5 = 20%' },
      { title: 'Result', detail: '25% > 20% → Left is greater.' },
    ],
  },

  // --- ORDER_ASC (2) ---
  {
    id: 'game-ord-1',
    type: 'ORDER_ASC',
    tag: 'NUMBER SYSTEM',
    chapterId: 'ch-num',
    prompt: 'Tap from smallest (1) to largest (4).',
    items: [
      { id: 'o1-c', label: '2/3', value: 2 / 3 },
      { id: 'o1-a', label: '3/5', value: 3 / 5 },
      { id: 'o1-d', label: '7/10', value: 7 / 10 },
      { id: 'o1-b', label: '5/8', value: 5 / 8 },
    ],
    shortcutNote:
      'Convert to percentages in seconds: 3/5 = 60%, 5/8 = 62.5%, 2/3 = 66.7%, 7/10 = 70%.',
    visualSteps: [
      { title: '1st (smallest)', detail: '3/5 = 60.0%' },
      { title: '2nd', detail: '5/8 = 62.5%' },
      { title: '3rd', detail: '2/3 = 66.7%' },
      { title: '4th (largest)', detail: '7/10 = 70.0%' },
    ],
  },
  {
    id: 'game-ord-2',
    type: 'ORDER_ASC',
    tag: 'PERCENTAGE',
    chapterId: 'ch-pct',
    prompt: 'Rank smallest (1) to largest (4).',
    items: [
      { id: 'o2-c', label: '18%', value: 0.18 },
      { id: 'o2-d', label: '1/5', value: 0.2 },
      { id: 'o2-a', label: '0.15', value: 0.15 },
      { id: 'o2-b', label: '1/6', value: 1 / 6 },
    ],
    shortcutNote:
      'Normalize everything to %: 0.15 → 15%, 1/6 → 16.67%, 18% → 18%, 1/5 → 20%.',
    visualSteps: [
      { title: '1st (smallest)', detail: '0.15 = 15.0%' },
      { title: '2nd', detail: '1/6 = 16.67%' },
      { title: '3rd', detail: '18% = 18.0%' },
      { title: '4th (largest)', detail: '1/5 = 20.0%' },
    ],
  },
];
