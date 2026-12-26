import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  LayoutAnimation,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AtmosphericBackground } from './AtmosphericBackground';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
} from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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

// Baseline deterministic mastery, PYQ count & math keycap glyph per chapter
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

const WEAK_THRESHOLD = 58;

const CATEGORY_SECTIONS: { key: MathsCategory; title: string }[] = [
  { key: 'ARITHMETIC', title: 'ARITHMETIC' },
  { key: 'ADVANCE', title: 'ADVANCE' },
  { key: 'MISC', title: 'DI & STATS' },
];

type PresetKey = 'ALL' | 'ARITHMETIC' | 'ADVANCE' | 'WEAKEST' | 'HIGH_YIELD';

const PRESETS: { key: PresetKey; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'ARITHMETIC', label: 'Arithmetic' },
  { key: 'ADVANCE', label: 'Advance' },
  { key: 'WEAKEST', label: 'Weakest' },
  { key: 'HIGH_YIELD', label: 'High-Yield' },
];

function getMasteryColor(accuracy: number, theme: ThemePalette): string {
  if (accuracy < WEAK_THRESHOLD) {
    return theme.isDark ? '#D46B5E' : '#944C44';
  }
  if (accuracy < 74) {
    return theme.accentWarm;
  }
  return theme.isDark ? '#43A06A' : '#2E7D4F';
}

function getMasterySoftBg(accuracy: number, theme: ThemePalette): string {
  if (accuracy < WEAK_THRESHOLD) {
    return theme.isDark
      ? 'rgba(212, 107, 94, 0.14)'
      : 'rgba(148, 76, 68, 0.1)';
  }
  if (accuracy < 74) {
    return theme.isDark
      ? 'rgba(245, 158, 11, 0.12)'
      : 'rgba(217, 119, 6, 0.1)';
  }
  return theme.isDark
    ? 'rgba(67, 160, 106, 0.12)'
    : 'rgba(46, 125, 79, 0.09)';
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
            : preset === 'WEAKEST'
              ? Boolean(mastery && mastery.accuracy < WEAK_THRESHOLD)
              : Boolean(mastery?.highYield);

    if (match) {
      for (const s of ch.subTopics) ids.push(s.id);
    }
  }
  return ids;
}

interface TactilePresetChipProps {
  label: string;
  dotColor?: string;
  isActive: boolean;
  theme: ThemePalette;
  onPress: () => void;
}

function TactilePresetChip({
  label,
  dotColor,
  isActive,
  theme,
  onPress,
}: TactilePresetChipProps) {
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
              duration: 45,
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.spring(pressAnim, {
              toValue: 0,
              damping: 14,
              stiffness: 360,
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

interface MinimalCheckProps {
  checked: boolean;
  partial?: boolean;
  size?: number;
  theme: ThemePalette;
}

function MinimalCheck({
  checked,
  partial = false,
  size = 20,
  theme,
}: MinimalCheckProps) {
  return (
    <View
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
        },
      ]}
    >
      {checked ? (
        <CheckIcon
          size={Math.round(size * 0.56)}
          color={theme.activePillText}
          strokeWidth={2.8}
        />
      ) : partial ? (
        <View
          style={[styles.partialDash, { backgroundColor: theme.accentWarm }]}
        />
      ) : null}
    </View>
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
 * Tactile minimal Topics drawer (88% height) matching the Game Lobby keycap
 * personality with disciplined monochrome warmth:
 * - 1-tap tactile preset chips (All · Arithmetic · Advance · Weakest · High-Yield)
 * - Section headers with counts + per-section All/Clear
 * - Embossed math keycap monogram per chapter + 2.5px mastery bar & Elo
 * - Recessed accordion tray with crisp Q-count & accuracy sub-topic rows
 * - Tactile 3D sticky bottom Save CTA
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
  const sheetHeight = Math.round(screenHeight * 0.88);

  const [mounted, setMounted] = useState(visible);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(sheetHeight));
  const [savePressAnim] = useState(() => new Animated.Value(0));

  if (visible && !mounted) {
    setMounted(true);
  }

  const animateClose = useCallback(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: sheetHeight,
        duration: 210,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        setMounted(false);
        onClose();
      }
    });
  }, [backdropOpacity, translateY, sheetHeight, onClose]);

  useEffect(() => {
    if (visible) {
      translateY.setValue(sheetHeight);
      backdropOpacity.setValue(0);
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 22,
          stiffness: 240,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: sheetHeight,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => setMounted(false));
    }
  }, [visible, mounted, backdropOpacity, translateY, sheetHeight]);

  const handlePanResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_, gs) => gs.dy > 4,
        onPanResponderMove: (_, gs) => {
          if (gs.dy > 0) {
            translateY.setValue(gs.dy);
          }
        },
        onPanResponderRelease: (_, gs) => {
          if (gs.dy > 80 || gs.vy > 0.6) {
            animateClose();
          } else {
            Animated.spring(translateY, {
              toValue: 0,
              damping: 20,
              stiffness: 240,
              useNativeDriver: true,
            }).start();
          }
        },
      }),
    [translateY, animateClose]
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
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (preset === 'ALL') {
      onSetAllTopics(true);
      return;
    }
    applySelectionIds(getPresetSubTopicIds(chapters, preset));
  };

  const handleToggleSection = (category: MathsCategory, turnOn: boolean) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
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

  const toggleExpand = (chapterId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedIds((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

  const saveTranslateY = savePressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  const hairlineColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.075)'
    : 'rgba(30, 27, 24, 0.085)';

  const trayBg = theme.isDark
    ? 'rgba(0, 0, 0, 0.28)'
    : 'rgba(30, 27, 24, 0.045)';

  const saveLedgeColor = theme.isDark ? '#B7AEA0' : '#090807';

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible={mounted}
      animationType="none"
      statusBarTranslucent
      onRequestClose={animateClose}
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

          {/* Clean Drag Handle + Minimal Header */}
          <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[styles.handlePill, { backgroundColor: theme.border }]}
            />

            <View style={styles.sheetHeader}>
              <View style={styles.titleRow}>
                <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                  Topics
                </Text>
                <Text style={[styles.sheetCount, { color: theme.textMuted }]}>
                  {selectedSubTopics}/{totalSubTopics}
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => onSetAllTopics(!allSelected)}
                activeOpacity={0.65}
                hitSlop={10}
              >
                <Text
                  style={[styles.actionLink, { color: theme.textSecondary }]}
                >
                  {allSelected ? 'Clear' : 'Select All'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Tactile Keycap Preset Pills */}
          <View style={styles.presetRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetScrollContent}
            >
              {PRESETS.map((preset) => {
                const isActive = activePreset === preset.key;
                const dotColor =
                  preset.key === 'WEAKEST'
                    ? isActive
                      ? theme.isDark
                        ? '#A8584F'
                        : '#E58072'
                      : theme.isDark
                        ? '#D46B5E'
                        : '#944C44'
                    : preset.key === 'HIGH_YIELD'
                      ? theme.accentWarm
                      : undefined;

                return (
                  <TactilePresetChip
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

          <View style={[styles.divider, { backgroundColor: hairlineColor }]} />

          {/* Clean Chapter List with Math Keycaps + Recessed Sub-Topic Tray */}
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
                (sum, ch) => sum + ch.subTopics.filter((s) => s.selected).length,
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
                      style={[styles.sectionLabel, { color: theme.textMuted }]}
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
                    const someOn = activeCount > 0 && activeCount < totalCount;
                    const isExpanded = Boolean(expandedIds[chapter.id]);
                    const mastery = CHAPTER_MASTERY[chapter.id] ?? {
                      accuracy: 65,
                      elo: 1400,
                      highYield: false,
                      glyph: '•',
                    };
                    const masteryColor = getMasteryColor(mastery.accuracy, theme);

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
                      <View
                        key={chapter.id}
                        style={[
                          styles.chapterBlock,
                          { borderBottomColor: hairlineColor },
                        ]}
                      >
                        <View style={styles.chapterRow}>
                          <TouchableOpacity
                            style={styles.chapterLeft}
                            onPress={() => toggleExpand(chapter.id)}
                            activeOpacity={0.68}
                          >
                            {/* Tactile Mini Math-Symbol Keycap Monogram */}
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

                              <View style={styles.masteryRow}>
                                <View
                                  style={[
                                    styles.masteryTrack,
                                    { backgroundColor: theme.track },
                                  ]}
                                >
                                  <View
                                    style={[
                                      styles.masteryFill,
                                      {
                                        width: `${mastery.accuracy}%`,
                                        backgroundColor: masteryColor,
                                      },
                                    ]}
                                  />
                                </View>

                                <Text
                                  style={[
                                    styles.masteryMeta,
                                    {
                                      color:
                                        mastery.accuracy < WEAK_THRESHOLD
                                          ? masteryColor
                                          : theme.textMuted,
                                    },
                                  ]}
                                >
                                  {mastery.accuracy}% · {mastery.elo}
                                </Text>
                              </View>
                            </View>
                          </TouchableOpacity>

                          <View style={styles.chapterRightGroup}>
                            <TouchableOpacity
                              style={styles.expandBtn}
                              onPress={() => toggleExpand(chapter.id)}
                              activeOpacity={0.65}
                              hitSlop={8}
                              accessibilityLabel={`Toggle sub-topics for ${chapter.name}`}
                            >
                              <Text
                                style={[
                                  styles.fractionText,
                                  { color: theme.textMuted },
                                ]}
                              >
                                {activeCount}/{totalCount}
                              </Text>
                              <View
                                style={[
                                  styles.chevronWrap,
                                  isExpanded && styles.chevronExpanded,
                                ]}
                              >
                                <ChevronDownIcon
                                  size={12}
                                  color={
                                    isExpanded
                                      ? theme.textPrimary
                                      : theme.textMuted
                                  }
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
                                checked: allOn ? true : someOn ? 'mixed' : false,
                              }}
                            >
                              <MinimalCheck
                                checked={allOn}
                                partial={someOn}
                                size={20}
                                theme={theme}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        {/* Recessed Tactile Sub-Topic Accordion Tray */}
                        {isExpanded ? (
                          <View
                            style={[
                              styles.subTray,
                              {
                                backgroundColor: trayBg,
                                borderColor: hairlineColor,
                              },
                            ]}
                          >
                            {chapter.subTopics.map((sub, subIdx) => {
                              const meta = SUB_TOPIC_META[sub.id];
                              const subColor = meta
                                ? getMasteryColor(meta.accuracy, theme)
                                : theme.textMuted;
                              const subSoftBg = meta
                                ? getMasterySoftBg(meta.accuracy, theme)
                                : 'transparent';
                              const isLast =
                                subIdx === chapter.subTopics.length - 1;

                              return (
                                <TouchableOpacity
                                  key={sub.id}
                                  style={[
                                    styles.subTopicRow,
                                    !isLast && {
                                      borderBottomWidth: StyleSheet.hairlineWidth,
                                      borderBottomColor: hairlineColor,
                                    },
                                  ]}
                                  onPress={() =>
                                    onToggleSubTopic(chapter.id, sub.id)
                                  }
                                  activeOpacity={0.68}
                                >
                                  <View style={styles.subTopicLeft}>
                                    <Text
                                      style={[
                                        styles.subTopicName,
                                        {
                                          color: sub.selected
                                            ? theme.textPrimary
                                            : theme.textMuted,
                                        },
                                      ]}
                                    >
                                      {sub.name}
                                    </Text>

                                    {meta ? (
                                      <Text
                                        style={[
                                          styles.subTopicMeta,
                                          { color: theme.textMuted },
                                        ]}
                                      >
                                        {meta.questions} Qs · {meta.elo} Elo
                                      </Text>
                                    ) : null}
                                  </View>

                                  <View style={styles.subRightGroup}>
                                    {meta ? (
                                      <View
                                        style={[
                                          styles.accPill,
                                          { backgroundColor: subSoftBg },
                                        ]}
                                      >
                                        <Text
                                          style={[
                                            styles.accPillText,
                                            { color: subColor },
                                          ]}
                                        >
                                          {meta.accuracy}%
                                        </Text>
                                      </View>
                                    ) : null}

                                    <MinimalCheck
                                      checked={sub.selected}
                                      size={17}
                                      theme={theme}
                                    />
                                  </View>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>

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
                        duration: 50,
                        easing: Easing.out(Easing.quad),
                        useNativeDriver: true,
                      }).start();
                    }}
                    onPressOut={() => {
                      Animated.spring(savePressAnim, {
                        toValue: 0,
                        damping: 14,
                        stiffness: 360,
                        useNativeDriver: true,
                      }).start();
                    }}
                    onPress={animateClose}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.saveCtaText,
                        { color: theme.activePillText },
                      ]}
                    >
                      Save · {selectedSubTopics} Topics
                    </Text>
                    <ArrowRightIcon
                      size={15}
                      color={theme.activePillText}
                      strokeWidth={2.5}
                    />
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
  dragArea: {
    paddingTop: 10,
    paddingBottom: 12,
    paddingHorizontal: 22,
    alignItems: 'center',
  },
  handlePill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 12,
  },
  sheetHeader: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  sheetTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 23,
    letterSpacing: -0.5,
  },
  sheetCount: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  actionLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
  presetRow: {
    paddingBottom: 13,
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
    paddingBottom: 22,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionHeaderSpaced: {
    marginTop: 22,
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
  chapterBlock: {
    borderBottomWidth: 1,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    gap: 10,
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
  chapterName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  masteryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  masteryTrack: {
    width: 58,
    height: 2.5,
    borderRadius: 1.25,
    overflow: 'hidden',
  },
  masteryFill: {
    height: 2.5,
    borderRadius: 1.25,
  },
  masteryMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  chapterRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  expandBtn: {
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
  chevronWrap: {
    transform: [{ rotate: '0deg' }],
  },
  chevronExpanded: {
    transform: [{ rotate: '180deg' }],
  },
  subTray: {
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 13,
    marginBottom: 12,
    overflow: 'hidden',
  },
  subTopicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    gap: 10,
  },
  subTopicLeft: {
    flex: 1,
    gap: 2,
  },
  subTopicName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    lineHeight: 17,
  },
  subTopicMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  subRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  accPill: {
    paddingHorizontal: 6.5,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  accPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    lineHeight: 13,
    fontVariant: ['tabular-nums'],
  },
  checkCircle: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partialDash: {
    width: 8,
    height: 2,
    borderRadius: 1,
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
