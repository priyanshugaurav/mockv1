import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Bookmark, Check, Play } from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import { MathText } from '../components/MathText';
import { ClearQueueModal } from '../components/revise/ClearQueueModal';
import { SavedCollectionModal } from '../components/revise/SavedCollectionModal';
import { SimilarReelModal } from '../components/revise/SimilarReelModal';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';
import {
  getReviseSnapshot,
  markMistakeCleared,
  resetClearedMistakes,
  ReviseMistakeItem,
  toggleMistakeSaved,
} from '../utils/reviseStore';
import {
  buildPlayAllSimilarQueue,
  buildSimilarSetForMistake,
  SimilarReelItem,
} from '../utils/similarQuestionGenerator';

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

function KeycapMistakeCard({
  item,
  theme,
  onPressCard,
  onPressSimilar,
  onToggleSave,
}: {
  item: ReviseMistakeItem;
  theme: ThemePalette;
  onPressCard: () => void;
  onPressSimilar: () => void;
  onToggleSave: () => void;
}) {
  const [press] = useState(() => new Animated.Value(0));
  const dark = theme.isDark;
  const q = item.question;
  const isWrong = item.reason === 'wrong';

  const pickedIdx =
    typeof item.pickedOptionIndex === 'number' &&
    item.pickedOptionIndex !== q.correctIndex
      ? item.pickedOptionIndex
      : (q.correctIndex + 1) % 4;

  const faceBg = dark ? '#1D1C22' : '#F7F3ED';
  const ledgeBg = dark ? '#0B0A0E' : '#CBC2B6';
  const borderCol = dark ? '#2E2C36' : '#DDD5C9';
  const bevelCol = dark ? '#403D4B' : '#FFFFFF';
  const pillBg = dark ? '#2A2832' : '#FFFFFF';
  const pillLedge = dark ? '#131217' : '#CFC6B9';
  const pillBorder = dark ? '#3B3845' : '#DDD5C9';

  const crimson = dark ? '#C86D63' : '#944C44';
  const amber = theme.accentWarm;
  const emerald = dark ? '#4FA373' : '#2E7D4F';

  const translateY = press.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 3],
  });

  return (
    <View style={[styles.cardWell, { backgroundColor: ledgeBg }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          onPressIn={() => {
            Animated.timing(press, {
              toValue: 1,
              duration: 45,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.spring(press, {
              toValue: 0,
              damping: 14,
              stiffness: 380,
              useNativeDriver: true,
            }).start();
          }}
          onPress={onPressCard}
          style={[
            styles.cardFace,
            {
              backgroundColor: faceBg,
              borderColor: borderCol,
              borderTopColor: bevelCol,
            },
          ]}
        >
          <View style={styles.cardTopRow}>
            <Text style={[styles.cardTopic, { color: theme.textMuted }]}>
              {q.topic}
              {'  ·  '}
              <Text style={{ color: isWrong ? crimson : amber }}>
                {isWrong ? 'WRONG' : `SLOW ${item.timeSpentSec}S`}
              </Text>
            </Text>

            <TouchableOpacity
              onPress={() => {
                hapticLight();
                onToggleSave();
              }}
              hitSlop={10}
            >
              <Bookmark
                size={14}
                color={item.saved ? theme.accentWarm : theme.textMuted}
                fill={item.saved ? theme.accentWarm : 'none'}
                strokeWidth={2}
              />
            </TouchableOpacity>
          </View>

          <MathText
            text={q.prompt.ENG}
            color={theme.textPrimary}
            fontSize={15.5}
            lineHeight={23}
          />

          <View style={styles.cardBottomRow}>
            <View style={styles.diffGroup}>
              {isWrong ? (
                <>
                  <Text style={[styles.diffText, { color: crimson }]}>
                    {`${OPTION_LETTERS[pickedIdx]} `}
                  </Text>
                  <MathText
                    text={q.options[pickedIdx]}
                    color={crimson}
                    fontSize={13}
                    lineHeight={18}
                    mathMode
                  />
                  <Text style={[styles.diffArrow, { color: theme.textMuted }]}>
                    {' → '}
                  </Text>
                  <Text style={[styles.diffText, { color: emerald }]}>
                    {`${OPTION_LETTERS[q.correctIndex]} `}
                  </Text>
                  <MathText
                    text={q.options[q.correctIndex]}
                    color={emerald}
                    fontSize={13}
                    lineHeight={18}
                    mathMode
                  />
                </>
              ) : (
                <Text style={[styles.diffText, { color: theme.textSecondary }]}>
                  <Text style={{ color: amber }}>{`${item.timeSpentSec}s`}</Text>
                  {' → '}
                  <Text style={{ color: emerald }}>{`~${q.topperSeconds}s`}</Text>
                </Text>
              )}
            </View>

            <View style={[styles.miniPillWell, { backgroundColor: pillLedge }]}>
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => {
                  hapticMedium();
                  onPressSimilar();
                }}
                style={[
                  styles.miniPillFace,
                  { backgroundColor: pillBg, borderColor: pillBorder },
                ]}
              >
                <Text
                  style={[styles.miniPillText, { color: theme.textPrimary }]}
                >
                  5 Similar
                </Text>
                <ArrowRight
                  size={12}
                  color={theme.textPrimary}
                  strokeWidth={2.4}
                />
              </TouchableOpacity>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

/**
 * Calm, streamlined Mistakes tab:
 * - No Formulas tab or duplicate toggle
 * - Separate Saved collection button in the top header
 * - Clean Knight hero placed comfortably opposite the weak-spot summary
 * - Horizontal weak chapters pills
 * - Scrollable 3D keycap mistake cards ("5 Similar →" on each)
 * - Full-width inverted cream "Play All Sets" CTA pinned cleanly at the bottom
 */
export function ReviseScreen({ theme, onDueCountChange }: ReviseScreenProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;

  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [snapshot, setSnapshot] = useState(() => getReviseSnapshot());
  const [savedOpen, setSavedOpen] = useState(false);

  const [reviewState, setReviewState] = useState<{
    open: boolean;
    items: ReviseMistakeItem[];
    initialIndex: number;
  }>({ open: false, items: [], initialIndex: 0 });

  const [reelItems, setReelItems] = useState<SimilarReelItem[]>([]);
  const [reelOpen, setReelOpen] = useState(false);

  const [mascotFloat] = useState(() => new Animated.Value(0));
  const [ctaPress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -4,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 1900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [mascotFloat]);

  const refreshSnapshot = useCallback(() => {
    const next = getReviseSnapshot();
    setSnapshot(next);
    onDueCountChange?.(next.dueItems.length);
  }, [onDueCountChange]);

  const dueCount = snapshot.dueItems.length;
  const savedCount = snapshot.savedItems.length;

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

  const handleOpenWalkthrough = (
    items: ReviseMistakeItem[],
    initialIndex: number
  ) => {
    if (items.length === 0) return;
    hapticLight();
    setReviewState({ open: true, items, initialIndex });
  };

  const handleSolveSimilarFive = (item: ReviseMistakeItem) => {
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

  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const emerald = isDark ? '#4FA373' : '#2E7D4F';
  const crimson = isDark ? '#C86D63' : '#944C44';

  const ctaTranslateY = ctaPress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 14) + 8,
          paddingBottom: 12,
        },
      ]}
    >
      {/* 1. Clean Header: Mistakes + Saved collection trigger */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          Mistakes
        </Text>

        <TouchableOpacity
          activeOpacity={0.78}
          onPress={() => {
            hapticLight();
            setSavedOpen(true);
          }}
          style={[
            styles.savedPill,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Bookmark
            size={13}
            color={savedCount > 0 ? theme.accentWarm : theme.textSecondary}
            fill={savedCount > 0 ? theme.accentWarm : 'none'}
            strokeWidth={2.2}
          />
          <Text style={[styles.savedPillText, { color: theme.textPrimary }]}>
            {`Saved (${savedCount})`}
          </Text>
        </TouchableOpacity>
      </View>

      {/* 2. Balanced Open-Canvas Hero: Summary Left + Knight Right */}
      <View style={styles.heroRow}>
        <View style={styles.heroCopy}>
          <Text
            style={[
              styles.heroKicker,
              { color: dueCount === 0 ? emerald : crimson },
            ]}
          >
            {dueCount === 0
              ? 'ALL CAUGHT UP'
              : `${snapshot.wrongCount} WRONG  ·  ${snapshot.slowCount} SLOW`}
          </Text>
          <Text style={[styles.heroHeadline, { color: theme.textPrimary }]}>
            {dueCount === 0 ? 'No Leaks Left' : `${dueCount} to Fix`}
          </Text>
          <Text style={[styles.heroSub, { color: theme.textSecondary }]}>
            {`${snapshot.clearedTotal} fixed so far`}
          </Text>
        </View>

        <Animated.View
          pointerEvents="none"
          style={{ transform: [{ translateY: mascotFloat }] }}
        >
          <CharacterMascot size={92} />
        </Animated.View>
      </View>

      {/* 3. Weak Chapters horizontal pills */}
      {weakChapters.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
          style={styles.chipScroll}
        >
          <TouchableOpacity
            onPress={() => {
              hapticLight();
              setSelectedTopic('ALL');
            }}
            style={[
              styles.topicChip,
              {
                backgroundColor:
                  selectedTopic === 'ALL' ? theme.activePillBg : theme.surface,
                borderColor:
                  selectedTopic === 'ALL' ? theme.activePillBg : theme.border,
              },
            ]}
          >
            <Text
              style={[
                styles.topicChipText,
                {
                  color:
                    selectedTopic === 'ALL'
                      ? theme.activePillText
                      : theme.textSecondary,
                },
              ]}
            >
              {`All · ${dueCount}`}
            </Text>
          </TouchableOpacity>

          {weakChapters.map((ch) => {
            const active = selectedTopic === ch.topic;
            return (
              <TouchableOpacity
                key={ch.topic}
                onPress={() => {
                  hapticLight();
                  setSelectedTopic(active ? 'ALL' : ch.topic);
                }}
                style={[
                  styles.topicChip,
                  {
                    backgroundColor: active
                      ? theme.activePillBg
                      : theme.surface,
                    borderColor: active ? theme.activePillBg : theme.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.topicChipText,
                    {
                      color: active
                        ? theme.activePillText
                        : theme.textSecondary,
                    },
                  ]}
                >
                  {`${ch.topic} · ${ch.count}`}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      {/* 4. Scrollable Mistake Deck */}
      <ScrollView
        style={styles.deckScroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.deckContent}
      >
        {dueCount === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Check size={24} color={emerald} strokeWidth={2.5} />
            <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
              All weak patterns fixed
            </Text>
            <Text style={[styles.emptySub, { color: theme.textMuted }]}>
              Wrong or slow questions from mocks will show up here automatically.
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
                styles.reloadPill,
                {
                  backgroundColor: theme.surfaceElevated,
                  borderColor: theme.border,
                },
              ]}
            >
              <Text style={[styles.reloadText, { color: theme.textPrimary }]}>
                Reload samples
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredItems.map((item, idx) => (
            <KeycapMistakeCard
              key={item.question.id}
              item={item}
              theme={theme}
              onPressCard={() => handleOpenWalkthrough(filteredItems, idx)}
              onPressSimilar={() => handleSolveSimilarFive(item)}
              onToggleSave={() => handleToggleSave(item.question.id)}
            />
          ))
        )}
      </ScrollView>

      {/* 5. Pinned Bottom Main Action Button: Play All Sets */}
      {dueCount > 0 ? (
        <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
          <Animated.View style={{ transform: [{ translateY: ctaTranslateY }] }}>
            <Pressable
              onPressIn={() => {
                hapticLight();
                Animated.timing(ctaPress, {
                  toValue: 1,
                  duration: 45,
                  easing: Easing.out(Easing.quad),
                  useNativeDriver: true,
                }).start();
              }}
              onPressOut={() => {
                Animated.spring(ctaPress, {
                  toValue: 0,
                  damping: 12,
                  stiffness: 380,
                  useNativeDriver: true,
                }).start();
              }}
              onPress={handlePlayAll}
              style={[
                styles.ctaFace,
                {
                  backgroundColor: ctaBg,
                  borderColor: ctaBorder,
                  borderTopColor: isDark ? '#FFFFFF' : '#47413D',
                },
              ]}
            >
              <Play size={14} color={ctaInk} fill={ctaInk} />
              <Text style={[styles.ctaTitle, { color: ctaInk }]}>
                {`Play All Sets · ${filteredItems.length * 5} Qs`}
              </Text>
            </Pressable>
          </Animated.View>
        </View>
      ) : null}

      <SavedCollectionModal
        visible={savedOpen}
        items={snapshot.savedItems}
        theme={theme}
        onToggleSave={handleToggleSave}
        onPressItem={(item) => handleOpenWalkthrough([item], 0)}
        onPressSimilar={handleSolveSimilarFive}
        onClose={() => setSavedOpen(false)}
      />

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
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 28,
    letterSpacing: -0.7,
    lineHeight: 33,
  },
  savedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  savedPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  /* Balanced Open-Canvas Hero Row */
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    gap: 12,
  },
  heroCopy: {
    flex: 1,
    gap: 2,
  },
  heroKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    fontVariant: ['tabular-nums'],
  },
  heroHeadline: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },

  /* Weak Chapters */
  chipScroll: {
    flexGrow: 0,
  },
  chipRow: {
    gap: 8,
    paddingVertical: 1,
  },
  topicChip: {
    paddingHorizontal: 13,
    paddingVertical: 7.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  topicChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },

  /* Scrollable Mistake Deck */
  deckScroll: {
    flex: 1,
  },
  deckContent: {
    gap: 11,
    paddingBottom: 6,
  },
  cardWell: {
    borderRadius: 21,
    paddingBottom: 4.5,
  },
  cardFace: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 10,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTopic: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.15,
    fontVariant: ['tabular-nums'],
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  diffGroup: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  diffText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  diffArrow: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },
  miniPillWell: {
    borderRadius: 999,
    paddingBottom: 2.5,
  },
  miniPillFace: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  miniPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },

  /* Pinned Bottom Play All Sets CTA */
  ctaWell: {
    width: '100%',
    borderRadius: 19,
    paddingBottom: 4.5,
  },
  ctaFace: {
    width: '100%',
    height: 54,
    borderRadius: 18,
    borderWidth: 1,
    borderTopWidth: 1.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: -0.2,
    fontVariant: ['tabular-nums'],
  },

  /* Empty State */
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 34,
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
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
  reloadPill: {
    marginTop: 6,
    paddingHorizontal: 15,
    paddingVertical: 8.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  reloadText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
});
