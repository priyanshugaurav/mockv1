import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated as RNAnimated,
  BackHandler,
  Easing as RNEasing,
  LayoutChangeEvent,
  PanResponder,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  RadialGradient,
  Stop,
} from 'react-native-svg';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  RotateCcw,
  Share2,
  Trophy,
  X,
} from 'lucide-react-native';
import { CharacterMascot } from '../components/CharacterMascot';
import {
  formatSavedTime,
  SkipOrSolveShareCard,
} from '../components/SkipOrSolveShareCard';
import {
  buildSkipSession,
  SkipQuestion,
  SkipSetSize,
  SkipTimerSec,
} from '../data/skipOrSolveData';
import {
  loadSkipStats,
  recordSkipRun,
  SkipOrSolveStats,
} from '../utils/skipOrSolveStore';
import { ThemePalette } from '../theme/colors';
import { hapticSelection, hapticSuccess, hapticWarning } from '../utils/haptics';

type SkipPhase = 'setup' | 'playing' | 'result';
type PlaySubPhase = 'judge' | 'solving' | 'reveal';
type UserDecision = 'skip' | 'solve_right' | 'solve_wrong' | 'bail' | 'timeout';

interface RoundRecord {
  question: SkipQuestion;
  decision: UserDecision;
  correct: boolean;
  yellowDelta: number;
}

interface RevealState {
  correct: boolean;
  title: string;
  delta: number;
  timeNote: string;
  reason: string;
  pickedIndex?: number;
  questionWasSkipped: boolean;
}

interface SkipResultSummary {
  setSize: SkipSetSize;
  timerSec: SkipTimerSec;
  judgmentPct: number;
  timeSavedSec: number;
  trapsDodged: number;
  totalTraps: number;
  missedEasy: number;
  finalYellow: number;
  isNewPb: boolean;
  records: RoundRecord[];
}

interface SkipOrSolveScreenProps {
  theme: ThemePalette;
  onExit: () => void;
}

const SET_SIZES: SkipSetSize[] = [5, 10, 15];
const TIMER_SPEEDS: SkipTimerSec[] = [5, 8];
const SOLVE_WINDOW_SEC = 15;
const START_YELLOW = 100;
const MAX_YELLOW = 250;
const TRACK_PAD = 3;
const SWIPE_THRESHOLD = 72;
const REVEAL_AUTO_MS = 2100;
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function getQuestionType(text: string): { fontSize: number; lineHeight: number } {
  const len = text.length;
  if (len <= 60) return { fontSize: 25, lineHeight: 35 };
  if (len <= 105) return { fontSize: 22, lineHeight: 31 };
  return { fontSize: 19, lineHeight: 28 };
}

interface SegmentedOptionRailProps<T extends number> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  theme: ThemePalette;
  accent: string;
}

function SegmentedOptionRail<T extends number>({
  options,
  value,
  onChange,
  theme,
  accent,
}: SegmentedOptionRailProps<T>) {
  const activeIdx = Math.max(
    0,
    options.findIndex((o) => o.value === value)
  );
  const [trackW, setTrackW] = useState(0);
  const segW =
    trackW > TRACK_PAD * 2 ? (trackW - TRACK_PAD * 2) / options.length : 0;

  const thumbX = useSharedValue(0);
  const didMeasure = useSharedValue(false);

  useEffect(() => {
    if (segW <= 0) return;
    const target = activeIdx * segW;
    if (!didMeasure.value) {
      thumbX.value = target;
      didMeasure.value = true;
    } else {
      thumbX.value = withSpring(target, {
        damping: 22,
        stiffness: 390,
        mass: 0.58,
      });
    }
  }, [activeIdx, didMeasure, segW, thumbX]);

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
        styles.railTrack,
        {
          backgroundColor: theme.isDark ? '#121116' : '#E8E2D8',
          borderColor: theme.border,
        },
      ]}
    >
      {segW > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.railThumb,
            { width: segW, backgroundColor: accent },
            thumbStyle,
          ]}
        />
      ) : null}

      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              hapticSelection();
              if (opt.value !== value) onChange(opt.value);
            }}
            style={styles.railBtn}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
          >
            <Text
              style={[
                styles.railLabel,
                {
                  color: active ? '#FAF8F4' : theme.textSecondary,
                  fontFamily: active
                    ? 'PlusJakartaSans_800ExtraBold'
                    : 'PlusJakartaSans_600SemiBold',
                },
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const SkipMedallion = React.memo(function SkipMedallion({
  theme,
  size,
  progress,
}: {
  theme: ThemePalette;
  size: number;
  progress: number;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const gradId = `sosWarm-${uid}`;
  const center = size / 2;
  const strokeW = 4.5;
  const radius = center - strokeW - 5;
  const discR = radius - 7;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0.05, Math.min(1, progress));
  const dashOffset = circumference * (1 - clamped);
  const tipAngle = clamped * 2 * Math.PI - Math.PI / 2;
  const tipX = center + radius * Math.cos(tipAngle);
  const tipY = center + radius * Math.sin(tipAngle);
  const accent = theme.accentCrimson;

  return (
    <View
      style={{
        width: size,
        height: size,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg
        width={size}
        height={size}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={gradId} cx="50%" cy="46%" r="55%">
            <Stop
              offset="0%"
              stopColor={theme.medallionCenter}
              stopOpacity="1"
            />
            <Stop
              offset="100%"
              stopColor={theme.medallionEdge}
              stopOpacity="1"
            />
          </RadialGradient>
        </Defs>

        <Circle
          cx={center}
          cy={center}
          r={discR}
          fill={`url(#${gradId})`}
          stroke={theme.border}
          strokeWidth={1}
        />
        <Ellipse
          cx={center}
          cy={center + discR * 0.62}
          rx={discR * 0.38}
          ry={Math.max(4, discR * 0.085)}
          fill={theme.isDark ? '#060508' : '#C9BFB2'}
          opacity={theme.isDark ? 0.62 : 0.42}
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={theme.track}
          strokeWidth={strokeW}
        />
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth={strokeW}
          strokeDasharray={`${circumference}`}
          strokeDashoffset={`${dashOffset}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
        <Circle cx={tipX} cy={tipY} r={strokeW * 1.9} fill={accent} opacity={0.18} />
        <Circle cx={tipX} cy={tipY} r={strokeW * 0.95} fill={accent} />
      </Svg>

      <CharacterMascot size={Math.round(size * 0.66)} />
    </View>
  );
});

/**
 * Full-screen swipe handler so dragging left (SKIP) or right (SOLVE) works
 * literally anywhere across the screen during judge phase.
 */
const FullScreenSwipeStage = React.memo(function FullScreenSwipeStage({
  panX,
  enabled,
  onSwipe,
  children,
}: {
  panX: RNAnimated.Value;
  enabled: boolean;
  onSwipe: (dir: 'skip' | 'solve') => void;
  children: React.ReactNode;
}) {
  const responder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          enabled &&
          Math.abs(g.dx) > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.1,
        onPanResponderMove: (_, g) => {
          if (!enabled) return;
          panX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (!enabled) return;
          if (g.dx <= -SWIPE_THRESHOLD || (g.dx < -34 && g.vx < -0.5)) {
            onSwipe('skip');
          } else if (g.dx >= SWIPE_THRESHOLD || (g.dx > 34 && g.vx > 0.5)) {
            onSwipe('solve');
          } else {
            RNAnimated.spring(panX, {
              toValue: 0,
              damping: 18,
              stiffness: 260,
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          if (!enabled) return;
          RNAnimated.spring(panX, {
            toValue: 0,
            damping: 18,
            stiffness: 260,
            useNativeDriver: true,
          }).start();
        },
      }),
    [enabled, onSwipe, panX]
  );

  return (
    <View style={styles.fullSwipeStage} {...responder.panHandlers}>
      {children}
    </View>
  );
});

/**
 * High-risk, high-reward Skip-or-Solve game (zero blue!).
 * - Warm obsidian, parchment, terracotta accent, and a live surging/crashing
 *   golden yellow score meter (starts at 100).
 * - Swipe anywhere left (SKIP) → question fades out cleanly so you can read why.
 * - Swipe anywhere right (SOLVE) → commits to real 4-option MCQ solve under 15s
 *   for big yellow swings (+25/+40 or harsh −25/−45 crash!).
 */
export function SkipOrSolveScreen({ theme, onExit }: SkipOrSolveScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 710;

  const [phase, setPhase] = useState<SkipPhase>('setup');
  const [subPhase, setSubPhase] = useState<PlaySubPhase>('judge');
  const [setSize, setSetSize] = useState<SkipSetSize>(10);
  const [timerSec, setTimerSec] = useState<SkipTimerSec>(5);
  const [stats, setStats] = useState<SkipOrSolveStats>(() => loadSkipStats());

  const [deck, setDeck] = useState<SkipQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(5000);
  const [yellowScore, setYellowScore] = useState<number>(START_YELLOW);
  const [deltaPop, setDeltaPop] = useState<string>('');
  const [reveal, setReveal] = useState<RevealState | null>(null);
  const [result, setResult] = useState<SkipResultSummary | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const shareCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);
  const deckRef = useRef<SkipQuestion[]>([]);
  const idxRef = useRef(0);
  const timerSecRef = useRef<SkipTimerSec>(5);
  const setSizeRef = useRef<SkipSetSize>(10);
  const yellowRef = useRef(START_YELLOW);
  const recordsRef = useRef<RoundRecord[]>([]);
  const lockedRef = useRef(false);
  const runningRef = useRef(false);
  const endTimeRef = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [panX] = useState(() => new RNAnimated.Value(0));
  const [qOpacity] = useState(() => new RNAnimated.Value(1));

  const yellowBarSV = useSharedValue(START_YELLOW / MAX_YELLOW);
  const yellowShakeX = useSharedValue(0);
  const deltaOpacitySV = useSharedValue(0);
  const deltaYSV = useSharedValue(0);
  const ctaPressSV = useSharedValue(0);
  const sharePressSV = useSharedValue(0);

  // Zero blue: warm terracotta + dramatic surging gold yellow + semantic emerald/crimson
  const terracotta = theme.accentCrimson;
  const gold = theme.isDark ? '#F0AD3A' : '#C97B0E';
  const goldSoft = theme.isDark
    ? 'rgba(240, 173, 58, 0.14)'
    : 'rgba(201, 123, 14, 0.1)';
  const emerald = theme.isDark ? '#3EB370' : '#2E7D4F';
  const emeraldBg = theme.isDark
    ? 'rgba(62, 179, 112, 0.14)'
    : 'rgba(46, 125, 79, 0.1)';
  const crimson = theme.isDark ? '#D06259' : '#A93F39';
  const crimsonBg = theme.isDark
    ? 'rgba(208, 98, 89, 0.14)'
    : 'rgba(169, 63, 57, 0.1)';
  const ctaBg = theme.isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = theme.isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = theme.isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = theme.isDark ? '#141215' : '#FAF8F4';

  const clearTimers = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    if (advanceRef.current) {
      clearTimeout(advanceRef.current);
      advanceRef.current = null;
    }
  }, []);

  const applyYellowDelta = useCallback(
    (delta: number) => {
      const next = Math.max(0, yellowRef.current + delta);
      yellowRef.current = next;
      setYellowScore(next);

      const ratio = Math.min(1, Math.max(0.03, next / MAX_YELLOW));
      yellowBarSV.set(
        withTiming(ratio, {
          duration: 320,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      );

      setDeltaPop(delta >= 0 ? `+${delta}` : `${delta}`);
      deltaOpacitySV.set(1);
      deltaYSV.set(0);
      deltaYSV.set(
        withTiming(-16, { duration: 680, easing: Easing.out(Easing.cubic) })
      );
      deltaOpacitySV.set(withTiming(0, { duration: 750 }));

      if (delta < 0) {
        yellowShakeX.set(
          withSequence(
            withTiming(-6, { duration: 38 }),
            withTiming(6, { duration: 48 }),
            withTiming(-4, { duration: 38 }),
            withTiming(0, { duration: 38 })
          )
        );
      }
    },
    [deltaOpacitySV, deltaYSV, yellowBarSV, yellowShakeX]
  );

  const finalizeRun = useCallback(() => {
    runningRef.current = false;
    lockedRef.current = false;
    clearTimers();

    const recs = recordsRef.current;
    const total = recs.length;
    const correctCount = recs.filter((r) => r.correct).length;
    const judgmentPct = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const totalTraps = recs.filter((r) => r.question.shouldSkip).length;
    const trapsDodged = recs.filter(
      (r) => r.question.shouldSkip && r.correct
    ).length;
    const missedEasy = recs.filter(
      (r) => !r.question.shouldSkip && !r.correct
    ).length;
    const timeSavedSec = recs.reduce(
      (sum, r) =>
        r.question.shouldSkip && r.decision === 'skip'
          ? sum + r.question.estTimeSec
          : sum,
      0
    );

    const saved = recordSkipRun({
      judgmentPct,
      trapsDodged,
      timeSavedSec,
    });

    setStats(saved.stats);
    setResult({
      setSize: setSizeRef.current,
      timerSec: timerSecRef.current,
      judgmentPct,
      timeSavedSec,
      trapsDodged,
      totalTraps,
      missedEasy,
      finalYellow: yellowRef.current,
      isNewPb: saved.isNewPb,
      records: [...recs],
    });
    setReveal(null);
    setReviewOpen(false);
    setPhase('result');
  }, [clearTimers]);

  const advanceToNext = useCallback(() => {
    if (advanceRef.current) {
      clearTimeout(advanceRef.current);
      advanceRef.current = null;
    }
    if (!runningRef.current) return;

    const nextIdx = idxRef.current + 1;
    if (nextIdx >= deckRef.current.length) {
      finalizeRun();
      return;
    }

    idxRef.current = nextIdx;
    lockedRef.current = false;
    panX.setValue(0);
    qOpacity.setValue(0);
    setReveal(null);
    setTimeLeftMs(timerSecRef.current * 1000);
    setCurrentIdx(nextIdx);
    setSubPhase('judge');

    RNAnimated.timing(qOpacity, {
      toValue: 1,
      duration: 150,
      easing: RNEasing.out(RNEasing.cubic),
      useNativeDriver: true,
    }).start();
  }, [finalizeRun, panX, qOpacity]);

  const commitReveal = useCallback(
    (
      decision: UserDecision,
      correct: boolean,
      title: string,
      delta: number,
      timeNote: string,
      reason: string,
      questionWasSkipped: boolean,
      pickedIndex?: number
    ) => {
      const q = deckRef.current[idxRef.current];
      if (!q) return;

      lockedRef.current = true;
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }

      recordsRef.current.push({
        question: q,
        decision,
        correct,
        yellowDelta: delta,
      });

      applyYellowDelta(delta);
      if (correct) hapticSuccess();
      else hapticWarning();

      // Fade the question smoothly away so the player can cleanly read WHY
      RNAnimated.timing(qOpacity, {
        toValue: 0,
        duration: 130,
        easing: RNEasing.out(RNEasing.quad),
        useNativeDriver: true,
      }).start();

      setReveal({
        correct,
        title,
        delta,
        timeNote,
        reason,
        pickedIndex,
        questionWasSkipped,
      });
      setSubPhase('reveal');
      advanceRef.current = setTimeout(advanceToNext, REVEAL_AUTO_MS);
    },
    [advanceToNext, applyYellowDelta, qOpacity]
  );

  // Triggered when player swipes left/right or taps SKIP / SOLVE
  const handleJudgeAction = useCallback(
    (action: 'skip' | 'solve' | 'timeout') => {
      if (!runningRef.current || lockedRef.current) return;
      const q = deckRef.current[idxRef.current];
      if (!q) return;

      if (action === 'solve') {
        // High-risk commit: transition cleanly into REAL 4-option solve under 15s!
        hapticSelection();
        panX.setValue(0);
        setTimeLeftMs(SOLVE_WINDOW_SEC * 1000);
        setSubPhase('solving');
        return;
      }

      if (action === 'skip') {
        RNAnimated.timing(panX, {
          toValue: -screenWidth * 0.9,
          duration: 180,
          easing: RNEasing.out(RNEasing.cubic),
          useNativeDriver: true,
        }).start();

        if (q.shouldSkip) {
          commitReveal(
            'skip',
            true,
            'SMART SKIP',
            12,
            `Saved ~${q.estTimeSec}s`,
            q.reason,
            true
          );
        } else {
          commitReveal(
            'skip',
            false,
            'MISSED EASY MARK',
            -12,
            `Only took ~${q.estTimeSec}s`,
            q.reason,
            true
          );
        }
        return;
      }

      // Timeout during initial judgment window
      commitReveal(
        'timeout',
        false,
        q.shouldSkip ? 'STALLED ON TRAP' : 'TOO SLOW',
        q.shouldSkip ? -30 : -20,
        `~${q.estTimeSec}s question`,
        q.reason,
        true
      );
    },
    [commitReveal, panX, screenWidth]
  );

  // Triggered when player picks one of the 4 MCQ options after committing to SOLVE
  const handlePickOption = useCallback(
    (optIndex: number) => {
      if (!runningRef.current || lockedRef.current) return;
      const q = deckRef.current[idxRef.current];
      if (!q) return;

      const isRight = optIndex === q.correctIndex;
      if (isRight) {
        if (q.shouldSkip) {
          commitReveal(
            'solve_right',
            true,
            'CLUTCH SOLVE',
            40,
            `Beat a ~${q.estTimeSec}s trap!`,
            q.reason,
            false,
            optIndex
          );
        } else {
          commitReveal(
            'solve_right',
            true,
            'GREAT PICK',
            25,
            `Fast ~${q.estTimeSec}s scorer`,
            q.reason,
            false,
            optIndex
          );
        }
      } else {
        if (q.shouldSkip) {
          commitReveal(
            'solve_wrong',
            false,
            'TRAPPED',
            -45,
            `Costly ~${q.estTimeSec}s sink`,
            q.reason,
            false,
            optIndex
          );
        } else {
          commitReveal(
            'solve_wrong',
            false,
            'WRONG ANSWER',
            -25,
            `Answer: ${q.options[q.correctIndex]}`,
            q.reason,
            false,
            optIndex
          );
        }
      }
    },
    [commitReveal]
  );

  // Mid-solve bail out (better than eating a full −45 crash!)
  const handleBailOut = useCallback(() => {
    if (!runningRef.current || lockedRef.current) return;
    const q = deckRef.current[idxRef.current];
    if (!q) return;
    commitReveal(
      'bail',
      q.shouldSkip,
      q.shouldSkip ? 'GOOD BAIL' : 'BAILED EARLY',
      q.shouldSkip ? -8 : -15,
      q.shouldSkip ? 'Cut losses before the sink' : `Was only ~${q.estTimeSec}s`,
      q.reason,
      true
    );
  }, [commitReveal]);

  // Countdown effect for BOTH 'judge' (5s/8s) and 'solving' (15s)
  useEffect(() => {
    if (phase !== 'playing' || subPhase === 'reveal') return;
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }

    const durSec = subPhase === 'solving' ? SOLVE_WINDOW_SEC : timerSecRef.current;
    const totalMs = durSec * 1000;
    endTimeRef.current = Date.now() + totalMs;

    let lastTenths = Math.ceil(totalMs / 100);
    tickRef.current = setInterval(() => {
      if (!runningRef.current || lockedRef.current) return;
      const rem = Math.max(0, endTimeRef.current - Date.now());
      const tenths = Math.ceil(rem / 100);
      if (tenths !== lastTenths) {
        lastTenths = tenths;
        setTimeLeftMs(tenths * 100);
      }
      if (rem <= 0) {
        if (subPhase === 'solving') {
          const q = deckRef.current[idxRef.current];
          if (q) {
            commitReveal(
              'timeout',
              false,
              q.shouldSkip ? 'TIME TRAP CRASH' : 'SOLVE TIMED OUT',
              q.shouldSkip ? -45 : -25,
              `~${q.estTimeSec}s needed`,
              q.reason,
              false
            );
          }
        } else {
          handleJudgeAction('timeout');
        }
      }
    }, 60);

    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [commitReveal, currentIdx, handleJudgeAction, phase, subPhase]);

  const startRun = useCallback(() => {
    clearTimers();
    const newDeck = buildSkipSession(setSize);
    deckRef.current = newDeck;
    idxRef.current = 0;
    timerSecRef.current = timerSec;
    setSizeRef.current = setSize;
    yellowRef.current = START_YELLOW;
    recordsRef.current = [];
    lockedRef.current = false;
    runningRef.current = true;

    panX.setValue(0);
    qOpacity.setValue(1);
    yellowBarSV.set(START_YELLOW / MAX_YELLOW);
    yellowShakeX.set(0);
    deltaOpacitySV.set(0);

    setDeck(newDeck);
    setCurrentIdx(0);
    setYellowScore(START_YELLOW);
    setDeltaPop('');
    setTimeLeftMs(timerSec * 1000);
    setReveal(null);
    setResult(null);
    setReviewOpen(false);
    setSubPhase('judge');
    setPhase('playing');
  }, [
    clearTimers,
    deltaOpacitySV,
    panX,
    qOpacity,
    setSize,
    timerSec,
    yellowBarSV,
    yellowShakeX,
  ]);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      clearTimers();
    };
  }, [clearTimers]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'playing') {
        runningRef.current = false;
        clearTimers();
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
  }, [clearTimers, onExit, phase]);

  const handleShareCard = useCallback(async () => {
    if (!result || isSharing) return;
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
          dialogTitle: 'Share Skip-or-Solve Result',
          UTI: 'public.png',
        });
        return;
      }
      throw new Error('File sharing unavailable');
    } catch {
      await Share.share({
        message: `Skip-or-Solve · ${result.setSize} Qs (${result.timerSec}s)\nJudgment: ${result.judgmentPct}% · Final Stake: ${result.finalYellow}\nTime Saved: ${formatSavedTime(result.timeSavedSec)} · Traps Dodged: ${result.trapsDodged}/${result.totalTraps}`,
      }).catch(() => {});
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, result]);

  const yellowBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: yellowBarSV.value }],
  }));
  const yellowWrapStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: yellowShakeX.value }],
  }));
  const deltaPopStyle = useAnimatedStyle(() => ({
    opacity: deltaOpacitySV.value,
    transform: [{ translateY: deltaYSV.value }],
  }));
  const ctaFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ctaPressSV.value * 4 }],
  }));
  const shareFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sharePressSV.value * 3 }],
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

  const skipTint = panX.interpolate({
    inputRange: [-130, -20, 0],
    outputRange: [0.95, 0.25, 0],
    extrapolate: 'clamp',
  });
  const solveTint = panX.interpolate({
    inputRange: [0, 20, 130],
    outputRange: [0, 0.25, 0.95],
    extrapolate: 'clamp',
  });
  const dragRotate = panX.interpolate({
    inputRange: [-240, 0, 240],
    outputRange: ['-6deg', '0deg', '6deg'],
    extrapolate: 'clamp',
  });

  const activeQ = deck[currentIdx];
  const isUrgent = subPhase !== 'reveal' && timeLeftMs <= (subPhase === 'solving' ? 4000 : 2000);
  const heroRingSize = isCompact ? 148 : 172;
  const deltaIsPositive = deltaPop.startsWith('+');

  // ══════════════════════════════════════════════════════════════════
  // PLAYING PHASE (Yellow high-risk bar + Full-screen swipe OR MCQ Solve)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'playing' && activeQ) {
    const qType = getQuestionType(activeQ.text);

    return (
      <View
        style={[
          styles.root,
          {
            paddingTop: Math.max(insets.top, 8),
            paddingBottom: Math.max(insets.bottom, 12) + 6,
          },
        ]}
      >
        {/* Top HUD: X exit | Live Golden Score Bar | Clock & Q count */}
        <View style={styles.playTopWrap}>
          <View style={styles.hudRow}>
            <Pressable
              onPress={() => {
                runningRef.current = false;
                clearTimers();
                setPhase('setup');
              }}
              hitSlop={10}
              style={({ pressed }) => [
                styles.exitBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  opacity: pressed ? 0.65 : 1,
                },
              ]}
              accessibilityLabel="Exit drill"
            >
              <X size={16} color={theme.textSecondary} strokeWidth={2.2} />
            </Pressable>

            <View style={styles.clockWrap}>
              <Clock
                size={13.5}
                color={isUrgent ? crimson : theme.textSecondary}
                strokeWidth={2.3}
              />
              <Text
                style={[
                  styles.clockText,
                  { color: isUrgent ? crimson : theme.textPrimary },
                ]}
              >
                {subPhase === 'reveal'
                  ? '—'
                  : `${(timeLeftMs / 1000).toFixed(1)}s`}
              </Text>
            </View>

            <Text style={[styles.qCounter, { color: theme.textSecondary }]}>
              {currentIdx + 1}/{deck.length}
            </Text>
          </View>

          {/* High-Risk High-Reward GOLDEN YELLOW Stake Bar */}
          <Animated.View style={[styles.yellowMeterWrap, yellowWrapStyle]}>
            <View style={styles.yellowMetaRow}>
              <View style={styles.yellowLabelRow}>
                <Flame size={12.5} color={gold} strokeWidth={2.4} />
                <Text style={[styles.yellowScoreText, { color: gold }]}>
                  {yellowScore}
                </Text>
                <Animated.Text
                  style={[
                    styles.deltaPopText,
                    { color: deltaIsPositive ? emerald : crimson },
                    deltaPopStyle,
                  ]}
                >
                  {deltaPop}
                </Animated.Text>
              </View>
              <Text style={[styles.yellowRightHint, { color: theme.textMuted }]}>
                {subPhase === 'solving'
                  ? 'SOLVING · +25/+40 or −25/−45'
                  : 'Skip safe · Solve high risk'}
              </Text>
            </View>
            <View
              style={[
                styles.yellowTrack,
                {
                  backgroundColor: theme.isDark
                    ? 'rgba(255, 255, 255, 0.08)'
                    : 'rgba(30, 27, 24, 0.1)',
                },
              ]}
            >
              <Animated.View
                style={[
                  styles.yellowFill,
                  { backgroundColor: gold },
                  yellowBarStyle,
                ]}
              />
            </View>
          </Animated.View>
        </View>

        {/* FULL-SCREEN INTERACTIVE STAGE */}
        <FullScreenSwipeStage
          panX={panX}
          enabled={subPhase === 'judge'}
          onSwipe={handleJudgeAction}
        >
          {/* Subtle edge glows when dragging left/right */}
          {subPhase === 'judge' ? (
            <>
              <RNAnimated.View
                pointerEvents="none"
                style={[
                  styles.edgeGlowLeft,
                  { backgroundColor: terracotta, opacity: skipTint },
                ]}
              />
              <RNAnimated.View
                pointerEvents="none"
                style={[
                  styles.edgeGlowRight,
                  { backgroundColor: gold, opacity: solveTint },
                ]}
              />
            </>
          ) : null}

          {subPhase === 'reveal' && reveal ? (
            /* CLEAN INVISIBLE-QUESTION VERDICT VIEW — zero distraction so player reads WHY */
            <Pressable style={styles.revealStage} onPress={advanceToNext}>
              <View
                style={[
                  styles.revealIconRing,
                  {
                    backgroundColor: reveal.correct ? emeraldBg : crimsonBg,
                    borderColor: reveal.correct ? emerald : crimson,
                  },
                ]}
              >
                {reveal.correct ? (
                  <Check size={28} color={emerald} strokeWidth={2.7} />
                ) : (
                  <X size={28} color={crimson} strokeWidth={2.7} />
                )}
              </View>

              <Text
                style={[
                  styles.revealTitle,
                  { color: reveal.correct ? emerald : crimson },
                ]}
              >
                {reveal.title}
              </Text>

              <Text
                style={[
                  styles.revealDeltaBig,
                  { color: reveal.delta >= 0 ? gold : crimson },
                ]}
              >
                {reveal.delta >= 0 ? `+${reveal.delta}` : `${reveal.delta}`} pts
              </Text>

              <Text
                style={[styles.revealTimeNote, { color: theme.textSecondary }]}
              >
                {reveal.timeNote}
              </Text>

              <View
                style={[
                  styles.revealReasonCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text style={[styles.revealWhyLabel, { color: theme.textMuted }]}>
                  WHY
                </Text>
                <Text
                  style={[styles.revealReasonText, { color: theme.textPrimary }]}
                >
                  {reveal.reason}
                </Text>
              </View>

              <Text style={[styles.tapContinueText, { color: theme.textMuted }]}>
                Tap anywhere for next →
              </Text>
            </Pressable>
          ) : (
            /* BIG OPEN QUESTION STAGE (no cramped tiny box!) */
            <View style={styles.playMain}>
              <RNAnimated.View
                style={[
                  styles.bigQuestionStage,
                  subPhase === 'judge' && {
                    opacity: qOpacity,
                    transform: [{ translateX: panX }, { rotate: dragRotate }],
                  },
                  subPhase === 'solving' && styles.bigQuestionCompact,
                ]}
              >
                <View style={styles.metaLine}>
                  <Text style={[styles.topicTag, { color: terracotta }]}>
                    {activeQ.topic}
                  </Text>
                  <Text style={[styles.examTag, { color: theme.textMuted }]}>
                    {activeQ.examTag}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.bigQuestionText,
                    {
                      color: theme.textPrimary,
                      fontSize: subPhase === 'solving' ? Math.min(qType.fontSize, 20) : qType.fontSize,
                      lineHeight: subPhase === 'solving' ? Math.min(qType.lineHeight, 28) : qType.lineHeight,
                    },
                  ]}
                >
                  {activeQ.text}
                </Text>

                {subPhase === 'judge' ? (
                  <>
                    <RNAnimated.View
                      pointerEvents="none"
                      style={[
                        styles.swipeStamp,
                        styles.swipeStampLeft,
                        { opacity: skipTint, borderColor: terracotta },
                      ]}
                    >
                      <Text style={[styles.swipeStampText, { color: terracotta }]}>
                        SKIP
                      </Text>
                    </RNAnimated.View>
                    <RNAnimated.View
                      pointerEvents="none"
                      style={[
                        styles.swipeStamp,
                        styles.swipeStampRight,
                        { opacity: solveTint, borderColor: gold },
                      ]}
                    >
                      <Text style={[styles.swipeStampText, { color: gold }]}>
                        SOLVE
                      </Text>
                    </RNAnimated.View>
                  </>
                ) : null}
              </RNAnimated.View>

              {subPhase === 'solving' ? (
                /* Real 4-option MCQ commit stage */
                <View style={styles.solveOptionsArea}>
                  <View style={styles.solveOptionsGrid}>
                    {activeQ.options.map((opt, idx) => (
                      <Pressable
                        key={`${activeQ.id}-opt-${idx}`}
                        onPress={() => handlePickOption(idx)}
                        style={({ pressed }) => [
                          styles.mcqOptionRow,
                          {
                            backgroundColor: theme.surface,
                            borderColor: theme.border,
                            opacity: pressed ? 0.72 : 1,
                            transform: [{ scale: pressed ? 0.985 : 1 }],
                          },
                        ]}
                        accessibilityRole="button"
                      >
                        <View
                          style={[
                            styles.mcqLetterBadge,
                            { backgroundColor: theme.track },
                          ]}
                        >
                          <Text
                            style={[
                              styles.mcqLetterText,
                              { color: theme.textSecondary },
                            ]}
                          >
                            {OPTION_LETTERS[idx]}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.mcqOptionText,
                            { color: theme.textPrimary },
                          ]}
                        >
                          {opt}
                        </Text>
                      </Pressable>
                    ))}
                  </View>

                  <Pressable
                    onPress={handleBailOut}
                    style={({ pressed }) => [
                      styles.bailBtn,
                      { opacity: pressed ? 0.65 : 1 },
                    ]}
                  >
                    <Text style={[styles.bailText, { color: theme.textMuted }]}>
                      Bail out & skip instead
                    </Text>
                  </Pressable>
                </View>
              ) : (
                /* Tactile Risk-Reward SKIP | SOLVE triggers (never normal flat pills!) */
                <View style={styles.judgeFooter}>
                  <Text style={[styles.swipeHint, { color: theme.textMuted }]}>
                    Swipe anywhere left to skip · right to solve
                  </Text>

                  <View style={styles.gambleRow}>
                    <Pressable
                      onPress={() => handleJudgeAction('skip')}
                      style={({ pressed }) => [
                        styles.gambleFlex,
                        { opacity: pressed ? 0.8 : 1 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Skip question safely"
                    >
                      <View
                        style={[
                          styles.gambleWell,
                          {
                            backgroundColor: theme.isDark
                              ? '#160E0E'
                              : '#DFCECB',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.gambleFace,
                            {
                              backgroundColor: theme.isDark
                                ? '#1B1618'
                                : '#FAF6F5',
                              borderColor: theme.isDark
                                ? '#3A2827'
                                : '#DFC7C4',
                            },
                          ]}
                        >
                          <View style={styles.gambleTop}>
                            <ArrowLeft
                              size={15}
                              color={terracotta}
                              strokeWidth={2.5}
                            />
                            <Text
                              style={[
                                styles.gambleTitle,
                                { color: theme.textPrimary },
                              ]}
                            >
                              SKIP
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.gambleSub,
                              { color: theme.textMuted },
                            ]}
                          >
                            Safe · +12 / −12
                          </Text>
                        </View>
                      </View>
                    </Pressable>

                    <Pressable
                      onPress={() => handleJudgeAction('solve')}
                      style={({ pressed }) => [
                        styles.gambleFlex,
                        { opacity: pressed ? 0.8 : 1 },
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel="Commit to solving for high reward"
                    >
                      <View
                        style={[
                          styles.gambleWell,
                          {
                            backgroundColor: theme.isDark
                              ? '#5A3E10'
                              : '#9B600D',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.gambleFace,
                            {
                              backgroundColor: theme.isDark
                                ? '#261F14'
                                : '#FBF3E4',
                              borderColor: gold,
                            },
                          ]}
                        >
                          <View style={styles.gambleTop}>
                            <Text
                              style={[
                                styles.gambleTitle,
                                { color: theme.textPrimary },
                              ]}
                            >
                              SOLVE
                            </Text>
                            <ArrowRight
                              size={15}
                              color={gold}
                              strokeWidth={2.5}
                            />
                          </View>
                          <Text style={[styles.gambleSub, { color: gold }]}>
                            +40 max / −45 risk
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  </View>
                </View>
              )}
            </View>
          )}
        </FullScreenSwipeStage>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════
  // RESULT PHASE (Zero blue! Thick collectible card + Review Missed)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'result' && result) {
    const missedList = result.records.filter((r) => !r.correct);
    const shareLedge = theme.isDark ? '#0B0A0E' : '#CBC2B6';
    const shareFaceBg = theme.isDark ? '#1D1C22' : '#FAF8F4';
    const shareFaceBorder = theme.isDark ? '#2E2C36' : '#DDD5C9';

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
        <View style={styles.setupHeader}>
          <Pressable
            onPress={() => {
              hapticSelection();
              setPhase('setup');
            }}
            hitSlop={10}
            style={({ pressed }) => [
              styles.bareBackBtn,
              { opacity: pressed ? 0.6 : 1 },
            ]}
          >
            <ArrowLeft size={19} color={theme.textPrimary} strokeWidth={2.2} />
            <Text style={[styles.bareBackText, { color: theme.textSecondary }]}>
              Setup
            </Text>
          </Pressable>

          <Text
            style={[
              styles.resultTopTitle,
              { color: result.isNewPb ? emerald : gold },
            ]}
          >
            {result.isNewPb ? 'New Best' : 'Drill Complete'}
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

        <ScrollView
          style={styles.resultScroll}
          contentContainerStyle={styles.resultScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <ViewShot
            ref={shareCardRef}
            options={{ format: 'png', quality: 1, result: 'tmpfile' }}
            style={styles.captureWrap}
          >
            <SkipOrSolveShareCard
              theme={theme}
              data={{
                setSize: result.setSize,
                timerSec: result.timerSec,
                judgmentPct: result.judgmentPct,
                timeSavedSec: result.timeSavedSec,
                trapsDodged: result.trapsDodged,
                totalTraps: result.totalTraps,
                missedEasy: result.missedEasy,
                isNewPb: result.isNewPb,
                bestJudgmentPct: stats.bestJudgmentPct,
                totalRuns: stats.totalRuns,
              }}
            />
          </ViewShot>

          <View
            style={[
              styles.finalScoreStrip,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.finalScoreLeft}>
              <Flame size={15} color={gold} strokeWidth={2.4} />
              <Text
                style={[styles.finalScoreLabel, { color: theme.textSecondary }]}
              >
                Final Stake
              </Text>
            </View>
            <Text style={[styles.finalScoreVal, { color: gold }]}>
              {result.finalYellow} pts
            </Text>
          </View>

          {missedList.length > 0 ? (
            <View
              style={[
                styles.reviewBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Pressable
                onPress={() => {
                  hapticSelection();
                  setReviewOpen((v) => !v);
                }}
                style={styles.reviewHeader}
              >
                <Text
                  style={[styles.reviewHeaderText, { color: theme.textPrimary }]}
                >
                  Review Missed ({missedList.length})
                </Text>
                {reviewOpen ? (
                  <ChevronUp size={16} color={theme.textSecondary} />
                ) : (
                  <ChevronDown size={16} color={theme.textSecondary} />
                )}
              </Pressable>

              {reviewOpen ? (
                <View style={styles.reviewList}>
                  {missedList.map((item, idx) => (
                    <View
                      key={`${item.question.id}-${idx}`}
                      style={[styles.reviewItem, { borderTopColor: theme.border }]}
                    >
                      <View style={styles.reviewItemTop}>
                        <Text style={[styles.reviewTopic, { color: terracotta }]}>
                          {item.question.topic}
                        </Text>
                        <Text style={[styles.reviewVerdict, { color: crimson }]}>
                          {item.yellowDelta} pts ·{' '}
                          {item.question.shouldSkip
                            ? 'Should Skip'
                            : 'Should Solve'}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={3}
                        style={[
                          styles.reviewQuestionText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {item.question.text}
                      </Text>
                      <Text
                        style={[styles.reviewReason, { color: theme.textMuted }]}
                      >
                        {item.question.reason}
                      </Text>
                    </View>
                  ))}
                </View>
              ) : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={styles.resultDock}>
          <Pressable
            onPressIn={handleShareIn}
            onPressOut={handleShareOut}
            onPress={handleShareCard}
            disabled={isSharing}
            accessibilityRole="button"
          >
            <View style={[styles.shareWell, { backgroundColor: shareLedge }]}>
              <Animated.View
                style={[
                  styles.shareFace,
                  { backgroundColor: shareFaceBg, borderColor: shareFaceBorder },
                  shareFaceStyle,
                ]}
              >
                {isSharing ? (
                  <ActivityIndicator size="small" color={gold} />
                ) : (
                  <Share2 size={16} color={gold} strokeWidth={2.3} />
                )}
                <Text style={[styles.shareText, { color: theme.textPrimary }]}>
                  {isSharing ? 'Preparing…' : 'Share Card'}
                </Text>
              </Animated.View>
            </View>
          </Pressable>

          <Pressable
            onPressIn={handleCtaIn}
            onPressOut={handleCtaOut}
            onPress={() => {
              hapticSelection();
              startRun();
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
                <RotateCcw size={17} color={ctaInk} strokeWidth={2.5} />
                <Text style={[styles.ctaText, { color: ctaInk }]}>
                  Play Again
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
  // SETUP PHASE (Warm obsidian + terracotta + gold — ZERO blue!)
  // ══════════════════════════════════════════════════════════════════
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
      <View style={styles.setupHeader}>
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
          <Text style={[styles.bareBackText, { color: theme.textSecondary }]}>
            Home
          </Text>
        </Pressable>

        <View
          style={[
            styles.pbPill,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Trophy size={12} color={gold} strokeWidth={2.3} />
          <Text style={[styles.pbPillText, { color: theme.textPrimary }]}>
            {stats.bestJudgmentPct > 0 ? `${stats.bestJudgmentPct}% PB` : 'PB —'}
          </Text>
        </View>
      </View>

      <View style={styles.heroStage}>
        <SkipMedallion
          theme={theme}
          size={heroRingSize}
          progress={stats.bestJudgmentPct > 0 ? stats.bestJudgmentPct / 100 : 0.68}
        />

        <Text style={[styles.heroEyebrow, { color: terracotta }]}>
          HIGH RISK · HIGH REWARD
        </Text>
        <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
          Skip-or-Solve
        </Text>

        {/* Crisp 2-way rule breakdown */}
        <View style={styles.rulesRow}>
          <View
            style={[
              styles.ruleChip,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <Text style={[styles.ruleKey, { color: terracotta }]}>
              ← SKIP
            </Text>
            <Text style={[styles.ruleDesc, { color: theme.textMuted }]}>
              Safe · ±12 pts
            </Text>
          </View>
          <View
            style={[
              styles.ruleChip,
              { backgroundColor: goldSoft, borderColor: gold },
            ]}
          >
            <Text style={[styles.ruleKey, { color: gold }]}>SOLVE →</Text>
            <Text style={[styles.ruleDesc, { color: theme.textSecondary }]}>
              MCQ · +40 / −45
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.bottomDock}>
        <View style={styles.controlsStack}>
          <View style={styles.controlGroup}>
            <Text style={[styles.controlLabel, { color: theme.textMuted }]}>
              SET SIZE
            </Text>
            <SegmentedOptionRail
              options={SET_SIZES.map((s) => ({ value: s, label: `${s} Qs` }))}
              value={setSize}
              onChange={setSetSize}
              theme={theme}
              accent={terracotta}
            />
          </View>

          <View style={styles.controlGroup}>
            <Text style={[styles.controlLabel, { color: theme.textMuted }]}>
              JUDGE TIMER
            </Text>
            <SegmentedOptionRail
              options={TIMER_SPEEDS.map((t) => ({ value: t, label: `${t}s` }))}
              value={timerSec}
              onChange={setTimerSec}
              theme={theme}
              accent={terracotta}
            />
          </View>
        </View>

        <Pressable
          onPressIn={handleCtaIn}
          onPressOut={handleCtaOut}
          onPress={() => {
            hapticSelection();
            startRun();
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
                Start Drill
              </Text>
              <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
            </Animated.View>
          </View>
        </Pressable>
      </View>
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
  setupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 38,
  },
  bareBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingRight: 8,
  },
  bareBackText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
  },
  pbPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  pbPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  heroStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
  },
  heroEyebrow: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 1.5,
    marginTop: 14,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 34,
    letterSpacing: -1.1,
    lineHeight: 38,
    marginTop: 2,
  },
  rulesRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 16,
  },
  ruleChip: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
  },
  ruleKey: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    letterSpacing: 0.7,
  },
  ruleDesc: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  bottomDock: {
    gap: 18,
  },
  controlsStack: {
    gap: 12,
  },
  controlGroup: {
    gap: 6,
  },
  controlLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    paddingHorizontal: 2,
  },
  railTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    padding: TRACK_PAD,
  },
  railThumb: {
    position: 'absolute',
    left: TRACK_PAD,
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    borderRadius: 10,
  },
  railBtn: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },
  ctaWell: {
    borderRadius: 20,
    paddingBottom: 4.5,
  },
  ctaFace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 58,
    borderRadius: 18,
    borderWidth: 1,
  },
  ctaText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    letterSpacing: -0.25,
  },

  // PLAYING PHASE
  playTopWrap: {
    paddingHorizontal: 20,
    gap: 10,
    paddingBottom: 6,
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  exitBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clockText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    fontVariant: ['tabular-nums'],
  },
  qCounter: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  yellowMeterWrap: {
    gap: 5,
  },
  yellowMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  yellowLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  yellowScoreText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
  },
  deltaPopText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    marginLeft: 2,
  },
  yellowRightHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  yellowTrack: {
    width: '100%',
    height: 7,
    borderRadius: 4,
    overflow: 'hidden',
  },
  yellowFill: {
    width: '100%',
    height: '100%',
    borderRadius: 4,
    transformOrigin: 'left',
  },
  fullSwipeStage: {
    flex: 1,
    position: 'relative',
  },
  edgeGlowLeft: {
    position: 'absolute',
    left: 0,
    top: 18,
    bottom: 18,
    width: 5,
    borderTopRightRadius: 5,
    borderBottomRightRadius: 5,
    zIndex: 8,
  },
  edgeGlowRight: {
    position: 'absolute',
    right: 0,
    top: 18,
    bottom: 18,
    width: 5,
    borderTopLeftRadius: 5,
    borderBottomLeftRadius: 5,
    zIndex: 8,
  },
  playMain: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 12,
    paddingBottom: 8,
    justifyContent: 'space-between',
  },
  bigQuestionStage: {
    flex: 1,
    justifyContent: 'center',
    gap: 14,
    position: 'relative',
  },
  bigQuestionCompact: {
    flex: 0,
    paddingVertical: 14,
    gap: 8,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  topicTag: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.35,
  },
  examTag: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  bigQuestionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    letterSpacing: -0.35,
  },
  swipeStamp: {
    position: 'absolute',
    top: 18,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 2,
  },
  swipeStampLeft: {
    right: 0,
    transform: [{ rotate: '8deg' }],
  },
  swipeStampRight: {
    left: 0,
    transform: [{ rotate: '-8deg' }],
  },
  swipeStampText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    letterSpacing: 1.6,
  },
  judgeFooter: {
    gap: 10,
    paddingTop: 8,
  },
  swipeHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
  },
  gambleRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gambleFlex: {
    flex: 1,
  },
  gambleWell: {
    borderRadius: 19,
    paddingBottom: 4,
  },
  gambleFace: {
    borderRadius: 17,
    borderWidth: 1.25,
    paddingVertical: 13,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 2,
  },
  gambleTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gambleTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    letterSpacing: 0.6,
  },
  gambleSub: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },

  // SOLVE 4-OPTION MCQ STAGE
  solveOptionsArea: {
    flex: 1,
    justifyContent: 'center',
    gap: 12,
  },
  solveOptionsGrid: {
    gap: 10,
  },
  mcqOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  mcqLetterBadge: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mcqLetterText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
  },
  mcqOptionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    flex: 1,
  },
  bailBtn: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  bailText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12.5,
  },

  // CLEAN INVISIBLE-QUESTION REVEAL VIEW
  revealStage: {
    flex: 1,
    paddingHorizontal: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  revealIconRing: {
    width: 62,
    height: 62,
    borderRadius: 31,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  revealTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    letterSpacing: 1.8,
  },
  revealDeltaBig: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 48,
    lineHeight: 52,
    letterSpacing: -1.8,
    fontVariant: ['tabular-nums'],
  },
  revealTimeNote: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
  revealReasonCard: {
    width: '100%',
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 6,
    marginTop: 12,
  },
  revealWhyLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  revealReasonText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 16.5,
    lineHeight: 24,
  },
  tapContinueText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 14,
  },

  // RESULT PHASE
  resultTopTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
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
  resultScroll: {
    flex: 1,
    marginTop: 10,
  },
  resultScrollContent: {
    gap: 12,
    paddingBottom: 14,
    flexGrow: 1,
    justifyContent: 'center',
  },
  captureWrap: {
    borderRadius: 28,
  },
  finalScoreStrip: {
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  finalScoreLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  finalScoreLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13,
  },
  finalScoreVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
  reviewBox: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  reviewHeaderText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
  },
  reviewList: {
    paddingBottom: 4,
  },
  reviewItem: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 4,
  },
  reviewItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewTopic: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10,
    letterSpacing: 1,
  },
  reviewVerdict: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  reviewQuestionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    lineHeight: 19,
  },
  reviewReason: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  resultDock: {
    gap: 10,
    paddingTop: 6,
  },
  shareWell: {
    borderRadius: 17,
    paddingBottom: 3.5,
  },
  shareFace: {
    minHeight: 50,
    borderRadius: 15.5,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
});
