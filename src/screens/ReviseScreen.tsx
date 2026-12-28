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
 * Tactile 3D keycap card matching ModeLaunchGrid & Calc Blitz physical DNA:
 * extruded shadow ledge beneath + specular top bevel + crisp press travel.
 */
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
    outputRange: [0, 3.2],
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
          {/* Top quiet meta line */}
          <View style={styles.cardTopRow}>
            <Text style={[styles.cardTopic, { color: theme.textMuted }]}>
              {q.topic}
              <Text style={{ color: theme.textMuted }}>{'  ·  '}</Text>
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

          {/* Clean readable MathText prompt */}
          <MathText
            text={q.prompt.ENG}
            color={theme.textPrimary}
            fontSize={16}
            lineHeight={23}
          />

          {/* Bottom row: quiet You → Ans summary + tactile "5 Similar →" keycap pill */}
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
                    fontSize={13.5}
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
                    fontSize={13.5}
                    lineHeight={18}
                    mathMode
                  />
                </>
              ) : (
                <Text style={[styles.diffText, { color: theme.textSecondary }]}>
                  <Text style={{ color: amber }}>{`${item.timeSpentSec}s`}</Text>
                  {' → '}
                  <Text style={{ color: emerald }}>{`~${q.topperSeconds}s`}</Text>
                  {' trick'}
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
 * Mistakes screen built directly from this app's true visual DNA
 * (Home, Calc Blitz, ModeLaunchGrid, SolutionSheet):
 * - Open rugged AtmosphericBackground
 * - Minimal 2-pill method toggle (Weak Spots | Formulas)
 * - Open-canvas Knight coach row (never trapped inside a boxy dashboard)
 * - Inverted cream #EFECE6 3D Play All push-button (#B7AEA0 ledge)
 * - Compact weak-chapter keycap chips
 * - Matte 3D physical Mistake keycap cards with "5 Similar →" vertical reel trigger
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

  const [mascotFloat] = useState(() => new Animated.Value(0));
  const [ctaPress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(mascotFloat, {
          toValue: -4,
          duration: 1850,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(mascotFloat, {
          toValue: 0,
          duration: 1850,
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

  const handleSetMastered = useCallback(
    (formulaId: string, mastered: boolean) => {
      setFormulaMastered(formulaId, mastered);
      refreshSnapshot();
    },
    [refreshSnapshot]
  );

  const ctaBg = isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = isDark ? '#6C655D' : '#A8A29E';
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
          paddingBottom: 8,
        },
      ]}
    >
      {/* 1. Header (matches Home / Calc Blitz editorial calm) */}
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: theme.textPrimary }]}>
          Mistakes
        </Text>
        <View
          style={[
            styles.statPill,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Text style={[styles.statPillText, { color: theme.textSecondary }]}>
            {`${snapshot.clearedTotal} fixed`}
          </Text>
        </View>
      </View>

      {/* 2. Minimal 2-Pill Track Switcher (matches SolutionSheet) */}
      <View
        style={[
          styles.switchTrack,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            hapticLight();
            setSubTab('mistakes');
          }}
          style={[
            styles.switchSeg,
            subTab === 'mistakes' && {
              backgroundColor: theme.activePillBg,
            },
          ]}
        >
          <Text
            style={[
              styles.switchText,
              {
                color:
                  subTab === 'mistakes'
                    ? theme.activePillText
                    : theme.textSecondary,
              },
            ]}
          >
            {`Weak Spots (${dueCount})`}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => {
            hapticLight();
            setSubTab('formulas');
          }}
          style={[
            styles.switchSeg,
            subTab === 'formulas' && {
              backgroundColor: theme.activePillBg,
            },
          ]}
        >
          <Text
            style={[
              styles.switchText,
              {
                color:
                  subTab === 'formulas'
                    ? theme.activePillText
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
          {/* 3. Open-Canvas Knight Coach Row (exact DNA of SolutionSheet & Home) */}
          <View style={styles.coachRow}>
            <Animated.View style={{ transform: [{ translateY: mascotFloat }] }}>
              <CharacterMascot size={84} />
            </Animated.View>

            <View style={styles.coachCopy}>
              <Text
                style={[
                  styles.coachKicker,
                  { color: dueCount === 0 ? emerald : crimson },
                ]}
              >
                {dueCount === 0
                  ? 'ALL CLEAR · ZERO LEAKS'
                  : `${filteredItems.length} WEAK PATTERNS · ${filteredItems.length * 5} Qs`}
              </Text>
              <Text style={[styles.coachTitle, { color: theme.textPrimary }]}>
                {dueCount === 0 ? 'All Caught Up' : 'Fix Weak Spots'}
              </Text>
              <Text style={[styles.coachSub, { color: theme.textSecondary }]}>
                {dueCount === 0
                  ? 'Wrong or slow test questions land here automatically.'
                  : `${snapshot.wrongCount} wrong · ${snapshot.slowCount} slow · 5 similar each`}
              </Text>
            </View>
          </View>

          {/* 4. Signature Inverted Cream 3D Play All Keycap CTA (matches ModeLaunchGrid) */}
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
                  <View style={styles.ctaLeft}>
                    <Text style={[styles.ctaTitle, { color: ctaInk }]}>
                      Play All Sets
                    </Text>
                    <Text style={[styles.ctaSub, { color: ctaMuted }]}>
                      Your mistake first, then 4 twins · 5-5 reel
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.ctaPlayCircle,
                      { backgroundColor: ctaInk },
                    ]}
                  >
                    <Play size={14} color={ctaBg} fill={ctaBg} />
                  </View>
                </Pressable>
              </Animated.View>
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Check size={22} color={emerald} strokeWidth={2.5} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                All weak patterns fixed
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
          )}

          {/* 5. Weak Chapters Strip (quiet matte pills) */}
          {weakChapters.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
                WEAK CHAPTERS
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.chipRow}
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
                        selectedTopic === 'ALL'
                          ? theme.activePillBg
                          : theme.surface,
                      borderColor:
                        selectedTopic === 'ALL'
                          ? theme.activePillBg
                          : theme.border,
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
                          borderColor: active
                            ? theme.activePillBg
                            : theme.border,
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
            </View>
          ) : null}

          {/* 6. Tactile 3D Keycap Mistake Cards */}
          {filteredItems.length > 0 ? (
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
                {selectedTopic === 'ALL'
                  ? 'QUESTIONS TO REVISIT'
                  : `${selectedTopic} (${filteredItems.length})`}
              </Text>
              <View style={styles.cardsStack}>
                {filteredItems.map((item, idx) => (
                  <KeycapMistakeCard
                    key={item.question.id}
                    item={item}
                    theme={theme}
                    onPressCard={() => handleOpenWalkthrough(filteredItems, idx)}
                    onPressSimilar={() => handleSolveSimilarFive(item)}
                    onToggleSave={() => handleToggleSave(item.question.id)}
                  />
                ))}
              </View>
            </View>
          ) : null}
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
  statPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  statPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  switchTrack: {
    flexDirection: 'row',
    borderRadius: 999,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  switchSeg: {
    flex: 1,
    paddingVertical: 8.5,
    borderRadius: 999,
    alignItems: 'center',
  },
  switchText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    gap: 16,
    paddingTop: 2,
    paddingBottom: 16,
  },

  /* Open-canvas Knight Coach Row */
  coachRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 2,
  },
  coachCopy: {
    flex: 1,
    gap: 2,
  },
  coachKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
    fontVariant: ['tabular-nums'],
  },
  coachTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    lineHeight: 26,
  },
  coachSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  /* Inverted Cream 3D Keycap CTA */
  ctaWell: {
    borderRadius: 21,
    paddingBottom: 5,
  },
  ctaFace: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 18,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  ctaLeft: {
    flex: 1,
    gap: 2,
  },
  ctaTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17.5,
    letterSpacing: -0.4,
  },
  ctaSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
  ctaPlayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },

  /* Weak Chapters */
  sectionBlock: {
    gap: 9,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    paddingHorizontal: 3,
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

  /* 3D Keycap Mistake Cards */
  cardsStack: {
    gap: 11,
  },
  cardWell: {
    borderRadius: 22,
    paddingBottom: 4.5,
  },
  cardFace: {
    borderRadius: 21,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 16,
    paddingVertical: 15,
    gap: 11,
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
    marginTop: 2,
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

  /* Empty State */
  emptyCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
  },
  reloadPill: {
    marginTop: 4,
    paddingHorizontal: 15,
    paddingVertical: 8.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  reloadText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  formulasHost: {
    flex: 1,
  },
});
