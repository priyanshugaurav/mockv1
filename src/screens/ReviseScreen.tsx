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
import { ArrowRight, Bookmark, Check, Play } from 'lucide-react-native';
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
 * Minimal "Red-Pen Notebook" Mistakes Tab:
 * - Sits directly on Home's rugged AtmosphericBackground
 * - One restrained terracotta/rust accent (matching theme.accentCrimson)
 * - Clean underline switcher (Mistakes | Formulas)
 * - Quiet weak-chapter tabs with thin 2px severity indicator
 * - Generous, ultra-readable mistake entries with a slim vertical margin rule,
 *   editorial strikethrough diff (You → Ans), "Why wrong?" walkthrough, and "5 Similar →" reel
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

  const filteredItems = useMemo(() => {
    if (selectedTopic === 'ALL') return snapshot.dueItems;
    return snapshot.dueItems.filter((i) => i.question.topic === selectedTopic);
  }, [selectedTopic, snapshot.dueItems]);

  // Single restrained red-pen theme accent (muted terracotta)
  const redPen = isDark ? '#C06B60' : '#944C44';
  const redPenBtn = isDark ? '#8C443C' : '#944C44';
  const amberQuiet = isDark ? '#C89B54' : '#9E7126';
  const sage = isDark ? '#589D7E' : '#2D6E52';

  const surface = isDark
    ? 'rgba(20, 19, 24, 0.78)'
    : 'rgba(250, 248, 244, 0.88)';
  const border = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(30, 27, 24, 0.09)';
  const hairline = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(30, 27, 24, 0.08)';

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
          paddingTop: Math.max(insets.top, 14) + 8,
          paddingBottom: 8,
        },
      ]}
    >
      {/* 1. Editorial Header */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          Mistakes
        </Text>
        <Text style={[styles.fixedMeta, { color: theme.textMuted }]}>
          {`${snapshot.clearedTotal} fixed`}
        </Text>
      </View>

      {/* 2. Minimal Underline Switcher (clean, zero boxy clutter) */}
      <View style={[styles.tabBar, { borderBottomColor: hairline }]}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => {
            hapticLight();
            setSubTab('mistakes');
          }}
          style={styles.tabItem}
        >
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  subTab === 'mistakes' ? theme.textPrimary : theme.textMuted,
              },
            ]}
          >
            {`Notebook  ${dueCount}`}
          </Text>
          {subTab === 'mistakes' ? (
            <View style={[styles.tabUnderline, { backgroundColor: redPen }]} />
          ) : null}
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={() => {
            hapticLight();
            setSubTab('formulas');
          }}
          style={styles.tabItem}
        >
          <Text
            style={[
              styles.tabLabel,
              {
                color:
                  subTab === 'formulas' ? theme.textPrimary : theme.textMuted,
              },
            ]}
          >
            Formulas
          </Text>
          {subTab === 'formulas' ? (
            <View style={[styles.tabUnderline, { backgroundColor: redPen }]} />
          ) : null}
        </TouchableOpacity>
      </View>

      {subTab === 'mistakes' ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* 3. Calm Summary + Primary "Play All" Trigger */}
          {dueCount > 0 ? (
            <View style={styles.heroStrip}>
              <View style={styles.heroLeft}>
                <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
                  {`${filteredItems.length} ${
                    filteredItems.length === 1 ? 'pattern' : 'patterns'
                  } to fix`}
                </Text>
                <Text style={[styles.heroSub, { color: theme.textMuted }]}>
                  {`${snapshot.wrongCount} wrong · ${snapshot.slowCount} slow · 5 Qs each`}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handlePlayAll}
                style={[styles.playAllBtn, { backgroundColor: redPenBtn }]}
              >
                <Play size={11} color="#FAF8F4" fill="#FAF8F4" />
                <Text style={styles.playAllText}>Play All</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* 4. Minimal Weak Chapters Filter Strip (2px bottom accent) */}
          {weakChapters.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chapterRow}
            >
              <TouchableOpacity
                onPress={() => {
                  hapticLight();
                  setSelectedTopic('ALL');
                }}
                style={[
                  styles.chapterTab,
                  {
                    borderColor: selectedTopic === 'ALL' ? redPen : border,
                    backgroundColor:
                      selectedTopic === 'ALL'
                        ? isDark
                          ? 'rgba(192, 107, 96, 0.12)'
                          : 'rgba(148, 76, 68, 0.08)'
                        : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.chapterText,
                    {
                      color:
                        selectedTopic === 'ALL'
                          ? theme.textPrimary
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {`All · ${dueCount}`}
                </Text>
              </TouchableOpacity>

              {weakChapters.map((ch) => {
                const active = selectedTopic === ch.topic;
                const dotColor = ch.wrong > 0 ? redPen : amberQuiet;
                const shortLabel =
                  ch.topic.length > 12 ? ch.topic.slice(0, 10) + '…' : ch.topic;

                return (
                  <TouchableOpacity
                    key={ch.topic}
                    onPress={() => {
                      hapticLight();
                      setSelectedTopic(active ? 'ALL' : ch.topic);
                    }}
                    style={[
                      styles.chapterTab,
                      {
                        borderColor: active ? dotColor : border,
                        backgroundColor: active
                          ? isDark
                            ? 'rgba(192, 107, 96, 0.12)'
                            : 'rgba(148, 76, 68, 0.08)'
                          : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chapterText,
                        {
                          color: active
                            ? theme.textPrimary
                            : theme.textSecondary,
                        },
                      ]}
                    >
                      {`${shortLabel} · ${ch.count}`}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : null}

          {/* 5. Editorial Red-Pen Mistake Entries */}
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
                      ? 'rgba(88, 157, 126, 0.14)'
                      : 'rgba(45, 110, 82, 0.1)',
                  },
                ]}
              >
                <Check size={22} color={sage} strokeWidth={2.5} />
              </View>
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Notebook clear
              </Text>
              <Text style={[styles.emptySub, { color: theme.textMuted }]}>
                Wrong or slow questions from mocks will be pinned here automatically.
              </Text>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  hapticLight();
                  resetClearedMistakes();
                  setSelectedTopic('ALL');
                  refreshSnapshot();
                }}
                style={[styles.reloadBtn, { borderColor: border }]}
              >
                <Text style={[styles.reloadText, { color: theme.textPrimary }]}>
                  Reload samples
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            filteredItems.map((item, idx) => {
              const q = item.question;
              const isWrong = item.reason === 'wrong';
              const marginColor = isWrong ? redPen : amberQuiet;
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
                    styles.entryCard,
                    {
                      backgroundColor: surface,
                      borderColor: border,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  {/* Signature thin vertical red-pen margin rule */}
                  <View
                    style={[
                      styles.marginRule,
                      { backgroundColor: marginColor },
                    ]}
                  />

                  <View style={styles.entryBody}>
                    {/* Meta line: TOPIC · Wrong / Slow 64s + Bookmark */}
                    <View style={styles.metaRow}>
                      <Text style={[styles.metaLine, { color: theme.textMuted }]}>
                        <Text style={{ color: marginColor }}>
                          {isWrong ? 'WRONG' : `${item.timeSpentSec}S`}
                        </Text>
                        {'  ·  '}
                        {q.topic}
                      </Text>

                      <TouchableOpacity
                        onPress={() => {
                          hapticLight();
                          handleToggleSave(q.id);
                        }}
                        hitSlop={10}
                      >
                        <Bookmark
                          size={14}
                          color={item.saved ? redPen : theme.textMuted}
                          fill={item.saved ? redPen : 'none'}
                          strokeWidth={2}
                        />
                      </TouchableOpacity>
                    </View>

                    {/* Clean readable PYQ prompt */}
                    <MathText
                      text={q.prompt.ENG}
                      color={theme.textPrimary}
                      fontSize={15.5}
                      lineHeight={23}
                    />

                    {/* Editorial inline correction line (no rainbow boxes!) */}
                    {isWrong ? (
                      <View style={styles.correctionLine}>
                        <Text style={[styles.corrPrefix, { color: theme.textMuted }]}>
                          {`${OPTION_LETTERS[pickedIdx]} `}
                        </Text>
                        <View style={styles.strikeWrap}>
                          <MathText
                            text={q.options[pickedIdx]}
                            color={redPen}
                            fontSize={13.5}
                            lineHeight={19}
                            mathMode
                          />
                          <View
                            style={[styles.strikeLine, { backgroundColor: redPen }]}
                          />
                        </View>
                        <Text style={[styles.corrArrow, { color: theme.textMuted }]}>
                          {'  →  '}
                        </Text>
                        <Text style={[styles.corrPrefix, { color: sage }]}>
                          {`${OPTION_LETTERS[q.correctIndex]} `}
                        </Text>
                        <MathText
                          text={q.options[q.correctIndex]}
                          color={sage}
                          fontSize={13.5}
                          lineHeight={19}
                          mathMode
                        />
                      </View>
                    ) : (
                      <Text style={[styles.slowLine, { color: theme.textMuted }]}>
                        <Text style={{ color: amberQuiet }}>
                          {`${item.timeSpentSec}s`}
                        </Text>
                        {'  →  shortcut '}
                        <Text style={{ color: sage }}>{`~${q.topperSeconds}s`}</Text>
                      </Text>
                    )}

                    {/* Bottom actions */}
                    <View style={[styles.entryFooter, { borderTopColor: hairline }]}>
                      <TouchableOpacity
                        onPress={() => handleOpenWalkthrough(filteredItems, idx)}
                        hitSlop={8}
                      >
                        <Text
                          style={[styles.whyLink, { color: theme.textSecondary }]}
                        >
                          Why wrong?
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleSolveSimilarFive(item)}
                        style={[styles.similarPill, { borderColor: border }]}
                      >
                        <Text
                          style={[styles.similarText, { color: theme.textPrimary }]}
                        >
                          5 Similar
                        </Text>
                        <ArrowRight
                          size={12}
                          color={redPen}
                          strokeWidth={2.5}
                        />
                      </TouchableOpacity>
                    </View>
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
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
  },
  fixedMeta: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  tabBar: {
    flexDirection: 'row',
    gap: 24,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    paddingTop: 4,
    paddingBottom: 10,
    position: 'relative',
  },
  tabLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  tabUnderline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -0.5,
    height: 2,
    borderRadius: 1,
  },
  scrollContent: {
    gap: 12,
    paddingTop: 4,
    paddingBottom: 14,
  },
  heroStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 4,
  },
  heroLeft: {
    flex: 1,
    gap: 2,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
  },
  playAllText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    color: '#FAF8F4',
  },
  chapterRow: {
    gap: 8,
    paddingVertical: 2,
  },
  chapterTab: {
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  chapterText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.2,
    fontVariant: ['tabular-nums'],
  },
  entryCard: {
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  marginRule: {
    width: 3,
    opacity: 0.85,
  },
  entryBody: {
    flex: 1,
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 11,
    gap: 10,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  metaLine: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.15,
    fontVariant: ['tabular-nums'],
  },
  correctionLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  corrPrefix: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  strikeWrap: {
    position: 'relative',
    justifyContent: 'center',
    opacity: 0.82,
  },
  strikeLine: {
    position: 'absolute',
    left: -1,
    right: -1,
    height: 1.3,
    top: '50%',
  },
  corrArrow: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  slowLine: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  entryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  whyLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  similarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  similarText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  emptyCard: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 36,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  emptyCheckCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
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
    borderRadius: 999,
    borderWidth: 1,
  },
  reloadText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  formulasHost: {
    flex: 1,
    paddingTop: 4,
  },
});
