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
import { ArrowRight, Bookmark, Check, Clock, Play } from 'lucide-react-native';
import { MathText } from '../components/MathText';
import { ClearQueueModal } from '../components/revise/ClearQueueModal';
import { SimilarReelModal } from '../components/revise/SimilarReelModal';
import { SutraFlashcardDeck } from '../components/revise/SutraFlashcardDeck';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';
import {
  getReviseSnapshot,
  markMistakeCleared,
  resetClearedMistakes,
  ReviseMistakeItem,
  setFormulaMastered,
  toggleMistakeSaved,
} from '../utils/reviseStore';
import {
  buildPlayAllSimilarQueue,
  buildSimilarSetForMistake,
  SimilarReelItem,
} from '../utils/similarQuestionGenerator';

type ReviseTab = 'mistakes' | 'formulas';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

interface ReviseScreenProps {
  theme: ThemePalette;
  onDueCountChange?: (count: number) => void;
}

interface WeakChapterRow {
  topic: string;
  count: number;
  wrong: number;
  slow: number;
}

/**
 * Mistakes tab focused on diagnosing weak chapters & fixing patterns by action:
 * 1. Weak Topics & Chapters strip (sorted weakest-first; tap to filter)
 * 2. "Play All (5-5)" bar — runs every mistake + 4 similar twins in a scrollable MCQ Reel
 * 3. Scannable Mistake Cards showing the exact question, You vs Ans, and a "Solve 5 Similar →" CTA
 *    (tapping the card body still opens the guided "What went wrong" walkthrough)
 */
export function ReviseScreen({ theme, onDueCountChange }: ReviseScreenProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;

  const [subTab, setSubTab] = useState<ReviseTab>('mistakes');
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [snapshot, setSnapshot] = useState(() => getReviseSnapshot());

  const [reviewState, setReviewState] = useState<{
    open: boolean;
    items: ReviseMistakeItem[];
    initialIndex: number;
  }>({ open: false, items: [], initialIndex: 0 });

  const [reelItems, setReelItems] = useState<SimilarReelItem[]>([]);
  const [reelOpen, setReelOpen] = useState(false);

  const refreshSnapshot = useCallback(() => {
    const next = getReviseSnapshot();
    setSnapshot(next);
    onDueCountChange?.(next.dueItems.length);
  }, [onDueCountChange]);

  const dueCount = snapshot.dueItems.length;

  // Aggregate weak topics/chapters sorted by mistake count (wrong weighted higher)
  const weakChapters = useMemo<WeakChapterRow[]>(() => {
    const map = new Map<string, WeakChapterRow>();
    for (const item of snapshot.dueItems) {
      const t = item.question.topic;
      const cur = map.get(t) ?? { topic: t, count: 0, wrong: 0, slow: 0 };
      cur.count += 1;
      if (item.reason === 'wrong') cur.wrong += 1;
      else cur.slow += 1;
      map.set(t, cur);
    }
    return Array.from(map.values()).sort(
      (a, b) => b.wrong * 2 + b.slow - (a.wrong * 2 + a.slow)
    );
  }, [snapshot.dueItems]);

  const maxWeakWeight = Math.max(
    1,
    ...weakChapters.map((w) => w.wrong * 2 + w.slow)
  );

  const filteredItems = useMemo(() => {
    if (selectedTopic === 'ALL') return snapshot.dueItems;
    return snapshot.dueItems.filter((i) => i.question.topic === selectedTopic);
  }, [selectedTopic, snapshot.dueItems]);

  const surface = isDark
    ? 'rgba(20, 20, 24, 0.82)'
    : 'rgba(250, 248, 244, 0.9)';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const crimson = isDark ? '#C86D63' : '#9E473D';
  const amber = isDark ? '#D9A441' : '#B47A16';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';

  const handleOpenWalkthrough = (
    items: ReviseMistakeItem[],
    initialIndex: number
  ) => {
    if (items.length === 0) return;
    hapticLight();
    setReviewState({ open: true, items, initialIndex });
  };

  const handleSolveSimilarFive = (item: ReviseMistakeItem) => {
    hapticMedium();
    setReelItems(buildSimilarSetForMistake(item));
    setReelOpen(true);
  };

  const handlePlayAll = () => {
    const source =
      filteredItems.length > 0 ? filteredItems : snapshot.dueItems;
    if (source.length === 0) return;
    hapticMedium();
    setReelItems(buildPlayAllSimilarQueue(source));
    setReelOpen(true);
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
      {/* 1. Header */}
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

      {/* 2. 2-way toggle */}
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
          {/* 3. Play All (5-5-5 similar sets) Action Card */}
          {dueCount > 0 ? (
            <View
              style={[
                styles.playAllCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <View style={styles.playAllLeft}>
                <Text style={[styles.playAllKicker, { color: emerald }]}>
                  {`${filteredItems.length} WEAK PATTERNS · ${filteredItems.length * 5} Qs`}
                </Text>
                <Text style={[styles.playAllTitle, { color: theme.textPrimary }]}>
                  Fix all in sets of 5
                </Text>
                <Text style={[styles.playAllSub, { color: theme.textSecondary }]}>
                  Your mistake first, then 4 similar twins
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.84}
                onPress={handlePlayAll}
                style={[
                  styles.playAllBtn,
                  { backgroundColor: isDark ? '#F4F0E8' : '#1E1B18' },
                ]}
              >
                <Play
                  size={12}
                  color={isDark ? '#141215' : '#FAF8F4'}
                  fill={isDark ? '#141215' : '#FAF8F4'}
                />
                <Text
                  style={[
                    styles.playAllBtnText,
                    { color: isDark ? '#141215' : '#FAF8F4' },
                  ]}
                >
                  Play All
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* 4. Weak Topics & Chapters (tap to filter) */}
          {weakChapters.length > 0 ? (
            <View style={styles.weakSection}>
              <View style={styles.weakHeader}>
                <Text style={[styles.weakTitle, { color: theme.textMuted }]}>
                  WEAK CHAPTERS
                </Text>
                {selectedTopic !== 'ALL' ? (
                  <TouchableOpacity
                    onPress={() => {
                      hapticLight();
                      setSelectedTopic('ALL');
                    }}
                    hitSlop={8}
                  >
                    <Text style={[styles.clearFilterText, { color: emerald }]}>
                      Show all
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.weakScroll}
              >
                <TouchableOpacity
                  onPress={() => {
                    hapticLight();
                    setSelectedTopic('ALL');
                  }}
                  style={[
                    styles.weakChip,
                    {
                      backgroundColor:
                        selectedTopic === 'ALL'
                          ? isDark
                            ? '#27272E'
                            : '#1E1B18'
                          : surface,
                      borderColor:
                        selectedTopic === 'ALL'
                          ? isDark
                            ? 'rgba(255,255,255,0.22)'
                            : 'transparent'
                          : border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.weakChipName,
                      {
                        color:
                          selectedTopic === 'ALL'
                            ? '#FAF8F4'
                            : theme.textPrimary,
                      },
                    ]}
                  >
                    All
                  </Text>
                  <Text
                    style={[
                      styles.weakChipCount,
                      {
                        color:
                          selectedTopic === 'ALL'
                            ? '#C8C4BE'
                            : theme.textMuted,
                      },
                    ]}
                  >
                    {dueCount}
                  </Text>
                </TouchableOpacity>

                {weakChapters.map((ch) => {
                  const active = selectedTopic === ch.topic;
                  const weight = ch.wrong * 2 + ch.slow;
                  const barPct = Math.round((weight / maxWeakWeight) * 100);
                  const barColor = ch.wrong > 0 ? crimson : amber;

                  return (
                    <TouchableOpacity
                      key={ch.topic}
                      onPress={() => {
                        hapticLight();
                        setSelectedTopic(active ? 'ALL' : ch.topic);
                      }}
                      style={[
                        styles.weakChipCard,
                        {
                          backgroundColor: active
                            ? isDark
                              ? '#27272E'
                              : '#1E1B18'
                            : surface,
                          borderColor: active
                            ? isDark
                              ? 'rgba(255,255,255,0.22)'
                              : 'transparent'
                            : border,
                        },
                      ]}
                    >
                      <View style={styles.weakChipTop}>
                        <Text
                          style={[
                            styles.weakChipName,
                            {
                              color: active ? '#FAF8F4' : theme.textPrimary,
                            },
                          ]}
                        >
                          {ch.topic}
                        </Text>
                        <Text
                          style={[styles.weakChipCount, { color: barColor }]}
                        >
                          {ch.count}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.weakBarTrack,
                          {
                            backgroundColor: isDark
                              ? 'rgba(255,255,255,0.08)'
                              : 'rgba(30,27,24,0.1)',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.weakBarFill,
                            { width: `${barPct}%`, backgroundColor: barColor },
                          ]}
                        />
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* 5. Mistake Cards with "Solve 5 Similar →" */}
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
                All weak patterns fixed
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                New wrong or slow questions from tests will land here automatically.
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  hapticLight();
                  resetClearedMistakes();
                  setSelectedTopic('ALL');
                  refreshSnapshot();
                }}
                style={[
                  styles.reloadBtn,
                  {
                    borderColor: border,
                    backgroundColor: isDark ? '#212127' : '#FFFFFF',
                  },
                ]}
              >
                <Text style={[styles.reloadBtnText, { color: theme.textPrimary }]}>
                  Reload Sample Mistakes
                </Text>
              </TouchableOpacity>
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
                  onPress={() => handleOpenWalkthrough(filteredItems, idx)}
                  style={({ pressed }) => [
                    styles.mistakeCard,
                    {
                      backgroundColor: surface,
                      borderColor: border,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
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
                          {isWrong ? 'Wrong' : `Slow · ${item.timeSpentSec}s`}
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

                  <MathText
                    text={q.prompt.ENG}
                    color={theme.textPrimary}
                    fontSize={15}
                    lineHeight={22}
                  />

                  {/* Instant diff strip */}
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
                          {`Trick ~${q.topperSeconds}s`}
                        </Text>
                      </View>
                    </View>
                  )}

                  {/* Footer: See steps link + primary "Solve 5 Similar →" CTA */}
                  <View style={styles.cardFooter}>
                    <TouchableOpacity
                      onPress={() => handleOpenWalkthrough(filteredItems, idx)}
                      hitSlop={8}
                    >
                      <Text style={[styles.stepsLink, { color: theme.textSecondary }]}>
                        Why wrong?
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.82}
                      onPress={() => handleSolveSimilarFive(item)}
                      style={[
                        styles.similarBtn,
                        {
                          backgroundColor: isDark
                            ? 'rgba(76, 154, 122, 0.16)'
                            : 'rgba(45, 110, 82, 0.12)',
                          borderColor: isDark
                            ? 'rgba(76, 154, 122, 0.34)'
                            : 'rgba(45, 110, 82, 0.28)',
                        },
                      ]}
                    >
                      <Text style={[styles.similarBtnText, { color: emerald }]}>
                        Solve 5 Similar
                      </Text>
                      <ArrowRight size={12} color={emerald} strokeWidth={2.6} />
                    </TouchableOpacity>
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
        onClose={() => setReviewState((prev) => ({ ...prev, open: false }))}
      />

      <SimilarReelModal
        key={`reel-${reelOpen}-${reelItems[0]?.key ?? 'empty'}`}
        visible={reelOpen}
        items={reelItems}
        theme={theme}
        onMistakeMastered={handleMarkCleared}
        onClose={() => setReelOpen(false)}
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
    gap: 12,
    paddingBottom: 12,
  },
  playAllCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 15,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  playAllLeft: {
    flex: 1,
    gap: 2,
  },
  playAllKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  playAllTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.3,
  },
  playAllSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  playAllBtnText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  weakSection: {
    gap: 7,
  },
  weakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  weakTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  clearFilterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
  },
  weakScroll: {
    gap: 8,
    paddingVertical: 1,
  },
  weakChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  weakChipCard: {
    minWidth: 116,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  weakChipTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  weakChipName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 0.3,
  },
  weakChipCount: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  weakBarTrack: {
    height: 3,
    borderRadius: 1.5,
    overflow: 'hidden',
  },
  weakBarFill: {
    height: '100%',
    borderRadius: 1.5,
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
    paddingTop: 2,
  },
  stepsLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  similarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
  },
  similarBtnText: {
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
  reloadBtn: {
    marginTop: 8,
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 11,
    borderWidth: 1,
  },
  reloadBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  formulasHost: {
    flex: 1,
  },
});
