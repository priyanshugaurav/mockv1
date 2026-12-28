import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  FlatList,
  LayoutChangeEvent,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  Clock,
  LayoutGrid,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react-native';
import { LangCode } from '../components/LanguageSwitcher';
import { MathText } from '../components/MathText';
import { MiniMockShareCard } from '../components/MiniMockShareCard';
import { SolutionSheet } from '../components/SolutionSheet';
import { buildMiniMockQuestions } from '../data/miniMockQuestions';
import { PracticeQuestion } from '../data/practiceQuestions';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticSelection } from '../utils/haptics';
import { syncMockMistakes } from '../utils/mistakeLedgerStore';
import { recordMockCompleted } from '../utils/profileStore';

type MockPhase = 'exam' | 'complete' | 'review';

interface MiniMockResult {
  score: number;
  eloDelta: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracyPct: number;
  avgSecPerQ: number;
  weakestTopicLine: string;
  totalQuestions: number;
}

interface MiniMockScreenProps {
  theme: ThemePalette;
  language: LangCode;
  liveElo: number;
  onDeltaElo: (delta: number) => void;
  onMistakesSynced?: () => void;
  onExit: () => void;
  questionCount?: number;
  durationSec?: number;
  mockTitle?: string;
}

const TOTAL_SECONDS = 15 * 60;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatTimer(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatScore(score: number): string {
  return Number.isInteger(score) ? `${score}.0` : score.toFixed(1);
}

/**
 * Authentic SSC CGL Tier-1 15-minute Maths Mini Mock (25 Qs, +2 / -0.5 / 0):
 * - Zero instant right/wrong reveals during live mock
 * - Exact per-question time tracking + 5×5 CBT Question Palette drawer
 * - End-of-test autopsy with K=24 Elo, weakest topic, Mistake Ledger sync,
 *   collectible Share Card, and full SolutionSheet walkthrough.
 */
export function MiniMockScreen({
  theme,
  language,
  liveElo,
  onDeltaElo,
  onMistakesSynced,
  onExit,
  questionCount = 25,
  durationSec = TOTAL_SECONDS,
  mockTitle = '15m Mini Mock',
}: MiniMockScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const [phase, setPhase] = useState<MockPhase>('exam');
  const [questions, setQuestions] = useState<PracticeQuestion[]>(() =>
    buildMiniMockQuestions(questionCount)
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedMap, setSelectedMap] = useState<Record<number, number>>({});
  const [markedMap, setMarkedMap] = useState<Record<number, boolean>>({});
  const [visitedMap, setVisitedMap] = useState<Record<number, boolean>>({ 0: true });
  const [timeSpentMs, setTimeSpentMs] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState<number>(durationSec);

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [quitConfirmOpen, setQuitConfirmOpen] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [mockResult, setMockResult] = useState<MiniMockResult | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [stageHeight, setStageHeight] = useState(() =>
    Math.max(380, screenHeight - 170)
  );

  const shareCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);
  const reelListRef = useRef<FlatList<PracticeQuestion>>(null);
  const examEndMsRef = useRef<number>(0);
  const questionEnteredAtRef = useRef<number>(0);
  const currentIdxRef = useRef(0);
  const timeSpentRef = useRef<Record<number, number>>({});
  const selectedRef = useRef<Record<number, number>>({});
  const questionsRef = useRef<PracticeQuestion[]>(questions);
  const examActiveRef = useRef(true);

  const ctaPressSV = useSharedValue(0);
  const sharePressSV = useSharedValue(0);
  const retakePressSV = useSharedValue(0);

  const emerald = theme.isDark ? '#3EB370' : '#2E7D4F';
  const emeraldBg = theme.isDark
    ? 'rgba(62, 179, 112, 0.16)'
    : 'rgba(46, 125, 79, 0.11)';
  const crimson = theme.isDark ? '#D06259' : '#A93F39';
  const crimsonBg = theme.isDark
    ? 'rgba(208, 98, 89, 0.16)'
    : 'rgba(169, 63, 57, 0.1)';
  const amber = theme.isDark ? '#E8A530' : '#C97B0E';
  const amberBg = theme.isDark
    ? 'rgba(232, 165, 48, 0.14)'
    : 'rgba(201, 123, 14, 0.1)';
  const ctaBg = theme.isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = theme.isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = theme.isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = theme.isDark ? '#141215' : '#FAF8F4';

  const flushCurrentQuestionTime = useCallback(() => {
    const now = Date.now();
    const idx = currentIdxRef.current;
    const elapsed = Math.max(0, now - questionEnteredAtRef.current);
    questionEnteredAtRef.current = now;
    const updated = {
      ...timeSpentRef.current,
      [idx]: (timeSpentRef.current[idx] ?? 0) + elapsed,
    };
    timeSpentRef.current = updated;
    setTimeSpentMs(updated);
    return updated;
  }, []);

  const submitMock = useCallback(() => {
    if (!examActiveRef.current) return;
    examActiveRef.current = false;
    setPaletteOpen(false);
    setSubmitConfirmOpen(false);
    setQuitConfirmOpen(false);

    const finalTimes = flushCurrentQuestionTime();
    const qs = questionsRef.current;
    const picks = selectedRef.current;

    let correctCount = 0;
    let wrongCount = 0;
    let skippedCount = 0;
    let totalMs = 0;

    const topicLoss: Record<string, number> = {};
    const mistakeEntries: {
      questionId: string;
      topic: string;
      reason: 'wrong' | 'slow';
      timeSpentSec: number;
      targetSec: number;
    }[] = [];

    qs.forEach((q, idx) => {
      const pick = picks[idx];
      const qMs = finalTimes[idx] ?? 0;
      totalMs += qMs;
      const qSec = Math.round(qMs / 1000);

      if (pick === undefined) {
        skippedCount += 1;
        topicLoss[q.topic] = (topicLoss[q.topic] ?? 0) + 2;
      } else if (pick === q.correctIndex) {
        correctCount += 1;
        if (qSec > q.avgSeconds) {
          mistakeEntries.push({
            questionId: q.id,
            topic: q.topic,
            reason: 'slow',
            timeSpentSec: qSec,
            targetSec: q.avgSeconds,
          });
        }
      } else {
        wrongCount += 1;
        topicLoss[q.topic] = (topicLoss[q.topic] ?? 0) + 2.5;
        mistakeEntries.push({
          questionId: q.id,
          topic: q.topic,
          reason: 'wrong',
          timeSpentSec: qSec,
          targetSec: q.avgSeconds,
        });
      }
    });

    if (mistakeEntries.length > 0) {
      syncMockMistakes(mistakeEntries);
      onMistakesSynced?.();
    }

    const score = correctCount * 2 - wrongCount * 0.5;
    const attempted = correctCount + wrongCount;
    const accuracyPct =
      attempted > 0 ? Math.round((correctCount / attempted) * 100) : 0;
    const totalUsedSec = Math.max(
      1,
      Math.round(totalMs / 1000) || durationSec - secondsLeft
    );
    const avgSecPerQ = Math.round(totalUsedSec / qs.length);

    // K=24 Solo Elo impact against Tier-1 par rating (1450)
    const maxScore = Math.max(2, qs.length * 2);
    const expected = 1 / (1 + Math.pow(10, (1450 - liveElo) / 400));
    const actual = Math.max(0, Math.min(1, score / maxScore));
    const eloDelta = Math.round(24 * (actual - expected) * 2.5);
    recordMockCompleted({
      title: mockTitle,
      score,
      maxScore,
      correctCount,
      wrongCount,
      skippedCount,
      totalQuestions: qs.length,
      totalSec: totalUsedSec,
      eloDelta,
      isSprint: mockTitle === '9 PM Sprint',
      nextElo: Math.max(1000, liveElo + eloDelta),
    });
    onDeltaElo(eloDelta);

    // Weakest topic autopsy line
    let weakestTopic = '';
    let maxLoss = 0;
    for (const [topic, loss] of Object.entries(topicLoss)) {
      if (loss > maxLoss) {
        maxLoss = loss;
        weakestTopic = topic;
      }
    }
    const weakestTopicLine =
      maxLoss > 0
        ? `Most marks lost: ${weakestTopic} (−${formatScore(maxLoss)})`
        : 'Clean sweep · zero marks lost';

    setMockResult({
      score,
      eloDelta,
      correctCount,
      wrongCount,
      skippedCount,
      accuracyPct,
      avgSecPerQ,
      weakestTopicLine,
      totalQuestions: qs.length,
    });
    setPhase('complete');
  }, [
    durationSec,
    flushCurrentQuestionTime,
    liveElo,
    mockTitle,
    onDeltaElo,
    onMistakesSynced,
    secondsLeft,
  ]);

  // Latest submit ref for timer auto-submit
  const submitRef = useRef(submitMock);
  useEffect(() => {
    submitRef.current = submitMock;
  }, [submitMock]);

  // Countdown timer during active exam
  useEffect(() => {
    if (phase !== 'exam') return;
    const now = Date.now();
    if (examEndMsRef.current === 0) {
      examEndMsRef.current = now + durationSec * 1000;
    }
    if (questionEnteredAtRef.current === 0) {
      questionEnteredAtRef.current = now;
    }
    const id = setInterval(() => {
      if (!examActiveRef.current) return;
      const rem = Math.max(0, Math.ceil((examEndMsRef.current - Date.now()) / 1000));
      setSecondsLeft(rem);
      if (rem <= 0) {
        submitRef.current();
      }
    }, 250);
    return () => clearInterval(id);
  }, [durationSec, phase]);

  // Hardware back button handling
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (solutionOpen) {
        setSolutionOpen(false);
        return true;
      }
      if (paletteOpen) {
        setPaletteOpen(false);
        return true;
      }
      if (submitConfirmOpen) {
        setSubmitConfirmOpen(false);
        return true;
      }
      if (quitConfirmOpen) {
        setQuitConfirmOpen(false);
        return true;
      }
      if (phase === 'exam') {
        setQuitConfirmOpen(true);
        return true;
      }
      if (phase === 'review') {
        setPhase('complete');
        return true;
      }
      onExit();
      return true;
    });
    return () => sub.remove();
  }, [onExit, paletteOpen, phase, quitConfirmOpen, solutionOpen, submitConfirmOpen]);

  const jumpToQuestion = useCallback(
    (nextIdx: number, animated = true) => {
      if (nextIdx < 0 || nextIdx >= questionsRef.current.length) return;
      if (nextIdx !== currentIdxRef.current) {
        if (phase === 'exam') {
          flushCurrentQuestionTime();
        }
        currentIdxRef.current = nextIdx;
        setCurrentIdx(nextIdx);
        setVisitedMap((prev) =>
          prev[nextIdx] ? prev : { ...prev, [nextIdx]: true }
        );
        reelListRef.current?.scrollToOffset({
          offset: nextIdx * stageHeight,
          animated,
        });
      }
      setPaletteOpen(false);
    },
    [flushCurrentQuestionTime, phase, stageHeight]
  );

  const handleStageLayout = useCallback((e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    if (h > 200) {
      setStageHeight((prev) => (Math.abs(prev - h) > 1 ? h : prev));
    }
  }, []);

  const handleReelSettled = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (stageHeight <= 0) return;
      const offsetY = e.nativeEvent.contentOffset.y;
      const idx = Math.max(
        0,
        Math.min(
          questionsRef.current.length - 1,
          Math.round(offsetY / stageHeight)
        )
      );
      if (idx === currentIdxRef.current) return;
      if (phase === 'exam') {
        flushCurrentQuestionTime();
      }
      currentIdxRef.current = idx;
      setCurrentIdx(idx);
      setVisitedMap((prev) => (prev[idx] ? prev : { ...prev, [idx]: true }));
    },
    [flushCurrentQuestionTime, phase, stageHeight]
  );

  const handleSelectOption = useCallback((qIdx: number, optIdx: number) => {
    if (!examActiveRef.current) return;
    hapticSelection();
    setSelectedMap((prev) => {
      const next = { ...prev };
      if (next[qIdx] === optIdx) {
        delete next[qIdx];
      } else {
        next[qIdx] = optIdx;
      }
      selectedRef.current = next;
      return next;
    });
  }, []);

  const handleToggleMark = useCallback(() => {
    if (!examActiveRef.current) return;
    hapticLight();
    const qIdx = currentIdxRef.current;
    setMarkedMap((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }));
  }, []);

  const handleRetake = useCallback(() => {
    hapticSelection();
    const fresh = buildMiniMockQuestions(questionCount);
    questionsRef.current = fresh;
    currentIdxRef.current = 0;
    selectedRef.current = {};
    timeSpentRef.current = {};
    examEndMsRef.current = Date.now() + durationSec * 1000;
    questionEnteredAtRef.current = Date.now();
    examActiveRef.current = true;

    setQuestions(fresh);
    setCurrentIdx(0);
    setSelectedMap({});
    setMarkedMap({});
    setVisitedMap({ 0: true });
    setTimeSpentMs({});
    setSecondsLeft(durationSec);
    setPaletteOpen(false);
    setSolutionOpen(false);
    setMockResult(null);
    setPhase('exam');
  }, [durationSec, questionCount]);

  const handleShareCard = useCallback(async () => {
    if (!mockResult || isSharing) return;
    hapticSelection();
    setIsSharing(true);
    try {
      const captureFn = shareCardRef.current?.capture;
      if (!captureFn) throw new Error('Capture unavailable');
      const uri = await captureFn();
      const canShareFile = await Sharing.isAvailableAsync();
      if (canShareFile) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Share Mini Mock Result',
          UTI: 'public.png',
        });
        return;
      }
      throw new Error('File sharing unavailable');
    } catch {
      await Share.share({
        message: `SSC CGL Tier-1 ${mockTitle}\nScore: ${formatScore(mockResult.score)} / ${mockResult.totalQuestions * 2} (${mockResult.eloDelta >= 0 ? `+${mockResult.eloDelta}` : mockResult.eloDelta} ELO)\nAccuracy: ${mockResult.accuracyPct}% · Avg ${mockResult.avgSecPerQ}s/Q\n${mockResult.weakestTopicLine}`,
      }).catch(() => {});
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, mockResult, mockTitle]);

  const ctaFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ctaPressSV.value * 4 }],
  }));
  const shareFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sharePressSV.value * 3 }],
  }));
  const retakeFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: retakePressSV.value * 3 }],
  }));

  const handleCtaIn = useCallback(() => {
    ctaPressSV.set(withTiming(1, { duration: 45 }));
  }, [ctaPressSV]);
  const handleCtaOut = useCallback(() => {
    ctaPressSV.set(withSpring(0, { damping: 17, stiffness: 400 }));
  }, [ctaPressSV]);
  const handleShareIn = useCallback(() => {
    sharePressSV.set(withTiming(1, { duration: 42 }));
  }, [sharePressSV]);
  const handleShareOut = useCallback(() => {
    sharePressSV.set(withSpring(0, { damping: 17, stiffness: 420 }));
  }, [sharePressSV]);
  const handleRetakeIn = useCallback(() => {
    retakePressSV.set(withTiming(1, { duration: 42 }));
  }, [retakePressSV]);
  const handleRetakeOut = useCallback(() => {
    retakePressSV.set(withSpring(0, { damping: 17, stiffness: 420 }));
  }, [retakePressSV]);

  const answeredCount = useMemo(
    () => Object.keys(selectedMap).length,
    [selectedMap]
  );
  const markedCount = useMemo(
    () => Object.values(markedMap).filter(Boolean).length,
    [markedMap]
  );
  const skippedSoFar = Math.max(0, questions.length - answeredCount);

  const activeQuestion = questions[currentIdx];
  const timerColor =
    secondsLeft < 60
      ? crimson
      : secondsLeft < 180
        ? amber
        : theme.textPrimary;

  const gridGap = 10;
  const tileWidth = Math.floor((screenWidth - 40 - gridGap) / 2);
  const tileHeight = Math.round(
    Math.min(136, Math.max(96, screenHeight * 0.165))
  );

  const isReview = phase === 'review';

  const getItemLayout = useCallback(
    (_: ArrayLike<PracticeQuestion> | null | undefined, index: number) => ({
      length: stageHeight,
      offset: stageHeight * index,
      index,
    }),
    [stageHeight]
  );

  const renderSlide = useCallback(
    ({ item: q, index: qIdx }: { item: PracticeQuestion; index: number }) => {
      const pickedOpt = selectedMap[qIdx];
      const qMarked = Boolean(markedMap[qIdx]);
      const qSpentSec = Math.round((timeSpentMs[qIdx] ?? 0) / 1000);

      return (
        <View style={[styles.questionSlide, { height: stageHeight }]}>
          <View style={styles.promptBody}>
            <View style={styles.metaRow}>
              <View style={styles.metaLeft}>
                <Text style={[styles.pyqTag, { color: theme.textMuted }]}>
                  {q.pyqTag}
                </Text>
                <Text style={[styles.metaDot, { color: theme.textMuted }]}>
                  ·
                </Text>
                <Text style={[styles.topicTag, { color: theme.accentCrimson }]}>
                  {q.topic}
                </Text>
              </View>

              {isReview ? (
                <Text
                  style={[
                    styles.timeCompareText,
                    {
                      color:
                        qSpentSec > q.avgSeconds ? amber : theme.textMuted,
                    },
                  ]}
                >
                  {qSpentSec}s / {q.avgSeconds}s par
                </Text>
              ) : qMarked ? (
                <Text style={[styles.markedTag, { color: amber }]}>MARKED</Text>
              ) : null}
            </View>

            <MathText
              text={q.prompt[language]}
              color={theme.textPrimary}
              style={styles.promptText}
            />
          </View>

          <View style={[styles.optionsGrid, { gap: gridGap }]}>
            {[0, 2].map((rowStart) => (
              <View key={rowStart} style={[styles.optionsRow, { gap: gridGap }]}>
                {[rowStart, rowStart + 1].map((optIdx) => {
                  const isSelected = pickedOpt === optIdx;
                  const isActualCorrect = q.correctIndex === optIdx;

                  let cardBg = theme.surface;
                  let cardBorder = theme.border;
                  let badgeBg = theme.track;
                  let badgeText = theme.textSecondary;

                  if (!isReview) {
                    if (isSelected) {
                      cardBg = theme.isDark
                        ? 'rgba(168, 88, 79, 0.16)'
                        : 'rgba(148, 76, 68, 0.1)';
                      cardBorder = theme.accentCrimson;
                      badgeBg = theme.accentCrimson;
                      badgeText = '#FAF8F4';
                    }
                  } else {
                    if (isActualCorrect) {
                      cardBg = emeraldBg;
                      cardBorder = emerald;
                      badgeBg = emerald;
                      badgeText = '#FAF8F4';
                    } else if (isSelected && !isActualCorrect) {
                      cardBg = crimsonBg;
                      cardBorder = crimson;
                      badgeBg = crimson;
                      badgeText = '#FAF8F4';
                    }
                  }

                  return (
                    <Pressable
                      key={optIdx}
                      onPress={
                        isReview
                          ? undefined
                          : () => handleSelectOption(qIdx, optIdx)
                      }
                      style={({ pressed }) => [
                        styles.optionTile,
                        {
                          width: tileWidth,
                          minHeight: tileHeight,
                          backgroundColor: cardBg,
                          borderColor: cardBorder,
                          opacity: !isReview && pressed ? 0.8 : 1,
                        },
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                    >
                      <View style={styles.optionTopRow}>
                        <View
                          style={[
                            styles.letterBadge,
                            { backgroundColor: badgeBg },
                          ]}
                        >
                          <Text
                            style={[styles.letterText, { color: badgeText }]}
                          >
                            {OPTION_LETTERS[optIdx]}
                          </Text>
                        </View>

                        {isReview && isActualCorrect ? (
                          <Check size={14} color={emerald} strokeWidth={2.7} />
                        ) : isReview && isSelected && !isActualCorrect ? (
                          <X size={14} color={crimson} strokeWidth={2.7} />
                        ) : null}
                      </View>

                      <View style={styles.optionValueWrap}>
                        <MathText
                          text={q.options[optIdx]}
                          color={theme.textPrimary}
                          style={styles.optionMathText}
                        />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        </View>
      );
    },
    [
      amber,
      crimson,
      crimsonBg,
      emerald,
      emeraldBg,
      gridGap,
      handleSelectOption,
      isReview,
      language,
      markedMap,
      selectedMap,
      stageHeight,
      theme.accentCrimson,
      theme.border,
      theme.isDark,
      theme.surface,
      theme.textMuted,
      theme.textPrimary,
      theme.textSecondary,
      theme.track,
      tileHeight,
      tileWidth,
      timeSpentMs,
    ]
  );

  // ══════════════════════════════════════════════════════════════════
  // PHASE 2: END-OF-TEST AUTOPSY (MockCompleteView)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'complete' && mockResult) {
    const btnLedge = theme.isDark ? '#0B0A0E' : '#CBC2B6';
    const btnFace = theme.isDark ? '#1D1C22' : '#FAF8F4';
    const btnBorder = theme.isDark ? '#2E2C36' : '#DDD5C9';

    return (
      <View
        style={[
          styles.root,
          styles.padX,
          {
            paddingTop: Math.max(insets.top, 12) + 6,
            paddingBottom: Math.max(insets.bottom, 16) + 10,
          },
        ]}
      >
        <View style={styles.completeHeader}>
          <Text style={[styles.completeTitle, { color: amber }]}>
            Mock Complete
          </Text>
          <Pressable
            onPress={() => {
              hapticSelection();
              onExit();
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.doneTopBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <Text style={[styles.doneTopText, { color: theme.textSecondary }]}>
              Done
            </Text>
          </Pressable>
        </View>

        <View style={styles.completeCenter}>
          <ViewShot
            ref={shareCardRef}
            options={{ format: 'png', quality: 1, result: 'tmpfile' }}
            style={styles.captureWrap}
          >
            <MiniMockShareCard
              theme={theme}
              data={{
                score: mockResult.score,
                maxScore: mockResult.totalQuestions * 2,
                mockLabel: mockTitle,
                eloDelta: mockResult.eloDelta,
                correctCount: mockResult.correctCount,
                wrongCount: mockResult.wrongCount,
                skippedCount: mockResult.skippedCount,
                accuracyPct: mockResult.accuracyPct,
                avgSecPerQ: mockResult.avgSecPerQ,
                weakestTopicLine: mockResult.weakestTopicLine,
              }}
            />
          </ViewShot>
        </View>

        <View style={styles.completeDock}>
          <View style={styles.secondaryRow}>
            <Pressable
              onPressIn={handleShareIn}
              onPressOut={handleShareOut}
              onPress={handleShareCard}
              disabled={isSharing}
              style={styles.flexOne}
              accessibilityRole="button"
            >
              <View style={[styles.smallWell, { backgroundColor: btnLedge }]}>
                <Animated.View
                  style={[
                    styles.smallFace,
                    { backgroundColor: btnFace, borderColor: btnBorder },
                    shareFaceStyle,
                  ]}
                >
                  {isSharing ? (
                    <ActivityIndicator size="small" color={amber} />
                  ) : (
                    <Share2 size={15} color={amber} strokeWidth={2.3} />
                  )}
                  <Text style={[styles.smallBtnText, { color: theme.textPrimary }]}>
                    {isSharing ? 'Preparing…' : 'Share Card'}
                  </Text>
                </Animated.View>
              </View>
            </Pressable>

            <Pressable
              onPressIn={handleRetakeIn}
              onPressOut={handleRetakeOut}
              onPress={handleRetake}
              style={styles.flexOne}
              accessibilityRole="button"
            >
              <View style={[styles.smallWell, { backgroundColor: btnLedge }]}>
                <Animated.View
                  style={[
                    styles.smallFace,
                    { backgroundColor: btnFace, borderColor: btnBorder },
                    retakeFaceStyle,
                  ]}
                >
                  <RotateCcw
                    size={15}
                    color={theme.textSecondary}
                    strokeWidth={2.3}
                  />
                  <Text style={[styles.smallBtnText, { color: theme.textPrimary }]}>
                    Retake
                  </Text>
                </Animated.View>
              </View>
            </Pressable>
          </View>

          <Pressable
            onPressIn={handleCtaIn}
            onPressOut={handleCtaOut}
            onPress={() => {
              hapticSelection();
              setCurrentIdx(0);
              currentIdxRef.current = 0;
              setSolutionOpen(false);
              setPhase('review');
            }}
            accessibilityRole="button"
          >
            <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
              <Animated.View
                style={[
                  styles.ctaFace,
                  { backgroundColor: ctaBg, borderColor: ctaBorder },
                  ctaFaceStyle,
                ]}
              >
                <Text style={[styles.ctaText, { color: ctaInk }]}>
                  Review Solutions
                </Text>
                <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
              </Animated.View>
            </View>
          </Pressable>
        </View>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════
  // PHASE 1 & 3: LIVE EXAM OR SOLUTION REVIEW
  // ══════════════════════════════════════════════════════════════════
  const isMarked = Boolean(markedMap[currentIdx]);

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: Math.max(insets.top, 8) + 2,
          paddingBottom: Math.max(insets.bottom, 12) + 4,
        },
      ]}
    >
      {/* Exam / Review Header */}
      <View style={styles.examHeader}>
        {isReview ? (
          <Pressable
            onPress={() => {
              hapticSelection();
              setSolutionOpen(false);
              setPhase('complete');
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.bareHeaderBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <ArrowLeft size={18} color={theme.textPrimary} strokeWidth={2.2} />
            <Text style={[styles.bareHeaderLabel, { color: theme.textSecondary }]}>
              Summary
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={() => setQuitConfirmOpen(true)}
            hitSlop={10}
            style={({ pressed }) => [
              styles.iconBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.65 : 1,
              },
            ]}
            accessibilityLabel="Quit mock"
          >
            <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
          </Pressable>
        )}

        {isReview ? (
          <Text style={[styles.reviewCountText, { color: theme.textPrimary }]}>
            Review {currentIdx + 1} / {questions.length}
          </Text>
        ) : (
          <View style={styles.timerCenter}>
            <Clock size={14} color={timerColor} strokeWidth={2.3} />
            <Text style={[styles.timerText, { color: timerColor }]}>
              {formatTimer(secondsLeft)}
            </Text>
          </View>
        )}

        <View style={styles.headerRight}>
          {!isReview ? (
            <Text style={[styles.qBadgeText, { color: theme.textSecondary }]}>
              Q {currentIdx + 1}/{questions.length}
            </Text>
          ) : null}

          <Pressable
            onPress={() => {
              hapticSelection();
              if (!isReview) flushCurrentQuestionTime();
              setPaletteOpen(true);
            }}
            style={({ pressed }) => [
              styles.iconBox,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
            accessibilityLabel="Open question palette"
          >
            <LayoutGrid size={15.5} color={theme.textPrimary} strokeWidth={2.1} />
          </Pressable>

          {!isReview ? (
            <Pressable
              onPress={() => {
                hapticSelection();
                flushCurrentQuestionTime();
                setSubmitConfirmOpen(true);
              }}
              style={({ pressed }) => [
                styles.submitChip,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[styles.submitChipText, { color: theme.textPrimary }]}>
                Submit
              </Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {/* Vertical Reel Stage (swipe up/down OR use Prev / Next buttons) */}
      <View style={styles.reelViewport} onLayout={handleStageLayout}>
        <FlatList
          ref={reelListRef}
          data={questions}
          keyExtractor={(item) => item.id}
          renderItem={renderSlide}
          pagingEnabled
          snapToInterval={stageHeight}
          snapToAlignment="start"
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={getItemLayout}
          onMomentumScrollEnd={handleReelSettled}
          onScrollEndDrag={handleReelSettled}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={3}
          removeClippedSubviews
        />
      </View>

      {/* Clean Bottom Exam / Review Bar */}
      <View style={styles.bottomBar}>
        <Pressable
          disabled={currentIdx === 0}
          onPress={() => {
            hapticSelection();
            jumpToQuestion(currentIdx - 1);
          }}
          style={({ pressed }) => [
            styles.navBtn,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              opacity: currentIdx === 0 ? 0.35 : pressed ? 0.7 : 1,
            },
          ]}
        >
          <ArrowLeft size={16} color={theme.textPrimary} strokeWidth={2.2} />
          <Text style={[styles.navBtnText, { color: theme.textPrimary }]}>
            Prev
          </Text>
        </Pressable>

        {isReview ? (
          <Pressable
            onPress={() => {
              hapticSelection();
              setSolutionOpen(true);
            }}
            style={({ pressed }) => [
              styles.markBtn,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <BookOpen size={15} color={theme.textPrimary} strokeWidth={2.2} />
            <Text style={[styles.navBtnText, { color: theme.textPrimary }]}>
              Solution
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={handleToggleMark}
            style={({ pressed }) => [
              styles.markBtn,
              {
                backgroundColor: isMarked ? amberBg : theme.surface,
                borderColor: isMarked ? amber : theme.border,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Bookmark
              size={14.5}
              color={isMarked ? amber : theme.textSecondary}
              fill={isMarked ? amber : 'none'}
              strokeWidth={2.2}
            />
            <Text
              style={[
                styles.navBtnText,
                { color: isMarked ? amber : theme.textSecondary },
              ]}
            >
              Mark
            </Text>
          </Pressable>
        )}

        {!isReview && currentIdx === questions.length - 1 ? (
          <Pressable
            onPress={() => {
              hapticSelection();
              flushCurrentQuestionTime();
              setSubmitConfirmOpen(true);
            }}
            style={({ pressed }) => [
              styles.primaryNextBtn,
              {
                backgroundColor: ctaBg,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={[styles.primaryNextText, { color: ctaInk }]}>
              Submit
            </Text>
            <Check size={16} color={ctaInk} strokeWidth={2.6} />
          </Pressable>
        ) : (
          <Pressable
            disabled={isReview && currentIdx === questions.length - 1}
            onPress={() => {
              hapticSelection();
              jumpToQuestion(currentIdx + 1);
            }}
            style={({ pressed }) => [
              styles.primaryNextBtn,
              {
                backgroundColor: ctaBg,
                opacity:
                  isReview && currentIdx === questions.length - 1
                    ? 0.35
                    : pressed
                      ? 0.85
                      : 1,
              },
            ]}
          >
            <Text style={[styles.primaryNextText, { color: ctaInk }]}>
              Next
            </Text>
            <ArrowRight size={16} color={ctaInk} strokeWidth={2.4} />
          </Pressable>
        )}
      </View>

      {/* 5×5 CBT Question Palette Drawer */}
      {paletteOpen ? (
        <View style={[StyleSheet.absoluteFill, styles.modalBackdrop]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setPaletteOpen(false)}
          />
          <View
            style={[
              styles.paletteSheet,
              {
                backgroundColor: theme.isDark ? '#16151B' : '#FAF8F4',
                borderColor: theme.border,
                paddingBottom: Math.max(insets.bottom, 16) + 8,
              },
            ]}
          >
            <View style={styles.paletteHeader}>
              <Text style={[styles.paletteTitle, { color: theme.textPrimary }]}>
                Question Palette
              </Text>
              <Pressable
                onPress={() => setPaletteOpen(false)}
                hitSlop={10}
                style={styles.paletteCloseBtn}
              >
                <X size={18} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.paletteCountsRow}>
              <Text style={[styles.paletteCountText, { color: emerald }]}>
                {answeredCount} Answered
              </Text>
              <Text style={[styles.paletteCountDot, { color: theme.textMuted }]}>
                ·
              </Text>
              <Text style={[styles.paletteCountText, { color: amber }]}>
                {markedCount} Marked
              </Text>
              <Text style={[styles.paletteCountDot, { color: theme.textMuted }]}>
                ·
              </Text>
              <Text style={[styles.paletteCountText, { color: theme.textMuted }]}>
                {skippedSoFar} Skipped
              </Text>
            </View>

            {/* 5×5 Grid */}
            <View style={styles.paletteGrid}>
              {[0, 1, 2, 3, 4].map((r) => (
                <View key={r} style={styles.paletteRow}>
                  {[0, 1, 2, 3, 4].map((c) => {
                    const idx = r * 5 + c;
                    const isCur = idx === currentIdx;
                    const isAns = selectedMap[idx] !== undefined;
                    const isRev = Boolean(markedMap[idx]);
                    const isVis = Boolean(visitedMap[idx]);

                    let bg = 'transparent';
                    let border = theme.isDark
                      ? 'rgba(255, 255, 255, 0.08)'
                      : 'rgba(30, 27, 24, 0.1)';
                    let textCol = theme.textMuted;

                    if (isAns) {
                      bg = emeraldBg;
                      border = emerald;
                      textCol = theme.textPrimary;
                    } else if (isVis) {
                      bg = theme.isDark
                        ? 'rgba(255, 255, 255, 0.04)'
                        : 'rgba(30, 27, 24, 0.04)';
                      border = theme.isDark ? '#32303B' : '#CFC7BC';
                      textCol = theme.textSecondary;
                    }

                    if (isRev) {
                      border = amber;
                      textCol = theme.textPrimary;
                    }

                    if (isCur) {
                      border = theme.textPrimary;
                      textCol = theme.textPrimary;
                    }

                    return (
                      <Pressable
                        key={idx}
                        onPress={() => {
                          hapticSelection();
                          jumpToQuestion(idx);
                        }}
                        style={[
                          styles.paletteTile,
                          {
                            backgroundColor: bg,
                            borderColor: border,
                            borderWidth: isCur ? 2 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[styles.paletteTileText, { color: textCol }]}
                        >
                          {idx + 1}
                        </Text>
                        {isRev ? (
                          <View
                            style={[
                              styles.paletteMarkDot,
                              { backgroundColor: amber },
                            ]}
                          />
                        ) : null}
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </View>

            {!isReview ? (
              <Pressable
                onPress={() => {
                  hapticSelection();
                  submitMock();
                }}
                style={({ pressed }) => [
                  styles.paletteSubmitBtn,
                  {
                    backgroundColor: ctaBg,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.paletteSubmitText, { color: ctaInk }]}>
                  Submit Mock
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}

      {/* Quick Quit Confirmation Overlay */}
      {quitConfirmOpen ? (
        <View style={[StyleSheet.absoluteFill, styles.dialogBackdrop]}>
          <View
            style={[
              styles.dialogBox,
              {
                backgroundColor: theme.isDark ? '#18171E' : '#FAF8F4',
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.dialogTitle, { color: theme.textPrimary }]}>
              Quit mock?
            </Text>
            <Text style={[styles.dialogDesc, { color: theme.textSecondary }]}>
              Progress will be lost.
            </Text>
            <View style={styles.dialogActions}>
              <Pressable
                onPress={() => setQuitConfirmOpen(false)}
                style={[
                  styles.dialogBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text
                  style={[styles.dialogBtnText, { color: theme.textPrimary }]}
                >
                  Keep Going
                </Text>
              </Pressable>
              <Pressable
                onPress={() => {
                  examActiveRef.current = false;
                  setQuitConfirmOpen(false);
                  onExit();
                }}
                style={[
                  styles.dialogBtn,
                  { backgroundColor: crimsonBg, borderColor: crimson },
                ]}
              >
                <Text style={[styles.dialogBtnText, { color: crimson }]}>
                  Quit
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      {/* Quick Submit Confirmation Overlay */}
      {submitConfirmOpen ? (
        <View style={[StyleSheet.absoluteFill, styles.dialogBackdrop]}>
          <View
            style={[
              styles.dialogBox,
              {
                backgroundColor: theme.isDark ? '#18171E' : '#FAF8F4',
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={[styles.dialogTitle, { color: theme.textPrimary }]}>
              Submit Mini Mock?
            </Text>
            <Text style={[styles.dialogDesc, { color: theme.textSecondary }]}>
              {answeredCount} of {questions.length} answered · {skippedSoFar} unattempted.
            </Text>
            <View style={styles.dialogActions}>
              <Pressable
                onPress={() => setSubmitConfirmOpen(false)}
                style={[
                  styles.dialogBtn,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text
                  style={[styles.dialogBtnText, { color: theme.textPrimary }]}
                >
                  Review
                </Text>
              </Pressable>
              <Pressable
                onPress={submitMock}
                style={[
                  styles.dialogBtn,
                  { backgroundColor: ctaBg, borderColor: ctaBorder },
                ]}
              >
                <Text style={[styles.dialogBtnText, { color: ctaInk }]}>
                  Submit Now
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : null}

      {/* Full SolutionSheet Unlocked ONLY During Post-Mock Review */}
      {isReview && solutionOpen && activeQuestion ? (
        <View
          style={[
            StyleSheet.absoluteFill,
            styles.solutionOverlay,
            { backgroundColor: theme.bgEdge },
          ]}
        >
          <SolutionSheet
            question={activeQuestion}
            language={language}
            theme={theme}
            saved={Boolean(savedIds[activeQuestion.id])}
            width={screenWidth}
            onToggleSave={(id) =>
              setSavedIds((prev) => ({ ...prev, [id]: !prev[id] }))
            }
            onClose={() => setSolutionOpen(false)}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  padX: {
    paddingHorizontal: 22,
  },
  examHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 8,
  },
  bareHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 36,
  },
  bareHeaderLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timerText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  reviewCountText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  qBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  submitChip: {
    height: 36,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitChipText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },

  // VERTICAL REEL QUESTION + OPTIONS
  reelViewport: {
    flex: 1,
    overflow: 'hidden',
  },
  questionSlide: {
    paddingHorizontal: 20,
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  promptBody: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 10,
    gap: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  pyqTag: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
  metaDot: {
    fontSize: 11.5,
  },
  topicTag: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 1.2,
  },
  markedTag: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  timeCompareText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  promptText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 21,
    lineHeight: 31,
  },
  optionsGrid: {
    width: '100%',
    paddingTop: 8,
  },
  optionsRow: {
    flexDirection: 'row',
  },
  optionTile: {
    borderRadius: 16,
    borderWidth: 1.25,
    padding: 13,
    justifyContent: 'space-between',
    gap: 10,
  },
  optionTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  letterBadge: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
  },
  optionValueWrap: {
    justifyContent: 'center',
  },
  optionMathText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    lineHeight: 23,
    fontVariant: ['tabular-nums'],
  },

  // BOTTOM EXAM BAR
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  navBtn: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  markBtn: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  navBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  primaryNextBtn: {
    height: 48,
    paddingHorizontal: 20,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  primaryNextText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
  },

  // 5×5 PALETTE DRAWER
  modalBackdrop: {
    backgroundColor: 'rgba(5, 5, 8, 0.65)',
    justifyContent: 'flex-end',
    zIndex: 50,
  },
  paletteSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 18,
    gap: 14,
  },
  paletteHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  paletteTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  paletteCloseBtn: {
    padding: 4,
  },
  paletteCountsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paletteCountText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  paletteCountDot: {
    fontSize: 12,
  },
  paletteGrid: {
    gap: 8,
  },
  paletteRow: {
    flexDirection: 'row',
    gap: 8,
  },
  paletteTile: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  paletteTileText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  paletteMarkDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  paletteSubmitBtn: {
    height: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  paletteSubmitText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15.5,
  },

  // CONFIRM DIALOGS
  dialogBackdrop: {
    backgroundColor: 'rgba(5, 5, 8, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    zIndex: 60,
  },
  dialogBox: {
    width: '100%',
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 8,
  },
  dialogTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
  },
  dialogDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    marginBottom: 8,
  },
  dialogActions: {
    flexDirection: 'row',
    gap: 10,
  },
  dialogBtn: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },

  // COMPLETE VIEW
  completeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 38,
  },
  completeTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: 0.3,
  },
  doneTopBtn: {
    height: 36,
    paddingLeft: 10,
    justifyContent: 'center',
  },
  doneTopText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  completeCenter: {
    flex: 1,
    justifyContent: 'center',
  },
  captureWrap: {
    borderRadius: 28,
  },
  completeDock: {
    gap: 10,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  flexOne: {
    flex: 1,
  },
  smallWell: {
    borderRadius: 17,
    paddingBottom: 3.5,
  },
  smallFace: {
    minHeight: 50,
    borderRadius: 15.5,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  smallBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  ctaWell: {
    borderRadius: 20,
    paddingBottom: 4.5,
  },
  ctaFace: {
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.25,
  },
  solutionOverlay: {
    zIndex: 70,
  },
});
