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
import { CheckIcon, ChevronDownIcon } from './icons/NavIcons';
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

// Compact tile display labels for instant 2-column visual scanning
const SHORT_CHAPTER_LABELS: Record<string, string> = {
  'ch-num': 'Number System',
  'ch-pct': 'Ratio & %',
  'ch-pl': 'Profit & Loss',
  'ch-si': 'SI & CI',
  'ch-tw': 'Time & Work',
  'ch-tsd': 'Speed & Dist.',
  'ch-alg': 'Algebra',
  'ch-geo': 'Geometry',
  'ch-mens': 'Mensuration',
  'ch-trig': 'Trigonometry',
  'ch-misc': 'DI & Stats',
};

const CATEGORY_SECTIONS: { key: MathsCategory; title: string; short: string }[] = [
  { key: 'ARITHMETIC', title: 'ARITHMETIC', short: 'Arithmetic' },
  { key: 'ADVANCE', title: 'ADVANCE MATHS', short: 'Advance' },
  { key: 'MISC', title: 'DI & STATS', short: 'DI & Stats' },
];

type PresetId = 'ALL' | MathsCategory;

function chunkPairs<T>(items: T[]): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2));
  }
  return rows;
}

interface TopicsBottomSheetProps {
  visible: boolean;
  chapters: MathsChapter[];
  onToggleChapter: (chapterId: string) => void;
  onToggleSubTopic: (chapterId: string, subTopicId: string) => void;
  onSetAllTopics: (enabled: boolean) => void;
  onSetCategory?: (category: MathsCategory) => void;
  onClose: () => void;
  theme: ThemePalette;
}

/**
 * Fast, minimal 2-column chapter grid selector with 1-tap category presets
 * and inline expandable sub-topic chips. All 11 Maths chapters are visible at a glance.
 */
export function TopicsBottomSheet({
  visible,
  chapters,
  onToggleChapter,
  onToggleSubTopic,
  onSetAllTopics,
  onSetCategory,
  onClose,
  theme,
}: TopicsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const sheetHeight = Math.round(screenHeight * 0.72);

  const [mounted, setMounted] = useState(visible);
  const [expandedChapterId, setExpandedChapterId] = useState<string | null>(
    null
  );

  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(sheetHeight));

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

  const totalSubTopics = useMemo(
    () => chapters.reduce((acc, ch) => acc + ch.subTopics.length, 0),
    [chapters]
  );
  const selectedSubTopics = useMemo(
    () =>
      chapters.reduce(
        (acc, ch) => acc + ch.subTopics.filter((s) => s.selected).length,
        0
      ),
    [chapters]
  );
  const allSelected = selectedSubTopics === totalSubTopics;

  // Detect which quick preset is currently exclusively active
  const activePreset: PresetId | null = useMemo(() => {
    if (selectedSubTopics === totalSubTopics) return 'ALL';
    if (selectedSubTopics === 0) return null;
    for (const sec of CATEGORY_SECTIONS) {
      const match = chapters.every((ch) =>
        ch.category === sec.key
          ? ch.subTopics.every((s) => s.selected)
          : ch.subTopics.every((s) => !s.selected)
      );
      if (match) return sec.key;
    }
    return null;
  }, [chapters, selectedSubTopics, totalSubTopics]);

  const handlePressPreset = (preset: PresetId) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    if (preset === 'ALL') {
      onSetAllTopics(true);
      return;
    }
    if (onSetCategory) {
      onSetCategory(preset);
    }
  };

  const handleToggleExpand = (chapterId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedChapterId((prev) => (prev === chapterId ? null : chapterId));
  };

  const hairlineColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';

  const tileOffBg = theme.isDark
    ? 'rgba(255, 255, 255, 0.025)'
    : 'rgba(30, 27, 24, 0.025)';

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

          {/* Swipe Handle + Clean Header */}
          <View {...handlePanResponder.panHandlers} style={styles.dragArea}>
            <View
              style={[styles.handlePill, { backgroundColor: theme.border }]}
            />

            <View style={styles.sheetHeader}>
              <View style={styles.titleRow}>
                <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                  Topics
                </Text>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor:
                        selectedSubTopics === 0
                          ? theme.isDark
                            ? 'rgba(168, 88, 79, 0.22)'
                            : 'rgba(148, 76, 68, 0.12)'
                          : theme.surface,
                      borderColor:
                        selectedSubTopics === 0
                          ? theme.accentCrimson
                          : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      {
                        color:
                          selectedSubTopics === 0
                            ? theme.accentCrimson
                            : theme.textSecondary,
                      },
                    ]}
                  >
                    {selectedSubTopics}/{totalSubTopics}
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                onPress={() => onSetAllTopics(!allSelected)}
                activeOpacity={0.65}
                hitSlop={10}
              >
                <Text
                  style={[styles.actionLink, { color: theme.textSecondary }]}
                >
                  {allSelected ? 'Clear all' : 'Select all'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 1-Tap Category Quick Presets */}
          <View style={styles.presetRow}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.presetScrollContent}
            >
              {([{ key: 'ALL' as PresetId, short: 'All Maths' }, ...CATEGORY_SECTIONS]).map(
                (item) => {
                  const isActive = activePreset === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.presetPill,
                        {
                          backgroundColor: isActive
                            ? theme.activePillBg
                            : theme.surface,
                          borderColor: isActive
                            ? theme.activePillBg
                            : theme.border,
                        },
                      ]}
                      onPress={() => handlePressPreset(item.key)}
                      activeOpacity={0.72}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          {
                            color: isActive
                              ? theme.activePillText
                              : theme.textSecondary,
                          },
                          isActive && styles.presetPillTextActive,
                        ]}
                      >
                        {item.short}
                      </Text>
                    </TouchableOpacity>
                  );
                }
              )}
            </ScrollView>
          </View>

          <View style={[styles.divider, { backgroundColor: hairlineColor }]} />

          {/* Fast 2-Column Visual Chapter Grid with Inline Sub-Topic Chip Drawers */}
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
              const rows = chunkPairs(sectionChapters);

              return (
                <View key={section.key}>
                  <Text
                    style={[
                      styles.sectionLabel,
                      { color: theme.textMuted },
                      secIdx > 0 && styles.sectionLabelSpaced,
                    ]}
                  >
                    {section.title}
                  </Text>

                  <View style={styles.gridRows}>
                    {rows.map((pair, rIdx) => {
                      const expandedInRow = pair.find(
                        (ch) => ch.id === expandedChapterId
                      );

                      return (
                        <View key={`${section.key}-r-${rIdx}`} style={styles.rowGroup}>
                          <View style={styles.tileRow}>
                            {pair.map((chapter) => {
                              const activeCount = chapter.subTopics.filter(
                                (s) => s.selected
                              ).length;
                              const totalCount = chapter.subTopics.length;
                              const allOn = activeCount === totalCount;
                              const someOn =
                                activeCount > 0 && activeCount < totalCount;
                              const isExpanded =
                                expandedChapterId === chapter.id;

                              const tileBg = allOn
                                ? theme.surfaceElevated
                                : someOn
                                  ? theme.surface
                                  : tileOffBg;
                              const tileBorder = allOn
                                ? theme.isDark
                                  ? 'rgba(247, 245, 242, 0.3)'
                                  : 'rgba(30, 27, 24, 0.32)'
                                : someOn
                                  ? theme.accentWarm
                                  : theme.border;

                              return (
                                <Pressable
                                  key={chapter.id}
                                  style={[
                                    styles.chapterTile,
                                    {
                                      backgroundColor: tileBg,
                                      borderColor: isExpanded
                                        ? theme.accentCrimson
                                        : tileBorder,
                                    },
                                  ]}
                                  onPress={() => onToggleChapter(chapter.id)}
                                  accessibilityRole="button"
                                  accessibilityState={{
                                    selected: activeCount > 0,
                                  }}
                                >
                                  {/* Top Row: Chapter Name + Status Check Dot */}
                                  <View style={styles.tileTopRow}>
                                    <Text
                                      style={[
                                        styles.tileTitle,
                                        {
                                          color:
                                            activeCount > 0
                                              ? theme.textPrimary
                                              : theme.textMuted,
                                        },
                                      ]}
                                      numberOfLines={1}
                                      adjustsFontSizeToFit
                                      minimumFontScale={0.86}
                                    >
                                      {SHORT_CHAPTER_LABELS[chapter.id] ??
                                        chapter.name}
                                    </Text>

                                    <View
                                      style={[
                                        styles.statusCircle,
                                        {
                                          borderColor: allOn
                                            ? theme.activePillBg
                                            : someOn
                                              ? theme.accentWarm
                                              : theme.border,
                                          backgroundColor: allOn
                                            ? theme.activePillBg
                                            : 'transparent',
                                        },
                                      ]}
                                    >
                                      {allOn ? (
                                        <CheckIcon
                                          size={10}
                                          color={theme.activePillText}
                                          strokeWidth={3}
                                        />
                                      ) : someOn ? (
                                        <View
                                          style={[
                                            styles.partialDash,
                                            {
                                              backgroundColor: theme.accentWarm,
                                            },
                                          ]}
                                        />
                                      ) : null}
                                    </View>
                                  </View>

                                  {/* Bottom Row: Compact Fraction + Sub-Topic Expand Trigger */}
                                  <View style={styles.tileBottomRow}>
                                    <Text
                                      style={[
                                        styles.tileFraction,
                                        {
                                          color: allOn
                                            ? theme.textSecondary
                                            : someOn
                                              ? theme.accentWarm
                                              : theme.textMuted,
                                        },
                                      ]}
                                    >
                                      {activeCount}/{totalCount} topics
                                    </Text>

                                    <TouchableOpacity
                                      style={[
                                        styles.expandChip,
                                        {
                                          backgroundColor: isExpanded
                                            ? theme.isDark
                                              ? 'rgba(168, 88, 79, 0.22)'
                                              : 'rgba(148, 76, 68, 0.12)'
                                            : theme.isDark
                                              ? 'rgba(255, 255, 255, 0.06)'
                                              : 'rgba(30, 27, 24, 0.06)',
                                        },
                                      ]}
                                      onPress={() =>
                                        handleToggleExpand(chapter.id)
                                      }
                                      hitSlop={8}
                                      activeOpacity={0.7}
                                      accessibilityLabel={`Filter sub-topics inside ${chapter.name}`}
                                    >
                                      <View
                                        style={
                                          isExpanded
                                            ? styles.chevronOpen
                                            : undefined
                                        }
                                      >
                                        <ChevronDownIcon
                                          size={11}
                                          color={
                                            isExpanded
                                              ? theme.accentCrimson
                                              : theme.textSecondary
                                          }
                                          strokeWidth={2.2}
                                        />
                                      </View>
                                    </TouchableOpacity>
                                  </View>
                                </Pressable>
                              );
                            })}

                            {/* Keep odd final chapter half-width symmetrically */}
                            {pair.length === 1 ? (
                              <View style={styles.tileSpacer} />
                            ) : null}
                          </View>

                          {/* Inline Sub-Topic Chip Drawer directly beneath the tapped row */}
                          {expandedInRow ? (
                            <View
                              style={[
                                styles.subChipDrawer,
                                {
                                  backgroundColor: theme.surface,
                                  borderColor: theme.border,
                                },
                              ]}
                            >
                              <Text
                                style={[
                                  styles.drawerHeading,
                                  { color: theme.textMuted },
                                ]}
                              >
                                {expandedInRow.name.toUpperCase()}
                              </Text>

                              <View style={styles.chipsWrap}>
                                {expandedInRow.subTopics.map((sub) => (
                                  <TouchableOpacity
                                    key={sub.id}
                                    style={[
                                      styles.subChip,
                                      {
                                        backgroundColor: sub.selected
                                          ? theme.activePillBg
                                          : 'transparent',
                                        borderColor: sub.selected
                                          ? theme.activePillBg
                                          : theme.border,
                                      },
                                    ]}
                                    onPress={() =>
                                      onToggleSubTopic(expandedInRow.id, sub.id)
                                    }
                                    activeOpacity={0.72}
                                  >
                                    {sub.selected ? (
                                      <CheckIcon
                                        size={10}
                                        color={theme.activePillText}
                                        strokeWidth={2.8}
                                      />
                                    ) : null}
                                    <Text
                                      style={[
                                        styles.subChipText,
                                        {
                                          color: sub.selected
                                            ? theme.activePillText
                                            : theme.textSecondary,
                                        },
                                      ]}
                                    >
                                      {sub.name}
                                    </Text>
                                  </TouchableOpacity>
                                ))}
                              </View>
                            </View>
                          ) : null}
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Clean Sticky Footer Bar */}
          <View
            style={[
              styles.footerBar,
              {
                borderTopColor: hairlineColor,
                paddingBottom: Math.max(insets.bottom, 14),
                backgroundColor: theme.bgEdge,
              },
            ]}
          >
            <Text
              style={[
                styles.footerStatus,
                {
                  color:
                    selectedSubTopics === 0
                      ? theme.accentCrimson
                      : theme.textSecondary,
                },
              ]}
            >
              {selectedSubTopics === 0
                ? 'Select at least 1 topic'
                : `${selectedSubTopics} sub-topics active`}
            </Text>

            <TouchableOpacity
              style={[
                styles.doneButton,
                { backgroundColor: theme.activePillBg },
              ]}
              onPress={animateClose}
              activeOpacity={0.8}
            >
              <Text
                style={[styles.doneButtonText, { color: theme.activePillText }]}
              >
                Done
              </Text>
            </TouchableOpacity>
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
    paddingHorizontal: 20,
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
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  sheetTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  countBadge: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
  },
  countBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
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
    paddingHorizontal: 20,
    gap: 7,
  },
  presetPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  presetPillText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  presetPillTextActive: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  divider: {
    height: 1,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
    marginBottom: 8,
  },
  sectionLabelSpaced: {
    marginTop: 18,
  },
  gridRows: {
    gap: 8,
  },
  rowGroup: {
    gap: 8,
  },
  tileRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tileSpacer: {
    flex: 1,
  },
  chapterTile: {
    flex: 1,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    justifyContent: 'space-between',
    gap: 8,
  },
  tileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  tileTitle: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    lineHeight: 17,
    letterSpacing: -0.2,
  },
  statusCircle: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  partialDash: {
    width: 7,
    height: 2,
    borderRadius: 1,
  },
  tileBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tileFraction: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  expandChip: {
    width: 22,
    height: 20,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronOpen: {
    transform: [{ rotate: '180deg' }],
  },
  subChipDrawer: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 9,
  },
  drawerHeading: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  subChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
  },
  subChipText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  footerStatus: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  doneButton: {
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 10,
  },
  doneButtonText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
});
