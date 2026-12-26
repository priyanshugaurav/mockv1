import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Modal,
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
import { AtmosphericBackground } from './AtmosphericBackground';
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
  if (level === 1) return theme.isDark ? '#D46B5E' : '#944C44';
  if (level === 2) return theme.accentWarm;
  return theme.isDark ? '#43A06A' : '#2E7D4F';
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

function MasteryPips({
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
}

interface PresetChipProps {
  label: string;
  dotColor?: string;
  isActive: boolean;
  theme: ThemePalette;
  onPress: () => void;
}

function PresetChip({
  label,
  dotColor,
  isActive,
  theme,
  onPress,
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
              duration: 35,
              easing: SUBTLE_EASE,
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.timing(pressAnim, {
              toValue: 0,
              duration: 95,
              easing: SUBTLE_EASE,
              useNativeDriver: true,
            }).start();
          }}
          onPress={onPress}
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
}

interface CrispCheckProps {
  checked: boolean;
  partial?: boolean;
  size?: number;
  theme: ThemePalette;
}

function CrispCheck({
  checked,
  partial = false,
  size = 20,
  theme,
}: CrispCheckProps) {
  const [anim] = useState(() => new Animated.Value(checked ? 1 : 0));
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const prevCheckedRef = useRef(checked);

  useEffect(() => {
    if (prevCheckedRef.current === checked) return;
    prevCheckedRef.current = checked;

    Animated.parallel([
      Animated.timing(anim, {
        toValue: checked ? 1 : 0,
        duration: 100,
        easing: SUBTLE_EASE,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: checked ? 0.9 : 0.92,
          duration: 35,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 75,
          easing: SUBTLE_EASE,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, [anim, checked, scaleAnim]);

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
      <Animated.View style={{ opacity: anim }}>
        <CheckIcon
          size={Math.round(size * 0.56)}
          color={theme.activePillText}
          strokeWidth={2.8}
        />
      </Animated.View>

      {!checked && partial ? (
        <View
          style={[
            styles.partialDash,
            styles.partialDashAbs,
            { backgroundColor: theme.accentWarm },
          ]}
        />
      ) : null}
    </Animated.View>
  );
}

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

/**
 * Playful, minimal Topics Deck (80% height) with subtle <150ms transitions,
 * encouraging LVL mastery pips, tactile preset chips, clear controls,
 * and a companion mascot cameo.
 */
export function TopicsBottomSheet({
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

  const [mounted, setMounted] = useState(visible);
  const [drillChapterId, setDrillChapterId] = useState<string | null>(null);
  const [isDrilling, setIsDrilling] = useState(false);

  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(sheetHeight));
  const [drillAnim] = useState(() => new Animated.Value(0));
  const [savePressAnim] = useState(() => new Animated.Value(0));
  const [countScale] = useState(() => new Animated.Value(1));

  if (visible && !mounted) {
    setMounted(true);
  }

  const animateClose = useCallback(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 120,
        easing: SUBTLE_EASE,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: sheetHeight,
        duration: 135,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        drillAnim.setValue(0);
        setIsDrilling(false);
        setDrillChapterId(null);
        setMounted(false);
        onClose();
      }
    });
  }, [backdropOpacity, drillAnim, onClose, sheetHeight, translateY]);

  useEffect(() => {
    if (visible) {
      translateY.setValue(sheetHeight);
      backdropOpacity.setValue(0);
      drillAnim.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 130,
          easing: SUBTLE_EASE,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 145,
          easing: PRO_EASE,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: sheetHeight,
          duration: 135,
          useNativeDriver: true,
        }),
      ]).start(() => {
        drillAnim.setValue(0);
        setIsDrilling(false);
        setDrillChapterId(null);
        setMounted(false);
      });
    }
  }, [backdropOpacity, drillAnim, mounted, sheetHeight, translateY, visible]);

  const openChapter = useCallback(
    (chapterId: string) => {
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
    [drillAnim]
  );

  const backToChapters = useCallback(() => {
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
  }, [drillAnim]);

  const handleRequestClose = useCallback(() => {
    if (isDrilling) {
      backToChapters();
      return;
    }
    animateClose();
  }, [animateClose, backToChapters, isDrilling]);

  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 5,
        onPanResponderMove: (_, gs) => {
          if (gs.dy > 0) {
            translateY.setValue(gs.dy);
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 80 || gs.vy > 0.6) {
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
      }),
    [animateClose, translateY]
  );

  const selectedIdSet = useMemo(() => {
    const set = new Set<string>();
    for (const ch of chapters) {
      for (const s of ch.subTopics) {
        if (s.selected) set.add(s.id);
      }
    }
    return set;
  }, [chapters]);

  const totalSubTopics = useMemo(
    () => chapters.reduce((acc, ch) => acc + ch.subTopics.length, 0),
    [chapters]
  );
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
      Animated.sequence([
        Animated.timing(countScale, {
          toValue: 1.04,
          duration: 45,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(countScale, {
          toValue: 1,
          duration: 80,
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

  const applySelectionIds = useCallback(
    (ids: string[]) => {
      if (onSetSelectedSubTopics) {
        onSetSelectedSubTopics(ids);
      }
    },
    [onSetSelectedSubTopics]
  );

  const handlePressPreset = (preset: PresetKey) => {
    if (preset === 'ALL') {
      onSetAllTopics(true);
      return;
    }
    applySelectionIds(getPresetSubTopicIds(chapters, preset));
  };

  const handleToggleSection = (category: MathsCategory, turnOn: boolean) => {
    const next = new Set(selectedIdSet);
    for (const ch of chapters) {
      if (ch.category !== category) continue;
      for (const s of ch.subTopics) {
        if (turnOn) next.add(s.id);
        else next.delete(s.id);
      }
    }
    applySelectionIds(Array.from(next));
  };

  const handleClearChapter = useCallback(
    (chapterId: string) => {
      const next = new Set(selectedIdSet);
      const target = chapters.find((ch) => ch.id === chapterId);
      if (!target) return;
      for (const s of target.subTopics) {
        next.delete(s.id);
      }
      applySelectionIds(Array.from(next));
    },
    [applySelectionIds, chapters, selectedIdSet]
  );

  const handleSelectAllChapter = useCallback(
    (chapterId: string) => {
      const next = new Set(selectedIdSet);
      const target = chapters.find((ch) => ch.id === chapterId);
      if (!target) return;
      for (const s of target.subTopics) {
        next.add(s.id);
      }
      applySelectionIds(Array.from(next));
    },
    [applySelectionIds, chapters, selectedIdSet]
  );

  const drillChapter = useMemo(
    () => chapters.find((ch) => ch.id === drillChapterId) ?? null,
    [chapters, drillChapterId]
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
    ? drillChapter.subTopics.filter((s) => s.selected).length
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
    ? 'rgba(255, 255, 255, 0.075)'
    : 'rgba(30, 27, 24, 0.085)';

  const saveLedgeColor = theme.isDark ? '#B7AEA0' : '#090807';

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleRequestClose}
    >
      <View style={styles.modalRoot}>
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
              backgroundColor: theme.bgEdge,
              borderColor: theme.border,
              transform: [{ translateY }],
            },
          ]}
        >
          <AtmosphericBackground theme={theme} />

          {/* Drag Handle Strip */}
          <View {...handlePanResponder.panHandlers} style={styles.handleArea}>
            <View
              style={[styles.handlePill, { backgroundColor: theme.border }]}
            />
          </View>

          {/* Subtle <150ms Cross-Fade Overlay: [0: All Chapters] <-> [1: Chapter Sub-Topics] */}
          <View style={styles.deckViewport}>
            {/* PAGE 0: Main Chapters List */}
            <Animated.View
              style={[StyleSheet.absoluteFill, listLayerStyle]}
              pointerEvents={isDrilling ? 'none' : 'auto'}
            >
              <View style={styles.sheetHeader}>
                <View style={styles.headerLeftGroup}>
                  <CharacterMascot size={40} align="trim" />
                  <View style={styles.titleStack}>
                    <Text
                      style={[styles.sheetTitle, { color: theme.textPrimary }]}
                    >
                      Choose Quests
                    </Text>
                    <Text
                      style={[
                        styles.headerTagline,
                        { color: theme.textSecondary },
                      ]}
                    >
                      {headerTagline}
                    </Text>
                  </View>
                </View>

                <View style={styles.headerActions}>
                  {!allSelected ? (
                    <TouchableOpacity
                      onPress={() => onSetAllTopics(true)}
                      activeOpacity={0.65}
                      hitSlop={10}
                    >
                      <Text
                        style={[
                          styles.actionLink,
                          { color: theme.textSecondary },
                        ]}
                      >
                        All
                      </Text>
                    </TouchableOpacity>
                  ) : null}

                  {!allSelected && selectedSubTopics > 0 ? (
                    <Text
                      style={[
                        styles.actionSep,
                        { color: theme.textMuted },
                      ]}
                    >
                      ·
                    </Text>
                  ) : null}

                  {selectedSubTopics > 0 ? (
                    <TouchableOpacity
                      onPress={() => onSetAllTopics(false)}
                      activeOpacity={0.65}
                      hitSlop={10}
                    >
                      <Text
                        style={[
                          styles.actionLink,
                          { color: theme.textSecondary },
                        ]}
                      >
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
                          label={preset.label}
                          dotColor={dotColor}
                          isActive={isActive}
                          theme={theme}
                          onPress={() => handlePressPreset(preset.key)}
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
                        sum + ch.subTopics.filter((s) => s.selected).length,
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
                            style={[
                              styles.sectionLabel,
                              { color: theme.textMuted },
                            ]}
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
                                    ? theme.textMuted
                                    : theme.textSecondary,
                                },
                              ]}
                            >
                              {sectionAllOn ? 'Clear' : 'All'}
                            </Text>
                          </TouchableOpacity>
                        </View>

                        {sectionChapters.map((chapter) => {
                          const activeCount = chapter.subTopics.filter(
                            (s) => s.selected
                          ).length;
                          const totalCount = chapter.subTopics.length;
                          const allOn = activeCount === totalCount;
                          const someOn =
                            activeCount > 0 && activeCount < totalCount;
                          const mastery = CHAPTER_MASTERY[chapter.id] ?? {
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
                          const keycapLedge = theme.isDark
                            ? '#0B0A0E'
                            : '#CFC6B9';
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
                            <View
                              key={chapter.id}
                              style={[
                                styles.chapterRow,
                                { borderBottomColor: hairlineColor },
                              ]}
                            >
                              <TouchableOpacity
                                style={styles.chapterLeft}
                                onPress={() => openChapter(chapter.id)}
                                activeOpacity={0.68}
                              >
                                <View
                                  style={[
                                    styles.glyphWell,
                                    { backgroundColor: keycapLedge },
                                  ]}
                                >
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
                                        {
                                          color:
                                            activeCount > 0
                                              ? theme.textPrimary
                                              : theme.textMuted,
                                        },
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
                                        {
                                          color:
                                            activeCount > 0
                                              ? theme.textPrimary
                                              : theme.textMuted,
                                        },
                                      ]}
                                      numberOfLines={1}
                                    >
                                      {chapter.name}
                                    </Text>
                                    {mastery.highYield ? (
                                      <View
                                        style={[
                                          styles.highYieldDot,
                                          {
                                            backgroundColor: theme.accentWarm,
                                          },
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
                                        {
                                          color:
                                            lvl.level === 1
                                              ? lvlColor
                                              : theme.textMuted,
                                        },
                                      ]}
                                    >
                                      LVL {lvl.level} · {lvl.label}
                                    </Text>
                                  </View>
                                </View>
                              </TouchableOpacity>

                              <View style={styles.chapterRightGroup}>
                                <TouchableOpacity
                                  style={styles.drillBtn}
                                  onPress={() => openChapter(chapter.id)}
                                  activeOpacity={0.65}
                                  hitSlop={8}
                                >
                                  <Text
                                    style={[
                                      styles.fractionText,
                                      { color: theme.textMuted },
                                    ]}
                                  >
                                    {activeCount}/{totalCount}
                                  </Text>
                                  <View style={styles.chevronSide}>
                                    <ChevronDownIcon
                                      size={12}
                                      color={theme.textMuted}
                                      strokeWidth={2.2}
                                    />
                                  </View>
                                </TouchableOpacity>

                                <TouchableOpacity
                                  onPress={() => onToggleChapter(chapter.id)}
                                  activeOpacity={0.7}
                                  hitSlop={10}
                                  accessibilityRole="checkbox"
                                  accessibilityState={{
                                    checked: allOn
                                      ? true
                                      : someOn
                                        ? 'mixed'
                                        : false,
                                  }}
                                >
                                  <CrispCheck
                                    checked={allOn}
                                    partial={someOn}
                                    size={20}
                                    theme={theme}
                                  />
                                </TouchableOpacity>
                              </View>
                            </View>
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
                          style={[
                            styles.detailTitle,
                            { color: theme.textPrimary },
                          ]}
                          numberOfLines={1}
                        >
                          {drillChapter.name}
                        </Text>
                        <Text
                          style={[
                            styles.detailSubtitle,
                            { color: theme.textSecondary },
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
                            style={[
                              styles.actionLink,
                              { color: theme.textSecondary },
                            ]}
                          >
                            All
                          </Text>
                        </TouchableOpacity>
                      ) : null}

                      {drillActiveCount > 0 &&
                      drillActiveCount < drillTotalCount ? (
                        <Text
                          style={[
                            styles.actionSep,
                            { color: theme.textMuted },
                          ]}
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
                            style={[
                              styles.actionLink,
                              { color: theme.textSecondary },
                            ]}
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
                                : theme.textSecondary,
                          },
                        ]}
                      >
                        LVL {drillLevel.level} · {drillLevel.label}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.detailEloStat,
                        { color: theme.textMuted },
                      ]}
                    >
                      {drillMastery.accuracy}% · {drillMastery.elo} Elo
                    </Text>
                  </View>

                  <ScrollView
                    key={drillChapter.id}
                    style={styles.scrollList}
                    contentContainerStyle={styles.detailScrollContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {drillChapter.subTopics.map((sub) => {
                      const meta = SUB_TOPIC_META[sub.id];
                      const subLvl = meta ? getLevelInfo(meta.accuracy) : null;
                      const subColor = subLvl
                        ? getLevelAccent(subLvl.level, theme)
                        : theme.textMuted;

                      return (
                        <Pressable
                          key={sub.id}
                          style={({ pressed }) => [
                            styles.subRow,
                            { borderBottomColor: hairlineColor },
                            pressed && {
                              backgroundColor: theme.isDark
                                ? 'rgba(255,255,255,0.035)'
                                : 'rgba(30,27,24,0.035)',
                            },
                          ]}
                          onPress={() =>
                            onToggleSubTopic(drillChapter.id, sub.id)
                          }
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: sub.selected }}
                        >
                          <View style={styles.subRowLeft}>
                            <Text
                              style={[
                                styles.subRowTitle,
                                {
                                  color: sub.selected
                                    ? theme.textPrimary
                                    : theme.textMuted,
                                },
                              ]}
                            >
                              {sub.name}
                            </Text>

                            {meta && subLvl ? (
                              <View style={styles.subRowMeta}>
                                <MasteryPips
                                  filledCount={subLvl.pips}
                                  color={
                                    sub.selected ? subColor : theme.textMuted
                                  }
                                  trackColor={theme.track}
                                />
                                <Text
                                  style={[
                                    styles.subRowMetaText,
                                    { color: theme.textMuted },
                                  ]}
                                >
                                  {meta.questions} Qs · {meta.elo} Elo
                                </Text>
                              </View>
                            ) : null}
                          </View>

                          <CrispCheck
                            checked={sub.selected}
                            size={20}
                            theme={theme}
                          />
                        </Pressable>
                      );
                    })}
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
                backgroundColor: theme.bgEdge,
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
                <Text
                  style={[styles.saveCtaText, { color: theme.textMuted }]}
                >
                  Pick at least 1 topic
                </Text>
              </View>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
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
    fontSize: 21,
    letterSpacing: -0.5,
  },
  headerTagline: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  actionLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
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
    fontSize: 12.5,
    lineHeight: 15,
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
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionHeaderSpaced: {
    marginTop: 20,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    fontVariant: ['tabular-nums'],
  },
  sectionToggleText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12.5,
    gap: 10,
    borderBottomWidth: 1,
  },
  chapterLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
    fontSize: 16,
    lineHeight: 19,
  },
  chapterTextStack: {
    flex: 1,
    gap: 5,
  },
  chapterTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chapterName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14.5,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  highYieldDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  levelMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  pipDot: {
    width: 9,
    height: 3.5,
    borderRadius: 2,
  },
  levelTagText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    letterSpacing: 0.2,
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
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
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
    fontSize: 16.5,
    letterSpacing: -0.3,
  },
  detailSubtitle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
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
    fontSize: 11,
    letterSpacing: 0.2,
  },
  detailEloStat: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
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
    paddingVertical: 14,
    gap: 12,
    borderBottomWidth: 1,
  },
  subRowLeft: {
    flex: 1,
    gap: 5,
  },
  subRowTitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14.5,
    lineHeight: 19,
    letterSpacing: -0.15,
  },
  subRowMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  subRowMetaText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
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
    fontSize: 14.5,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },
});
