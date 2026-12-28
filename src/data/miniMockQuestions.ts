import { PRACTICE_QUESTIONS, PracticeQuestion } from './practiceQuestions';

/**
 * 10 additional authentic SSC CGL Tier-1 Maths PYQs so a 25-question Mini Mock
 * runs with 25 distinct questions without duplicates.
 */
const MINI_MOCK_EXTRA_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'mock-alg-2',
    chapterId: 'ch-alg',
    topic: 'ALGEBRA',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 28,
    topperSeconds: 10,
    crowdAccuracy: 71,
    difficulty: 'Easy',
    optionShare: [11, 71, 12, 6],
    trapNote: 'Forgetting +2 on x^2 + 1/x^2 when moving from minus to plus.',
    prompt: {
      ENG: 'If $x - \\frac{1}{x} = 7$, find $x^2 + \\frac{1}{x^2}$.',
      HIN: 'यदि $x - \\frac{1}{x} = 7$ है, तो $x^2 + \\frac{1}{x^2}$ ज्ञात करें।',
      HING: 'Agar $x - \\frac{1}{x} = 7$ hai, toh $x^2 + \\frac{1}{x^2}$ batao.',
    },
    options: ['47', '51', '49', '53'],
    correctIndex: 1,
    trick: 'k^2 + 2 = 7^2 + 2 = 51',
    solutionSteps: [
      {
        title: 'Square both sides',
        math: '(x - \\frac{1}{x})^2 = x^2 + \\frac{1}{x^2} - 2 = 49',
        note: 'Move -2 to the right side.',
      },
      {
        title: 'Final answer',
        math: 'x^2 + \\frac{1}{x^2} = 49 + 2 = 51',
        note: 'Option B is exact.',
      },
    ],
  },
  {
    id: 'mock-pct-2',
    chapterId: 'ch-pct',
    topic: 'PERCENTAGE',
    pyqTag: 'SSC CGL 2023 · Tier-I',
    avgSeconds: 30,
    topperSeconds: 12,
    crowdAccuracy: 66,
    difficulty: 'Easy',
    optionShare: [14, 15, 66, 5],
    trapNote: '25% increase requires 20% decrease (1/4 up -> 1/5 down), not 25%.',
    prompt: {
      ENG: 'Price of sugar rises by 25%. By what % must consumption drop so expenditure stays unchanged?',
      HIN: 'चीनी की कीमत 25% बढ़ जाती है। खर्च समान रखने के लिए खपत में कितने % की कमी करनी होगी?',
      HING: 'Sugar ka price 25% badha. Kharch same rakhne ke liye consumption kitna % kam karein?',
    },
    options: ['25%', '22.5%', '20%', '16.67%'],
    correctIndex: 2,
    trick: '+\\frac{1}{4} \\rightarrow -\\frac{1}{5} = 20\\%',
    solutionSteps: [
      {
        title: 'Fraction flip rule',
        math: '+25\\% = +\\frac{1}{4} \\rightarrow -\\frac{1}{4+1} = -\\frac{1}{5}',
        note: 'Numerator stays same; add numerator to denominator.',
      },
      {
        title: 'Convert to %',
        math: '\\frac{1}{5} \\times 100 = 20\\%',
        note: 'Option C is exact.',
      },
    ],
  },
  {
    id: 'mock-pl-2',
    chapterId: 'ch-pl',
    topic: 'PROFIT & LOSS',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 34,
    topperSeconds: 14,
    crowdAccuracy: 61,
    difficulty: 'Easy',
    optionShare: [61, 18, 13, 8],
    trapNote: 'Markup and discount act successively: M + D + MD/100.',
    prompt: {
      ENG: 'A trader marks goods 40% above CP and gives a 20% discount. Find his profit %.',
      HIN: 'एक व्यापारी क्रय मूल्य से 40% अधिक अंकित करता है और 20% छूट देता है। लाभ % ज्ञात करें।',
      HING: 'Trader 40% markup karke 20% discount deta hai. Profit % batao.',
    },
    options: ['12%', '15%', '20%', '10%'],
    correctIndex: 0,
    trick: '40 - 20 - \\frac{40 \\times 20}{100} = 12\\%',
    solutionSteps: [
      {
        title: 'Apply successive net % formula',
        math: '40 - 20 - \\frac{800}{100} = 20 - 8 = 12\\%',
        note: 'Or assume CP = 100 -> MP = 140 -> SP = 112.',
      },
    ],
  },
  {
    id: 'mock-ratio-2',
    chapterId: 'ch-ratio',
    topic: 'RATIO & PROP.',
    pyqTag: 'SSC CGL 2022 · Tier-I',
    avgSeconds: 26,
    topperSeconds: 9,
    crowdAccuracy: 74,
    difficulty: 'Easy',
    optionShare: [9, 74, 11, 6],
    trapNote: 'Mean proportional of a and b is √(ab), not (a+b)/2.',
    prompt: {
      ENG: 'Find the mean proportional between 16 and 36.',
      HIN: '16 और 36 के बीच मध्यानुपाती ज्ञात करें।',
      HING: '16 aur 36 ka mean proportional kya hoga?',
    },
    options: ['26', '24', '22', '28'],
    correctIndex: 1,
    trick: '\\sqrt{16 \\times 36} = 4 \\times 6 = 24',
    solutionSteps: [
      {
        title: 'Take square root of product',
        math: '\\sqrt{16 \\times 36} = 4 \\times 6 = 24',
        note: 'Take roots separately before multiplying.',
      },
    ],
  },
  {
    id: 'mock-tsd-2',
    chapterId: 'ch-tsd',
    topic: 'TIME & DISTANCE',
    pyqTag: 'SSC CGL 2023 · Tier-I',
    avgSeconds: 32,
    topperSeconds: 13,
    crowdAccuracy: 64,
    difficulty: 'Easy',
    optionShare: [12, 16, 64, 8],
    trapNote: 'Convert km/h to m/s using × 5/18 cleanly before dividing.',
    prompt: {
      ENG: 'A 250 m long train crosses a pole in 10 seconds. Find its speed in km/h.',
      HIN: '250 मीटर लंबी ट्रेन 10 सेकंड में एक खंभे को पार करती है। किमी/घंटा में गति ज्ञात करें।',
      HING: '250 m lambi train ek pole 10 sec me cross karti hai. Speed km/h me batao.',
    },
    options: ['72 km/h', '80 km/h', '90 km/h', '108 km/h'],
    correctIndex: 2,
    trick: '\\frac{250}{10} \\times \\frac{18}{5} = 25 \\times \\frac{18}{5} = 90',
    solutionSteps: [
      {
        title: 'Find speed in m/s',
        math: '\\frac{250}{10} = 25\\text{ m/s}',
        note: 'Crossing a pole covers only train length.',
      },
      {
        title: 'Convert to km/h',
        math: '25 \\times \\frac{18}{5} = 90\\text{ km/h}',
        note: 'Option C is exact.',
      },
    ],
  },
  {
    id: 'mock-tw-2',
    chapterId: 'ch-tw',
    topic: 'TIME & WORK',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 34,
    topperSeconds: 14,
    crowdAccuracy: 63,
    difficulty: 'Moderate',
    optionShare: [63, 19, 12, 6],
    trapNote: 'Subtract A efficiency from A+B efficiency rather than subtracting days.',
    prompt: {
      ENG: 'A and B together finish a work in 12 days, while A alone finishes it in 20 days. In how many days can B alone finish it?',
      HIN: 'A और B मिलकर एक काम 12 दिनों में करते हैं, जबकि A अकेले 20 दिनों में। B अकेले कितने दिनों में करेगा?',
      HING: 'A aur B milkar kaam 12 din me karte hain, A akela 20 din me. B akela kitne din me karega?',
    },
    options: ['30 days', '24 days', '32 days', '40 days'],
    correctIndex: 0,
    trick: '\\frac{12 \\times 20}{20 - 12} = \\frac{240}{8} = 30',
    solutionSteps: [
      {
        title: 'Use ab/(b-a) shortcut',
        math: '\\frac{12 \\times 20}{20 - 12} = \\frac{240}{8} = 30\\text{ days}',
        note: 'LCM 60 gives A+B=5, A=3 -> B=2 -> 60/2 = 30.',
      },
    ],
  },
  {
    id: 'mock-geo-2',
    chapterId: 'ch-geo',
    topic: 'GEOMETRY',
    pyqTag: 'SSC CGL 2023 · Tier-I',
    avgSeconds: 36,
    topperSeconds: 14,
    crowdAccuracy: 58,
    difficulty: 'Moderate',
    optionShare: [18, 58, 16, 8],
    trapNote: 'Central angle is twice the circumference angle: 2 × 55° = 110°.',
    prompt: {
      ENG: 'In a circle with centre O, chord AB subtends $\\angle ACB = 55°$ at the circumference. Find $\\angle AOB$.',
      HIN: 'केंद्र O वाले वृत्त में, जीवा AB परिधि पर $\\angle ACB = 55°$ बनाती है। $\\angle AOB$ ज्ञात करें।',
      HING: 'Centre O wale circle me chord AB circumference par 55° banati hai. ∠AOB batao.',
    },
    options: ['55°', '110°', '125°', '145°'],
    correctIndex: 1,
    trick: '\\angle AOB = 2 \\times \\angle ACB = 110°',
    solutionSteps: [
      {
        title: 'Apply central angle theorem',
        math: '\\angle AOB = 2 \\times 55° = 110°',
        note: 'Angle at centre is double angle at circumference.',
      },
    ],
  },
  {
    id: 'mock-trig-2',
    chapterId: 'ch-trig',
    topic: 'TRIGONOMETRY',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 30,
    topperSeconds: 11,
    crowdAccuracy: 67,
    difficulty: 'Easy',
    optionShare: [12, 13, 67, 8],
    trapNote: 'sec²θ − tan²θ = 1 factors into (sec θ − tan θ)(sec θ + tan θ) = 1.',
    prompt: {
      ENG: 'If $\\sec \\theta + \\tan \\theta = 4$, find $\\sec \\theta - \\tan \\theta$.',
      HIN: 'यदि $\\sec \\theta + \\tan \\theta = 4$ है, तो $\\sec \\theta - \\tan \\theta$ ज्ञात करें।',
      HING: 'Agar sec θ + tan θ = 4 hai, toh sec θ - tan θ batao.',
    },
    options: ['4', '0.5', '0.25', '0.75'],
    correctIndex: 2,
    trick: '\\sec\\theta - \\tan\\theta = \\frac{1}{4} = 0.25',
    solutionSteps: [
      {
        title: 'Use reciprocal identity',
        math: '(\\sec\\theta + \\tan\\theta)(\\sec\\theta - \\tan\\theta) = 1 \\rightarrow \\frac{1}{4} = 0.25',
        note: 'Direct reciprocal of 4.',
      },
    ],
  },
  {
    id: 'mock-mens-2',
    chapterId: 'ch-mens',
    topic: 'MENSURATION',
    pyqTag: 'SSC CGL 2023 · Tier-I',
    avgSeconds: 38,
    topperSeconds: 15,
    crowdAccuracy: 57,
    difficulty: 'Moderate',
    optionShare: [15, 19, 57, 9],
    trapNote: 'Side × √3 is the space diagonal of a cube, not face diagonal.',
    prompt: {
      ENG: 'If the volume of a cube is $343\\text{ cm}^3$, find its total surface area.',
      HIN: 'यदि किसी घन का आयतन $343\\text{ cm}^3$ है, तो उसका कुल पृष्ठीय क्षेत्रफल ज्ञात करें।',
      HING: 'Agar cube ka volume 343 cm³ hai, toh total surface area batao.',
    },
    options: ['196 cm²', '245 cm²', '294 cm²', '343 cm²'],
    correctIndex: 2,
    trick: 'a = 7 \\rightarrow 6a^2 = 6 \\times 49 = 294',
    solutionSteps: [
      {
        title: 'Find side length a',
        math: 'a^3 = 343 \\rightarrow a = 7\\text{ cm}',
        note: '7³ = 343.',
      },
      {
        title: 'Compute 6a²',
        math: '6 \\times 7^2 = 6 \\times 49 = 294\\text{ cm}^2',
        note: 'Option C is exact.',
      },
    ],
  },
  {
    id: 'mock-ns-2',
    chapterId: 'ch-ns',
    topic: 'NUMBER SYSTEM',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 29,
    topperSeconds: 10,
    crowdAccuracy: 70,
    difficulty: 'Easy',
    optionShare: [70, 12, 11, 7],
    trapNote: 'Remainder of a number ÷ 9 equals sum of digits mod 9.',
    prompt: {
      ENG: 'Find the remainder when $47281$ is divided by $9$.',
      HIN: '$47281$ को $9$ से विभाजित करने पर शेषफल ज्ञात करें।',
      HING: '47281 ko 9 se divide karne par remainder kya aayega?',
    },
    options: ['4', '5', '2', '7'],
    correctIndex: 0,
    trick: '4+7+2+8+1 = 22 \\rightarrow 22 \\bmod 9 = 4',
    solutionSteps: [
      {
        title: 'Digit sum rule for 9',
        math: '4 + 7 + 2 + 8 + 1 = 22 \\rightarrow 22 - 18 = 4',
        note: 'Cast out 9s (7+2=9, 8+1=9 -> 4 left).',
      },
    ],
  },
];

function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/**
 * Returns `count` distinct SSC CGL Tier-1 Maths PYQs for a Mini or Rapid Mock.
 */
export function buildMiniMockQuestions(count = 25): PracticeQuestion[] {
  const pool = [...PRACTICE_QUESTIONS, ...MINI_MOCK_EXTRA_QUESTIONS];
  return shuffle(pool).slice(0, count);
}
