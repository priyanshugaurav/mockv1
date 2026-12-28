import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BackHandler,
  LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ArrowRight,
  Delete,
  Flame,
  RotateCcw,
  SkipForward,
  Swords,
  Trophy,
  X,
} from 'lucide-react-native';
import {
  CALC_CATEGORIES,
  CalcCategory,
  CalcQuestion,
  generateCalcQuestion,
  getCalcCategoryBadge,
  getComboMultiplier,
} from '../engine/calcGenerator';
import {
  BlitzDuration,
  CalcBlitzStats,
  getBlitzLevelInfo,
  loadCalcBlitzStats,
  recordCalcBlitzRun,
} from '../utils/calcBlitzStore';
import { ThemePalette } from '../theme/colors';
import { hapticSelection } from '../utils/haptics';

type BlitzPhase = 'setup' | 'playing' | 'result';

export interface CalcBlitzRunSummary {
  category: CalcCategory;
  durationSec: BlitzDuration;
  solved: number;
  attempts: number;
  skipped: number;
  score: number;
  qpm: number;
  accuracy: number;
  bestCombo: number;
  isNewPb: boolean;
  xpEarned: number;
  leveledUp: boolean;
}

interface CalcBlitzScreenProps {
  theme: ThemePalette;
  onExit: () => void;
  onChallengeDuel?: (summary: CalcBlitzRunSummary) => void;
}

const DURATIONS: BlitzDuration[] = [30, 60, 90];
const TRACK_PAD = 3;

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.ceil(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getExpressionFontSize(expr: string, compact: boolean): number {
  const len = expr.length;
  if (len <= 7) return compact ? 44 : 50;
  if (len <= 10) return compact ? 40 : 46;
  if (len <= 13) return compact ? 34 : 40;
  return compact ? 30 : 35;
}

interface DurationSliderProps {
  value: BlitzDuration;
  onChange: (next: BlitzDuration) => void;
  theme: ThemePalette;
}

const DurationSlider = React.memo(function DurationSlider({
  value,
  onChange,
  theme,
}: DurationSliderProps) {
  const activeIdx = Math.max(0, DURATIONS.indexOf(value));
  const [trackW, setTrackW] = useState(0);
  const segW =
    trackW > TRACK_PAD * 2 ? (trackW - TRACK_PAD * 2) / DURATIONS.length : 0;

  const thumbX = useSharedValue(0);
  const measured = useSharedValue(false);

  useEffect(() => {
    if (segW <= 0) return;
    const target = activeIdx * segW;
    if (!measured.value) {
      thumbX.value = target;
      measured.value = true;
    } else {
      thumbX.value = withSpring(target, {
        damping: 22,
        stiffness: 380,
        mass: 0.6,
      });
    }
  }, [activeIdx, measured, segW, thumbX]);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setTrackW((prev) => (Math.abs(prev - w) > 0.5 ? w : prev));
  }, []);

  const thumbStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: thumbX.value }],
  }));

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.durationTrack,
        {
          backgroundColor: theme.isDark
            ? 'rgba(255, 255, 255, 0.04)'
            : 'rgba(30, 27, 24, 0.05)',
          borderColor: theme.border,
        },
      ]}
    >
      {segW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.durationThumb,
            { width: segW, backgroundColor: theme.accentCrimson },
            thumbStyle,
          ]}
        />
      ) : null}

      {DURATIONS.map((sec) => {
        const active = sec === value;
        return (
          <Pressable
            key={sec}
            onPress={() => {
              hapticSelection();
              if (sec !== value) onChange(sec);
            }}
            style={styles.durationBtn}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                styles.durationLabel,
                {
                  color: active ? '#FAF8F4' : theme.textSecondary,
                  fontFamily: active
                    ? 'PlusJakartaSans_800ExtraBold'
                    : 'PlusJakartaSans_600SemiBold',
                },
              ]}
            >
              {sec}s
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
});

interface NumpadKeyProps {
  label?: string;
  variant?: 'digit' | 'skip' | 'backspace';
  theme: ThemePalette;
  keyHeight: number;
  onTrigger: () => void;
  accessibilityLabel: string;
}

const NumpadKey = React.memo(function NumpadKey({
  label,
  variant = 'digit',
  theme,
  keyHeight,
  onTrigger,
  accessibilityLabel,
}: NumpadKeyProps) {
  const pressSV = useSharedValue(0);

  const idleBg =
    variant === 'digit'
      ? theme.isDark
        ? '#18171D'
        : '#FAF8F4'
      : theme.isDark
        ? 'rgba(255, 255, 255, 0.032)'
        : 'rgba(30, 27, 24, 0.04)';

  const activeBg =
    variant === 'digit'
      ? theme.isDark
        ? '#26242D'
        : '#ECE6DE'
      : theme.isDark
        ? 'rgba(255, 255, 255, 0.08)'
        : 'rgba(30, 27, 24, 0.1)';

  const animStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pressSV.value, [0, 1], [idleBg, activeBg]),
    transform: [{ scale: 1 - pressSV.value * 0.05 }],
  }));

  const handlePressIn = useCallback(() => {
    pressSV.set(withTiming(1, { duration: 40 }));
    hapticSelection();
    onTrigger();
  }, [onTrigger, pressSV]);

  const handlePressOut = useCallback(() => {
    pressSV.set(withTiming(0, { duration: 110, easing: Easing.out(Easing.cubic) }));
  }, [pressSV]);

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.numKeyFlex}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <Animated.View
        style={[
          styles.numKey,
          {
            minHeight: keyHeight,
            borderColor: theme.isDark
              ? 'rgba(255, 255, 255, 0.075)'
              : 'rgba(30, 27, 24, 0.1)',
          },
          animStyle,
        ]}
      >
        {variant === 'digit' ? (
          <Text style={[styles.numKeyDigit, { color: theme.textPrimary }]}>
            {label}
          </Text>
        ) : variant === 'skip' ? (
          <View style={styles.skipKeyInner}>
            <SkipForward
              size={15}
              color={theme.textSecondary}
              strokeWidth={2.2}
            />
            <Text style={[styles.numKeyAction, { color: theme.textSecondary }]}>
              Skip
            </Text>
          </View>
        ) : (
          <Delete size={22} color={theme.textSecondary} strokeWidth={2.1} />
        )}
      </Animated.View>
    </Pressable>
  );
});

/**
 * Full-screen, dopamine-heavy Matiks-style Calc Blitz speed-math screen.
 * Shares the app's single obsidian/parchment AtmosphericBackground with zero
 * green tint, reserving emerald strictly for 80ms correct flashes and crimson
 * for errors / under-10s urgency.
 */
export function CalcBlitzScreen({
  theme,
  onExit,
  onChallengeDuel,
}: CalcBlitzScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 700;

  const [phase, setPhase] = useState<BlitzPhase>('setup');
  const [durationSec, setDurationSec] = useState<BlitzDuration>(60);
  const [category, setCategory] = useState<CalcCategory>('mix');
  const [stats, setStats] = useState<CalcBlitzStats>(() => loadCalcBlitzStats());

  // Playing UI state (updated minimally to avoid 60Hz JS renders)
  const [question, setQuestion] = useState<CalcQuestion>(() =>
    generateCalcQuestion('mix', 0)
  );
  const [typedInput, setTypedInput] = useState('');
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [solved, setSolved] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastPopText, setLastPopText] = useState<string>('');
  const [result, setResult] = useState<CalcBlitzRunSummary | null>(null);
  const [duelHintVisible, setDuelHintVisible] = useState(false);

  // Authoritative refs so ultra-fast two-thumb taps never see stale state
  const runActiveRef = useRef(false);
  const endTimeRef = useRef(0);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const questionRef = useRef<CalcQuestion>(question);
  const inputRef = useRef('');
  const solvedRef = useRef(0);
  const attemptsRef = useRef(0);
  const skippedRef = useRef(0);
  const scoreRef = useRef(0);
  const streakRef = useRef(0);
  const bestComboRef = useRef(0);
  const categoryRef = useRef<CalcCategory>(category);
  const durationRef = useRef<BlitzDuration>(durationSec);

  // UI-thread Reanimated values
  const timerProgress = useSharedValue(1);
  const inputShakeX = useSharedValue(0);
  const inputScale = useSharedValue(1);
  const correctFlash = useSharedValue(0);
  const errorFlash = useSharedValue(0);
  const exprEnter = useSharedValue(1);
  const comboPop = useSharedValue(1);
  const popOpacity = useSharedValue(0);
  const popY = useSharedValue(0);
  const caretOpacity = useSharedValue(1);
  const timerPulse = useSharedValue(1);

  const emerald = theme.isDark ? '#3CA368' : '#2E7D4F';
  const emeraldBg = theme.isDark
    ? 'rgba(60, 163, 104, 0.22)'
    : 'rgba(46, 125, 79, 0.14)';
  const crimson = theme.isDark ? '#C95A52' : '#A93F39';
  const crimsonBg = theme.isDark
    ? 'rgba(201, 90, 82, 0.2)'
    : 'rgba(169, 63, 57, 0.12)';
  const amber = theme.accentWarm;

  const stopTimer = useCallback(() => {
    if (tickTimerRef.current) {
      clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  }, []);

  const finishRun = useCallback(() => {
    if (!runActiveRef.current) return;
    runActiveRef.current = false;
    stopTimer();

    const dur = durationRef.current;
    const totalSolved = solvedRef.current;
    const totalAttempts = attemptsRef.current;
    const totalSkipped = skippedRef.current;
    const finalScore = scoreRef.current;
    const bestCombo = bestComboRef.current;
    const qpm = Math.round((totalSolved / dur) * 60);
    const accuracy =
      totalAttempts > 0
        ? Math.min(100, Math.round((totalSolved / totalAttempts) * 100))
        : 0;

    const recorded = recordCalcBlitzRun({
      durationSec: dur,
      solved: totalSolved,
      qpm,
      accuracy,
      bestCombo,
      score: finalScore,
    });

    setStats(recorded.stats);
    setResult({
      category: categoryRef.current,
      durationSec: dur,
      solved: totalSolved,
      attempts: totalAttempts,
      skipped: totalSkipped,
      score: finalScore,
      qpm,
      accuracy,
      bestCombo,
      isNewPb: recorded.isNewPb,
      xpEarned: recorded.xpEarned,
      leveledUp: recorded.leveledUp,
    });
    setDuelHintVisible(false);
    setPhase('result');

    if (recorded.isNewPb || totalSolved >= 8) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [stopTimer]);

  const startRun = useCallback(() => {
    stopTimer();
    const cat = category;
    const dur = durationSec;
    categoryRef.current = cat;
    durationRef.current = dur;

    const firstQ = generateCalcQuestion(cat, 0);
    questionRef.current = firstQ;
    inputRef.current = '';
    solvedRef.current = 0;
    attemptsRef.current = 0;
    skippedRef.current = 0;
    scoreRef.current = 0;
    streakRef.current = 0;
    bestComboRef.current = 0;

    setQuestion(firstQ);
    setTypedInput('');
    setSecondsLeft(dur);
    setSolved(0);
    setScore(0);
    setStreak(0);
    setLastPopText('');
    setResult(null);
    setDuelHintVisible(false);
    setPhase('playing');

    runActiveRef.current = true;
    const now = Date.now();
    endTimeRef.current = now + dur * 1000;

    timerProgress.set(1);
    timerProgress.set(
      withTiming(0, {
        duration: dur * 1000,
        easing: Easing.linear,
      })
    );
    correctFlash.set(0);
    errorFlash.set(0);
    inputShakeX.set(0);
    inputScale.set(1);
    exprEnter.set(1);
    popOpacity.set(0);
    timerPulse.set(1);

    let lastShownSec: number = dur;
    tickTimerRef.current = setInterval(() => {
      if (!runActiveRef.current) return;
      const remMs = endTimeRef.current - Date.now();
      if (remMs <= 0) {
        setSecondsLeft(0);
        finishRun();
        return;
      }
      const nextSec = Math.ceil(remMs / 1000);
      if (nextSec !== lastShownSec) {
        lastShownSec = nextSec;
        setSecondsLeft(nextSec);
      }
    }, 100);
  }, [
    category,
    correctFlash,
    durationSec,
    errorFlash,
    exprEnter,
    finishRun,
    inputScale,
    inputShakeX,
    popOpacity,
    stopTimer,
    timerProgress,
    timerPulse,
  ]);

  useEffect(() => {
    return () => {
      runActiveRef.current = false;
      stopTimer();
    };
  }, [stopTimer]);

  // Blinking thin caret only while actively playing
  useEffect(() => {
    if (phase !== 'playing') {
      caretOpacity.set(1);
      return;
    }
    caretOpacity.set(
      withRepeat(
        withSequence(
          withTiming(1, { duration: 420 }),
          withTiming(0.08, { duration: 420 })
        ),
        -1,
        true
      )
    );
  }, [caretOpacity, phase]);

  // Subtle urgency pulse under 10s
  useEffect(() => {
    if (phase === 'playing' && secondsLeft <= 10 && secondsLeft > 0) {
      timerPulse.set(
        withSequence(
          withTiming(1.1, { duration: 90, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) })
        )
      );
    }
  }, [phase, secondsLeft, timerPulse]);

  // Hardware back support
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'playing') {
        runActiveRef.current = false;
        stopTimer();
        setPhase('setup');
        return true;
      }
      if (phase === 'result') {
        setPhase('setup');
        return true;
      }
      onExit();
      return true;
    });
    return () => sub.remove();
  }, [onExit, phase, stopTimer]);

  const loadNextQuestion = useCallback(
    (nextStreak: number) => {
      const prev = questionRef.current;
      const nextQ = generateCalcQuestion(
        categoryRef.current,
        nextStreak,
        prev.expression,
        prev.category
      );
      questionRef.current = nextQ;
      inputRef.current = '';
      setQuestion(nextQ);
      setTypedInput('');

      exprEnter.set(0);
      exprEnter.set(
        withTiming(1, { duration: 110, easing: Easing.bezier(0.22, 1, 0.36, 1) })
      );
    },
    [exprEnter]
  );

  const triggerErrorShake = useCallback(
    (skipToNext: boolean) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft).catch(() => {});
      streakRef.current = 0;
      setStreak(0);
      attemptsRef.current += 1;

      if (skipToNext) {
        skippedRef.current += 1;
      }

      inputShakeX.set(
        withSequence(
          withTiming(-6, { duration: 35, easing: Easing.out(Easing.quad) }),
          withTiming(6, { duration: 48, easing: Easing.out(Easing.quad) }),
          withTiming(-4, { duration: 38, easing: Easing.out(Easing.quad) }),
          withTiming(3, { duration: 32, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 32, easing: Easing.out(Easing.cubic) })
        )
      );
      errorFlash.set(1);
      errorFlash.set(
        withDelay(
          110,
          withTiming(0, { duration: 180, easing: Easing.out(Easing.cubic) })
        )
      );

      if (skipToNext) {
        loadNextQuestion(0);
      } else {
        inputRef.current = '';
        setTypedInput('');
      }
    },
    [errorFlash, inputShakeX, loadNextQuestion]
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (!runActiveRef.current) return;
      const cur = inputRef.current;
      // Ignore leading zero since every generated answer is a positive integer
      if (digit === '0' && cur.length === 0) return;
      // Soft cap to prevent unbounded string growth
      if (cur.length >= 6) return;

      const next = cur + digit;
      const target = questionRef.current.answer;
      const targetLen = String(target).length;

      // Exact millisecond match -> auto-submit immediately!
      if (Number(next) === target) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        const nextStreak = streakRef.current + 1;
        const mult = getComboMultiplier(nextStreak);
        const points = 10 * mult;

        streakRef.current = nextStreak;
        if (nextStreak > bestComboRef.current) {
          bestComboRef.current = nextStreak;
        }
        solvedRef.current += 1;
        attemptsRef.current += 1;
        scoreRef.current += points;

        setStreak(nextStreak);
        setSolved(solvedRef.current);
        setScore(scoreRef.current);
        setLastPopText(mult > 1 ? `+${points} · ×${mult}` : `+${points}`);

        // 80ms emerald flash + crisp dopamine pop
        correctFlash.set(1);
        correctFlash.set(
          withDelay(
            80,
            withTiming(0, { duration: 150, easing: Easing.out(Easing.cubic) })
          )
        );
        inputScale.set(
          withSequence(
            withTiming(1.045, { duration: 55, easing: Easing.out(Easing.quad) }),
            withSpring(1, { damping: 16, stiffness: 360 })
          )
        );
        popOpacity.set(1);
        popY.set(0);
        popY.set(
          withTiming(-24, { duration: 420, easing: Easing.out(Easing.cubic) })
        );
        popOpacity.set(
          withDelay(180, withTiming(0, { duration: 240 }))
        );
        if (nextStreak === 3 || nextStreak === 7 || nextStreak === 12 || nextStreak > 3) {
          comboPop.set(
            withSequence(
              withTiming(1.22, { duration: 70 }),
              withSpring(1, { damping: 13, stiffness: 380 })
            )
          );
        }

        loadNextQuestion(nextStreak);
        return;
      }

      // Length exceeded target digits -> short error haptic + 6px shake + auto-clear
      if (next.length > targetLen) {
        triggerErrorShake(false);
        return;
      }

      inputRef.current = next;
      setTypedInput(next);
    },
    [
      comboPop,
      correctFlash,
      inputScale,
      loadNextQuestion,
      popOpacity,
      popY,
      triggerErrorShake,
    ]
  );

  const handleBackspace = useCallback(() => {
    if (!runActiveRef.current) return;
    if (inputRef.current.length === 0) return;
    const next = inputRef.current.slice(0, -1);
    inputRef.current = next;
    setTypedInput(next);
  }, []);

  const handleSkip = useCallback(() => {
    if (!runActiveRef.current) return;
    triggerErrorShake(true);
  }, [triggerErrorShake]);

  const handleAbort = useCallback(() => {
    runActiveRef.current = false;
    stopTimer();
    setPhase('setup');
  }, [stopTimer]);

  // Animated styles
  const progressBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: timerProgress.value }],
    backgroundColor: interpolateColor(
      timerProgress.value,
      [0, 0.16, 0.35, 1],
      [crimson, crimson, amber, theme.accentCrimson]
    ),
  }));

  const timerTextAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: timerPulse.value }],
  }));

  const exprAnimStyle = useAnimatedStyle(() => ({
    opacity: 0.25 + exprEnter.value * 0.75,
    transform: [{ translateY: (1 - exprEnter.value) * 8 }],
  }));

  const inputBoxAnimStyle = useAnimatedStyle(() => {
    const borderCol =
      correctFlash.value > errorFlash.value
        ? interpolateColor(
            correctFlash.value,
            [0, 1],
            [theme.border, emerald]
          )
        : interpolateColor(
            errorFlash.value,
            [0, 1],
            [theme.border, crimson]
          );
    const bgCol =
      correctFlash.value > errorFlash.value
        ? interpolateColor(
            correctFlash.value,
            [0, 1],
            [theme.surface, emeraldBg]
          )
        : interpolateColor(
            errorFlash.value,
            [0, 1],
            [theme.surface, crimsonBg]
          );
    return {
      borderColor: borderCol,
      backgroundColor: bgCol,
      transform: [
        { translateX: inputShakeX.value },
        { scale: inputScale.value },
      ],
    };
  });

  const caretAnimStyle = useAnimatedStyle(() => ({
    opacity: caretOpacity.value,
  }));

  const popAnimStyle = useAnimatedStyle(() => ({
    opacity: popOpacity.value,
    transform: [{ translateY: popY.value }],
  }));

  const comboAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: comboPop.value }],
  }));

  const levelInfo = useMemo(() => getBlitzLevelInfo(stats.xp), [stats.xp]);
  const selectedDurPb = stats.bestQpmByDuration[durationSec] ?? 0;
  const comboMult = getComboMultiplier(streak);
  const exprFontSize = getExpressionFontSize(question.expression, isCompact);
  const numKeyHeight = Math.max(62, Math.min(72, Math.round(screenHeight * 0.088)));
  const isUrgent = secondsLeft <= 10;

  if (phase === 'playing') {
    return (
      <View
        style={[
          styles.root,
          {
            paddingTop: Math.max(insets.top, 8),
            paddingBottom: Math.max(insets.bottom, 10),
          },
        ]}
      >
        {/* Top ~15%: Thin depleting progress bar + compact HUD */}
        <View style={styles.playTopSection}>
          <View
            style={[
              styles.progressTrack,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(255, 255, 255, 0.07)'
                  : 'rgba(30, 27, 24, 0.08)',
              },
            ]}
          >
            <Animated.View style={[styles.progressFill, progressBarStyle]} />
          </View>

          <View style={styles.hudRow}>
            <View style={styles.hudSideLeft}>
              <Pressable
                onPress={handleAbort}
                hitSlop={10}
                style={({ pressed }) => [
                  styles.abortBtn,
                  {
                    borderColor: theme.border,
                    backgroundColor: theme.surface,
                    opacity: pressed ? 0.65 : 1,
                  },
                ]}
                accessibilityLabel="End Blitz early"
              >
                <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
              </Pressable>
            </View>

            <Animated.View style={[styles.clockWrap, timerTextAnimStyle]}>
              <Text
                style={[
                  styles.clockText,
                  {
                    color: isUrgent ? crimson : theme.textPrimary,
                  },
                ]}
              >
                {formatClock(secondsLeft)}
              </Text>
            </Animated.View>

            <View style={[styles.hudSideRight, styles.hudRightStats]}>
              {comboMult > 1 ? (
                <Animated.View
                  style={[
                    styles.comboPill,
                    {
                      backgroundColor:
                        comboMult >= 5
                          ? 'rgba(245, 158, 11, 0.16)'
                          : theme.isDark
                            ? 'rgba(168, 88, 79, 0.18)'
                            : 'rgba(148, 76, 68, 0.12)',
                      borderColor:
                        comboMult >= 5 ? amber : theme.accentCrimson,
                    },
                    comboAnimStyle,
                  ]}
                >
                  <Flame
                    size={11}
                    color={comboMult >= 5 ? amber : theme.accentCrimson}
                    strokeWidth={2.4}
                  />
                  <Text
                    style={[
                      styles.comboPillText,
                      { color: comboMult >= 5 ? amber : theme.accentCrimson },
                    ]}
                  >
                    ×{comboMult}
                  </Text>
                </Animated.View>
              ) : null}

              <View
                style={[
                  styles.scoreBadge,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.scoreBadgeCount, { color: theme.textPrimary }]}
                >
                  {solved}
                </Text>
                <Text
                  style={[styles.scoreBadgeSep, { color: theme.textMuted }]}
                >
                  ·
                </Text>
                <Text
                  style={[styles.scoreBadgePts, { color: theme.textSecondary }]}
                >
                  {score}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Middle ~45%: Giant expression + crisp live input box */}
        <View style={styles.playMiddleSection}>
          <Text style={[styles.catEyebrow, { color: theme.textMuted }]}>
            {getCalcCategoryBadge(question.category)}
          </Text>

          <Animated.View style={[styles.exprStage, exprAnimStyle]}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[
                styles.expressionText,
                {
                  color: theme.textPrimary,
                  fontSize: exprFontSize,
                  lineHeight: exprFontSize + 8,
                },
              ]}
            >
              {question.expression}
            </Text>
          </Animated.View>

          <View style={styles.inputAnchor}>
            <Animated.View
              pointerEvents="none"
              style={[styles.floatingPop, popAnimStyle]}
            >
              <Text style={[styles.floatingPopText, { color: emerald }]}>
                {lastPopText}
              </Text>
            </Animated.View>

            <Animated.View style={[styles.inputBox, inputBoxAnimStyle]}>
              {typedInput.length > 0 ? (
                <View style={styles.typedRow}>
                  <Text
                    style={[styles.typedText, { color: theme.textPrimary }]}
                  >
                    {typedInput}
                  </Text>
                  <Animated.View
                    style={[
                      styles.caret,
                      { backgroundColor: theme.accentCrimson },
                      caretAnimStyle,
                    ]}
                  />
                </View>
              ) : (
                <Animated.View
                  style={[
                    styles.caret,
                    styles.caretIdle,
                    { backgroundColor: theme.accentCrimson },
                    caretAnimStyle,
                  ]}
                />
              )}
            </Animated.View>
          </View>
        </View>

        {/* Bottom ~40%: Edge-to-edge custom 3×4 in-app numpad (zero system keyboard) */}
        <View style={styles.numpadWrap}>
          <View style={styles.numpadRow}>
            <NumpadKey
              label="1"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('1')}
              accessibilityLabel="1"
            />
            <NumpadKey
              label="2"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('2')}
              accessibilityLabel="2"
            />
            <NumpadKey
              label="3"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('3')}
              accessibilityLabel="3"
            />
          </View>

          <View style={styles.numpadRow}>
            <NumpadKey
              label="4"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('4')}
              accessibilityLabel="4"
            />
            <NumpadKey
              label="5"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('5')}
              accessibilityLabel="5"
            />
            <NumpadKey
              label="6"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('6')}
              accessibilityLabel="6"
            />
          </View>

          <View style={styles.numpadRow}>
            <NumpadKey
              label="7"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('7')}
              accessibilityLabel="7"
            />
            <NumpadKey
              label="8"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('8')}
              accessibilityLabel="8"
            />
            <NumpadKey
              label="9"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('9')}
              accessibilityLabel="9"
            />
          </View>

          <View style={styles.numpadRow}>
            <NumpadKey
              variant="skip"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={handleSkip}
              accessibilityLabel="Skip question"
            />
            <NumpadKey
              label="0"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={() => handleDigit('0')}
              accessibilityLabel="0"
            />
            <NumpadKey
              variant="backspace"
              theme={theme}
              keyHeight={numKeyHeight}
              onTrigger={handleBackspace}
              accessibilityLabel="Backspace"
            />
          </View>
        </View>
      </View>
    );
  }

  if (phase === 'result' && result) {
    return (
      <View
        style={[
          styles.root,
          styles.setupPad,
          {
            paddingTop: Math.max(insets.top, 14) + 6,
            paddingBottom: Math.max(insets.bottom, 16) + 8,
          },
        ]}
      >
        <View style={styles.setupHeader}>
          <Pressable
            onPress={() => setPhase('setup')}
            hitSlop={10}
            style={({ pressed }) => [
              styles.bareBackBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <ArrowLeft
              size={18}
              color={theme.textSecondary}
              strokeWidth={2.2}
            />
            <Text style={[styles.bareBackText, { color: theme.textSecondary }]}>
              Blitz
            </Text>
          </Pressable>

          <View
            style={[
              styles.pbChip,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.pbChipLabel, { color: theme.textMuted }]}>
              {result.durationSec}s
            </Text>
            <Text style={[styles.pbChipValue, { color: theme.textPrimary }]}>
              {CALC_CATEGORIES.find((c) => c.key === result.category)?.label}
            </Text>
          </View>
        </View>

        <View style={styles.resultCenter}>
          <View
            style={[
              styles.resultCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.resultTopRow}>
              <Text style={[styles.resultEyebrow, { color: theme.textMuted }]}>
                BLITZ COMPLETE
              </Text>
              {result.isNewPb ? (
                <View
                  style={[
                    styles.newPbBadge,
                    { backgroundColor: emeraldBg, borderColor: emerald },
                  ]}
                >
                  <Trophy size={11} color={emerald} strokeWidth={2.4} />
                  <Text style={[styles.newPbText, { color: emerald }]}>
                    New PB!
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.heroQpmRow}>
              <Text style={[styles.heroQpmValue, { color: theme.textPrimary }]}>
                {result.qpm}
              </Text>
              <Text style={[styles.heroQpmUnit, { color: theme.textSecondary }]}>
                Q/min
              </Text>
            </View>

            <View style={styles.xpRow}>
              <Text
                style={[styles.xpBadgeText, { color: theme.accentCrimson }]}
              >
                +{result.xpEarned} Blitz XP
              </Text>
              {result.leveledUp ? (
                <Text style={[styles.levelUpText, { color: amber }]}>
                  · Level {levelInfo.level}!
                </Text>
              ) : (
                <Text style={[styles.xpMutedText, { color: theme.textMuted }]}>
                  · LV {levelInfo.level}
                </Text>
              )}
            </View>

            <View
              style={[styles.xpBarTrack, { backgroundColor: theme.track }]}
            >
              <View
                style={[
                  styles.xpBarFill,
                  {
                    width: `${Math.round(levelInfo.progress * 100)}%`,
                    backgroundColor: theme.accentCrimson,
                  },
                ]}
              />
            </View>

            <View
              style={[
                styles.statGrid,
                { borderTopColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.statCell,
                  styles.statCellRightBorder,
                  { borderColor: theme.border },
                ]}
              >
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  SOLVED
                </Text>
                <Text
                  style={[styles.statValue, { color: theme.textPrimary }]}
                >
                  {result.solved}
                </Text>
              </View>
              <View style={styles.statCell}>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  ACCURACY
                </Text>
                <Text
                  style={[styles.statValue, { color: theme.textPrimary }]}
                >
                  {result.accuracy}%
                </Text>
              </View>
            </View>

            <View
              style={[
                styles.statGrid,
                { borderTopColor: theme.border },
              ]}
            >
              <View
                style={[
                  styles.statCell,
                  styles.statCellRightBorder,
                  { borderColor: theme.border },
                ]}
              >
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  BEST COMBO
                </Text>
                <Text
                  style={[styles.statValue, { color: theme.textPrimary }]}
                >
                  {result.bestCombo}
                </Text>
              </View>
              <View style={styles.statCell}>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  SCORE
                </Text>
                <Text
                  style={[styles.statValue, { color: theme.textPrimary }]}
                >
                  {result.score}
                </Text>
              </View>
            </View>
          </View>

          <Pressable
            onPress={() => {
              hapticSelection();
              if (onChallengeDuel) {
                onChallengeDuel(result);
              } else {
                setDuelHintVisible(true);
              }
            }}
            style={({ pressed }) => [
              styles.duelStubBtn,
              {
                borderColor: theme.border,
                backgroundColor: theme.surface,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Swords size={15} color={theme.textSecondary} strokeWidth={2.1} />
            <Text style={[styles.duelStubText, { color: theme.textSecondary }]}>
              {duelHintVisible
                ? '1v1 Calc Duels coming soon'
                : 'Challenge 1v1 Duel'}
            </Text>
          </Pressable>
        </View>

        <View style={styles.resultActions}>
          <Pressable
            onPress={() => {
              hapticSelection();
              startRun();
            }}
            style={({ pressed }) => [
              styles.primaryCta,
              {
                backgroundColor: theme.accentCrimson,
                opacity: pressed ? 0.86 : 1,
                transform: [{ scale: pressed ? 0.985 : 1 }],
              },
            ]}
            accessibilityRole="button"
          >
            <RotateCcw size={17} color="#FAF8F4" strokeWidth={2.4} />
            <Text style={styles.primaryCtaText}>Play Again</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              hapticSelection();
              onExit();
            }}
            style={({ pressed }) => [
              styles.secondaryCta,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                opacity: pressed ? 0.72 : 1,
              },
            ]}
            accessibilityRole="button"
          >
            <Text
              style={[styles.secondaryCtaText, { color: theme.textSecondary }]}
            >
              Done
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  // SETUP PHASE
  return (
    <View
      style={[
        styles.root,
        styles.setupPad,
        {
          paddingTop: Math.max(insets.top, 14) + 6,
          paddingBottom: Math.max(insets.bottom, 16) + 8,
        },
      ]}
    >
      {/* Minimal Header: Back + Title + Best Q/min PB pill */}
      <View style={styles.setupHeader}>
        <View style={styles.setupTitleGroup}>
          <Pressable
            onPress={() => {
              hapticSelection();
              onExit();
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.bareBackBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
            accessibilityLabel="Back to Home"
          >
            <ArrowLeft size={19} color={theme.textPrimary} strokeWidth={2.2} />
            <Text style={[styles.setupTitle, { color: theme.textPrimary }]}>
              Calc Blitz
            </Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.pbChip,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Trophy size={12} color={theme.accentWarm} strokeWidth={2.3} />
          <Text style={[styles.pbChipValue, { color: theme.textPrimary }]}>
            {selectedDurPb > 0 ? `${selectedDurPb}/m` : 'PB —'}
          </Text>
        </View>
      </View>

      {/* Main Setup Controls */}
      <View style={styles.setupBody}>
        {/* Quiet Blitz Level & Streak strip (never touches Solo PYQ Elo) */}
        <View
          style={[
            styles.blitzMetaCard,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
            },
          ]}
        >
          <View style={styles.blitzMetaTop}>
            <Text style={[styles.blitzLevelLabel, { color: theme.textPrimary }]}>
              LV {levelInfo.level}
            </Text>
            <Text style={[styles.blitzMetaRight, { color: theme.textMuted }]}>
              {stats.totalSolved} solved · {stats.dailyStreak}d streak
            </Text>
          </View>
          <View style={[styles.xpBarTrack, { backgroundColor: theme.track }]}>
            <View
              style={[
                styles.xpBarFill,
                {
                  width: `${Math.round(levelInfo.progress * 100)}%`,
                  backgroundColor: theme.accentCrimson,
                },
              ]}
            />
          </View>
        </View>

        <View style={styles.setupSection}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            DURATION
          </Text>
          <DurationSlider
            value={durationSec}
            onChange={setDurationSec}
            theme={theme}
          />
        </View>

        <View style={styles.setupSection}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            CATEGORY
          </Text>
          <View style={styles.categoryGrid}>
            {[0, 1].map((rowIdx) => (
              <View key={rowIdx} style={styles.categoryRow}>
                {CALC_CATEGORIES.slice(rowIdx * 3, rowIdx * 3 + 3).map(
                  (item) => {
                    const active = category === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => {
                          hapticSelection();
                          setCategory(item.key);
                        }}
                        style={({ pressed }) => [
                          styles.categoryChip,
                          {
                            backgroundColor: active
                              ? theme.isDark
                                ? 'rgba(168, 88, 79, 0.16)'
                                : 'rgba(148, 76, 68, 0.1)'
                              : theme.surface,
                            borderColor: active
                              ? theme.accentCrimson
                              : theme.border,
                            opacity: pressed ? 0.78 : 1,
                          },
                        ]}
                        accessibilityRole="tab"
                        accessibilityState={{ selected: active }}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            {
                              color: active
                                ? theme.textPrimary
                                : theme.textSecondary,
                              fontFamily: active
                                ? 'PlusJakartaSans_700Bold'
                                : 'PlusJakartaSans_600SemiBold',
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  }
                )}
              </View>
            ))}
          </View>
        </View>

        <Text style={[styles.setupFootnote, { color: theme.textMuted }]}>
          Auto-submits the instant your answer matches · zero Enter key
        </Text>
      </View>

      {/* Primary CTA */}
      <Pressable
        onPress={() => {
          hapticSelection();
          startRun();
        }}
        style={({ pressed }) => [
          styles.primaryCta,
          {
            backgroundColor: theme.accentCrimson,
            opacity: pressed ? 0.88 : 1,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
        accessibilityRole="button"
      >
        <Text style={styles.primaryCtaText}>Start Blitz</Text>
        <ArrowRight size={18} color="#FAF8F4" strokeWidth={2.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  setupPad: {
    paddingHorizontal: 20,
    justifyContent: 'space-between',
  },
  setupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  setupTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bareBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 36,
    paddingRight: 8,
  },
  bareBackText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  setupTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  pbChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  pbChipLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  pbChipValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  setupBody: {
    gap: 24,
  },
  blitzMetaCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 9,
  },
  blitzMetaTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  blitzLevelLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  blitzMetaRight: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  xpBarTrack: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  xpBarFill: {
    height: '100%',
    borderRadius: 2,
  },
  setupSection: {
    gap: 10,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.25,
    paddingHorizontal: 2,
  },
  durationTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: TRACK_PAD,
  },
  durationThumb: {
    position: 'absolute',
    left: TRACK_PAD,
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    borderRadius: 10,
  },
  durationBtn: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationLabel: {
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  categoryGrid: {
    gap: 9,
  },
  categoryRow: {
    flexDirection: 'row',
    gap: 9,
  },
  categoryChip: {
    flex: 1,
    minHeight: 48,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  categoryChipText: {
    fontSize: 13,
  },
  setupFootnote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    textAlign: 'center',
  },
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 56,
    borderRadius: 16,
  },
  primaryCtaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    color: '#FAF8F4',
    letterSpacing: -0.2,
  },
  secondaryCta: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryCtaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14.5,
  },

  // PLAYING PHASE
  playTopSection: {
    paddingBottom: 8,
    gap: 12,
  },
  progressTrack: {
    width: '100%',
    height: 4,
    overflow: 'hidden',
  },
  progressFill: {
    width: '100%',
    height: '100%',
    transformOrigin: 'left',
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    gap: 8,
  },
  hudSideLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  hudSideRight: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  abortBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockWrap: {
    alignItems: 'center',
    flexShrink: 0,
  },
  clockText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  hudRightStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 30,
    paddingHorizontal: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  comboPillText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  scoreBadgeCount: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  scoreBadgeSep: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
  },
  scoreBadgePts: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  playMiddleSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 16,
  },
  catEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  exprStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 62,
  },
  expressionText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    letterSpacing: -1.1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  inputAnchor: {
    position: 'relative',
    alignItems: 'center',
    marginTop: 6,
  },
  floatingPop: {
    position: 'absolute',
    top: -26,
    zIndex: 4,
  },
  floatingPopText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  inputBox: {
    minWidth: 188,
    height: 70,
    paddingHorizontal: 22,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  typedText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 36,
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  caret: {
    width: 2.5,
    height: 30,
    borderRadius: 1.5,
    marginLeft: 3,
  },
  caretIdle: {
    marginLeft: 0,
  },
  numpadWrap: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 8,
  },
  numpadRow: {
    flexDirection: 'row',
    gap: 8,
  },
  numKeyFlex: {
    flex: 1,
  },
  numKey: {
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numKeyDigit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 26,
    fontVariant: ['tabular-nums'],
  },
  skipKeyInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  numKeyAction: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },

  // RESULT PHASE
  resultCenter: {
    gap: 14,
  },
  resultCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingTop: 20,
    overflow: 'hidden',
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  resultEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.35,
  },
  newPbBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  newPbText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
  },
  heroQpmRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    paddingHorizontal: 20,
    marginTop: 8,
  },
  heroQpmValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 54,
    letterSpacing: -2,
    lineHeight: 58,
    fontVariant: ['tabular-nums'],
  },
  heroQpmUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 20,
    marginTop: 4,
    marginBottom: 12,
  },
  xpBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  levelUpText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
  },
  xpMutedText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
  statGrid: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statCell: {
    flex: 1,
    paddingHorizontal: 20,
    paddingVertical: 15,
    gap: 3,
  },
  statCellRightBorder: {
    borderRightWidth: StyleSheet.hairlineWidth,
  },
  statLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  statValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    fontVariant: ['tabular-nums'],
  },
  duelStubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 46,
    borderRadius: 13,
    borderWidth: 1,
  },
  duelStubText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
  resultActions: {
    gap: 10,
  },
});
