import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  BackHandler,
  Easing,
  Image,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CharacterMascot } from './CharacterMascot';
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
} from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

export type MathsCategory = 'ARITHMETIC' | 'ADVANCE' | 'MISC';

export interface MathsSubTopic {
  id: string;
  name: string;
  selected: boolean;
}

export interface MathsChapter {
  id: string;
  name: string;
  category: MathsCategory;
  subTopics: MathsSubTopic[];
}

export const INITIAL_MATHS_CHAPTERS: MathsChapter[] = [
  {
    id: 'ch-num',
    name: 'Number System & Simplification',
    category: 'ARITHMETIC',
    subTopics: [
      { id: '1-1', name: 'Divisibility Rules & Remainder Theorem', selected: true },
      { id: '1-2', name: 'HCF & LCM Applications', selected: true },
      { id: '1-3', name: 'Unit Digit, Factors & Trailing Zeros', selected: true },
      { id: '1-4', name: 'Surds, Indices & Simplification', selected: true },
      { id: '1-5', name: 'AP & GP Progressions', selected: true },
    ],
  },
  {
    id: 'ch-pct',
    name: 'Percentage, Ratio & Averages',
    category: 'ARITHMETIC',
    subTopics: [
      { id: '2-1', name: 'Percentage Change & Successive %', selected: true },
      { id: '2-2', name: 'Ratio, Proportion & Variation', selected: true },
      { id: '2-3', name: 'Mixture & Alligation', selected: true },
      { id: '2-4', name: 'Partnership & Ages', selected: true },
      { id: '2-5', name: 'Averages & Weighted Mean', selected: true },
    ],
  },
  {
    id: 'ch-pl',
    name: 'Profit, Loss & Discount',
    category: 'ARITHMETIC',
    subTopics: [
      { id: '3-1', name: 'Cost Price, SP & Markup %', selected: true },
      { id: '3-2', name: 'Successive Discounts & Free Articles', selected: true },
      { id: '3-3', name: 'Dishonest Shopkeeper', selected: true },
    ],
  },
  {
    id: 'ch-si',
    name: 'Simple & Compound Interest',
    category: 'ARITHMETIC',
    subTopics: [
      { id: '4-1', name: 'Simple Interest & Installments', selected: true },
      { id: '4-2', name: 'Compound Interest', selected: true },
      { id: '4-3', name: 'CI – SI Difference (2 & 3 Years)', selected: true },
    ],
  },
  {
    id: 'ch-tw',
    name: 'Time, Work & Cisterns',
    category: 'ARITHMETIC',
    subTopics: [
      { id: '5-1', name: 'Efficiency, Man-Days & Chain Rule', selected: true },
      { id: '5-2', name: 'Alternate Days & Wages', selected: true },
      { id: '5-3', name: 'Pipes, Cisterns & Leaks', selected: true },
    ],
  },
  {
    id: 'ch-tsd',
    name: 'Time, Speed & Distance',
    category: 'ARITHMETIC',
    subTopics: [
      { id: '6-1', name: 'Average Speed & Arrival Time', selected: true },
      { id: '6-2', name: 'Relative Speed & Trains', selected: true },
      { id: '6-3', name: 'Boats, Streams & Circular Tracks', selected: true },
    ],
  },
  {
    id: 'ch-alg',
    name: 'Algebra',
    category: 'ADVANCE',
    subTopics: [
      { id: '7-1', name: 'Algebraic & Cubic Identities', selected: true },
      { id: '7-2', name: 'Reciprocal Forms (x + 1/x)', selected: true },
      { id: '7-3', name: 'Linear & Quadratic Equations', selected: true },
      { id: '7-4', name: 'Symmetric Expressions', selected: true },
    ],
  },
  {
    id: 'ch-geo',
    name: 'Geometry',
    category: 'ADVANCE',
    subTopics: [
      { id: '8-1', name: 'Lines, Angles & Polygons', selected: true },
      { id: '8-2', name: 'Congruence & Similarity', selected: true },
      { id: '8-3', name: 'Triangle Centres', selected: true },
      { id: '8-4', name: 'Circles, Chords & Tangents', selected: true },
      { id: '8-5', name: 'Cyclic Quadrilaterals', selected: true },
    ],
  },
  {
    id: 'ch-mens',
    name: 'Mensuration (2D & 3D)',
    category: 'ADVANCE',
    subTopics: [
      { id: '9-1', name: '2D Areas & Sectors', selected: true },
      { id: '9-2', name: 'Cube, Cuboid & Cylinder', selected: true },
      { id: '9-3', name: 'Cone, Frustum & Sphere', selected: true },
      { id: '9-4', name: 'Prism, Pyramid & Melting Solids', selected: true },
    ],
  },
  {
    id: 'ch-trig',
    name: 'Trigonometry & Heights',
    category: 'ADVANCE',
    subTopics: [
      { id: '10-1', name: 'Standard Ratios & Values', selected: true },
      { id: '10-2', name: 'Pythagorean Identities', selected: true },
      { id: '10-3', name: 'Maxima & Minima', selected: true },
      { id: '10-4', name: 'Heights & Distances', selected: true },
    ],
  },
  {
    id: 'ch-misc',
    name: 'DI, Coordinate & Statistics',
    category: 'MISC',
    subTopics: [
      { id: '11-1', name: 'Pie Chart, Bar & Table DI', selected: true },
      { id: '11-2', name: 'Coordinate Geometry', selected: true },
      { id: '11-3', name: 'Mean, Median, Mode & Variance', selected: true },
      { id: '11-4', name: 'Probability & Permutations', selected: true },
    ],
  },
];

interface ChapterMastery {
  accuracy: number;
  elo: number;
  highYield: boolean;
  glyph: string;
}

interface SubTopicMeta {
  questions: number;
  elo: number;
  accuracy: number;
}

const CHAPTER_MASTERY: Record<string, ChapterMastery> = {
  'ch-num': { accuracy: 74, elo: 1490, highYield: false, glyph: '÷' },
  'ch-pct': { accuracy: 81, elo: 1560, highYield: true, glyph: '%' },
  'ch-pl': { accuracy: 69, elo: 1440, highYield: true, glyph: '₹' },
  'ch-si': { accuracy: 51, elo: 1320, highYield: false, glyph: 'Σ' },
  'ch-tw': { accuracy: 77, elo: 1515, highYield: false, glyph: 't' },
  'ch-tsd': { accuracy: 48, elo: 1295, highYield: false, glyph: 'v' },
  'ch-alg': { accuracy: 72, elo: 1475, highYield: true, glyph: 'x' },
  'ch-geo': { accuracy: 41, elo: 1240, highYield: true, glyph: '∠' },
  'ch-mens': { accuracy: 54, elo: 1345, highYield: true, glyph: 'π' },
  'ch-trig': { accuracy: 66, elo: 1425, highYield: true, glyph: 'θ' },
  'ch-misc': { accuracy: 79, elo: 1530, highYield: false, glyph: 'μ' },
};

const SUB_TOPIC_META: Record<string, SubTopicMeta> = {
  '1-1': { questions: 24, elo: 1510, accuracy: 78 },
  '1-2': { questions: 18, elo: 1455, accuracy: 69 },
  '1-3': { questions: 16, elo: 1500, accuracy: 76 },
  '1-4': { questions: 21, elo: 1485, accuracy: 72 },
  '1-5': { questions: 12, elo: 1495, accuracy: 74 },
  '2-1': { questions: 28, elo: 1580, accuracy: 84 },
  '2-2': { questions: 26, elo: 1565, accuracy: 81 },
  '2-3': { questions: 17, elo: 1525, accuracy: 76 },
  '2-4': { questions: 15, elo: 1550, accuracy: 80 },
  '2-5': { questions: 22, elo: 1575, accuracy: 83 },
  '3-1': { questions: 25, elo: 1465, accuracy: 73 },
  '3-2': { questions: 20, elo: 1435, accuracy: 67 },
  '3-3': { questions: 14, elo: 1410, accuracy: 64 },
  '4-1': { questions: 16, elo: 1360, accuracy: 57 },
  '4-2': { questions: 23, elo: 1315, accuracy: 49 },
  '4-3': { questions: 15, elo: 1280, accuracy: 46 },
  '5-1': { questions: 22, elo: 1530, accuracy: 79 },
  '5-2': { questions: 14, elo: 1500, accuracy: 75 },
  '5-3': { questions: 16, elo: 1510, accuracy: 76 },
  '6-1': { questions: 19, elo: 1320, accuracy: 51 },
  '6-2': { questions: 21, elo: 1300, accuracy: 49 },
  '6-3': { questions: 17, elo: 1265, accuracy: 44 },
  '7-1': { questions: 30, elo: 1495, accuracy: 75 },
  '7-2': { questions: 24, elo: 1510, accuracy: 77 },
  '7-3': { questions: 19, elo: 1460, accuracy: 70 },
  '7-4': { questions: 14, elo: 1430, accuracy: 65 },
  '8-1': { questions: 20, elo: 1295, accuracy: 48 },
  '8-2': { questions: 24, elo: 1225, accuracy: 39 },
  '8-3': { questions: 18, elo: 1205, accuracy: 37 },
  '8-4': { questions: 29, elo: 1245, accuracy: 42 },
  '8-5': { questions: 15, elo: 1230, accuracy: 40 },
  '9-1': { questions: 22, elo: 1380, accuracy: 59 },
  '9-2': { questions: 21, elo: 1355, accuracy: 55 },
  '9-3': { questions: 19, elo: 1325, accuracy: 51 },
  '9-4': { questions: 13, elo: 1310, accuracy: 49 },
  '10-1': { questions: 23, elo: 1460, accuracy: 71 },
  '10-2': { questions: 27, elo: 1435, accuracy: 67 },
  '10-3': { questions: 15, elo: 1390, accuracy: 61 },
  '10-4': { questions: 16, elo: 1415, accuracy: 64 },
  '11-1': { questions: 26, elo: 1555, accuracy: 82 },
  '11-2': { questions: 14, elo: 1520, accuracy: 78 },
  '11-3': { questions: 18, elo: 1535, accuracy: 80 },
  '11-4': { questions: 11, elo: 1495, accuracy: 74 },
};

const FOCUS_THRESHOLD = 58;
const RUG_TEXTURE = require('../../assets/rug-texture.png');
const PRO_EASE = Easing.bezier(0.22, 1, 0.36, 1);
const SUBTLE_EASE = Easing.out(Easing.cubic);

const CATEGORY_SECTIONS: { key: MathsCategory; title: string }[] = [
  { key: 'ARITHMETIC', title: 'ARITHMETIC' },
  { key: 'ADVANCE', title: 'ADVANCE' },
  { key: 'MISC', title: 'DI & STATS' },
];

type PresetKey = 'ALL' | 'ARITHMETIC' | 'ADVANCE' | 'FOCUS' | 'HIGH_YIELD';

const PRESETS: { key: PresetKey; label: string; tagline: string }[] = [
  { key: 'ALL', label: 'All', tagline: 'Full Maths arena unlocked' },
  { key: 'ARITHMETIC', label: 'Arithmetic', tagline: 'Speed & numbers run' },
  { key: 'ADVANCE', label: 'Advance', tagline: 'Heavy hitters ready' },
  { key: 'FOCUS', label: 'Focus', tagline: 'Easy wins to level up' },
  { key: 'HIGH_YIELD', label: 'High-Yield', tagline: 'Most asked in SSC CGL' },
];

function getLevelInfo(accuracy: number) {
  if (accuracy >= 78) return { level: 4, pips: 5, label: 'Mastered' };
  if (accuracy >= 68) return { level: 3, pips: 4, label: 'Sharp' };
  if (accuracy >= FOCUS_THRESHOLD) return { level: 2, pips: 3, label: 'Rising' };
  return { level: 1, pips: 2, label: 'Level up' };
}

function getLevelAccent(level: number, theme: ThemePalette): string {
  if (level === 1) return theme.isDark ? '#EA8074' : '#A13D32';
  if (level === 2) return theme.accentWarm;
  return theme.isDark ? '#52BE80' : '#1E6E3F';
}

function getPresetSubTopicIds(
  chapters: MathsChapter[],
  preset: PresetKey
): string[] {
  const ids: string[] = [];
  for (const ch of chapters) {
    const mastery = CHAPTER_MASTERY[ch.id];
    const match =
      preset === 'ALL'
        ? true
        : preset === 'ARITHMETIC'
          ? ch.category === 'ARITHMETIC'
          : preset === 'ADVANCE'
            ? ch.category === 'ADVANCE'
            : preset === 'FOCUS'
              ? Boolean(mastery && mastery.accuracy < FOCUS_THRESHOLD)
              : Boolean(mastery?.highYield);

    if (match) {
      for (const s of ch.subTopics) ids.push(s.id);
    }
  }
  return ids;
}

function buildSelectedSet(chapters: MathsChapter[]): Set<string> {
  const set = new Set<string>();
  for (const ch of chapters) {
    for (const s of ch.subTopics) {
      if (s.selected) set.add(s.id);
    }
  }
  return set;
}

const MasteryPips = React.memo(function MasteryPips({
  filledCount,
  color,
  trackColor,
}: {
  filledCount: number;
  color: string;
  trackColor: string;
}) {
  return (
    <View style={styles.pipsRow}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={`pip-${idx}`}
          style={[
            styles.pipDot,
            { backgroundColor: idx < filledCount ? color : trackColor },
          ]}
        />
      ))}
    </View>
  );
});

interface PresetChipProps {
  presetKey: PresetKey;
  label: string;
  dotColor?: string;
  isActive: boolean;
  theme: ThemePalette;
  onPressPreset: (preset: PresetKey) => void;
}

const PresetChip = React.memo(function PresetChip({
  presetKey,
  label,
  dotColor,
  isActive,
  theme,
  onPressPreset,
}: PresetChipProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));

  const ledgeColor = isActive
    ? theme.isDark
      ? '#B7AEA0'
      : '#090807'
    : theme.isDark
      ? '#0A090D'
      : '#CEC5B9';

  const bgColor = isActive
    ? theme.activePillBg
    : theme.isDark
      ? '#1E1D23'
      : '#FAF7F2';

  const borderColor = isActive
    ? theme.activePillBg
    : theme.isDark
      ? '#302D38'
      : '#DCD4C9';

  const bevelColor = isActive
    ? theme.isDark
      ? '#FFFFFF'
      : '#3F3A36'
    : theme.isDark
      ? '#403D4B'
      : '#FFFFFF';

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 2],
  });

  return (
    <View style={[styles.presetWell, { backgroundColor: ledgeColor }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          style={[
            styles.presetChip,
            {
              backgroundColor: bgColor,
              borderColor,
              borderTopColor: bevelColor,
            },
          ]}
          onPressIn={() => {
            Animated.timing(pressAnim, {
              toValue: 1,
              duration: 25,
              easing: SUBTLE_EASE,
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.timing(pressAnim, {
              toValue: 0,
              duration: 75,
              easing: SUBTLE_EASE,
              useNativeDriver: true,
            }).start();
          }}
          onPress={() => onPressPreset(presetKey)}
          accessibilityRole="button"
          accessibilityState={{ selected: isActive }}
        >
          {dotColor ? (
            <View style={[styles.presetDot, { backgroundColor: dotColor }]} />
          ) : null}
          <Text
            style={[
              styles.presetChipText,
              {
                color: isActive ? theme.activePillText : theme.textPrimary,
              },
              isActive && styles.presetChipTextActive,
            ]}
          >
            {label}
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
});

interface CrispCheckProps {
  checked: boolean;
  partial?: boolean;
  size?: number;
  theme: ThemePalette;
}

const CrispCheck = React.memo(function CrispCheck({
  checked,
  partial = false,
  size = 20,
  theme,
}: CrispCheckProps) {
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const prevCheckedRef = useRef(checked);

  useEffect(() => {
    if (prevCheckedRef.current === checked) return;
    prevCheckedRef.current = checked;

    scaleAnim.stopAnimation();
    scaleAnim.setValue(checked ? 0.78 : 0.9);
    Animated.timing(scaleAnim, {
      toValue: 1,
      duration: checked ? 90 : 70,
      easing: SUBTLE_EASE,
      useNativeDriver: true,
    }).start();
  }, [checked, scaleAnim]);

  return (
    <Animated.View
      style={[
        styles.checkCircle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: checked
            ? theme.activePillBg
            : partial
              ? theme.accentWarm
              : theme.border,
          backgroundColor: checked ? theme.activePillBg : 'transparent',
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      {checked ? (
        <CheckIcon
          size={Math.round(size * 0.56)}
          color={theme.activePillText}
          strokeWidth={2.9}
        />
      ) : partial ? (
        <View
          style={[
            styles.partialDash,
            { backgroundColor: theme.accentWarm },
          ]}
        />
      ) : null}
    </Animated.View>
  );
});

interface ChapterRowProps {
  chapterId: string;
  name: string;
  activeCount: number;
  totalCount: number;
  theme: ThemePalette;
  hairlineColor: string;
  inkPrimary: string;
  inkSecondary: string;
  inkSubtle: string;
  inkOff: string;
  onOpenChapter: (chapterId: string) => void;
  onToggleChapter: (chapterId: string) => void;
}

const ChapterRow = React.memo(function ChapterRow({
  chapterId,
  name,
  activeCount,
  totalCount,
  theme,
  hairlineColor,
  inkPrimary,
  inkSecondary,
  inkSubtle,
  inkOff,
  onOpenChapter,
  onToggleChapter,
}: ChapterRowProps) {
  const allOn = activeCount === totalCount;
  const someOn = activeCount > 0 && activeCount < totalCount;
  const mastery = CHAPTER_MASTERY[chapterId] ?? {
    accuracy: 65,
    elo: 1400,
    highYield: false,
    glyph: '•',
  };
  const lvl = getLevelInfo(mastery.accuracy);
  const lvlColor = getLevelAccent(lvl.level, theme);

  const keycapBg =
    activeCount > 0
      ? theme.isDark
        ? '#232129'
        : '#FAF7F2'
      : theme.isDark
        ? '#151419'
        : '#EFECE6';
  const keycapLedge = theme.isDark ? '#0B0A0E' : '#CFC6B9';
  const keycapBorder =
    activeCount > 0
      ? theme.isDark
        ? '#35323E'
        : '#DAD2C6'
      : theme.border;
  const keycapBevel =
    activeCount > 0
      ? theme.isDark
        ? '#454150'
        : '#FFFFFF'
      : theme.border;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.chapterRow,
        { borderBottomColor: hairlineColor },
        pressed && {
          backgroundColor: theme.isDark
            ? 'rgba(255,255,255,0.04)'
            : 'rgba(30,27,24,0.04)',
        },
      ]}
      onPress={() => onOpenChapter(chapterId)}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${activeCount} of ${totalCount} selected`}
    >
      <View style={styles.chapterLeft}>
        <View style={[styles.glyphWell, { backgroundColor: keycapLedge }]}>
          <View
            style={[
              styles.glyphCap,
              {
                backgroundColor: keycapBg,
                borderColor: keycapBorder,
                borderTopColor: keycapBevel,
              },
            ]}
          >
            <Text
              style={[
                styles.glyphText,
                { color: activeCount > 0 ? inkPrimary : inkOff },
              ]}
            >
              {mastery.glyph}
            </Text>
          </View>
        </View>

        <View style={styles.chapterTextStack}>
          <View style={styles.chapterTitleRow}>
            <Text
              style={[
                styles.chapterName,
                { color: activeCount > 0 ? inkPrimary : inkOff },
              ]}
              numberOfLines={1}
            >
              {name}
            </Text>
            {mastery.highYield ? (
              <View
                style={[
                  styles.highYieldDot,
                  { backgroundColor: theme.accentWarm },
                ]}
              />
            ) : null}
          </View>

          <View style={styles.levelMetaRow}>
            <MasteryPips
              filledCount={lvl.pips}
              color={lvlColor}
              trackColor={theme.track}
            />
            <Text
              style={[
                styles.levelTagText,
                { color: lvl.level === 1 ? lvlColor : inkSubtle },
              ]}
            >
              LVL {lvl.level} · {lvl.label}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.chapterRightGroup}>
        <View style={styles.drillBtn}>
          <Text style={[styles.fractionText, { color: inkSecondary }]}>
            {activeCount}/{totalCount}
          </Text>
          <View style={styles.chevronSide}>
            <ChevronDownIcon size={12} color={inkSubtle} strokeWidth={2.4} />
          </View>
        </View>

        <Pressable
          onPress={() => onToggleChapter(chapterId)}
          hitSlop={12}
          accessibilityRole="checkbox"
          accessibilityState={{
            checked: allOn ? true : someOn ? 'mixed' : false,
          }}
        >
          <CrispCheck checked={allOn} partial={someOn} size={20} theme={theme} />
        </Pressable>
      </View>
    </Pressable>
  );
});

interface SubTopicRowProps {
  subId: string;
  name: string;
  selected: boolean;
  theme: ThemePalette;
  hairlineColor: string;
  inkPrimary: string;
  inkSubtle: string;
  inkOff: string;
  onToggleSubTopic: (subId: string) => void;
}

const SubTopicRow = React.memo(function SubTopicRow({
  subId,
  name,
  selected,
  theme,
  hairlineColor,
  inkPrimary,
  inkSubtle,
  inkOff,
  onToggleSubTopic,
}: SubTopicRowProps) {
  const meta = SUB_TOPIC_META[subId];
  const subLvl = meta ? getLevelInfo(meta.accuracy) : null;
  const subColor = subLvl ? getLevelAccent(subLvl.level, theme) : inkSubtle;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.subRow,
        { borderBottomColor: hairlineColor },
        pressed && {
          backgroundColor: theme.isDark
            ? 'rgba(255,255,255,0.035)'
            : 'rgba(30,27,24,0.035)',
        },
      ]}
      onPress={() => onToggleSubTopic(subId)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
    >
      <View style={styles.subRowLeft}>
        <Text
          style={[
            styles.subRowTitle,
            { color: selected ? inkPrimary : inkOff },
          ]}
        >
          {name}
        </Text>

        {meta && subLvl ? (
          <View style={styles.subRowMeta}>
            <MasteryPips
              filledCount={subLvl.pips}
              color={selected ? subColor : inkOff}
              trackColor={theme.track}
            />
            <Text
              style={[
                styles.subRowMetaText,
                { color: selected ? inkSubtle : inkOff },
              ]}
            >
              {meta.questions} Qs · {meta.elo} Elo
            </Text>
          </View>
        ) : null}
      </View>

      <CrispCheck checked={selected} size={20} theme={theme} />
    </Pressable>
  );
});

interface TopicsBottomSheetProps {
  visible: boolean;
  chapters: MathsChapter[];
  onToggleChapter: (chapterId: string) => void;
  onToggleSubTopic: (chapterId: string, subTopicId: string) => void;
  onSetAllTopics: (enabled: boolean) => void;
  onSetSelectedSubTopics?: (selectedIds: string[]) => void;
  onClose: () => void;
  theme: ThemePalette;
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const id of a) {
    if (!b.has(id)) return false;
  }
  return true;
}

/**
 * Playful, minimal Topics Deck (80% height) pre-warmed as an in-tree overlay
 * (no native Modal stall), with subtle <150ms transitions, full-sheet pull-down
 * to dismiss when scrolled to top, encouraging LVL pips, and crisp typography.
 */
export const TopicsBottomSheet = React.memo(function TopicsBottomSheet({
  visible,
  chapters,
  onToggleChapter,
  onToggleSubTopic,
  onSetAllTopics,
  onSetSelectedSubTopics,
  onClose,
  theme,
}: TopicsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const sheetHeight = Math.round(screenHeight * 0.8);
  const closedY = sheetHeight + 12;

  const [warmed, setWarmed] = useState(visible);
  const [prevVisible, setPrevVisible] = useState(visible);
  const [selectedIdSet, setSelectedIdSet] = useState<Set<string>>(() =>
    buildSelectedSet(chapters)
  );
  const [drillChapterId, setDrillChapterId] = useState<string | null>(null);
  const [isDrilling, setIsDrilling] = useState(false);

  const [translateY] = useState(() =>
    new Animated.Value(visible ? 0 : closedY)
  );
  const [drillAnim] = useState(() => new Animated.Value(0));
  const [savePressAnim] = useState(() => new Animated.Value(0));
  const [countScale] = useState(() => new Animated.Value(1));
  const [gestureState] = useState(() => ({
    mainY: 0,
    detailY: 0,
    drilling: false,
  }));

  // Pre-warm once on idle frame after Home mounts so opening is instant
  useEffect(() => {
    if (warmed) return;
    const id = requestAnimationFrame(() => {
      setWarmed(true);
    });
    return () => cancelAnimationFrame(id);
  }, [warmed]);

  // Sync local draft set when sheet opens only if external state diverged
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      if (!warmed) setWarmed(true);
      const incoming = buildSelectedSet(chapters);
      if (!setsEqual(incoming, selectedIdSet)) {
        setSelectedIdSet(incoming);
      }
    }
  }

  const latestSelectedRef = useRef<Set<string>>(selectedIdSet);
  const isDirtyRef = useRef(false);

  useEffect(() => {
    latestSelectedRef.current = selectedIdSet;
  }, [selectedIdSet]);

  useEffect(() => {
    if (visible) {
      isDirtyRef.current = false;
    } else if (isDirtyRef.current) {
      isDirtyRef.current = false;
      if (onSetSelectedSubTopics) {
        onSetSelectedSubTopics(Array.from(latestSelectedRef.current));
      }
    }
  }, [onSetSelectedSubTopics, visible]);

  const animateClose = useCallback(() => {
    translateY.stopAnimation();
    Animated.timing(translateY, {
      toValue: closedY,
      duration: 135,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        gestureState.drilling = false;
        gestureState.detailY = 0;
        drillAnim.setValue(0);
        setIsDrilling(false);
        setDrillChapterId(null);
        onClose();
      }
    });
  }, [closedY, drillAnim, gestureState, onClose, translateY]);

  useEffect(() => {
    if (visible) {
      gestureState.drilling = false;
      gestureState.detailY = 0;
      drillAnim.setValue(0);
      translateY.stopAnimation();
      translateY.setValue(closedY);
      const raf = requestAnimationFrame(() => {
        Animated.timing(translateY, {
          toValue: 0,
          duration: 145,
          easing: PRO_EASE,
          useNativeDriver: true,
        }).start();
      });
      return () => cancelAnimationFrame(raf);
    }
    translateY.setValue(closedY);
  }, [closedY, drillAnim, gestureState, translateY, visible]);

  const openChapter = useCallback(
    (chapterId: string) => {
      gestureState.detailY = 0;
      gestureState.drilling = true;
      setDrillChapterId(chapterId);
      setIsDrilling(true);
      drillAnim.stopAnimation();
      Animated.timing(drillAnim, {
        toValue: 1,
        duration: 130,
        easing: SUBTLE_EASE,
        useNativeDriver: true,
      }).start();
    },
    [drillAnim, gestureState]
  );

  const backToChapters = useCallback(() => {
    gestureState.drilling = false;
    setIsDrilling(false);
    drillAnim.stopAnimation();
    Animated.timing(drillAnim, {
      toValue: 0,
      duration: 115,
      easing: SUBTLE_EASE,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        setDrillChapterId(null);
      }
    });
  }, [drillAnim, gestureState]);

  const handleRequestClose = useCallback(() => {
    if (isDrilling) {
      backToChapters();
      return;
    }
    animateClose();
  }, [animateClose, backToChapters, isDrilling]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [handleRequestClose, visible]);

  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) =>
          gs.dy > 5 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gs) => {
          translateY.setValue(Math.max(0, gs.dy));
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 80 || gs.vy > 0.55) {
            animateClose();
          } else {
            Animated.timing(translateY, {
              toValue: 0,
              duration: 120,
              easing: SUBTLE_EASE,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.timing(translateY, {
            toValue: 0,
            duration: 120,
            easing: SUBTLE_EASE,
            useNativeDriver: true,
          }).start();
        },
      }),
    [animateClose, translateY]
  );

  // Captures downward pulls from anywhere inside the sheet when active list is at top
  const sheetPanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponderCapture: (_, gs) => {
          const activeY = gestureState.drilling
            ? gestureState.detailY
            : gestureState.mainY;
          const isVerticalDown =
            gs.dy > 8 && Math.abs(gs.dy) > Math.abs(gs.dx) * 1.4;
          return activeY <= 2 && isVerticalDown;
        },
        onPanResponderTerminationRequest: () => false,
        onPanResponderMove: (_, gs) => {
          translateY.setValue(Math.max(0, gs.dy));
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 85 || gs.vy > 0.55) {
            animateClose();
          } else {
            Animated.timing(translateY, {
              toValue: 0,
              duration: 120,
              easing: SUBTLE_EASE,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.timing(translateY, {
            toValue: 0,
            duration: 120,
            easing: SUBTLE_EASE,
            useNativeDriver: true,
          }).start();
        },
      }),
    [animateClose, gestureState, translateY]
  );

  const backdropOpacity = useMemo(
    () =>
      translateY.interpolate({
        inputRange: [0, sheetHeight],
        outputRange: [1, 0],
        extrapolate: 'clamp',
      }),
    [sheetHeight, translateY]
  );

  const chaptersById = useMemo(() => {
    const map = new Map<string, MathsChapter>();
    for (const ch of chapters) map.set(ch.id, ch);
    return map;
  }, [chapters]);

  const allSubTopicIds = useMemo(() => {
    const ids: string[] = [];
    for (const ch of chapters) {
      for (const s of ch.subTopics) ids.push(s.id);
    }
    return ids;
  }, [chapters]);

  const totalSubTopics = allSubTopicIds.length;
  const selectedSubTopics = selectedIdSet.size;
  const allSelected = selectedSubTopics === totalSubTopics;

  const selectedQuestionsCount = useMemo(() => {
    let total = 0;
    for (const id of selectedIdSet) {
      total += SUB_TOPIC_META[id]?.questions ?? 0;
    }
    return total;
  }, [selectedIdSet]);

  const prevCountRef = useRef(selectedSubTopics);
  useEffect(() => {
    if (prevCountRef.current !== selectedSubTopics) {
      prevCountRef.current = selectedSubTopics;
      countScale.stopAnimation();
      Animated.sequence([
        Animated.timing(countScale, {
          toValue: 1.03,
          duration: 35,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(countScale, {
          toValue: 1,
          duration: 70,
          easing: SUBTLE_EASE,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [countScale, selectedSubTopics]);

  const activePreset: PresetKey | null = useMemo(() => {
    if (selectedSubTopics === 0) return null;
    for (const preset of PRESETS) {
      const targetIds = getPresetSubTopicIds(chapters, preset.key);
      if (
        targetIds.length === selectedSubTopics &&
        targetIds.every((id) => selectedIdSet.has(id))
      ) {
        return preset.key;
      }
    }
    return null;
  }, [chapters, selectedIdSet, selectedSubTopics]);

  const handleSetAllLocal = useCallback(
    (enabled: boolean) => {
      if (!onSetSelectedSubTopics) {
        onSetAllTopics(enabled);
      }
      isDirtyRef.current = true;
      setSelectedIdSet(enabled ? new Set(allSubTopicIds) : new Set());
    },
    [allSubTopicIds, onSetAllTopics, onSetSelectedSubTopics]
  );

  const handlePressPreset = useCallback(
    (preset: PresetKey) => {
      if (preset === 'ALL') {
        handleSetAllLocal(true);
        return;
      }
      isDirtyRef.current = true;
      setSelectedIdSet(new Set(getPresetSubTopicIds(chapters, preset)));
    },
    [chapters, handleSetAllLocal]
  );

  const handleToggleSection = useCallback(
    (category: MathsCategory, turnOn: boolean) => {
      isDirtyRef.current = true;
      setSelectedIdSet((prev) => {
        const next = new Set(prev);
        for (const ch of chapters) {
          if (ch.category !== category) continue;
          for (const s of ch.subTopics) {
            if (turnOn) next.add(s.id);
            else next.delete(s.id);
          }
        }
        return next;
      });
    },
    [chapters]
  );

  const handleToggleChapterLocal = useCallback(
    (chapterId: string) => {
      const target = chaptersById.get(chapterId);
      if (!target) return;
      if (!onSetSelectedSubTopics) {
        onToggleChapter(chapterId);
      }
      isDirtyRef.current = true;
      setSelectedIdSet((prev) => {
        const next = new Set(prev);
        const allOn = target.subTopics.every((s) => next.has(s.id));
        for (const s of target.subTopics) {
          if (allOn) next.delete(s.id);
          else next.add(s.id);
        }
        return next;
      });
    },
    [chaptersById, onSetSelectedSubTopics, onToggleChapter]
  );

  const handleToggleSubTopicLocal = useCallback(
    (subTopicId: string) => {
      if (!onSetSelectedSubTopics && drillChapterId) {
        onToggleSubTopic(drillChapterId, subTopicId);
      }
      isDirtyRef.current = true;
      setSelectedIdSet((prev) => {
        const next = new Set(prev);
        if (next.has(subTopicId)) next.delete(subTopicId);
        else next.add(subTopicId);
        return next;
      });
    },
    [drillChapterId, onSetSelectedSubTopics, onToggleSubTopic]
  );

  const handleClearChapter = useCallback(
    (chapterId: string) => {
      const target = chaptersById.get(chapterId);
      if (!target) return;
      isDirtyRef.current = true;
      setSelectedIdSet((prev) => {
        const next = new Set(prev);
        for (const s of target.subTopics) {
          next.delete(s.id);
        }
        return next;
      });
    },
    [chaptersById]
  );

  const handleSelectAllChapter = useCallback(
    (chapterId: string) => {
      const target = chaptersById.get(chapterId);
      if (!target) return;
      isDirtyRef.current = true;
      setSelectedIdSet((prev) => {
        const next = new Set(prev);
        for (const s of target.subTopics) {
          next.add(s.id);
        }
        return next;
      });
    },
    [chaptersById]
  );

  const drillChapter = useMemo(
    () => (drillChapterId ? (chaptersById.get(drillChapterId) ?? null) : null),
    [chaptersById, drillChapterId]
  );
  const drillMastery = drillChapter
    ? (CHAPTER_MASTERY[drillChapter.id] ?? {
      accuracy: 65,
      elo: 1400,
      highYield: false,
      glyph: '•',
    })
    : null;
  const drillLevel = drillMastery ? getLevelInfo(drillMastery.accuracy) : null;
  const drillLevelColor = drillLevel
    ? getLevelAccent(drillLevel.level, theme)
    : theme.textSecondary;
  const drillActiveCount = drillChapter
    ? drillChapter.subTopics.reduce(
        (sum, s) => sum + (selectedIdSet.has(s.id) ? 1 : 0),
        0
      )
    : 0;
  const drillTotalCount = drillChapter ? drillChapter.subTopics.length : 0;
  const drillQuestionCount = drillChapter
    ? drillChapter.subTopics.reduce(
        (sum, s) => sum + (SUB_TOPIC_META[s.id]?.questions ?? 0),
        0
      )
    : 0;

  const listLayerStyle = {
    opacity: drillAnim.interpolate({
      inputRange: [0, 0.7, 1],
      outputRange: [1, 0, 0],
      extrapolate: 'clamp' as const,
    }),
    transform: [
      {
        translateX: drillAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [0, -10],
        }),
      },
    ],
  };

  const detailLayerStyle = {
    opacity: drillAnim.interpolate({
      inputRange: [0, 0.15, 1],
      outputRange: [0, 1, 1],
      extrapolate: 'clamp' as const,
    }),
    transform: [
      {
        translateX: drillAnim.interpolate({
          inputRange: [0, 1],
          outputRange: [14, 0],
        }),
      },
    ],
  };

  const headerTagline =
    selectedSubTopics === 0
      ? 'Pick a chapter to begin'
      : activePreset
        ? (PRESETS.find((p) => p.key === activePreset)?.tagline ??
          `${selectedQuestionsCount} Qs ready`)
        : `${selectedSubTopics} quests · ${selectedQuestionsCount} Qs`;

  const saveTranslateY = savePressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  const hairlineColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.085)'
    : 'rgba(30, 27, 24, 0.095)';

  // High-clarity local ink hierarchy on a crisp solid surface (zero SVG/texture drag)
  const inkPrimary = theme.textPrimary;
  const inkSecondary = theme.isDark ? '#C9C3BC' : '#57524C';
  const inkSubtle = theme.isDark ? '#9E978F' : '#6B655D';
  const inkOff = theme.isDark ? '#8B857E' : '#736D65';
  const sheetBg = theme.isDark ? '#141318' : '#F4F0E9';

  const saveLedgeColor = theme.isDark ? '#B7AEA0' : '#090807';

  if (!warmed) return null;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.overlayRoot]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'yes' : 'no-hide-descendants'}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          styles.backdrop,
          { opacity: backdropOpacity },
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={animateClose} />
      </Animated.View>

      <Animated.View
        style={[
          styles.sheet,
          {
            height: sheetHeight,
            backgroundColor: sheetBg,
            borderColor: theme.border,
            transform: [{ translateY }],
          },
        ]}
      >
        <Image
          source={RUG_TEXTURE}
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.rugTexture,
            { opacity: theme.isDark ? 0.085 : 0.14 },
          ]}
          resizeMode="cover"
        />

        {/* Drag Handle Strip */}
        <View {...handlePanResponder.panHandlers} style={styles.handleArea}>
          <View
            style={[styles.handlePill, { backgroundColor: theme.border }]}
          />
        </View>

        {/* Subtle <150ms Cross-Fade Overlay: [0: All Chapters] <-> [1: Chapter Sub-Topics] */}
        <View
          {...sheetPanResponder.panHandlers}
          style={styles.deckViewport}
        >
            {/* PAGE 0: Main Chapters List */}
            <Animated.View
              style={[StyleSheet.absoluteFill, listLayerStyle]}
              pointerEvents={isDrilling ? 'none' : 'auto'}
            >
              <View style={styles.sheetHeader}>
                <View style={styles.headerLeftGroup}>
                  <CharacterMascot size={40} align="trim" />
                  <View style={styles.titleStack}>
                    <Text style={[styles.sheetTitle, { color: inkPrimary }]}>
                      Choose Quests
                    </Text>
                    <Text
                      style={[styles.headerTagline, { color: inkSecondary }]}
                    >
                      {headerTagline}
                    </Text>
                  </View>
                </View>

                <View style={styles.headerActions}>
                  {!allSelected ? (
                    <TouchableOpacity
                      onPress={() => handleSetAllLocal(true)}
                      activeOpacity={0.65}
                      hitSlop={10}
                    >
                      <Text style={[styles.actionLink, { color: inkPrimary }]}>
                        All
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {!allSelected && selectedSubTopics > 0 ? (
                    <Text style={[styles.actionSep, { color: inkSubtle }]}>
                      ·
                    </Text>
                  ) : null}

                  {selectedSubTopics > 0 ? (
                    <TouchableOpacity
                      onPress={() => handleSetAllLocal(false)}
                      activeOpacity={0.65}
                      hitSlop={10}
                    >
                      <Text style={[styles.actionLink, { color: inkPrimary }]}>
                        Clear
                      </Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              </View>

                {/* Single Slim Tactile Preset Strip */}
                <View style={styles.presetRow}>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.presetScrollContent}
                  >
                    {PRESETS.map((preset) => {
                      const isActive = activePreset === preset.key;
                      const dotColor =
                        preset.key === 'FOCUS'
                          ? theme.isDark
                            ? '#D46B5E'
                            : '#944C44'
                          : preset.key === 'HIGH_YIELD'
                            ? theme.accentWarm
                            : undefined;

                      return (
                        <PresetChip
                          key={preset.key}
                          presetKey={preset.key}
                          label={preset.label}
                          dotColor={dotColor}
                          isActive={isActive}
                          theme={theme}
                          onPressPreset={handlePressPreset}
                        />
                      );
                    })}
                  </ScrollView>
                </View>

                <View
                  style={[styles.divider, { backgroundColor: hairlineColor }]}
                />

                <ScrollView
                  style={styles.scrollList}
                  contentContainerStyle={styles.scrollContent}
                  showsVerticalScrollIndicator={false}
                  overScrollMode="never"
                  scrollEventThrottle={16}
                  onScroll={(e) => {
                    gestureState.mainY = e.nativeEvent.contentOffset.y;
                  }}
                >
                  {CATEGORY_SECTIONS.map((section, secIdx) => {
                    const sectionChapters = chapters.filter(
                      (c) => c.category === section.key
                    );
                    if (sectionChapters.length === 0) return null;

                    const sectionTotal = sectionChapters.reduce(
                      (sum, ch) => sum + ch.subTopics.length,
                      0
                    );
                    const sectionSelected = sectionChapters.reduce(
                      (sum, ch) =>
                        sum +
                        ch.subTopics.reduce(
                          (inner, s) =>
                            inner + (selectedIdSet.has(s.id) ? 1 : 0),
                          0
                        ),
                      0
                    );
                    const sectionAllOn = sectionSelected === sectionTotal;

                    return (
                      <View key={section.key}>
                        <View
                          style={[
                            styles.sectionHeaderRow,
                            secIdx > 0 && styles.sectionHeaderSpaced,
                            { borderBottomColor: hairlineColor },
                          ]}
                        >
                          <Text
                            style={[styles.sectionLabel, { color: inkSubtle }]}
                          >
                            {section.title} ({sectionTotal})
                          </Text>

                          <TouchableOpacity
                            onPress={() =>
                              handleToggleSection(section.key, !sectionAllOn)
                            }
                            activeOpacity={0.65}
                            hitSlop={10}
                          >
                            <Text
                              style={[
                                styles.sectionToggleText,
                                {
                                  color: sectionAllOn
                                    ? inkSubtle
                                    : inkSecondary,
                                },
                              ]}
                            >
                              {sectionAllOn ? 'Clear' : 'All'}
                            </Text>
                          </TouchableOpacity>
                        </View>

                        {sectionChapters.map((chapter) => {
                          const activeCount = chapter.subTopics.reduce(
                            (sum, s) => sum + (selectedIdSet.has(s.id) ? 1 : 0),
                            0
                          );

                          return (
                            <ChapterRow
                              key={chapter.id}
                              chapterId={chapter.id}
                              name={chapter.name}
                              activeCount={activeCount}
                              totalCount={chapter.subTopics.length}
                              theme={theme}
                              hairlineColor={hairlineColor}
                              inkPrimary={inkPrimary}
                              inkSecondary={inkSecondary}
                              inkSubtle={inkSubtle}
                              inkOff={inkOff}
                              onOpenChapter={openChapter}
                              onToggleChapter={handleToggleChapterLocal}
                            />
                          );
                        })}
                      </View>
                    );
                  })}
                </ScrollView>
              </Animated.View>

              {/* PAGE 1: Clean Editorial Chapter Sub-Topics Overlay */}
              {drillChapter && drillMastery && drillLevel ? (
                <Animated.View
                  style={[StyleSheet.absoluteFill, detailLayerStyle]}
                  pointerEvents={isDrilling ? 'auto' : 'none'}
                >
                  <View style={styles.detailHeader}>
                    <TouchableOpacity
                      onPress={backToChapters}
                      activeOpacity={0.6}
                      hitSlop={10}
                      style={styles.backIconBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Back to chapters"
                    >
                      <ArrowLeftIcon
                        size={18}
                        color={theme.textPrimary}
                        strokeWidth={2.2}
                      />
                    </TouchableOpacity>

                    <View style={styles.detailTitleCluster}>
                      <View
                        style={[
                          styles.detailGlyphWell,
                          {
                            backgroundColor: theme.isDark
                              ? '#0B0A0E'
                              : '#CFC6B9',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.glyphCap,
                            {
                              backgroundColor: theme.isDark
                                ? '#232129'
                                : '#FAF7F2',
                              borderColor: theme.isDark
                                ? '#35323E'
                                : '#DAD2C6',
                              borderTopColor: theme.isDark
                                ? '#454150'
                                : '#FFFFFF',
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.detailGlyphText,
                              { color: theme.textPrimary },
                            ]}
                          >
                            {drillMastery.glyph}
                          </Text>
                        </View>
                      </View>

                      <View style={styles.detailTitleTextCol}>
                        <Text
                          style={[styles.detailTitle, { color: inkPrimary }]}
                          numberOfLines={1}
                        >
                          {drillChapter.name}
                        </Text>
                        <Text
                          style={[
                            styles.detailSubtitle,
                            { color: inkSecondary },
                          ]}
                        >
                          {drillActiveCount}/{drillTotalCount} active ·{' '}
                          {drillQuestionCount} Qs
                        </Text>
                      </View>
                    </View>

                    <View style={styles.headerActions}>
                      {drillActiveCount < drillTotalCount ? (
                        <TouchableOpacity
                          onPress={() =>
                            handleSelectAllChapter(drillChapter.id)
                          }
                          activeOpacity={0.65}
                          hitSlop={10}
                        >
                          <Text
                            style={[styles.actionLink, { color: inkPrimary }]}
                          >
                            All
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {drillActiveCount > 0 &&
                      drillActiveCount < drillTotalCount ? (
                        <Text
                          style={[styles.actionSep, { color: inkSubtle }]}
                        >
                          ·
                        </Text>
                      ) : null}

                      {drillActiveCount > 0 ? (
                        <TouchableOpacity
                          onPress={() => handleClearChapter(drillChapter.id)}
                          activeOpacity={0.65}
                          hitSlop={10}
                        >
                          <Text
                            style={[styles.actionLink, { color: inkPrimary }]}
                          >
                            Clear
                          </Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>

                  {/* Flat Mastery Strip — sits directly on parchment, no box */}
                  <View
                    style={[
                      styles.detailMetaStrip,
                      { borderBottomColor: hairlineColor },
                    ]}
                  >
                    <View style={styles.detailMetaLeft}>
                      <MasteryPips
                        filledCount={drillLevel.pips}
                        color={drillLevelColor}
                        trackColor={theme.track}
                      />
                      <Text
                        style={[
                          styles.detailLevelLabel,
                          {
                            color:
                              drillLevel.level === 1
                                ? drillLevelColor
                                : inkSecondary,
                          },
                        ]}
                      >
                        LVL {drillLevel.level} · {drillLevel.label}
                      </Text>
                    </View>

                    <Text
                      style={[styles.detailEloStat, { color: inkSubtle }]}
                    >
                      {drillMastery.accuracy}% · {drillMastery.elo} Elo
                    </Text>
                  </View>

                  <ScrollView
                    key={drillChapter.id}
                    style={styles.scrollList}
                    contentContainerStyle={styles.detailScrollContent}
                    showsVerticalScrollIndicator={false}
                    overScrollMode="never"
                    scrollEventThrottle={16}
                    onScroll={(e) => {
                      gestureState.detailY = e.nativeEvent.contentOffset.y;
                    }}
                  >
                    {drillChapter.subTopics.map((sub) => (
                      <SubTopicRow
                        key={sub.id}
                        subId={sub.id}
                        name={sub.name}
                        selected={selectedIdSet.has(sub.id)}
                        theme={theme}
                        hairlineColor={hairlineColor}
                        inkPrimary={inkPrimary}
                        inkSubtle={inkSubtle}
                        inkOff={inkOff}
                        onToggleSubTopic={handleToggleSubTopicLocal}
                      />
                    ))}
                  </ScrollView>
                </Animated.View>
              ) : null}
          </View>

          {/* Sticky Bottom Tactile 3D Save CTA */}
          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: hairlineColor,
                backgroundColor: theme.isDark
                  ? 'rgba(20, 19, 24, 0.92)'
                  : 'rgba(244, 240, 233, 0.92)',
                paddingBottom: Math.max(insets.bottom, 14) + 2,
              },
            ]}
          >
            {selectedSubTopics > 0 ? (
              <View
                style={[styles.saveWell, { backgroundColor: saveLedgeColor }]}
              >
                <Animated.View
                  style={{ transform: [{ translateY: saveTranslateY }] }}
                >
                  <Pressable
                    style={[
                      styles.saveCta,
                      {
                        backgroundColor: theme.activePillBg,
                        borderColor: theme.activePillBg,
                        borderTopColor: theme.isDark ? '#FFFFFF' : '#3B3632',
                      },
                    ]}
                    onPressIn={() => {
                      Animated.timing(savePressAnim, {
                        toValue: 1,
                        duration: 35,
                        easing: SUBTLE_EASE,
                        useNativeDriver: true,
                      }).start();
                    }}
                    onPressOut={() => {
                      Animated.timing(savePressAnim, {
                        toValue: 0,
                        duration: 95,
                        easing: SUBTLE_EASE,
                        useNativeDriver: true,
                      }).start();
                    }}
                    onPress={animateClose}
                    accessibilityRole="button"
                  >
                    <Animated.View
                      style={[
                        styles.saveCtaContent,
                        { transform: [{ scale: countScale }] },
                      ]}
                    >
                      <Text
                        style={[
                          styles.saveCtaText,
                          { color: theme.activePillText },
                        ]}
                      >
                        Lock In · {selectedSubTopics}{' '}
                        {selectedSubTopics === 1 ? 'Topic' : 'Topics'}
                      </Text>
                      <ArrowRightIcon
                        size={15}
                        color={theme.activePillText}
                        strokeWidth={2.5}
                      />
                    </Animated.View>
                  </Pressable>
                </Animated.View>
              </View>
            ) : (
              <View
                style={[
                  styles.saveCtaDisabled,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text style={[styles.saveCtaText, { color: inkSubtle }]}>
                  Pick at least 1 topic
                </Text>
              </View>
            )}
          </View>
        </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  overlayRoot: {
    justifyContent: 'flex-end',
    zIndex: 999,
    elevation: 999,
  },
  backdrop: {
    backgroundColor: 'rgba(10, 10, 12, 0.54)',
  },
  sheet: {
    width: '100%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    overflow: 'hidden',
  },
  rugTexture: {
    width: '100%',
    height: '100%',
  },
  handleArea: {
    paddingTop: 10,
    paddingBottom: 6,
    alignItems: 'center',
  },
  handlePill: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  deckViewport: {
    flex: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionSep: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  sheetHeader: {
    paddingHorizontal: 22,
    paddingTop: 4,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  titleStack: {
    gap: 1,
    flex: 1,
  },
  sheetTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.4,
  },
  headerTagline: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    lineHeight: 17,
    fontVariant: ['tabular-nums'],
  },
  actionLink: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  presetRow: {
    paddingBottom: 12,
  },
  presetScrollContent: {
    paddingHorizontal: 22,
    gap: 8,
  },
  presetWell: {
    borderRadius: 13,
    paddingBottom: 2.5,
  },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderTopWidth: 1.25,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  presetDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  presetChipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    lineHeight: 16,
  },
  presetChipTextActive: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  divider: {
    height: 1,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 12,
    paddingBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionHeaderSpaced: {
    marginTop: 22,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    letterSpacing: 1.2,
    fontVariant: ['tabular-nums'],
  },
  sectionToggleText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 13.5,
    gap: 10,
    borderBottomWidth: 1,
  },
  chapterLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  glyphWell: {
    width: 34,
    height: 36,
    borderRadius: 11,
    paddingBottom: 2.5,
  },
  glyphCap: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1,
    borderTopWidth: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontFamily: 'STIXTwoText_700Bold',
    fontSize: 15.5,
    lineHeight: 18,
  },
  chapterTextStack: {
    flex: 1,
    gap: 4,
  },
  chapterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chapterName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15.5,
    lineHeight: 20,
    letterSpacing: -0.15,
    flexShrink: 1,
  },
  highYieldDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 1,
  },
  levelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2.5,
  },
  pipDot: {
    width: 7.5,
    height: 3,
    borderRadius: 1.5,
  },
  levelTagText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.1,
    fontVariant: ['tabular-nums'],
  },
  chapterRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  drillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingVertical: 4,
  },
  fractionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  chevronSide: {
    transform: [{ rotate: '-90deg' }],
  },
  detailHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 6,
    paddingBottom: 12,
    gap: 10,
  },
  backIconBtn: {
    width: 32,
    height: 32,
    marginLeft: -6,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailTitleCluster: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 0,
  },
  detailGlyphWell: {
    width: 30,
    height: 32,
    borderRadius: 10,
    paddingBottom: 2,
  },
  detailGlyphText: {
    fontFamily: 'STIXTwoText_700Bold',
    fontSize: 15,
    lineHeight: 17,
  },
  detailTitleTextCol: {
    flex: 1,
    gap: 1,
    minWidth: 0,
  },
  detailTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17.5,
    lineHeight: 22,
    letterSpacing: -0.25,
  },
  detailSubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    lineHeight: 16,
    fontVariant: ['tabular-nums'],
  },
  detailMetaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingTop: 2,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  detailMetaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLevelLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    lineHeight: 15,
    letterSpacing: 0.1,
  },
  detailEloStat: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  detailScrollContent: {
    paddingBottom: 20,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 14.5,
    gap: 12,
    borderBottomWidth: 1,
  },
  subRowLeft: {
    flex: 1,
    gap: 4.5,
  },
  subRowTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15.5,
    lineHeight: 21,
    letterSpacing: -0.15,
  },
  subRowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subRowMetaText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  checkCircle: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  partialDash: {
    width: 8,
    height: 2,
    borderRadius: 1,
  },
  partialDashAbs: {
    position: 'absolute',
  },
  footerBar: {
    paddingHorizontal: 22,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  saveWell: {
    width: '100%',
    borderRadius: 999,
    paddingBottom: 3.5,
  },
  saveCta: {
    width: '100%',
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    borderTopWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveCtaContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  saveCtaDisabled: {
    width: '100%',
    height: 48,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveCtaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
    letterSpacing: -0.1,
    fontVariant: ['tabular-nums'],
  },
});
