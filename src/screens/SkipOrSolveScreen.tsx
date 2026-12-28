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
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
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
type UserDecision = 'skip' | 'solve' | 'timeout';

interface RoundRecord {
  question: SkipQuestion;
  decision: UserDecision;
  correct: boolean;
}

interface FeedbackBannerState {
  correct: boolean;
  label: string;
  reason: string;
}

interface SkipResultSummary {
  setSize: SkipSetSize;
  timerSec: SkipTimerSec;
  judgmentPct: number;
  timeSavedSec: number;
  trapsDodged: number;
  totalTraps: number;
  missedEasy: number;
  isNewPb: boolean;
  records: RoundRecord[];
}

interface SkipOrSolveScreenProps {
  theme: ThemePalette;
  onExit: () => void;
}

const SET_SIZES: SkipSetSize[] = [5, 10, 15];
const TIMER_SPEEDS: SkipTimerSec[] = [5, 8];
const TRACK_PAD = 3;
const SWIPE_THRESHOLD = 82;
const AUTO_ADVANCE_MS = 1100;

interface SegmentedOptionRailProps<T extends number> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (next: T) => void;
  theme: ThemePalette;
}

function SegmentedOptionRail<T extends number>({
  options,
  value,
  onChange,
  theme,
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

  const activeBg = theme.isDark ? '#EFECE6' : '#1E1B18';
  const activeInk = theme.isDark ? '#141215' : '#FAF8F4';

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
            { width: segW, backgroundColor: activeBg },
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
                  color: active ? activeInk : theme.textSecondary,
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
  const gradId = `sosMed-${uid}`;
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

interface SwipeableQuestionCardProps {
  panX: RNAnimated.Value;
  cardOpacity: RNAnimated.Value;
  disabled: boolean;
  onSwipeDecision: (decision: 'skip' | 'solve') => void;
  children: React.ReactNode;
}

const SwipeableQuestionCard = React.memo(function SwipeableQuestionCard({
  panX,
  cardOpacity,
  disabled,
  onSwipeDecision,
  children,
}: SwipeableQuestionCardProps) {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !disabled &&
          Math.abs(g.dx) > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.25,
        onPanResponderMove: (_, g) => {
          if (disabled) return;
          panX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (disabled) return;
          if (g.dx <= -SWIPE_THRESHOLD) {
            onSwipeDecision('skip');
          } else if (g.dx >= SWIPE_THRESHOLD) {
            onSwipeDecision('solve');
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
          if (disabled) return;
          RNAnimated.spring(panX, {
            toValue: 0,
            damping: 18,
            stiffness: 260,
            useNativeDriver: true,
          }).start();
        },
      }),
    [disabled, onSwipeDecision, panX]
  );

  const cardRotate = panX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-9deg', '0deg', '9deg'],
    extrapolate: 'clamp',
  });

  return (
    <RNAnimated.View
      {...panResponder.panHandlers}
      style={[
        styles.swipeCardWrap,
        {
          opacity: cardOpacity,
          transform: [{ translateX: panX }, { rotate: cardRotate }],
        },
      ]}
    >
      {children}
    </RNAnimated.View>
  );
});

/**
 * Full-screen Skip-or-Solve 5s trap judgment reflex drill.
 * Shares the app's matte obsidian/parchment theme, tactile 3D keyWell buttons,
 * swipe-to-judge deck, and thick physical collectible result card.
 */
export function SkipOrSolveScreen({ theme, onExit }: SkipOrSolveScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 710;

  const [phase, setPhase] = useState<SkipPhase>('setup');
  const [setSize, setSetSize] = useState<SkipSetSize>(10);
  const [timerSec, setTimerSec] = useState<SkipTimerSec>(5);
  const [stats, setStats] = useState<SkipOrSolveStats>(() => loadSkipStats());

  const [deck, setDeck] = useState<SkipQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [timeLeftMs, setTimeLeftMs] = useState<number>(5000);
  const [feedback, setFeedback] = useState<FeedbackBannerState | null>(null);
  const [result, setResult] = useState<SkipResultSummary | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const shareCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);
  const deckRef = useRef<SkipQuestion[]>([]);
  const idxRef = useRef(0);
  const timerSecRef = useRef<SkipTimerSec>(5);
  const setSizeRef = useRef<SkipSetSize>(10);
  const recordsRef = useRef<RoundRecord[]>([]);
  const lockedRef = useRef(false);
  const runningRef = useRef(false);
  const endTimeRef = useRef(0);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const advanceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Swipe gesture animation (PanResponder + native-driver RN Animated)
  const [panX] = useState(() => new RNAnimated.Value(0));
  const [cardOpacity] = useState(() => new RNAnimated.Value(1));

  // Reanimated timer bar & tactile CTA press
  const timerProgress = useSharedValue(1);
  const ctaPressSV = useSharedValue(0);
  const sharePressSV = useSharedValue(0);
  const skipPressSV = useSharedValue(0);
  const solvePressSV = useSharedValue(0);

  const emerald = theme.isDark ? '#3EB370' : '#2E7D4F';
  const emeraldBg = theme.isDark
    ? 'rgba(62, 179, 112, 0.14)'
    : 'rgba(46, 125, 79, 0.1)';
  const crimson = theme.isDark ? '#D06259' : '#A93F39';
  const crimsonBg = theme.isDark
    ? 'rgba(208, 98, 89, 0.14)'
    : 'rgba(169, 63, 57, 0.1)';
  const amber = theme.isDark ? '#E8A530' : '#C97B0E';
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
      isNewPb: saved.isNewPb,
      records: [...recs],
    });
    setFeedback(null);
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
    cardOpacity.setValue(0);
    setTimeLeftMs(timerSecRef.current * 1000);
    setFeedback(null);
    setCurrentIdx(nextIdx);
    RNAnimated.timing(cardOpacity, {
      toValue: 1,
      duration: 140,
      easing: RNEasing.out(RNEasing.cubic),
      useNativeDriver: true,
    }).start();
  }, [cardOpacity, finalizeRun, panX]);

  const handleJudge = useCallback(
    (decision: UserDecision) => {
      if (!runningRef.current || lockedRef.current) return;
      const q = deckRef.current[idxRef.current];
      if (!q) return;

      lockedRef.current = true;
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }

      // Freeze progress bar visually where they decided
      const frozenFrac = Math.max(
        0,
        Math.min(1, (endTimeRef.current - Date.now()) / (timerSecRef.current * 1000))
      );
      timerProgress.set(frozenFrac);

      const isCorrect =
        (decision === 'skip' && q.shouldSkip) ||
        (decision === 'solve' && !q.shouldSkip);

      recordsRef.current.push({ question: q, decision, correct: isCorrect });

      let label: string;
      if (decision === 'timeout') {
        label = q.shouldSkip
          ? `TIME TRAP · ~${q.estTimeSec}s`
          : `FREE MARK LOST · ~${q.estTimeSec}s`;
      } else if (isCorrect && q.shouldSkip) {
        label = `TRAP DODGED · +${q.estTimeSec}s saved`;
      } else if (isCorrect && !q.shouldSkip) {
        label = `GOOD PICK · ~${q.estTimeSec}s`;
      } else if (!isCorrect && q.shouldSkip) {
        label = `TIME TRAP · ~${q.estTimeSec}s`;
      } else {
        label = `FREE MARK LOST · ~${q.estTimeSec}s`;
      }

      if (isCorrect) {
        hapticSuccess();
      } else {
        hapticWarning();
      }

      // Smooth swipe-off exit for explicit skip/solve
      if (decision !== 'timeout') {
        const targetX = decision === 'skip' ? -screenWidth * 1.1 : screenWidth * 1.1;
        RNAnimated.timing(panX, {
          toValue: targetX,
          duration: 185,
          easing: RNEasing.out(RNEasing.cubic),
          useNativeDriver: true,
        }).start();
      }

      setFeedback({ correct: isCorrect, label, reason: q.reason });
      advanceRef.current = setTimeout(advanceToNext, AUTO_ADVANCE_MS);
    },
    [advanceToNext, panX, screenWidth, timerProgress]
  );

  // Per-question countdown effect (avoids stale refs for timeout judgment)
  useEffect(() => {
    if (phase !== 'playing' || feedback) return;
    if (tickRef.current) {
      clearInterval(tickRef.current);
      tickRef.current = null;
    }
    const totalMs = timerSecRef.current * 1000;
    endTimeRef.current = Date.now() + totalMs;

    timerProgress.set(1);
    timerProgress.set(
      withTiming(0, { duration: totalMs, easing: Easing.linear })
    );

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
        handleJudge('timeout');
      }
    }, 60);

    return () => {
      if (tickRef.current) {
        clearInterval(tickRef.current);
        tickRef.current = null;
      }
    };
  }, [currentIdx, feedback, handleJudge, phase, timerProgress]);

  const startRun = useCallback(() => {
    clearTimers();
    const newDeck = buildSkipSession(setSize);
    deckRef.current = newDeck;
    idxRef.current = 0;
    timerSecRef.current = timerSec;
    setSizeRef.current = setSize;
    recordsRef.current = [];
    lockedRef.current = false;
    runningRef.current = true;

    panX.setValue(0);
    cardOpacity.setValue(1);
    setDeck(newDeck);
    setCurrentIdx(0);
    setTimeLeftMs(timerSec * 1000);
    setFeedback(null);
    setResult(null);
    setReviewOpen(false);
    setPhase('playing');
  }, [cardOpacity, clearTimers, panX, setSize, timerSec]);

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
        message: `Skip-or-Solve · ${result.setSize} Qs (${result.timerSec}s)\nJudgment: ${result.judgmentPct}%\nTime Saved: ${formatSavedTime(result.timeSavedSec)} · Traps Dodged: ${result.trapsDodged}/${result.totalTraps}`,
      }).catch(() => {});
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, result]);

  const skipOverlayOpacity = panX.interpolate({
    inputRange: [-110, -24, 0],
    outputRange: [1, 0.25, 0],
    extrapolate: 'clamp',
  });
  const solveOverlayOpacity = panX.interpolate({
    inputRange: [0, 24, 110],
    outputRange: [0, 0.25, 1],
    extrapolate: 'clamp',
  });

  const timerBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: timerProgress.value }],
    backgroundColor: interpolateColor(
      timerProgress.value,
      [0, 0.35, 1],
      [crimson, crimson, theme.accentCrimson]
    ),
  }));

  const ctaFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ctaPressSV.value * 4 }],
  }));
  const shareFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sharePressSV.value * 3 }],
  }));
  const skipFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: skipPressSV.value * 3 }],
  }));
  const solveFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: solvePressSV.value * 3 }],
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
  const handleSkipIn = useCallback(() => {
    skipPressSV.set(withTiming(1, { duration: 38 }));
  }, [skipPressSV]);
  const handleSkipOut = useCallback(() => {
    skipPressSV.set(withSpring(0, { damping: 17, stiffness: 420 }));
  }, [skipPressSV]);
  const handleSolveIn = useCallback(() => {
    solvePressSV.set(withTiming(1, { duration: 38 }));
  }, [solvePressSV]);
  const handleSolveOut = useCallback(() => {
    solvePressSV.set(withSpring(0, { damping: 17, stiffness: 420 }));
  }, [solvePressSV]);

  const activeQ = deck[currentIdx];
  const isUrgent = timeLeftMs <= 2000;
  const heroRingSize = isCompact ? 152 : 180;

  // ══════════════════════════════════════════════════════════════════
  // PLAYING PHASE (Full-screen reflex swipe deck + instant feedback)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'playing' && activeQ) {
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
        {/* Top bar: X exit + depleting bar + timer + Q counter */}
        <View style={styles.playTopWrap}>
          <View
            style={[
              styles.timerTrack,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(255, 255, 255, 0.07)'
                  : 'rgba(30, 27, 24, 0.08)',
              },
            ]}
          >
            <Animated.View style={[styles.timerFill, timerBarStyle]} />
          </View>

          <View style={styles.hudRow}>
            <View style={styles.hudSideLeft}>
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
            </View>

            <View style={styles.clockCenter}>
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
                {(timeLeftMs / 1000).toFixed(1)}s
              </Text>
            </View>

            <View style={styles.hudSideRight}>
              <View
                style={[
                  styles.qCountPill,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                  },
                ]}
              >
                <Text
                  style={[styles.qCountText, { color: theme.textSecondary }]}
                >
                  Q {currentIdx + 1} / {deck.length}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Center Swipe Card Stage */}
        <View style={styles.cardStage}>
          <Text style={[styles.swipeHintText, { color: theme.textMuted }]}>
            ← swipe skip  ·  swipe solve →
          </Text>

          <SwipeableQuestionCard
            panX={panX}
            cardOpacity={cardOpacity}
            disabled={Boolean(feedback)}
            onSwipeDecision={handleJudge}
          >
            <Pressable
              onPress={feedback ? advanceToNext : undefined}
              style={[
                styles.questionCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                },
              ]}
            >
              {/* Drag overlay stamps */}
              <RNAnimated.View
                pointerEvents="none"
                style={[
                  styles.dragStamp,
                  styles.dragStampSkip,
                  {
                    opacity: skipOverlayOpacity,
                    borderColor: crimson,
                    backgroundColor: crimsonBg,
                  },
                ]}
              >
                <Text style={[styles.dragStampText, { color: crimson }]}>
                  SKIP
                </Text>
              </RNAnimated.View>

              <RNAnimated.View
                pointerEvents="none"
                style={[
                  styles.dragStamp,
                  styles.dragStampSolve,
                  {
                    opacity: solveOverlayOpacity,
                    borderColor: emerald,
                    backgroundColor: emeraldBg,
                  },
                ]}
              >
                <Text style={[styles.dragStampText, { color: emerald }]}>
                  SOLVE
                </Text>
              </RNAnimated.View>

              <View style={styles.cardMetaRow}>
                <Text
                  style={[styles.examTagText, { color: theme.textSecondary }]}
                >
                  {activeQ.examTag}
                </Text>
                <Text style={[styles.topicTagText, { color: theme.textMuted }]}>
                  {activeQ.topic}
                </Text>
              </View>

              <Text style={[styles.questionText, { color: theme.textPrimary }]}>
                {activeQ.text}
              </Text>
            </Pressable>
          </SwipeableQuestionCard>

          {/* Instant 4-Outcome Feedback Strip (tap to advance immediately) */}
          <View style={styles.feedbackSlot}>
            {feedback ? (
              <Pressable
                onPress={advanceToNext}
                style={[
                  styles.feedbackStrip,
                  {
                    backgroundColor: feedback.correct ? emeraldBg : crimsonBg,
                    borderColor: feedback.correct ? emerald : crimson,
                  },
                ]}
              >
                <View style={styles.feedbackHead}>
                  {feedback.correct ? (
                    <Check size={14} color={emerald} strokeWidth={2.7} />
                  ) : (
                    <X size={14} color={crimson} strokeWidth={2.7} />
                  )}
                  <Text
                    style={[
                      styles.feedbackLabel,
                      { color: feedback.correct ? emerald : crimson },
                    ]}
                  >
                    {feedback.label}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.feedbackReason,
                    { color: theme.textPrimary },
                  ]}
                >
                  {feedback.reason}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        {/* Bottom Thumb Zone: Oversized ← Skip | Solve → 3D Keycaps */}
        <View style={styles.decisionRow}>
          <Pressable
            onPressIn={handleSkipIn}
            onPressOut={handleSkipOut}
            onPress={() => (feedback ? advanceToNext() : handleJudge('skip'))}
            style={styles.decisionFlex}
            accessibilityRole="button"
            accessibilityLabel="Skip question"
          >
            <View
              style={[
                styles.decisionWell,
                { backgroundColor: theme.isDark ? '#1A0D0C' : '#E0CBC8' },
              ]}
            >
              <Animated.View
                style={[
                  styles.decisionFace,
                  {
                    backgroundColor: theme.isDark ? '#1B1516' : '#FAF5F4',
                    borderColor: theme.isDark
                      ? 'rgba(208, 98, 89, 0.45)'
                      : 'rgba(169, 63, 57, 0.35)',
                  },
                  skipFaceStyle,
                ]}
              >
                <ArrowLeft size={19} color={crimson} strokeWidth={2.6} />
                <Text style={[styles.decisionText, { color: theme.textPrimary }]}>
                  Skip
                </Text>
              </Animated.View>
            </View>
          </Pressable>

          <Pressable
            onPressIn={handleSolveIn}
            onPressOut={handleSolveOut}
            onPress={() => (feedback ? advanceToNext() : handleJudge('solve'))}
            style={styles.decisionFlex}
            accessibilityRole="button"
            accessibilityLabel="Solve question"
          >
            <View
              style={[
                styles.decisionWell,
                { backgroundColor: theme.isDark ? '#0B1A12' : '#C6DFD0' },
              ]}
            >
              <Animated.View
                style={[
                  styles.decisionFace,
                  {
                    backgroundColor: theme.isDark ? '#131A16' : '#F4FAF6',
                    borderColor: theme.isDark
                      ? 'rgba(62, 179, 112, 0.45)'
                      : 'rgba(46, 125, 79, 0.35)',
                  },
                  solveFaceStyle,
                ]}
              >
                <Text style={[styles.decisionText, { color: theme.textPrimary }]}>
                  Solve
                </Text>
                <ArrowRight size={19} color={emerald} strokeWidth={2.6} />
              </Animated.View>
            </View>
          </Pressable>
        </View>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════
  // RESULT PHASE (Calc Blitz collectible card + Review Missed + Share)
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
              { color: result.isNewPb ? emerald : amber },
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

          {/* Compact expandable review of traps fallen for / easy marks missed */}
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
                      style={[
                        styles.reviewItem,
                        {
                          borderTopColor: theme.border,
                        },
                      ]}
                    >
                      <View style={styles.reviewItemTop}>
                        <Text
                          style={[
                            styles.reviewTopic,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {item.question.topic}
                        </Text>
                        <Text
                          style={[
                            styles.reviewVerdict,
                            { color: crimson },
                          ]}
                        >
                          {item.question.shouldSkip ? 'Should Skip' : 'Should Solve'}
                        </Text>
                      </View>
                      <Text
                        numberOfLines={2}
                        style={[
                          styles.reviewQuestionText,
                          { color: theme.textPrimary },
                        ]}
                      >
                        {item.question.text}
                      </Text>
                      <Text
                        style={[
                          styles.reviewReason,
                          { color: theme.textMuted },
                        ]}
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

        {/* Grounded Bottom Dock: Share Card + Cream Play Again */}
        <View style={styles.resultDock}>
          <Pressable
            onPressIn={handleShareIn}
            onPressOut={handleShareOut}
            onPress={handleShareCard}
            disabled={isSharing}
            accessibilityRole="button"
            accessibilityLabel="Share Skip-or-Solve card"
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
                  <ActivityIndicator size="small" color={amber} />
                ) : (
                  <Share2 size={16} color={amber} strokeWidth={2.3} />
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
            accessibilityLabel="Play Skip-or-Solve again"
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
  // SETUP PHASE (Minimal & unboxed matching Calc Blitz setup)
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
      {/* Top Bar: Bare back + Judgment % PB pill */}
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
          <Trophy size={12} color={theme.accentWarm} strokeWidth={2.3} />
          <Text style={[styles.pbPillText, { color: theme.textPrimary }]}>
            {stats.bestJudgmentPct > 0 ? `${stats.bestJudgmentPct}% PB` : 'PB —'}
          </Text>
        </View>
      </View>

      {/* Pure Centered Knight Medallion Hero */}
      <View style={styles.heroStage}>
        <SkipMedallion
          theme={theme}
          size={heroRingSize}
          progress={stats.bestJudgmentPct > 0 ? stats.bestJudgmentPct / 100 : 0.65}
        />

        <Text style={[styles.heroEyebrow, { color: theme.textSecondary }]}>
          {timerSec}S TRAP JUDGMENT
        </Text>
        <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
          Skip-or-Solve
        </Text>
      </View>

      {/* Unboxed Controls + Cream Start Drill Keycap */}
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
            />
          </View>

          <View style={styles.controlGroup}>
            <Text style={[styles.controlLabel, { color: theme.textMuted }]}>
              TIMER SPEED
            </Text>
            <SegmentedOptionRail
              options={TIMER_SPEEDS.map((t) => ({ value: t, label: `${t}s` }))}
              value={timerSec}
              onChange={setTimerSec}
              theme={theme}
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
          accessibilityLabel="Start Skip-or-Solve drill"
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
    paddingBottom: 8,
  },
  heroEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.45,
    marginTop: 14,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 34,
    letterSpacing: -1.1,
    lineHeight: 38,
    marginTop: 2,
  },
  bottomDock: {
    gap: 20,
  },
  controlsStack: {
    gap: 14,
  },
  controlGroup: {
    gap: 7,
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
    borderRadius: 15,
    borderWidth: 1,
    padding: TRACK_PAD,
  },
  railThumb: {
    position: 'absolute',
    left: TRACK_PAD,
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    borderRadius: 11,
  },
  railBtn: {
    flex: 1,
    height: 44,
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
    gap: 12,
    paddingBottom: 6,
  },
  timerTrack: {
    width: '100%',
    height: 4,
    overflow: 'hidden',
  },
  timerFill: {
    width: '100%',
    height: '100%',
    transformOrigin: 'left',
  },
  hudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
  },
  hudSideLeft: {
    flex: 1,
    alignItems: 'flex-start',
  },
  hudSideRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  exitBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clockText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  qCountPill: {
    height: 32,
    paddingHorizontal: 10,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qCountText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  cardStage: {
    flex: 1,
    paddingHorizontal: 20,
    justifyContent: 'center',
    gap: 14,
  },
  swipeHintText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  swipeCardWrap: {
    width: '100%',
  },
  questionCard: {
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingVertical: 28,
    minHeight: 230,
    justifyContent: 'center',
    gap: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  dragStamp: {
    position: 'absolute',
    top: 16,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1.5,
    zIndex: 4,
  },
  dragStampSkip: {
    right: 16,
    transform: [{ rotate: '9deg' }],
  },
  dragStampSolve: {
    left: 16,
    transform: [{ rotate: '-9deg' }],
  },
  dragStampText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    letterSpacing: 1.5,
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  examTagText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
  },
  topicTagText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.1,
  },
  questionText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    lineHeight: 29,
    letterSpacing: -0.3,
  },
  feedbackSlot: {
    minHeight: 72,
    justifyContent: 'flex-start',
  },
  feedbackStrip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  feedbackReason: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13,
    lineHeight: 18,
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 6,
  },
  decisionFlex: {
    flex: 1,
  },
  decisionWell: {
    borderRadius: 19,
    paddingBottom: 4,
  },
  decisionFace: {
    minHeight: 62,
    borderRadius: 17,
    borderWidth: 1.25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  decisionText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    letterSpacing: -0.2,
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
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1,
  },
  reviewVerdict: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11,
  },
  reviewQuestionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    lineHeight: 18,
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
