export type CalcCategory =
  | 'mix'
  | 'mul_div'
  | 'pct_frac'
  | 'sq_cube'
  | 'add_sub'
  | 'mixed';

export type CalcConcreteCategory = Exclude<CalcCategory, 'mix'>;
export type CalcDifficulty = 1 | 2 | 3;

export interface CalcQuestion {
  id: string;
  category: CalcConcreteCategory;
  expression: string;
  answer: number;
  difficulty: CalcDifficulty;
}

export interface CalcCategoryMeta {
  key: CalcCategory;
  label: string;
  shortLabel: string;
}

export const CALC_CATEGORIES: CalcCategoryMeta[] = [
  { key: 'mix', label: 'Mix', shortLabel: 'MIX' },
  { key: 'mul_div', label: '× & ÷', shortLabel: '× & ÷' },
  { key: 'pct_frac', label: '% & Frac', shortLabel: '% & FRAC' },
  { key: 'sq_cube', label: 'Squares', shortLabel: 'SQ / CUBE' },
  { key: 'add_sub', label: '+ & −', shortLabel: '+ & −' },
  { key: 'mixed', label: 'Mixed', shortLabel: 'BODMAS' },
];

const CONCRETE_CATEGORIES: CalcConcreteCategory[] = [
  'mul_div',
  'pct_frac',
  'sq_cube',
  'add_sub',
  'mixed',
];

const CATEGORY_LABELS: Record<CalcConcreteCategory, string> = {
  mul_div: '× & ÷',
  pct_frac: '% & FRAC',
  sq_cube: 'SQ / CUBE',
  add_sub: '+ & −',
  mixed: 'BODMAS',
};

export function getCalcCategoryBadge(category: CalcConcreteCategory): string {
  return CATEGORY_LABELS[category];
}

export function getComboMultiplier(streak: number): number {
  if (streak >= 12) return 5;
  if (streak >= 7) return 3;
  if (streak >= 3) return 2;
  return 1;
}

let seq = 0;

function nextId(): string {
  seq += 1;
  return `cb-${seq}-${Math.random().toString(36).slice(2, 6)}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pickDifficulty(streak: number): CalcDifficulty {
  const r = Math.random();
  if (streak >= 10) {
    if (r < 0.15) return 1;
    if (r < 0.6) return 2;
    return 3;
  }
  if (streak >= 4) {
    if (r < 0.3) return 1;
    if (r < 0.85) return 2;
    return 3;
  }
  return r < 0.8 ? 1 : 2;
}

function genMulDiv(diff: CalcDifficulty): Omit<CalcQuestion, 'id' | 'category'> {
  const roll = Math.random();

  // Exact integer division
  if (roll < 0.34) {
    if (diff === 1) {
      const divisor = randInt(4, 9);
      const q = randInt(6, 18);
      return {
        expression: `${divisor * q} ÷ ${divisor}`,
        answer: q,
        difficulty: 1,
      };
    }
    if (diff === 2) {
      const divisor = randInt(6, 14);
      const q = randInt(8, 24);
      return {
        expression: `${divisor * q} ÷ ${divisor}`,
        answer: q,
        difficulty: 2,
      };
    }
    const divisor = randInt(11, 19);
    const q = randInt(11, 29);
    return {
      expression: `${divisor * q} ÷ ${divisor}`,
      answer: q,
      difficulty: 3,
    };
  }

  // Base-100 multiplications (96×97, 103×104, 97×103)
  if (roll < 0.62 && diff >= 2) {
    if (diff === 2) {
      if (Math.random() < 0.5) {
        const a = randInt(94, 99);
        const b = randInt(94, 99);
        return { expression: `${a} × ${b}`, answer: a * b, difficulty: 2 };
      }
      const a = randInt(101, 107);
      const b = randInt(101, 107);
      return { expression: `${a} × ${b}`, answer: a * b, difficulty: 2 };
    }
    const mode = Math.random();
    if (mode < 0.4) {
      const a = randInt(91, 98);
      const b = randInt(91, 98);
      return { expression: `${a} × ${b}`, answer: a * b, difficulty: 3 };
    }
    if (mode < 0.8) {
      const a = randInt(102, 109);
      const b = randInt(102, 109);
      return { expression: `${a} × ${b}`, answer: a * b, difficulty: 3 };
    }
    const d = randInt(2, 9);
    return {
      expression: `${100 - d} × ${100 + d}`,
      answer: (100 - d) * (100 + d),
      difficulty: 3,
    };
  }

  // 2-digit × 1/2-digit
  if (diff === 1) {
    const a = randInt(12, 19);
    const b = randInt(6, 9);
    return { expression: `${a} × ${b}`, answer: a * b, difficulty: 1 };
  }
  if (diff === 2) {
    const a = randInt(12, 29);
    const b = randInt(6, 15);
    return { expression: `${a} × ${b}`, answer: a * b, difficulty: 2 };
  }
  const a = randInt(16, 29);
  const b = randInt(12, 19);
  return { expression: `${a} × ${b}`, answer: a * b, difficulty: 3 };
}

interface PctSpec {
  label: string;
  numer: number;
  denom: number;
  diff: CalcDifficulty;
}

const SSC_PCT_SPECS: readonly PctSpec[] = [
  // Standard clean fractions
  { label: '25%', numer: 1, denom: 4, diff: 1 },
  { label: '20%', numer: 1, denom: 5, diff: 1 },
  { label: '50%', numer: 1, denom: 2, diff: 1 },
  { label: '10%', numer: 1, denom: 10, diff: 1 },
  { label: '15%', numer: 3, denom: 20, diff: 1 },
  { label: '40%', numer: 2, denom: 5, diff: 1 },
  { label: '75%', numer: 3, denom: 4, diff: 1 },
  { label: '60%', numer: 3, denom: 5, diff: 1 },
  { label: '80%', numer: 4, denom: 5, diff: 1 },
  // SSC classic recurring / decimal fractions
  { label: '12.5%', numer: 1, denom: 8, diff: 2 },
  { label: '14.28%', numer: 1, denom: 7, diff: 2 },
  { label: '16.67%', numer: 1, denom: 6, diff: 2 },
  { label: '33.33%', numer: 1, denom: 3, diff: 2 },
  { label: '66.67%', numer: 2, denom: 3, diff: 2 },
  { label: '45%', numer: 9, denom: 20, diff: 2 },
  { label: '35%', numer: 7, denom: 20, diff: 2 },
  { label: '37.5%', numer: 3, denom: 8, diff: 3 },
  { label: '62.5%', numer: 5, denom: 8, diff: 3 },
  { label: '87.5%', numer: 7, denom: 8, diff: 3 },
  { label: '83.33%', numer: 5, denom: 6, diff: 3 },
  { label: '28.56%', numer: 2, denom: 7, diff: 3 },
  { label: '55%', numer: 11, denom: 20, diff: 3 },
];

function genPctFrac(diff: CalcDifficulty): Omit<CalcQuestion, 'id' | 'category'> {
  const eligible = SSC_PCT_SPECS.filter((s) =>
    diff === 1 ? s.diff <= 2 : diff === 2 ? s.diff >= 2 : s.diff >= 2
  );
  const spec = pick(eligible.length > 0 ? eligible : SSC_PCT_SPECS);

  const minK = spec.denom >= 10 ? 2 : 4;
  const maxBase = diff === 1 ? 360 : diff === 2 ? 640 : 960;
  const maxK = Math.max(minK + 2, Math.floor(maxBase / spec.denom));
  const k = randInt(minK, Math.min(maxK, 48));
  const base = spec.denom * k;
  const answer = spec.numer * k;

  return {
    expression: `${spec.label} of ${base}`,
    answer,
    difficulty: spec.diff,
  };
}

function genSqCube(diff: CalcDifficulty): Omit<CalcQuestion, 'id' | 'category'> {
  const roll = Math.random();

  if (roll < 0.34) {
    const n =
      diff === 1 ? randInt(11, 20) : diff === 2 ? randInt(18, 30) : randInt(26, 40);
    return { expression: `${n}²`, answer: n * n, difficulty: diff };
  }
  if (roll < 0.56) {
    const n =
      diff === 1 ? randInt(2, 9) : diff === 2 ? randInt(6, 12) : randInt(9, 15);
    return { expression: `${n}³`, answer: n * n * n, difficulty: diff };
  }
  if (roll < 0.8) {
    const n =
      diff === 1 ? randInt(11, 20) : diff === 2 ? randInt(18, 32) : randInt(25, 40);
    return { expression: `√${n * n}`, answer: n, difficulty: diff };
  }
  const n =
    diff === 1 ? randInt(3, 8) : diff === 2 ? randInt(6, 12) : randInt(9, 15);
  return { expression: `∛${n * n * n}`, answer: n, difficulty: diff };
}

function genAddSub(diff: CalcDifficulty): Omit<CalcQuestion, 'id' | 'category'> {
  const roll = Math.random();

  // Complement from 1000 (or 100/200 in D1)
  if (roll < 0.28) {
    if (diff === 1) {
      const base = Math.random() < 0.5 ? 100 : 200;
      const x = randInt(17, base - 13);
      return { expression: `${base} − ${x}`, answer: base - x, difficulty: 1 };
    }
    const x = diff === 2 ? randInt(115, 785) : randInt(213, 887);
    return { expression: `1000 − ${x}`, answer: 1000 - x, difficulty: diff };
  }

  // Carrying addition
  if (roll < 0.64) {
    if (diff === 1) {
      const a = randInt(24, 89);
      const b = randInt(16, 79);
      return { expression: `${a} + ${b}`, answer: a + b, difficulty: 1 };
    }
    if (diff === 2) {
      const a = randInt(125, 389);
      const b = randInt(48, 196);
      return { expression: `${a} + ${b}`, answer: a + b, difficulty: 2 };
    }
    const a = randInt(245, 589);
    const b = randInt(168, 479);
    return { expression: `${a} + ${b}`, answer: a + b, difficulty: 3 };
  }

  // Borrowing subtraction (strictly positive)
  if (diff === 1) {
    const a = randInt(52, 98);
    const b = randInt(16, a - 12);
    return { expression: `${a} − ${b}`, answer: a - b, difficulty: 1 };
  }
  if (diff === 2) {
    const a = randInt(160, 420);
    const b = randInt(45, a - 28);
    return { expression: `${a} − ${b}`, answer: a - b, difficulty: 2 };
  }
  const a = randInt(420, 960);
  const b = randInt(148, a - 89);
  return { expression: `${a} − ${b}`, answer: a - b, difficulty: 3 };
}

function genMixed(diff: CalcDifficulty): Omit<CalcQuestion, 'id' | 'category'> {
  const mode = randInt(0, 3);

  // a × b + c
  if (mode === 0) {
    const a = diff === 1 ? randInt(4, 9) : diff === 2 ? randInt(7, 15) : randInt(11, 18);
    const b = diff === 1 ? randInt(4, 9) : randInt(6, 12);
    const c = diff === 1 ? randInt(5, 25) : randInt(11, 49);
    return {
      expression: `${a} × ${b} + ${c}`,
      answer: a * b + c,
      difficulty: diff,
    };
  }

  // a × b − c (positive guaranteed)
  if (mode === 1) {
    const a = diff === 1 ? randInt(5, 9) : diff === 2 ? randInt(8, 15) : randInt(12, 19);
    const b = diff === 1 ? randInt(5, 9) : randInt(6, 12);
    const prod = a * b;
    const c = randInt(4, Math.min(49, prod - 5));
    return {
      expression: `${a} × ${b} − ${c}`,
      answer: prod - c,
      difficulty: diff,
    };
  }

  // a² − b or a² + b
  if (mode === 2) {
    const a = diff === 1 ? randInt(4, 11) : diff === 2 ? randInt(8, 16) : randInt(11, 22);
    const sq = a * a;
    if (Math.random() < 0.65) {
      const b = randInt(4, Math.min(diff === 1 ? 15 : 55, sq - 4));
      return { expression: `${a}² − ${b}`, answer: sq - b, difficulty: diff };
    }
    const b = randInt(5, diff === 1 ? 25 : 65);
    return { expression: `${a}² + ${b}`, answer: sq + b, difficulty: diff };
  }

  // exact a ÷ b + c
  const b = diff === 1 ? randInt(3, 8) : diff === 2 ? randInt(5, 12) : randInt(6, 15);
  const q = diff === 1 ? randInt(5, 14) : randInt(8, 22);
  const c = diff === 1 ? randInt(4, 19) : randInt(9, 45);
  return {
    expression: `${b * q} ÷ ${b} + ${c}`,
    answer: q + c,
    difficulty: diff,
  };
}

function generateConcrete(
  cat: CalcConcreteCategory,
  diff: CalcDifficulty
): Omit<CalcQuestion, 'id' | 'category'> {
  switch (cat) {
    case 'mul_div':
      return genMulDiv(diff);
    case 'pct_frac':
      return genPctFrac(diff);
    case 'sq_cube':
      return genSqCube(diff);
    case 'add_sub':
      return genAddSub(diff);
    case 'mixed':
      return genMixed(diff);
  }
}

/**
 * Pure procedural generator returning guaranteed clean positive integer answers.
 * Scales difficulty gently upward with the player's current streak.
 */
export function generateCalcQuestion(
  category: CalcCategory,
  streak = 0,
  prevExpression?: string,
  prevCategory?: CalcConcreteCategory
): CalcQuestion {
  const diff = pickDifficulty(streak);

  for (let attempt = 0; attempt < 10; attempt += 1) {
    let chosenCat: CalcConcreteCategory;
    if (category === 'mix') {
      const pool =
        prevCategory && attempt < 4
          ? CONCRETE_CATEGORIES.filter((c) => c !== prevCategory)
          : CONCRETE_CATEGORIES;
      chosenCat = pick(pool);
    } else {
      chosenCat = category;
    }

    const q = generateConcrete(chosenCat, diff);
    if (
      Number.isInteger(q.answer) &&
      q.answer > 0 &&
      (q.expression !== prevExpression || attempt === 9)
    ) {
      return {
        id: nextId(),
        category: chosenCat,
        ...q,
      };
    }
  }

  return {
    id: nextId(),
    category: 'add_sub',
    expression: '47 + 38',
    answer: 85,
    difficulty: 1,
  };
}
