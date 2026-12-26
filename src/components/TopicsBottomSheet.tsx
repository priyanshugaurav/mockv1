import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Dimensions,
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

const CATEGORY_SECTIONS: { key: MathsCategory; title: string }[] = [
  { key: 'ARITHMETIC', title: 'ARITHMETIC' },
  { key: 'ADVANCE', title: 'ADVANCE MATHS' },
  { key: 'MISC', title: 'DI & STATISTICS' },
];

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
              ? theme.textSecondary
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
          style={[
            styles.partialDash,
            { backgroundColor: theme.textSecondary },
          ]}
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
  onClose: () => void;
  theme: ThemePalette;
}

/**
 * Minimal hairline-separated accordion bottom sheet for SSC CGL Maths chapters & sub-topics.
 */
export function TopicsBottomSheet({
  visible,
  chapters,
  onToggleChapter,
  onToggleSubTopic,
  onSetAllTopics,
  onClose,
  theme,
}: TopicsBottomSheetProps) {
  const insets = useSafeAreaInsets();
  const sheetHeight = Math.round(Dimensions.get('window').height * 0.62);

  const [mounted, setMounted] = useState(visible);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({
    'ch-num': true,
  });

  const [backdropOpacity] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(sheetHeight));

  if (visible && !mounted) {
    setMounted(true);
  }

  const animateClose = useCallback(() => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: sheetHeight,
        duration: 220,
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
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          damping: 22,
          stiffness: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else if (mounted) {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: sheetHeight,
          duration: 220,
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

  const toggleExpand = (chapterId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedIds((prev) => ({
      ...prev,
      [chapterId]: !prev[chapterId],
    }));
  };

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

  const hairlineColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';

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
                  Maths
                </Text>
                <Text style={[styles.sheetCount, { color: theme.textMuted }]}>
                  {selectedSubTopics}/{totalSubTopics}
                </Text>
              </View>

              <View style={styles.headerActions}>
                <TouchableOpacity
                  onPress={() => onSetAllTopics(!allSelected)}
                  activeOpacity={0.65}
                  hitSlop={8}
                >
                  <Text
                    style={[
                      styles.actionLink,
                      { color: theme.textSecondary },
                    ]}
                  >
                    {allSelected ? 'Clear' : 'All'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={animateClose}
                  activeOpacity={0.65}
                  hitSlop={8}
                >
                  <Text
                    style={[
                      styles.doneLink,
                      { color: theme.textPrimary },
                    ]}
                  >
                    Done
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          <View style={[styles.divider, { backgroundColor: hairlineColor }]} />

          {/* Clean Hairline Accordion List */}
          <ScrollView
            style={styles.scrollList}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 20) + 12 },
            ]}
            showsVerticalScrollIndicator={false}
          >
            {CATEGORY_SECTIONS.map((section, secIdx) => {
              const sectionChapters = chapters.filter(
                (c) => c.category === section.key
              );
              if (sectionChapters.length === 0) return null;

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

                  {sectionChapters.map((chapter) => {
                    const activeCount = chapter.subTopics.filter(
                      (s) => s.selected
                    ).length;
                    const totalCount = chapter.subTopics.length;
                    const allOn = activeCount === totalCount;
                    const someOn = activeCount > 0 && activeCount < totalCount;
                    const isExpanded = Boolean(expandedIds[chapter.id]);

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
                            activeOpacity={0.65}
                          >
                            <View
                              style={[
                                styles.chevronWrap,
                                isExpanded && styles.chevronExpanded,
                              ]}
                            >
                              <ChevronDownIcon
                                size={14}
                                color={theme.textMuted}
                                strokeWidth={2}
                              />
                            </View>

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
                            >
                              {chapter.name}
                            </Text>

                            <Text
                              style={[
                                styles.fractionText,
                                { color: theme.textMuted },
                              ]}
                            >
                              {activeCount}/{totalCount}
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            onPress={() => onToggleChapter(chapter.id)}
                            activeOpacity={0.7}
                            hitSlop={10}
                          >
                            <MinimalCheck
                              checked={allOn}
                              partial={someOn}
                              size={20}
                              theme={theme}
                            />
                          </TouchableOpacity>
                        </View>

                        {isExpanded ? (
                          <View
                            style={[
                              styles.subTopicsContainer,
                              { borderLeftColor: hairlineColor },
                            ]}
                          >
                            {chapter.subTopics.map((sub) => (
                              <TouchableOpacity
                                key={sub.id}
                                style={styles.subTopicRow}
                                onPress={() =>
                                  onToggleSubTopic(chapter.id, sub.id)
                                }
                                activeOpacity={0.65}
                              >
                                <Text
                                  style={[
                                    styles.subTopicName,
                                    {
                                      color: sub.selected
                                        ? theme.textSecondary
                                        : theme.textMuted,
                                    },
                                  ]}
                                >
                                  {sub.name}
                                </Text>
                                <MinimalCheck
                                  checked={sub.selected}
                                  size={17}
                                  theme={theme}
                                />
                              </TouchableOpacity>
                            ))}
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              );
            })}
          </ScrollView>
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
    backgroundColor: 'rgba(10, 10, 12, 0.5)',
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
    paddingBottom: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  handlePill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginBottom: 14,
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
    fontSize: 22,
    letterSpacing: -0.5,
  },
  sheetCount: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  actionLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  doneLink: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  divider: {
    height: 1,
  },
  scrollList: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 14,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  sectionLabelSpaced: {
    marginTop: 20,
  },
  chapterBlock: {
    borderBottomWidth: 1,
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 15,
    gap: 12,
  },
  chapterLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chevronWrap: {
    transform: [{ rotate: '-90deg' }],
  },
  chevronExpanded: {
    transform: [{ rotate: '0deg' }],
  },
  chapterName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 15,
    letterSpacing: -0.2,
    flexShrink: 1,
  },
  fractionText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  subTopicsContainer: {
    marginLeft: 7,
    paddingLeft: 18,
    marginBottom: 10,
    borderLeftWidth: 1,
  },
  subTopicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 9,
    gap: 12,
  },
  subTopicName: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    lineHeight: 18,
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
});
