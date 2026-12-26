import { LangCode } from '../components/LanguageSwitcher';

export interface SolutionStep {
  title: string;
  math: string;
  note: string;
}

export type QuestionDifficulty = 'Easy' | 'Moderate' | 'Tricky';

export interface PracticeQuestion {
  id: string;
  chapterId: string;
  topic: string;
  pyqTag: string;
  avgSeconds: number;
  topperSeconds: number;
  crowdAccuracy: number;
  difficulty: QuestionDifficulty;
  optionShare: [number, number, number, number];
  trapNote: string;
  prompt: Record<LangCode, string>;
  options: [string, string, string, string];
  correctIndex: number;
  trick: string;
  solutionSteps: SolutionStep[];
}

export const PRACTICE_QUESTIONS: PracticeQuestion[] = [
  {
    id: 'pyq-alg-1',
    chapterId: 'ch-alg',
    topic: 'ALGEBRA',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 32,
    topperSeconds: 11,
    crowdAccuracy: 68,
    difficulty: 'Easy',
    optionShare: [68, 9, 17, 6],
    trapNote: 'Students often cube 5 to 125 and forget subtracting 3k.',
    prompt: {
      ENG: 'If $x + \\frac{1}{x} = 5$, find $x^3 + \\frac{1}{x^3}$.',
      HIN: 'यदि $x + \\frac{1}{x} = 5$ है, तो $x^3 + \\frac{1}{x^3}$ ज्ञात करें।',
      HING: 'Agar $x + \\frac{1}{x} = 5$ hai, toh $x^3 + \\frac{1}{x^3}$ batao.',
    },
    options: ['110', '115', '125', '140'],
    correctIndex: 0,
    trick: 'k^3 - 3k = 5^3 - 3(5) = 110',
    solutionSteps: [
      {
        title: 'Recall cubic reciprocal identity',
        math: 'x + \\frac{1}{x} = k \\rightarrow x^3 + \\frac{1}{x^3} = k^3 - 3k',
        note: 'Cubing both sides cancels $x \\cdot \\frac{1}{x}$ cleanly.',
      },
      {
        title: 'Substitute k = 5',
        math: '5^3 - 3 \\times 5 = 125 - 15',
        note: 'Evaluate powers first, then subtract.',
      },
      {
        title: 'Final result',
        math: 'x^3 + \\frac{1}{x^3} = 110',
        note: 'Option A is exact.',
      },
    ],
  },
  {
    id: 'pyq-trig-1',
    chapterId: 'ch-trig',
    topic: 'TRIGONOMETRY',
    pyqTag: 'SSC CGL 2023 · Tier-II',
    avgSeconds: 42,
    topperSeconds: 16,
    crowdAccuracy: 49,
    difficulty: 'Tricky',
    optionShare: [26, 49, 15, 10],
    trapNote: 'Sign flip between √2 + 1 (tan θ) and √2 − 1 (cot θ) is the top trap.',
    prompt: {
      ENG: 'If $sin \\theta + cos \\theta = \\sqrt{2} cos(90° - \\theta)$, find $cot \\theta$.',
      HIN: 'यदि $sin \\theta + cos \\theta = \\sqrt{2} cos(90° - \\theta)$, तो $cot \\theta$ क्या है?',
      HING: 'Agar $sin \\theta + cos \\theta = \\sqrt{2} cos(90° - \\theta)$ hai, toh $cot \\theta$ nikalo.',
    },
    options: ['\\sqrt{2} + 1', '\\sqrt{2} - 1', '\\sqrt{2}', '\\frac{1}{\\sqrt{2}}'],
    correctIndex: 1,
    trick: 'cos(90° - \\theta) = sin \\theta \\rightarrow cot \\theta = \\sqrt{2} - 1',
    solutionSteps: [
      {
        title: 'Convert complementary angle',
        math: 'cos(90° - \\theta) = sin \\theta',
        note: 'Replace the right-hand side term directly.',
      },
      {
        title: 'Group sine terms together',
        math: 'cos \\theta = (\\sqrt{2} - 1) sin \\theta',
        note: 'Subtract $sin \\theta$ from both sides.',
      },
      {
        title: 'Divide both sides by sin θ',
        math: '\\frac{cos \\theta}{sin \\theta} = cot \\theta = \\sqrt{2} - 1',
        note: 'Matches Option B directly.',
      },
    ],
  },
  {
    id: 'pyq-pl-1',
    chapterId: 'ch-pl',
    topic: 'PROFIT & LOSS',
    pyqTag: 'SSC CGL 2024 · Shift 2',
    avgSeconds: 46,
    topperSeconds: 18,
    crowdAccuracy: 52,
    difficulty: 'Moderate',
    optionShare: [19, 52, 18, 11],
    trapNote: 'Many take 25% of 100u instead of the discounted 90u base.',
    prompt: {
      ENG: 'Sold at $20\\%$ profit. Bought $10\\%$ cheaper & sold ₹18 less gives $25\\%$ gain. Find CP.',
      HIN: '$20\\%$ लाभ पर बेचा गया। $10\\%$ कम में खरीदकर ₹18 कम में बेचने पर $25\\%$ लाभ होता है। क्रय मूल्य?',
      HING: '$20\\%$ profit par becha. $10\\%$ kam me kharid ke ₹18 kam beche toh $25\\%$ gain. CP kya hai?',
    },
    options: ['₹200', '₹240', '₹250', '₹300'],
    correctIndex: 1,
    trick: '120% - 112.5% = 7.5% = ₹18 \\rightarrow CP = ₹240',
    solutionSteps: [
      {
        title: 'Assume original Cost Price = 100u',
        math: 'CP_1 = 100u \\rightarrow SP_1 = 120u',
        note: '20% initial profit gives $SP_1 = 120u$.',
      },
      {
        title: 'Apply 10% cheaper CP & 25% new gain',
        math: 'CP_2 = 90u \\rightarrow SP_2 = 90u \\times \\frac{5}{4} = 112.5u',
        note: '25% equals fraction $\\frac{1}{4}$.',
      },
      {
        title: 'Equate SP difference to ₹18',
        math: '7.5u = ₹18 \\rightarrow 100u = \\frac{18}{7.5} \\times 100 = ₹240',
        note: 'Original Cost Price = ₹240.',
      },
    ],
  },
  {
    id: 'pyq-geo-1',
    chapterId: 'ch-geo',
    topic: 'GEOMETRY',
    pyqTag: 'SSC CGL 2023 · Tier-I',
    avgSeconds: 26,
    topperSeconds: 7,
    crowdAccuracy: 74,
    difficulty: 'Easy',
    optionShare: [10, 74, 12, 4],
    trapNote: 'Confusing incentre (90° + A/2) with circumcentre (2A = 136°).',
    prompt: {
      ENG: 'In $\\Delta ABC$, $O$ is the incentre and $\\angle A = 68°$. What is $\\angle BOC$?',
      HIN: '$\\Delta ABC$ में $O$ अंतःकेंद्र है और $\\angle A = 68°$ है। $\\angle BOC$ ज्ञात करें।',
      HING: '$\\Delta ABC$ me $O$ incentre hai aur $\\angle A = 68°$ hai. $\\angle BOC$ kitna hoga?',
    },
    options: ['112°', '124°', '136°', '142°'],
    correctIndex: 1,
    trick: '\\angle BOC = 90° + \\frac{\\angle A}{2} = 124°',
    solutionSteps: [
      {
        title: 'Use triangle incentre theorem',
        math: '\\angle BOC = 90° + \\frac{\\angle A}{2}',
        note: 'Angle at incentre formed by bisectors of $B$ & $C$.',
      },
      {
        title: 'Substitute ∠A = 68°',
        math: '\\angle BOC = 90° + \\frac{68°}{2} = 90° + 34° = 124°',
        note: 'Mental half-angle addition takes 3 seconds.',
      },
    ],
  },
  {
    id: 'pyq-num-1',
    chapterId: 'ch-num',
    topic: 'NUMBER SYSTEM',
    pyqTag: 'SSC CGL 2022 · Tier-II',
    avgSeconds: 24,
    topperSeconds: 8,
    crowdAccuracy: 71,
    difficulty: 'Easy',
    optionShare: [71, 16, 7, 6],
    trapNote: 'Stopping after computing 7^103 ≡ 1 and forgetting the + 5 term.',
    prompt: {
      ENG: 'Find the remainder when $7^{103} + 5$ is divided by $6$.',
      HIN: '$7^{103} + 5$ को $6$ से विभाजित करने पर शेषफल क्या होगा?',
      HING: '$7^{103} + 5$ ko $6$ se divide karne par remainder kya hoga?',
    },
    options: ['0', '1', '2', '4'],
    correctIndex: 0,
    trick: '7 \\equiv 1 (mod 6) \\rightarrow 1^{103} + 5 = 6 \\equiv 0',
    solutionSteps: [
      {
        title: 'Reduce base modulo 6',
        math: '7 \\equiv 1 (mod 6) \\rightarrow 7^{103} \\equiv 1^{103} = 1',
        note: '7 leaves remainder 1 when divided by 6.',
      },
      {
        title: 'Add constant term 5',
        math: '1 + 5 = 6 \\rightarrow Remainder = 0',
        note: '6 is completely divisible by 6.',
      },
    ],
  },
  {
    id: 'pyq-pct-1',
    chapterId: 'ch-pct',
    topic: 'PERCENTAGE',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 34,
    topperSeconds: 10,
    crowdAccuracy: 66,
    difficulty: 'Easy',
    optionShare: [11, 66, 5, 18],
    trapNote: 'Assuming +25% price means −25% consumption instead of −20%.',
    prompt: {
      ENG: 'Sugar price rises by $25\\%$. By what $\\%$ must consumption drop so spend stays same?',
      HIN: 'चीनी की कीमत $25\\%$ बढ़ जाती है। खर्च समान रखने के लिए खपत में कितने $\\%$ की कमी करें?',
      HING: 'Sugar price $25\\%$ badh gayi. Spend same rakhne ke liye consumption kitna $\\%$ kam kare?',
    },
    options: ['16\\frac{2}{3}%', '20%', '22.5%', '25%'],
    correctIndex: 1,
    trick: '\\frac{1}{4} increase \\rightarrow \\frac{1}{5} decrease = 20%',
    solutionSteps: [
      {
        title: 'Convert +25% into fraction',
        math: '+25% = +\\frac{1}{4} \\rightarrow Price = 4 : 5',
        note: 'Spend = Price × Consumption.',
      },
      {
        title: 'Invert ratio for consumption',
        math: 'Consumption = 5 : 4 \\rightarrow Drop = \\frac{1}{5} = 20%',
        note: 'AB rule: $+\\frac{1}{x}$ becomes $-\\frac{1}{x+1}$.',
      },
    ],
  },
  {
    id: 'pyq-si-1',
    chapterId: 'ch-si',
    topic: 'SI & CI',
    pyqTag: 'SSC CGL 2023 · Shift 3',
    avgSeconds: 38,
    topperSeconds: 13,
    crowdAccuracy: 61,
    difficulty: 'Moderate',
    optionShare: [18, 12, 61, 9],
    trapNote: 'Arithmetic slip when multiplying 125 × 0.64 under time pressure.',
    prompt: {
      ENG: 'Difference between CI and SI on ₹12,500 at $8\\%$ p.a. for $2$ years is?',
      HIN: '₹12,500 पर $8\\%$ वार्षिक दर से $2$ वर्ष का CI और SI का अंतर ज्ञात करें।',
      HING: '₹12,500 par $8\\%$ rate se $2$ saal ka CI - SI difference kitna hoga?',
    },
    options: ['₹64', '₹75', '₹80', '₹96'],
    correctIndex: 2,
    trick: 'CI - SI = P(\\frac{r}{100})^2 = ₹80',
    solutionSteps: [
      {
        title: 'Apply 2-year CI–SI difference formula',
        math: 'D = P \\times (\\frac{r}{100})^2',
        note: 'Works cleanly for any 2-year compounding.',
      },
      {
        title: 'Plug in P = 12500 and r = 8',
        math: 'D = 12500 \\times \\frac{8}{100} \\times \\frac{8}{100} = ₹80',
        note: '$125 \\times \\frac{64}{100} = 80$.',
      },
    ],
  },
  {
    id: 'pyq-tw-1',
    chapterId: 'ch-tw',
    topic: 'TIME & WORK',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 31,
    topperSeconds: 11,
    crowdAccuracy: 69,
    difficulty: 'Easy',
    optionShare: [12, 69, 11, 8],
    trapNote: 'Adding efficiencies accurately skips slow fraction LCM mistakes.',
    prompt: {
      ENG: '$A$ takes $12$ days, $B$ takes $15$ days. Together with $C$ they finish in $5$ days. $C$ alone?',
      HIN: '$A$ $12$ दिन और $B$ $15$ दिन में काम करता है। $C$ के साथ $5$ दिन में पूरा करते हैं। $C$ अकेले?',
      HING: '$A$ $12$ din, $B$ $15$ din me karta hai. $C$ ke saath $5$ din me finish. $C$ akela kitne din?',
    },
    options: ['18 days', '20 days', '24 days', '30 days'],
    correctIndex: 1,
    trick: 'LCM = 60 \\rightarrow E_C = 12 - (5+4) = 3 \\rightarrow 20 days',
    solutionSteps: [
      {
        title: 'Take LCM(12, 15, 5) as Total Work',
        math: 'Total Work = 60 units',
        note: 'Avoids messy fractions.',
      },
      {
        title: 'Compute daily efficiencies',
        math: 'E_A = 5, \\quad E_B = 4, \\quad E_{A+B+C} = 12',
        note: 'Divide 60 by each time.',
      },
      {
        title: 'Find C efficiency and solo time',
        math: 'E_C = 12 - 9 = 3 \\rightarrow Time = \\frac{60}{3} = 20 days',
        note: '$C$ finishes alone in 20 days.',
      },
    ],
  },
  {
    id: 'pyq-tsd-1',
    chapterId: 'ch-tsd',
    topic: 'TIME, SPEED & DISTANCE',
    pyqTag: 'SSC CGL 2023 · Tier-II',
    avgSeconds: 35,
    topperSeconds: 12,
    crowdAccuracy: 63,
    difficulty: 'Moderate',
    optionShare: [14, 63, 8, 15],
    trapNote: 'Multiplying 20 × 4 gives new delayed time (80 min) instead of usual 60 min.',
    prompt: {
      ENG: 'Walking at $\\frac{3}{4}$ of usual speed, Ravi is $20$ min late. Usual time?',
      HIN: 'सामान्य गति के $\\frac{3}{4}$ से चलने पर रवि $20$ मिनट देरी से पहुँचता है। सामान्य समय?',
      HING: 'Usual speed ke $\\frac{3}{4}$ se chalne par Ravi $20$ min late hua. Usual time batao?',
    },
    options: ['45 min', '60 min', '75 min', '80 min'],
    correctIndex: 1,
    trick: 'Speed 4:3 \\rightarrow Time 3:4 \\rightarrow 1u = 20 \\rightarrow 60 min',
    solutionSteps: [
      {
        title: 'Distance constant → Speed ∝ 1/Time',
        math: 'Speed = 4 : 3 \\rightarrow Time = 3 : 4',
        note: 'Slower speed increases time proportionally.',
      },
      {
        title: 'Equate time difference to 20 min',
        math: '4u - 3u = 1u = 20 min \\rightarrow 3u = 60 min',
        note: 'Usual travel time is 60 minutes.',
      },
    ],
  },
  {
    id: 'pyq-mens-1',
    chapterId: 'ch-mens',
    topic: 'MENSURATION',
    pyqTag: 'SSC CGL 2024 · Shift 1',
    avgSeconds: 36,
    topperSeconds: 13,
    crowdAccuracy: 55,
    difficulty: 'Moderate',
    optionShare: [14, 55, 19, 12],
    trapNote: 'Squaring the radius (+20% applied twice) is missed by ~30% of test takers.',
    prompt: {
      ENG: 'Radius of a cylinder rises $20\\%$ and height drops $25\\%$. Change in volume?',
      HIN: 'बेलन की त्रिज्या $20\\%$ बढ़े और ऊँचाई $25\\%$ घटे, तो आयतन में $\\%$ परिवर्तन?',
      HING: 'Cylinder ka radius $20\\%$ badhe aur height $25\\%$ ghate. Volume me $\\%$ change?',
    },
    options: ['+5%', '+8%', '+10%', '-4%'],
    correctIndex: 1,
    trick: '1.2 \\times 1.2 \\times 0.75 = 1.08 \\rightarrow +8%',
    solutionSteps: [
      {
        title: 'Volume depends on r² · h',
        math: 'V = \\pi r^2 h \\rightarrow Factor = (\\frac{6}{5})^2 \\times \\frac{3}{4}',
        note: 'Apply +20% twice for radius and −25% once for height.',
      },
      {
        title: 'Compute net multiplier',
        math: '\\frac{36}{25} \\times \\frac{3}{4} = \\frac{27}{25} = 1.08 \\rightarrow +8%',
        note: 'Volume increases by 8%.',
      },
    ],
  },
  {
    id: 'pyq-misc-1',
    chapterId: 'ch-misc',
    topic: 'STATISTICS & DI',
    pyqTag: 'SSC CGL 2023 · Tier-II',
    avgSeconds: 25,
    topperSeconds: 8,
    crowdAccuracy: 73,
    difficulty: 'Easy',
    optionShare: [13, 73, 9, 5],
    trapNote: 'Swapping coefficients (3×Mean − 2×Median) gives 24 instead of 34.',
    prompt: {
      ENG: 'If $Mean = 28$ and $Median = 30$ of a distribution, find its $Mode$.',
      HIN: 'यदि किसी बंटन का $Mean = 28$ और $Median = 30$ है, तो $Mode$ ज्ञात करें।',
      HING: 'Agar $Mean = 28$ aur $Median = 30$ hai, toh $Mode$ kitna hoga?',
    },
    options: ['32', '34', '36', '38'],
    correctIndex: 1,
    trick: 'Mode = 3(Median) - 2(Mean) = 90 - 56 = 34',
    solutionSteps: [
      {
        title: 'Use Pearson empirical relation',
        math: 'Mode = 3 \\times Median - 2 \\times Mean',
        note: 'Guaranteed Tier-II favourite formula.',
      },
      {
        title: 'Substitute given values',
        math: 'Mode = 3(30) - 2(28) = 90 - 56 = 34',
        note: 'Mode is 34.',
      },
    ],
  },
  {
    id: 'pyq-alg-2',
    chapterId: 'ch-alg',
    topic: 'ALGEBRA',
    pyqTag: 'SSC CGL 2023 · Shift 1',
    avgSeconds: 28,
    topperSeconds: 9,
    crowdAccuracy: 70,
    difficulty: 'Easy',
    optionShare: [16, 70, 9, 5],
    trapNote: 'Subtracting 2 gives √5 (which is x − 1/x) instead of adding 2 for x + 1/x.',
    prompt: {
      ENG: 'If $x^2 + \\frac{1}{x^2} = 7$ and $x > 0$, find $x + \\frac{1}{x}$.',
      HIN: 'यदि $x^2 + \\frac{1}{x^2} = 7$ और $x > 0$, तो $x + \\frac{1}{x}$ ज्ञात करें।',
      HING: 'Agar $x^2 + \\frac{1}{x^2} = 7$ aur $x > 0$ hai, toh $x + \\frac{1}{x}$ batao.',
    },
    options: ['\\sqrt{5}', '3', '\\sqrt{11}', '5'],
    correctIndex: 1,
    trick: '\\sqrt{k + 2} = \\sqrt{7 + 2} = 3',
    solutionSteps: [
      {
        title: 'Add 2 to complete the square',
        math: '(x + \\frac{1}{x})^2 = x^2 + \\frac{1}{x^2} + 2 = 7 + 2 = 9',
        note: 'Cross term $2 \\cdot x \\cdot \\frac{1}{x}$ equals 2.',
      },
      {
        title: 'Take positive root since x > 0',
        math: 'x + \\frac{1}{x} = \\sqrt{9} = 3',
        note: 'Exact value is 3.',
      },
    ],
  },
  {
    id: 'pyq-geo-2',
    chapterId: 'ch-geo',
    topic: 'GEOMETRY',
    pyqTag: 'SSC CGL 2024 · Tier-I',
    avgSeconds: 33,
    topperSeconds: 10,
    crowdAccuracy: 58,
    difficulty: 'Moderate',
    optionShare: [12, 58, 21, 9],
    trapNote: 'Confusing ∠OAB (25°) with 180° − 130° (50°).',
    prompt: {
      ENG: 'Tangents $PA$ and $PB$ to circle with centre $O$ make $\\angle APB = 50°$. Find $\\angle OAB$.',
      HIN: 'केंद्र $O$ वाले वृत्त पर स्पर्श रेखाएँ $PA$ और $PB$, $\\angle APB = 50°$ बनाती हैं। $\\angle OAB$?',
      HING: 'Circle centre $O$ par tangents $PA$ aur $PB$ $\\angle APB = 50°$ banati hain. $\\angle OAB$?',
    },
    options: ['20°', '25°', '40°', '50°'],
    correctIndex: 1,
    trick: '\\angle OAB = \\frac{\\angle APB}{2} = 25°',
    solutionSteps: [
      {
        title: 'Find central angle ∠AOB',
        math: '\\angle AOB = 180° - 50° = 130°',
        note: 'Radius is perpendicular to tangent.',
      },
      {
        title: 'Isosceles ΔOAB (OA = OB = r)',
        math: '\\angle OAB = \\frac{180° - 130°}{2} = 25°',
        note: 'Shortcut: $\\angle OAB = \\frac{1}{2}\\angle APB$.',
      },
    ],
  },
  {
    id: 'pyq-trig-2',
    chapterId: 'ch-trig',
    topic: 'TRIGONOMETRY',
    pyqTag: 'SSC CGL 2024 · Shift 3',
    avgSeconds: 29,
    topperSeconds: 7,
    crowdAccuracy: 77,
    difficulty: 'Easy',
    optionShare: [11, 77, 8, 4],
    trapNote: 'Instant 1/k identity; avoid solving quadratic for sec θ.',
    prompt: {
      ENG: 'If $sec \\theta + tan \\theta = 4$, find the value of $sec \\theta - tan \\theta$.',
      HIN: 'यदि $sec \\theta + tan \\theta = 4$ है, तो $sec \\theta - tan \\theta$ का मान क्या है?',
      HING: 'Agar $sec \\theta + tan \\theta = 4$ hai, toh $sec \\theta - tan \\theta$ kya hoga?',
    },
    options: ['\\frac{1}{2}', '\\frac{1}{4}', '\\frac{3}{4}', '4'],
    correctIndex: 1,
    trick: 'sec \\theta - tan \\theta = \\frac{1}{sec \\theta + tan \\theta} = \\frac{1}{4}',
    solutionSteps: [
      {
        title: 'Use Pythagorean identity',
        math: 'sec^2 \\theta - tan^2 \\theta = 1',
        note: 'Factor as $(sec \\theta + tan \\theta)(sec \\theta - tan \\theta)$.',
      },
      {
        title: 'Take reciprocal of 4',
        math: 'sec \\theta - tan \\theta = \\frac{1}{4}',
        note: 'Takes 2 seconds in the exam.',
      },
    ],
  },
];
