export type FormulaCategory =
  | 'All'
  | 'Arithmetic'
  | 'Algebra'
  | 'Trig'
  | 'Geometry'
  | 'Mensuration';

export interface SutraFormula {
  id: string;
  category: Exclude<FormulaCategory, 'All'>;
  topic: string;
  glyph: string;
  prompt: string;
  formula: string;
  shortcut: string;
  trap: string;
}

export const FORMULA_CATEGORIES: FormulaCategory[] = [
  'All',
  'Arithmetic',
  'Algebra',
  'Trig',
  'Geometry',
  'Mensuration',
];

export const SUTRA_FORMULAS: SutraFormula[] = [
  {
    id: 'sut-alg-1',
    category: 'Algebra',
    topic: 'RECIPROCAL CUBE',
    glyph: 'x³',
    prompt: 'If x + 1/x = k, what is x³ + 1/x³?',
    formula: 'x^3 + \\frac{1}{x^3} = k^3 - 3k',
    shortcut: 'Cube k and subtract 3 times k. (For minus sign: k³ + 3k.)',
    trap: 'Students cube 5 to 125 and forget to subtract 3k = 15.',
  },
  {
    id: 'sut-alg-2',
    category: 'Algebra',
    topic: 'RECIPROCAL SQUARE',
    glyph: 'x²',
    prompt: 'Convert x − 1/x = k directly into x² + 1/x².',
    formula: 'x^2 + \\frac{1}{x^2} = k^2 + 2',
    shortcut: 'Minus to plus adds 2; plus to plus subtracts 2.',
    trap: 'Applying k² − 2 when the given equation has a minus sign.',
  },
  {
    id: 'sut-alg-3',
    category: 'Algebra',
    topic: 'THREE-TERM IDENTITY',
    glyph: '∑',
    prompt: 'When does a³ + b³ + c³ = 3abc hold?',
    formula: 'a + b + c = 0 \\rightarrow a^3 + b^3 + c^3 = 3abc',
    shortcut: 'Check the sum of bases first — skip all expansion.',
    trap: 'Forgetting the second case where a = b = c.',
  },
  {
    id: 'sut-arith-1',
    category: 'Arithmetic',
    topic: 'SUCCESSIVE %',
    glyph: '%',
    prompt: 'Single equivalent change for two successive changes a% and b%.',
    formula: 'Net\\% = a + b + \\frac{ab}{100}',
    shortcut: 'Equal +x% and −x% ALWAYS yields a net loss of x²/100%.',
    trap: 'Assuming +20% followed by −20% returns to 0% change.',
  },
  {
    id: 'sut-arith-2',
    category: 'Arithmetic',
    topic: 'CI VS SI (2 YR)',
    glyph: '₹',
    prompt: 'Fastest formula for 2-year difference between CI and SI.',
    formula: 'CI - SI = P \\times (\\frac{R}{100})^2',
    shortcut: 'Compute R% of R% of P in one mental step.',
    trap: 'Using the 2-year formula for 3 years (misses the extra 3R/100 term).',
  },
  {
    id: 'sut-arith-3',
    category: 'Arithmetic',
    topic: 'AVERAGE SPEED',
    glyph: 'v̄',
    prompt: 'Average speed over equal distances at speeds x and y.',
    formula: 'v_{avg} = \\frac{2xy}{x + y}',
    shortcut: 'Harmonic mean works for equal distances only, never equal times.',
    trap: 'Taking (x + y)/2 when the question fixes equal distance.',
  },
  {
    id: 'sut-trig-1',
    category: 'Trig',
    topic: 'COMPLEMENTARY SUM',
    glyph: 'θ',
    prompt: 'If sin θ + cos θ = √2 cos(90° − θ), find cot θ.',
    formula: 'cos(90° - \\theta) = sin \\theta \\rightarrow cot \\theta = \\sqrt{2} - 1',
    shortcut: 'Replace cos(90° − θ) with sin θ instantly; divide by sin θ.',
    trap: 'Mixing up √2 + 1 (tan θ) with √2 − 1 (cot θ).',
  },
  {
    id: 'sut-trig-2',
    category: 'Trig',
    topic: 'SEC-TAN RECIPROCAL',
    glyph: 'sec',
    prompt: 'If sec θ + tan θ = p, what is sec θ − tan θ?',
    formula: 'sec \\theta - tan \\theta = \\frac{1}{p}',
    shortcut: 'Add both to get 2 sec θ = p + 1/p in 3 seconds.',
    trap: 'Forgetting to divide by 2 when isolating sec θ or tan θ.',
  },
  {
    id: 'sut-trig-3',
    category: 'Trig',
    topic: 'MAX / MIN VALUE',
    glyph: '±',
    prompt: 'Maximum and minimum values of a sin θ + b cos θ.',
    formula: 'Range = [-\\sqrt{a^2 + b^2}, +\\sqrt{a^2 + b^2}]',
    shortcut: 'Spot Pythagorean triples (3, 4 → 5; 5, 12 → 13) instantly.',
    trap: 'Adding |a| + |b| instead of √(a² + b²).',
  },
  {
    id: 'sut-geo-1',
    category: 'Geometry',
    topic: 'TANGENT ANGLE',
    glyph: '∠',
    prompt: 'Tangents PA, PB from P to circle (centre O). Relate ∠APB and ∠OAB.',
    formula: '\\angle OAB = \\frac{\\angle APB}{2}',
    shortcut: 'Half of the external tangent angle gives ∠OAB directly.',
    trap: 'Confusing ∠OAB with ∠AOB = 180° − ∠APB.',
  },
  {
    id: 'sut-geo-2',
    category: 'Geometry',
    topic: 'INCENTRE ANGLE',
    glyph: 'Δ',
    prompt: 'Angle at incentre I formed by angle bisectors of B and C.',
    formula: '\\angle BIC = 90° + \\frac{\\angle A}{2}',
    shortcut: 'Incentre adds A/2 to 90°; excentre subtracts A/2 from 90°.',
    trap: 'Using 2∠A (circumcentre rule) instead of 90° + ∠A/2.',
  },
  {
    id: 'sut-geo-3',
    category: 'Geometry',
    topic: 'SECANT-TANGENT',
    glyph: 'PT',
    prompt: 'Tangent PT and secant PAB from external point P.',
    formula: 'PT^2 = PA \\times PB',
    shortcut: 'Always multiply from P to near point × P to far point.',
    trap: 'Multiplying PA × AB instead of PA × (PA + AB).',
  },
  {
    id: 'sut-mens-1',
    category: 'Mensuration',
    topic: 'HOLLOW CYLINDER',
    glyph: 'π',
    prompt: 'Volume of material in a hollow cylinder (R, r, height h).',
    formula: 'V = \\pi (R^2 - r^2) h',
    shortcut: 'Factor as (R − r)(R + r) to cancel cleanly with 7 in π = 22/7.',
    trap: 'Computing (R − r)² instead of R² − r².',
  },
  {
    id: 'sut-mens-2',
    category: 'Mensuration',
    topic: 'SPHERE MELT RATIO',
    glyph: 'r³',
    prompt: 'Radius R sphere melted into n identical spheres of radius r.',
    formula: 'n = (\\frac{R}{r})^3',
    shortcut: 'Cancel 4/3 π mentally — only cube the radius ratio.',
    trap: 'Using diameter in numerator and radius in denominator.',
  },
  {
    id: 'sut-mens-3',
    category: 'Mensuration',
    topic: 'SECTOR AREA',
    glyph: 'arc',
    prompt: 'Area of a circle sector from arc length l and radius r.',
    formula: 'Area = \\frac{1}{2} \\times l \\times r',
    shortcut: 'Treat it like a triangle with base l and height r.',
    trap: 'Missing the 1/2 factor when skipping the θ/360° route.',
  },
];
