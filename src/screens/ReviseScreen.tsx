import React, { useCallback, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Bookmark, Check, Clock } from 'lucide-react-native';
import { MathText } from '../components/MathText';
import { ClearQueueModal } from '../components/revise/ClearQueueModal';
import { SutraFlashcardDeck } from '../components/revise/SutraFlashcardDeck';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';
import {
  getReviseSnapshot,
  markMistakeCleared,
  ReviseMistakeItem,
  setFormulaMastered,
  toggleMistakeSaved,
} from '../utils/reviseStore';

type ReviseTab = 'mistakes' | 'formulas';
type MistakeFilter = 'All' | 'Wrong' | 'Slow' | 'Saved';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface ReviseScreenProps {
  theme: ThemePalette;
  onDueCountChange?: (count: number) => void;
}

/**
 * Clean, immediately understandable Mistakes Notebook:
 * Each card shows the real PYQ, what the student picked vs. the right answer
 * (or time taken vs. target), and the 1-line lesson — zero cryptic jargon!
 * Tapping any card opens a guided error walkthrough (not a blind quiz).
 */
export function ReviseScreen({ theme, onDueCountChange }: ReviseScreenProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;

  const [subTab, setSubTab] = useState<ReviseTab>('mistakes');
  const [filter, setFilter] = useState<MistakeFilter>('All');
  const [snapshot, setSnapshot] = useState(() => getReviseSnapshot());
  const [reviewState, setReviewState] = useState<{
    open: boolean;
    items: ReviseMistakeItem[];
    initialIndex: number;
  }>({ open: false, items: [], initialIndex: 0 });

  const refreshSnapshot = useCallback(() => {
    const next = getReviseSnapshot();
    setSnapshot(next);
    onDueCountChange?.(next.dueItems.length);
  }, [onDueCountChange]);

  const dueCount = snapshot.dueItems.length;
  const savedCount = useMemo(
    () => snapshot.dueItems.filter((i) => i.saved).length,
    [snapshot.dueItems]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'Wrong') {
      return snapshot.dueItems.filter((i) => i.reason === 'wrong');
    }
    if (filter === 'Slow') {
      return snapshot.dueItems.filter((i) => i.reason === 'slow');
    }
    if (filter === 'Saved') {
      return snapshot.dueItems.filter((i) => i.saved);
    }
    return snapshot.dueItems;
  }, [filter, snapshot.dueItems]);

  const surface = isDark
    ? 'rgba(20, 20, 24, 0.82)'
    : 'rgba(250, 248, 244, 0.9)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const crimson = isDark ? '#C86D63' : '#9E473D';
  const amber = isDark ? '#D9A441' : '#B47A16';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';

  const filterChips: { key: MistakeFilter; label: string }[] = [
    { key: 'All', label: `All (${dueCount})` },
    { key: 'Wrong', label: `Wrong (${snapshot.wrongCount})` },
    { key: 'Slow', label: `Slow (${snapshot.slowCount})` },
    { key: 'Saved', label: `Saved (${savedCount})` },
  ];

  const handleOpenReview = (items: ReviseMistakeItem[], initialIndex: number) => {
    if (items.length === 0) return;
    hapticMedium();
    setReviewState({ open: true, items, initialIndex });
  };

  const handleMarkCleared = useCallback(
    (questionId: string) => {
      markMistakeCleared(questionId);
      refreshSnapshot();
    },
    [refreshSnapshot]
  );

  const handleToggleSave = useCallback(
    (questionId: string) => {
      toggleMistakeSaved(questionId);
      refreshSnapshot();
      setReviewState((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.question.id === questionId
            ? { ...item, saved: !item.saved }
            : item
        ),
      }));
    },
    [refreshSnapshot]
  );

  const handleSetMastered = useCallback(
    (formulaId: string, mastered: boolean) => {
      setFormulaMastered(formulaId, mastered);
      refreshSnapshot();
    },
    [refreshSnapshot]
  );

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 14) + 6,
          paddingBottom: 8,
        },
      ]}
    >
      {/* 1. Plain, Unmistakable Header */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          Mistakes
        </Text>
        <View
          style={[
            styles.fixedPill,
            { backgroundColor: surface, borderColor: border },
          ]}
        >
          <Text style={[styles.fixedText, { color: theme.textSecondary }]}>
            {`${snapshot.clearedTotal} fixed`}
          </Text>
        </View>
      </View>

      {/* 2. Clean 2-way toggle */}
      <View
        style={[
          styles.segmentedTrack,
          { backgroundColor: surface, borderColor: border },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            hapticLight();
            setSubTab('mistakes');
          }}
          style={[
            styles.segmentBtn,
            subTab === 'mistakes' && {
              backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
            },
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  subTab === 'mistakes'
                    ? isDark
                      ? '#141215'
                      : '#FAF8F4'
                    : theme.textSecondary,
              },
            ]}
          >
            {`To Fix (${dueCount})`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            hapticLight();
            setSubTab('formulas');
          }}
          style={[
            styles.segmentBtn,
            subTab === 'formulas' && {
              backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
            },
          ]}
        >
          <Text
            style={[
              styles.segmentText,
              {
                color:
                  subTab === 'formulas'
                    ? isDark
                      ? '#141215'
                      : '#FAF8F4'
                    : theme.textSecondary,
              },
            ]}
          >
            Formulas
          </Text>
        </TouchableOpacity>
      </View>

      {subTab === 'mistakes' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 3. Clear 1-Line Focus Bar (replaces confusing KPI dashboard) */}
          {dueCount > 0 ? (
            <View
              style={[
                styles.summaryBar,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <View style={styles.summaryLeft}>
                <Text style={[styles.summaryTitle, { color: theme.textPrimary }]}>
                  {`${dueCount} questions to learn`}
                </Text>
                <Text style={[styles.summaryMeta, { color: theme.textSecondary }]}>
                  <Text style={{ color: crimson }}>
                    {`${snapshot.wrongCount} wrong`}
                  </Text>
                  {'  ·  '}
                  <Text style={{ color: amber }}>
                    {`${snapshot.slowCount} too slow`}
                  </Text>
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.84}
                onPress={() =>
                  handleOpenReview(
                    filteredItems.length > 0 ? filteredItems : snapshot.dueItems,
                    0
                  )
                }
                style={[
                  styles.reviewBtn,
                  { backgroundColor: isDark ? '#F4F0E8' : '#1E1B18' },
                ]}
              >
                <Text
                  style={[
                    styles.reviewBtnText,
                    { color: isDark ? '#141215' : '#FAF8F4' },
                  ]}
                >
                  Review
                </Text>
                <ArrowRight
                  size={13}
                  color={isDark ? '#141215' : '#FAF8F4'}
                  strokeWidth={2.6}
                />
              </TouchableOpacity>
            </View>
          ) : null}

          {/* 4. Filter chips with live counts */}
          {dueCount > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {filterChips.map((chip) => {
                const active = chip.key === filter;
                return (
                  <TouchableOpacity
                    key={chip.key}
                    onPress={() => {
                      hapticLight();
                      setFilter(chip.key);
                    }}
                    style={[
                      styles.filterChip,
                      {
                        backgroundColor: active
                          ? isDark
                            ? '#27272E'
                            : '#1E1B18'
                          : surface,
                        borderColor: active
                          ? isDark
                            ? 'rgba(255,255,255,0.2)'
                            : 'transparent'
                          : border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        { color: active ? '#FAF8F4' : theme.textSecondary },
                      ]}
                    >
                      {chip.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {/* 5. Rich Scannable Mistake Cards (Real Question + What Went Wrong + Lesson) */}
          {dueCount === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <View
                style={[
                  styles.emptyCheckCircle,
                  {
                    backgroundColor: isDark
                      ? 'rgba(76, 154, 122, 0.16)'
                      : 'rgba(45, 110, 82, 0.12)',
                  },
                ]}
              >
                <Check size={24} color={emerald} strokeWidth={2.6} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                All mistakes fixed
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Any wrong or slow questions from tests will show up here so you never repeat them.
              </Text>
            </View>
          ) : filteredItems.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                {`No ${filter.toLowerCase()} mistakes`}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Tap All to see the rest of your queue.
              </Text>
            </View>
          ) : (
            filteredItems.map((item, idx) => {
              const q = item.question;
              const isWrong = item.reason === 'wrong';
              const pickedIdx =
                typeof item.pickedOptionIndex === 'number' &&
                item.pickedOptionIndex !== q.correctIndex
                  ? item.pickedOptionIndex
                  : (q.correctIndex + 1) % 4;

              return (
                <Pressable
                  key={item.question.id}
                  onPress={() => handleOpenReview(filteredItems, idx)}
                  style={({ pressed }) => [
                    styles.mistakeCard,
                    {
                      backgroundColor: surface,
                      borderColor: border,
                      opacity: pressed ? 0.84 : 1,
                    },
                  ]}
                >
                  {/* Top row: Topic + Wrong/Slow badge + Bookmark */}
                  <View style={styles.cardTop}>
                    <View style={styles.cardTopLeft}>
                      <Text style={[styles.topicTag, { color: theme.textMuted }]}>
                        {q.topic}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isWrong
                              ? 'rgba(200, 109, 99, 0.14)'
                              : 'rgba(217, 164, 65, 0.14)',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusText,
                            { color: isWrong ? crimson : amber },
                          ]}
                        >
                          {isWrong
                            ? 'Wrong'
                            : `Took ${item.timeSpentSec}s`}
                        </Text>
                      </View>
                    </View>

                    <TouchableOpacity
                      onPress={() => {
                        hapticLight();
                        handleToggleSave(q.id);
                      }}
                      hitSlop={10}
                    >
                      <Bookmark
                        size={15}
                        color={item.saved ? amber : theme.textMuted}
                        fill={item.saved ? amber : 'none'}
                        strokeWidth={2.2}
                      />
                    </TouchableOpacity>
                  </View>

                  {/* Actual PYQ Question Preview */}
                  <View style={styles.promptWrap}>
                    <MathText
                      text={q.prompt.ENG}
                      color={theme.textPrimary}
                      fontSize={15}
                      lineHeight={22}
                    />
                  </View>

                  {/* Instant "You picked → Answer" OR "Time → Target" strip */}
                  {isWrong ? (
                    <View style={styles.diffStrip}>
                      <View
                        style={[
                          styles.diffPill,
                          {
                            backgroundColor: isDark
                              ? 'rgba(200, 109, 99, 0.1)'
                              : 'rgba(158, 71, 61, 0.08)',
                          },
                        ]}
                      >
                        <Text style={[styles.diffPrefix, { color: crimson }]}>
                          {`You ${OPTION_LETTERS[pickedIdx]}:`}
                        </Text>
                        <MathText
                          text={q.options[pickedIdx]}
                          color={crimson}
                          fontSize={13}
                          lineHeight={18}
                          mathMode
                        />
                      </View>

                      <ArrowRight
                        size={12}
                        color={theme.textMuted}
                        strokeWidth={2.2}
                      />

                      <View
                        style={[
                          styles.diffPill,
                          {
                            backgroundColor: isDark
                              ? 'rgba(76, 154, 122, 0.11)'
                              : 'rgba(45, 110, 82, 0.09)',
                          },
                        ]}
                      >
                        <Text style={[styles.diffPrefix, { color: emerald }]}>
                          {`Ans ${OPTION_LETTERS[q.correctIndex]}:`}
                        </Text>
                        <MathText
                          text={q.options[q.correctIndex]}
                          color={emerald}
                          fontSize={13}
                          lineHeight={18}
                          mathMode
                        />
                      </View>
                    </View>
                  ) : (
                    <View style={styles.diffStrip}>
                      <View
                        style={[
                          styles.diffPill,
                          {
                            backgroundColor: isDark
                              ? 'rgba(217, 164, 65, 0.1)'
                              : 'rgba(180, 122, 22, 0.08)',
                          },
                        ]}
                      >
                        <Clock size={11} color={amber} strokeWidth={2.4} />
                        <Text style={[styles.diffPrefix, { color: amber }]}>
                          {`${item.timeSpentSec}s spent`}
                        </Text>
                      </View>

                      <ArrowRight
                        size={12}
                        color={theme.textMuted}
                        strokeWidth={2.2}
                      />

                      <View
                        style={[
                          styles.diffPill,
                          {
                            backgroundColor: isDark
                              ? 'rgba(76, 154, 122, 0.11)'
                              : 'rgba(45, 110, 82, 0.09)',
                          },
                        ]}
                      >
                        <Text style={[styles.diffPrefix, { color: emerald }]}>
                          {`Trick takes ~${q.topperSeconds}s`}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* 1-line Lesson + Clear Tap Action */}
                  <View style={styles.cardFooter}>
                    <Text
                      style={[styles.lessonText, { color: theme.textSecondary }]}
                      numberOfLines={1}
                    >
                      {item.patternTag}
                    </Text>
                    <Text style={[styles.learnLink, { color: emerald }]}>
                      Learn →
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollView>
      ) : (
        <View style={styles.formulasHost}>
          <SutraFlashcardDeck
            theme={theme}
            masteredIds={snapshot.masteredFormulaIds}
            onSetMastered={handleSetMastered}
          />
        </View>
      )}

      <ClearQueueModal
        key={`${reviewState.open}-${reviewState.initialIndex}`}
        visible={reviewState.open}
        items={reviewState.items}
        initialIndex={reviewState.initialIndex}
        theme={theme}
        onMarkCleared={handleMarkCleared}
        onToggleSave={handleToggleSave}
        onClose={() =>
          setReviewState((prev) => ({ ...prev, open: false }))
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 18,
    gap: 11,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
    lineHeight: 32,
  },
  fixedPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  fixedText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 13,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8.5,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    gap: 11,
    paddingBottom: 10,
  },
  summaryBar: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryLeft: {
    flex: 1,
    gap: 2,
  },
  summaryTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  summaryMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  reviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 11,
  },
  reviewBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  filterRow: {
    gap: 8,
    paddingVertical: 1,
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 6.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  mistakeCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 13,
    gap: 9,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  topicTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    fontVariant: ['tabular-nums'],
  },
  promptWrap: {
    paddingRight: 4,
  },
  diffStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 7,
  },
  diffPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  diffPrefix: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 1,
  },
  lessonText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  learnLink: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
  },
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 34,
    alignItems: 'center',
    gap: 8,
  },
  emptyCheckCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  formulasHost: {
    flex: 1,
  },
});
