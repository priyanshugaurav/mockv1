import { PRACTICE_QUESTIONS, PracticeQuestion } from '../data/practiceQuestions';
import { ReviseMistakeItem } from './reviseStore';

export interface SimilarReelItem {
  key: string;
  sourceMistakeId: string;
  setIndex: number; // 0-based set number (for Play All 5-5 sets)
  setCount: number;
  indexInSet: number; // 0..4
  isOriginal: boolean;
  previousWrongIndex?: number;
  question: PracticeQuestion;
}

function makeAlgebraCubeVariant(k: number, idx: number): PracticeQuestion {
  const ans = k * k * k - 3 * k;
  const opts: [string, string, string, string] = [
    String(ans),
    String(k * k * k),
    String(ans + k),
    String(ans - 6),
  ];
  return {
    id: `sim-alg-cube-${k}-${idx}`,
    chapterId: 'ch-alg',
    topic: 'ALGEBRA',
    pyqTag: `SIMILAR · #${idx}`,
    avgSeconds: 26,
    topperSeconds: 10,
    crowdAccuracy: 72,
    difficulty: 'Easy',
    optionShare: [72, 16, 8, 4],
    trapNote: `Don't stop at ${k}³ = ${k * k * k}; always subtract 3×${k} = ${3 * k}.`,
    prompt: {
      ENG: `If $x + \\frac{1}{x} = ${k}$, find $x^3 + \\frac{1}{x^3}$.`,
      HIN: `यदि $x + \\frac{1}{x} = ${k}$ है, तो $x^3 + \\frac{1}{x^3}$ ज्ञात करें।`,
      HING: `Agar $x + \\frac{1}{x} = ${k}$ hai, toh $x^3 + \\frac{1}{x^3}$ batao.`,
    },
    options: opts,
    correctIndex: 0,
    trick: `k^3 - 3k = ${k}^3 - 3(${k}) = ${ans}`,
    solutionSteps: [
      {
        title: 'Apply reciprocal cube identity',
        math: `x^3 + \\frac{1}{x^3} = k^3 - 3k`,
        note: `Substitute k = ${k}.`,
      },
      {
        title: 'Evaluate',
        math: `${k * k * k} - ${3 * k} = ${ans}`,
        note: 'Exact integer result.',
      },
    ],
  };
}

function makeTangentAngleVariant(angle: number, idx: number): PracticeQuestion {
  const oab = angle / 2;
  const opts: [string, string, string, string] = [
    `${oab}°`,
    `${angle}°`,
    `${90 - oab}°`,
    `${180 - angle}°`,
  ];
  return {
    id: `sim-geo-tan-${angle}-${idx}`,
    chapterId: 'ch-geo',
    topic: 'GEOMETRY',
    pyqTag: `SIMILAR · #${idx}`,
    avgSeconds: 24,
    topperSeconds: 8,
    crowdAccuracy: 66,
    difficulty: 'Easy',
    optionShare: [66, 18, 10, 6],
    trapNote: `∠OAB is always half of ∠APB (${angle}° ÷ 2 = ${oab}°), never equal to it.`,
    prompt: {
      ENG: `Tangents PA and PB to a circle with centre O make $\\angle APB = ${angle}°$. Find $\\angle OAB$.`,
      HIN: `केंद्र O वाले वृत्त पर स्पर्श रेखाएं PA और PB कोण $\\angle APB = ${angle}°$ बनाती हैं। $\\angle OAB$ ज्ञात करें।`,
      HING: `Tangents PA aur PB centre O ke circle par $\\angle APB = ${angle}°$ banati hain. $\\angle OAB$ batao.`,
    },
    options: opts,
    correctIndex: 0,
    trick: `\\angle OAB = \\frac{\\angle APB}{2} = \\frac{${angle}°}{2} = ${oab}°`,
    solutionSteps: [
      {
        title: 'Use central angle relation',
        math: `\\angle AOB = 180° - ${angle}° = ${180 - angle}°`,
        note: 'Opposite angles in quadrilateral OAPB sum to 180°.',
      },
      {
        title: 'Isosceles triangle OAB',
        math: `\\angle OAB = \\frac{180° - ${180 - angle}°}{2} = ${oab}°`,
        note: 'OA = OB (radii).',
      },
    ],
  };
}

function makeCiSiDiffVariant(principal: number, rate: number, idx: number): PracticeQuestion {
  const diff = Math.round((principal * rate * rate) / 10000);
  const opts: [string, string, string, string] = [
    `₹${diff}`,
    `₹${diff * 2}`,
    `₹${diff + Math.round(rate * 2)}`,
    `₹${Math.max(1, diff - Math.round(rate))}`,
  ];
  return {
    id: `sim-sici-${principal}-${rate}-${idx}`,
    chapterId: 'ch-si',
    topic: 'SI & CI',
    pyqTag: `SIMILAR · #${idx}`,
    avgSeconds: 32,
    topperSeconds: 11,
    crowdAccuracy: 64,
    difficulty: 'Moderate',
    optionShare: [64, 15, 13, 8],
    trapNote: 'Compute R% of R% of P in one mental step for 2-year CI − SI.',
    prompt: {
      ENG: `Find the difference between CI and SI on ₹${principal.toLocaleString('en-IN')} at ${rate}% p.a. for 2 years.`,
      HIN: `₹${principal.toLocaleString('en-IN')} पर ${rate}% वार्षिक दर से 2 वर्ष का CI और SI का अंतर ज्ञात करें।`,
      HING: `₹${principal.toLocaleString('en-IN')} par ${rate}% rate se 2 saal ka CI − SI difference batao.`,
    },
    options: opts,
    correctIndex: 0,
    trick: `CI - SI = P \\times (\\frac{R}{100})^2 = ${principal} \\times \\frac{${rate * rate}}{10000} = ${diff}`,
    solutionSteps: [
      {
        title: 'Apply 2-year formula',
        math: `CI - SI = ${principal} \\times (\\frac{${rate}}{100})^2`,
        note: 'Works directly for 2-year annual compounding.',
      },
      {
        title: 'Simplify',
        math: `= \\frac{${principal * rate * rate}}{10000} = ₹${diff}`,
        note: 'Instant mental shortcut.',
      },
    ],
  };
}

function makeSuccessivePctVariant(a: number, b: number, idx: number): PracticeQuestion {
  const net = a + b + (a * b) / 100;
  const formatted = Number.isInteger(net) ? `${net}%` : `${net.toFixed(1)}%`;
  const naive = a + b;
  const opts: [string, string, string, string] = [
    formatted,
    `${naive}%`,
    `${net + 2}%`,
    `${Math.max(1, net - 2)}%`,
  ];
  return {
    id: `sim-pct-${a}-${b}-${idx}`,
    chapterId: 'ch-pct',
    topic: 'PERCENTAGE',
    pyqTag: `SIMILAR · #${idx}`,
    avgSeconds: 24,
    topperSeconds: 9,
    crowdAccuracy: 74,
    difficulty: 'Easy',
    optionShare: [74, 14, 7, 5],
    trapNote: `Never just add ${a}% + ${b}% = ${naive}%; include the ab/100 term.`,
    prompt: {
      ENG: `A price rises by ${a}% and then rises again by ${b}%. Find the net percentage increase.`,
      HIN: `किसी मूल्य में पहले ${a}% और फिर ${b}% की वृद्धि होती है। कुल प्रतिशत वृद्धि ज्ञात करें।`,
      HING: `Ek price pehle ${a}% aur phir ${b}% badhta hai. Net % increase batao.`,
    },
    options: opts,
    correctIndex: 0,
    trick: `a + b + \\frac{ab}{100} = ${a} + ${b} + ${(a * b) / 100} = ${formatted}`,
    solutionSteps: [
      {
        title: 'Successive % formula',
        math: `Net\\% = ${a} + ${b} + \\frac{${a} \\times ${b}}{100}`,
        note: 'Multiply the two rates and divide by 100.',
      },
      {
        title: 'Final result',
        math: `= ${naive} + ${(a * b) / 100} = ${formatted}`,
        note: 'Option A is exact.',
      },
    ],
  };
}

function makeTrigIdentityVariant(idx: number): PracticeQuestion {
  const bank: { prompt: string; options: [string, string, string, string]; correctIndex: number; trick: string; trap: string }[] = [
    {
      prompt: 'If $sec \\theta + tan \\theta = 4$, find $sec \\theta - tan \\theta$.',
      options: ['\\frac{1}{4}', '4', '\\frac{15}{8}', '\\frac{17}{8}'],
      correctIndex: 0,
      trick: 'sec \\theta - tan \\theta = \\frac{1}{sec \\theta + tan \\theta} = \\frac{1}{4}',
      trap: 'Reciprocal of p is 1/p directly — no need to compute sec θ.',
    },
    {
      prompt: 'If $sin 35° = cos(2x + 15°)$, find acute angle $x$.',
      options: ['20°', '25°', '30°', '15°'],
      correctIndex: 0,
      trick: '35° + (2x + 15°) = 90° \\rightarrow 2x = 40° \\rightarrow x = 20°',
      trap: 'Set sin A = cos B ⇒ A + B = 90°.',
    },
    {
      prompt: 'If $cosec \\theta - cot \\theta = \\frac{1}{3}$, find $cosec \\theta + cot \\theta$.',
      options: ['3', '\\frac{1}{3}', '2', '6'],
      correctIndex: 0,
      trick: 'cosec \\theta + cot \\theta = \\frac{1}{1/3} = 3',
      trap: 'Always invert the value cleanly without expanding.',
    },
    {
      prompt: 'Evaluate $tan 18° \\cdot tan 72° + cot 40° \\cdot cot 50°$.',
      options: ['2', '1', '0', '\\sqrt{2}'],
      correctIndex: 0,
      trick: 'tan A \\cdot tan(90°-A) = 1 \\rightarrow 1 + 1 = 2',
      trap: 'Pairs summing to 90° multiply to 1, not 0.',
    },
  ];
  const pick = bank[(idx - 1) % bank.length];
  return {
    id: `sim-trig-var-${idx}`,
    chapterId: 'ch-trig',
    topic: 'TRIGONOMETRY',
    pyqTag: `SIMILAR · #${idx}`,
    avgSeconds: 26,
    topperSeconds: 9,
    crowdAccuracy: 67,
    difficulty: 'Moderate',
    optionShare: [67, 14, 12, 7],
    trapNote: pick.trap,
    prompt: { ENG: pick.prompt, HIN: pick.prompt, HING: pick.prompt },
    options: pick.options,
    correctIndex: pick.correctIndex,
    trick: pick.trick,
    solutionSteps: [
      { title: 'Recognize complementary / reciprocal identity', math: pick.trick, note: pick.trap },
    ],
  };
}

function rotateOptions(
  opts: [string, string, string, string],
  correctIndex: number,
  seed: number
): { options: [string, string, string, string]; correctIndex: number } {
  const shift = ((seed % 4) + 4) % 4;
  const out: string[] = ['', '', '', ''];
  for (let i = 0; i < 4; i += 1) {
    out[(i + shift) % 4] = opts[i];
  }
  return {
    options: [out[0], out[1], out[2], out[3]],
    correctIndex: (correctIndex + shift) % 4,
  };
}

function makeSimilarTwins(item: ReviseMistakeItem): PracticeQuestion[] {
  const id = item.question.id;
  let raw: PracticeQuestion[];
  if (id === 'pyq-alg-1') {
    raw = [3, 4, 6, 7].map((k, i) => makeAlgebraCubeVariant(k, i + 1));
  } else if (id === 'pyq-geo-2') {
    raw = [40, 60, 70, 80].map((ang, i) => makeTangentAngleVariant(ang, i + 1));
  } else if (id === 'pyq-si-1') {
    raw = [
      [5000, 10],
      [8000, 5],
      [10000, 8],
      [4000, 15],
    ].map(([p, r], i) => makeCiSiDiffVariant(p, r, i + 1));
  } else if (id === 'pyq-pct-1') {
    raw = [
      [10, 20],
      [20, 30],
      [10, 30],
      [20, 25],
    ].map(([a, b], i) => makeSuccessivePctVariant(a, b, i + 1));
  } else if (id === 'pyq-trig-1') {
    raw = [1, 2, 3, 4].map((i) => makeTrigIdentityVariant(i));
  } else {
    // Fallback: pull up to 4 related PYQs prioritizing same topic
    const sameTopic = PRACTICE_QUESTIONS.filter(
      (q) => q.id !== id && q.topic === item.question.topic
    );
    const others = PRACTICE_QUESTIONS.filter(
      (q) => q.id !== id && q.topic !== item.question.topic
    );
    raw = [...sameTopic, ...others].slice(0, 4).map((q, i) => ({
      ...q,
      id: `sim-fb-${id}-${q.id}-${i}`,
      pyqTag: `SIMILAR · #${i + 1}`,
    }));
  }

  // Spread correct answers across A/B/C/D deterministically
  return raw.map((q, i) => {
    const rotated = rotateOptions(q.options, q.correctIndex, i + 1 + q.id.length);
    return {
      ...q,
      options: rotated.options,
      correctIndex: rotated.correctIndex,
    };
  });
}

/**
 * Builds a 5-question scrollable MCQ set for a single mistake:
 * Q1 = that exact mistake question
 * Q2–Q5 = 4 varied similar-pattern questions
 */
export function buildSimilarSetForMistake(
  item: ReviseMistakeItem,
  setIndex = 0,
  setCount = 1
): SimilarReelItem[] {
  const twins = makeSimilarTwins(item);
  const allQs = [item.question, ...twins];
  return allQs.map((q, idx) => ({
    key: `sr-${setIndex}-${item.question.id}-${idx}`,
    sourceMistakeId: item.question.id,
    setIndex,
    setCount,
    indexInSet: idx,
    isOriginal: idx === 0,
    previousWrongIndex: idx === 0 ? _prevWrong(item) : undefined,
    question: q,
  }));
}

function _prevWrong(item: ReviseMistakeItem): number | undefined {
  return item.reason === 'wrong' ? item.pickedOptionIndex : undefined;
}

/**
 * Builds back-to-back 5-5-5 question sets for ALL mistakes ("Play All").
 */
export function buildPlayAllSimilarQueue(
  items: ReviseMistakeItem[]
): SimilarReelItem[] {
  const out: SimilarReelItem[] = [];
  items.forEach((item, setIdx) => {
    const twins = makeSimilarTwins(item);
    const allQs = [item.question, ...twins];
    allQs.forEach((q, idx) => {
      out.push({
        key: `sr-all-${setIdx}-${item.question.id}-${idx}`,
        sourceMistakeId: item.question.id,
        setIndex: setIdx,
        setCount: items.length,
        indexInSet: idx,
        isOriginal: idx === 0,
        previousWrongIndex:
          idx === 0 && item.reason === 'wrong'
            ? item.pickedOptionIndex
            : undefined,
        question: q,
      });
    });
  });
  return out;
}
