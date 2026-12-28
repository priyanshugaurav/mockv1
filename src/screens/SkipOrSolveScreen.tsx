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
  Line,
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
  Crosshair,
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
const SWIPE_THRESHOLD = 76;
const AUTO_ADVANCE_MS = 1650;

function getReadableQuestionFont(text: string): {
  fontSize: number;
  lineHeight: number;
} {
  const len = text.length;
  if (len <= 65) return { fontSize: 23, lineHeight: 33 };
  if (len <= 115) return { fontSize: 20, lineHeight: 29 };
  return { fontSize: 17.5, lineHeight: 26 };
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

  const activeInk = theme.isDark ? '#0D1317' : '#FAF8F4';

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

/**
 * Pure radial-lit Knight medallion echoing Calc Blitz & Home, accented with
 * Skip-or-Solve's signature tactical slate-blue (#64A8CC dark / #2A6B8C light).
 */
const SkipMedallion = React.memo(function SkipMedallion({
  theme,
  size,
  progress,
  accent,
}: {
  theme: ThemePalette;
  size: number;
  progress: number;
  accent: string;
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
        <Circle cx={tipX} cy={tipY} r={strokeW * 1.9} fill={accent} opacity={0.2} />
        <Circle cx={tipX} cy={tipY} r={strokeW * 0.95} fill={accent} />
      </Svg>

      <CharacterMascot size={Math.round(size * 0.66)} />
    </View>
  );
});

/**
 * Subtle tactical crosshair motif etched cleanly into the right edge of the
 * Start Drill launch card (Skip-or-Solve equivalent of Calc Blitz's Braun mark).
 */
const CrosshairLaunchMark = React.memo(function CrosshairLaunchMark({
  ink,
  accent,
}: {
  ink: string;
  accent: string;
}) {
  return (
    <Svg
      width={92}
      height={92}
      viewBox="0 0 92 92"
      style={styles.launchMark}
      pointerEvents="none"
    >
      <Circle
        cx={56}
        cy={46}
        r={32}
        fill="none"
        stroke={ink}
        strokeOpacity={0.07}
        strokeWidth={1.2}
      />
      <Circle
        cx={56}
        cy={46}
        r={18}
        fill="none"
        stroke={accent}
        strokeOpacity={0.35}
        strokeWidth={1.3}
      />
      <Line x1={56} y1={8} x2={56} y2={26} stroke={ink} strokeOpacity={0.14} strokeWidth={1.2} />
      <Line x1={56} y1={66} x2={56} y2={84} stroke={ink} strokeOpacity={0.14} strokeWidth={1.2} />
      <Line x1={18} y1={46} x2={36} y2={46} stroke={ink} strokeOpacity={0.14} strokeWidth={1.2} />
      <Line x1={76} y1={46} x2={92} y2={46} stroke={ink} strokeOpacity={0.14} strokeWidth={1.2} />
      <Circle cx={56} cy={46} r={3.5} fill={accent} opacity={0.85} />
    </Svg>
  );
});

/**
 * Full-screen swipe surface so dragging ANYWHERE on the play area tilts and
 * commits left (SKIP) or right (SOLVE). Kept pure for React Compiler lint safety.
 */
const FullScreenSwipeCanvas = React.memo(function FullScreenSwipeCanvas({
  panX,
  disabled,
  onSwipeDecision,
  children,
}: {
  panX: RNAnimated.Value;
  disabled: boolean;
  onSwipeDecision: (decision: 'skip' | 'solve') => void;
  children: React.ReactNode;
}) {
  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) =>
          !disabled &&
          Math.abs(g.dx) > 10 &&
          Math.abs(g.dx) > Math.abs(g.dy) * 1.15,
        onPanResponderMove: (_, g) => {
          if (disabled) return;
          panX.setValue(g.dx);
        },
        onPanResponderRelease: (_, g) => {
          if (disabled) return;
          if (g.dx <= -SWIPE_THRESHOLD || (g.dx < -38 && g.vx < -0.55)) {
            onSwipeDecision('skip');
          } else if (g.dx >= SWIPE_THRESHOLD || (g.dx > 38 && g.vx > 0.55)) {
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

  return (
    <View style={styles.fullSwipeZone} {...panResponder.panHandlers}>
      {children}
    </View>
  );
});

/**
 * Skip-or-Solve tactical judgment drill with its own slate-blue identity
 * (#64A8CC dark / #2A6B8C light), clear instructions on setup, full-screen
 * swipe play area, ultra-readable typography, and clean collectible result card.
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

  const [panX] = useState(() => new RNAnimated.Value(0));
  const [cardOpacity] = useState(() => new RNAnimated.Value(1));

  const timerProgress = useSharedValue(1);
  const ctaPressSV = useSharedValue(0);
  const sharePressSV = useSharedValue(0);

  // Distinct tactical slate-blue accent for Skip-or-Solve (vs Calc Blitz amber)
  const slate = theme.isDark ? '#64A8CC' : '#2A6B8C';
  const slateSoft = theme.isDark
    ? 'rgba(100, 168, 204, 0.14)'
    : 'rgba(42, 107, 140, 0.1)';
  const emerald = theme.isDark ? '#3EB370' : '#2E7D4F';
  const emeraldBg = theme.isDark
    ? 'rgba(62, 179, 112, 0.15)'
    : 'rgba(46, 125, 79, 0.1)';
  const crimson = theme.isDark ? '#D06259' : '#A93F39';
  const crimsonBg = theme.isDark
    ? 'rgba(208, 98, 89, 0.15)'
    : 'rgba(169, 63, 57, 0.1)';
  const ctaBg = theme.isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = theme.isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = theme.isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = theme.isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = theme.isDark ? '#6C655D' : '#A8A29E';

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
      duration: 150,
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
          ? `TIME'S UP · TRAP ~${q.estTimeSec}s`
          : `TIME'S UP · EASY ~${q.estTimeSec}s`;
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

      if (decision !== 'timeout') {
        const targetX =
          decision === 'skip' ? -screenWidth * 1.1 : screenWidth * 1.1;
        RNAnimated.timing(panX, {
          toValue: targetX,
          duration: 190,
          easing: RNEasing.out(RNEasing.cubic),
          useNativeDriver: true,
        }).start();
      }

      setFeedback({ correct: isCorrect, label, reason: q.reason });
      advanceRef.current = setTimeout(advanceToNext, AUTO_ADVANCE_MS);
    },
    [advanceToNext, panX, screenWidth, timerProgress]
  );

  // Per-question countdown effect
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

  const cardRotate = panX.interpolate({
    inputRange: [-220, 0, 220],
    outputRange: ['-7deg', '0deg', '7deg'],
    extrapolate: 'clamp',
  });
  const skipOverlayOpacity = panX.interpolate({
    inputRange: [-110, -22, 0],
    outputRange: [1, 0.2, 0],
    extrapolate: 'clamp',
  });
  const solveOverlayOpacity = panX.interpolate({
    inputRange: [0, 22, 110],
    outputRange: [0, 0.2, 1],
    extrapolate: 'clamp',
  });
  const leftEdgeGlow = panX.interpolate({
    inputRange: [-120, -18, 0],
    outputRange: [0.85, 0.25, 0],
    extrapolate: 'clamp',
  });
  const rightEdgeGlow = panX.interpolate({
    inputRange: [0, 18, 120],
    outputRange: [0, 0.25, 0.85],
    extrapolate: 'clamp',
  });

  const timerBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: timerProgress.value }],
    backgroundColor: interpolateColor(
      timerProgress.value,
      [0, 0.35, 1],
      [crimson, crimson, slate]
    ),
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

  const activeQ = deck[currentIdx];
  const isUrgent = timeLeftMs <= 2000;
  const heroRingSize = isCompact ? 148 : 174;

  // ══════════════════════════════════════════════════════════════════
  // PLAYING PHASE (Full-screen swipe anywhere + ultra-readable card)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'playing' && activeQ) {
    const qFont = getReadableQuestionFont(activeQ.text);

    return (
      <View
        style={[
          styles.root,
          {
            paddingTop: Math.max(insets.top, 8),
            paddingBottom: Math.max(insets.bottom, 12) + 4,
          },
        ]}
      >
        {/* Top bar: X exit + depleting slate-blue timer bar + Q counter */}
        <View style={styles.playTopWrap}>
          <View
            style={[
              styles.timerTrack,
              {
                backgroundColor: theme.isDark
                  ? 'rgba(255, 255, 255, 0.08)'
                  : 'rgba(30, 27, 24, 0.09)',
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
                size={14}
                color={isUrgent ? crimson : slate}
                strokeWidth={2.4}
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
              <Text style={[styles.qCountText, { color: theme.textSecondary }]}>
                {currentIdx + 1} / {deck.length}
              </Text>
            </View>
          </View>
        </View>

        {/* FULL-SCREEN SWIPE AREA (swipe left = SKIP, swipe right = SOLVE anywhere) */}
        <FullScreenSwipeCanvas
          panX={panX}
          disabled={Boolean(feedback)}
          onSwipeDecision={handleJudge}
        >
          {/* Subtle glowing edge rails while dragging left/right */}
          <RNAnimated.View
            pointerEvents="none"
            style={[
              styles.edgeGlowLeft,
              { backgroundColor: crimson, opacity: leftEdgeGlow },
            ]}
          />
          <RNAnimated.View
            pointerEvents="none"
            style={[
              styles.edgeGlowRight,
              { backgroundColor: emerald, opacity: rightEdgeGlow },
            ]}
          />

          <View style={styles.playContentCol}>
            {/* Generous, spacious, ultra-readable Question Card */}
            <RNAnimated.View
              style={[
                styles.swipeCardWrap,
                {
                  opacity: cardOpacity,
                  transform: [{ translateX: panX }, { rotate: cardRotate }],
                },
              ]}
            >
              <Pressable
                onPress={feedback ? advanceToNext : undefined}
                style={[
                  styles.questionCard,
                  {
                    backgroundColor: theme.isDark ? '#17161D' : '#FAF8F4',
                    borderColor: theme.border,
                  },
                ]}
              >
                <RNAnimated.View
                  pointerEvents="none"
                  style={[
                    styles.dragStamp,
                    styles.dragStampSkip,
                    {
                      opacity: skipOverlayOpacity,
                      borderColor: crimson,
                      backgroundColor: theme.isDark ? '#241414' : '#FCECEB',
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
                      backgroundColor: theme.isDark ? '#122219' : '#E7F6EC',
                    },
                  ]}
                >
                  <Text style={[styles.dragStampText, { color: emerald }]}>
                    SOLVE
                  </Text>
                </RNAnimated.View>

                <View style={styles.cardMetaRow}>
                  <Text
                    style={[styles.topicTagText, { color: slate }]}
                  >
                    {activeQ.topic}
                  </Text>
                  <Text
                    style={[styles.examTagText, { color: theme.textMuted }]}
                  >
                    {activeQ.examTag}
                  </Text>
                </View>

                <View style={styles.questionBodyWrap}>
                  <Text
                    style={[
                      styles.questionText,
                      {
                        color: theme.textPrimary,
                        fontSize: qFont.fontSize,
                        lineHeight: qFont.lineHeight,
                      },
                    ]}
                  >
                    {activeQ.text}
                  </Text>
                </View>

                <Text style={[styles.cardSubtleCue, { color: theme.textMuted }]}>
                  Should you skip or solve this in Round 1?
                </Text>
              </Pressable>
            </RNAnimated.View>

            {/* Instant Feedback Strip OR Clean Directional Actions */}
            {feedback ? (
              <Pressable
                onPress={advanceToNext}
                style={[
                  styles.feedbackBanner,
                  {
                    backgroundColor: feedback.correct ? emeraldBg : crimsonBg,
                    borderColor: feedback.correct ? emerald : crimson,
                  },
                ]}
              >
                <View style={styles.feedbackHead}>
                  {feedback.correct ? (
                    <Check size={15} color={emerald} strokeWidth={2.7} />
                  ) : (
                    <X size={15} color={crimson} strokeWidth={2.7} />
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
                  style={[styles.feedbackReason, { color: theme.textPrimary }]}
                >
                  {feedback.reason}
                </Text>
                <Text style={[styles.tapNextHint, { color: theme.textMuted }]}>
                  Tap anywhere for next →
                </Text>
              </Pressable>
            ) : (
              <View style={styles.thumbCueArea}>
                <Text style={[styles.swipeInstruction, { color: theme.textMuted }]}>
                  Swipe anywhere left or right — or tap below
                </Text>
                <View style={styles.decisionRow}>
                  <Pressable
                    onPress={() => handleJudge('skip')}
                    style={({ pressed }) => [
                      styles.cleanActionPill,
                      {
                        borderColor: theme.isDark
                          ? 'rgba(208, 98, 89, 0.4)'
                          : 'rgba(169, 63, 57, 0.34)',
                        backgroundColor: theme.isDark
                          ? 'rgba(208, 98, 89, 0.08)'
                          : 'rgba(169, 63, 57, 0.06)',
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Skip question"
                  >
                    <ArrowLeft size={16} color={crimson} strokeWidth={2.4} />
                    <Text
                      style={[
                        styles.cleanActionLabel,
                        { color: theme.textPrimary },
                      ]}
                    >
                      Skip
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleJudge('solve')}
                    style={({ pressed }) => [
                      styles.cleanActionPill,
                      {
                        borderColor: theme.isDark
                          ? 'rgba(62, 179, 112, 0.4)'
                          : 'rgba(46, 125, 79, 0.34)',
                        backgroundColor: theme.isDark
                          ? 'rgba(62, 179, 112, 0.08)'
                          : 'rgba(46, 125, 79, 0.06)',
                        opacity: pressed ? 0.72 : 1,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel="Solve question"
                  >
                    <Text
                      style={[
                        styles.cleanActionLabel,
                        { color: theme.textPrimary },
                      ]}
                    >
                      Solve
                    </Text>
                    <ArrowRight size={16} color={emerald} strokeWidth={2.4} />
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </FullScreenSwipeCanvas>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════
  // RESULT PHASE (Calc Blitz thick collectible card + Review Missed)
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
              { color: result.isNewPb ? emerald : slate },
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
                        <Text style={[styles.reviewTopic, { color: slate }]}>
                          {item.question.topic}
                        </Text>
                        <Text style={[styles.reviewVerdict, { color: crimson }]}>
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
                  <ActivityIndicator size="small" color={slate} />
                ) : (
                  <Share2 size={16} color={slate} strokeWidth={2.3} />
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
                  styles.launchCardFace,
                  { backgroundColor: ctaBg, borderColor: ctaBorder },
                  ctaFaceStyle,
                ]}
              >
                <CrosshairLaunchMark ink={ctaInk} accent={slate} />
                <View style={styles.launchLeft}>
                  <View style={styles.launchTitleRow}>
                    <RotateCcw size={17} color={slate} strokeWidth={2.6} />
                    <Text style={[styles.launchTitle, { color: ctaInk }]}>
                      Play Again
                    </Text>
                  </View>
                  <Text style={[styles.launchSubtitle, { color: ctaMuted }]}>
                    {result.setSize} Qs · {result.timerSec}s each
                  </Text>
                </View>
                <View
                  style={[
                    styles.launchArrowCircle,
                    {
                      backgroundColor: theme.isDark
                        ? 'rgba(20, 18, 21, 0.1)'
                        : 'rgba(250, 248, 244, 0.14)',
                    },
                  ]}
                >
                  <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
                </View>
              </Animated.View>
            </View>
          </Pressable>
        </View>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════════════
  // SETUP PHASE (Slate-blue Calc-Blitz sibling with clear instructions)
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
          <Trophy size={12} color={slate} strokeWidth={2.3} />
          <Text style={[styles.pbPillText, { color: theme.textPrimary }]}>
            {stats.bestJudgmentPct > 0 ? `${stats.bestJudgmentPct}% PB` : 'PB —'}
          </Text>
        </View>
      </View>

      {/* Hero Stage: Knight Medallion in slate-blue + clear how-it-works summary */}
      <View style={styles.heroStage}>
        <SkipMedallion
          theme={theme}
          size={heroRingSize}
          progress={stats.bestJudgmentPct > 0 ? stats.bestJudgmentPct / 100 : 0.68}
          accent={slate}
        />

        <Text style={[styles.heroEyebrow, { color: slate }]}>
          TIER-1 TRAP JUDGMENT
        </Text>
        <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
          Skip-or-Solve
        </Text>
        <Text style={[styles.heroDesc, { color: theme.textSecondary }]}>
          Don’t solve it — judge it in {timerSec}s.
        </Text>

        {/* Ultra-clear 2-column directional legend */}
        <View style={styles.legendRow}>
          <View
            style={[
              styles.legendChip,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <ArrowLeft size={13} color={crimson} strokeWidth={2.5} />
            <View style={styles.legendTextCol}>
              <Text style={[styles.legendTitle, { color: theme.textPrimary }]}>
                Skip Left
              </Text>
              <Text style={[styles.legendSub, { color: theme.textMuted }]}>
                Lengthy ~2m trap
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.legendChip,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <View style={styles.legendTextColRight}>
              <Text style={[styles.legendTitle, { color: theme.textPrimary }]}>
                Solve Right
              </Text>
              <Text style={[styles.legendSub, { color: theme.textMuted }]}>
                Fast ~15s mark
              </Text>
            </View>
            <ArrowRight size={13} color={emerald} strokeWidth={2.5} />
          </View>
        </View>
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
              accent={slate}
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
              accent={slate}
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
                styles.launchCardFace,
                { backgroundColor: ctaBg, borderColor: ctaBorder },
                ctaFaceStyle,
              ]}
            >
              <CrosshairLaunchMark ink={ctaInk} accent={slate} />

              <View style={styles.launchLeft}>
                <View style={styles.launchTitleRow}>
                  <Crosshair size={17} color={slate} strokeWidth={2.5} />
                  <Text style={[styles.launchTitle, { color: ctaInk }]}>
                    Start Drill
                  </Text>
                </View>
                <Text style={[styles.launchSubtitle, { color: ctaMuted }]}>
                  {setSize} Qs · {timerSec}s per question
                </Text>
              </View>

              <View
                style={[
                  styles.launchArrowCircle,
                  {
                    backgroundColor: slateSoft,
                  },
                ]}
              >
                <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
              </View>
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
  heroDesc: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    marginTop: 4,
    textAlign: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 16,
  },
  legendChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 13,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  legendTextCol: {
    flex: 1,
    gap: 1,
  },
  legendTextColRight: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 1,
  },
  legendTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  legendSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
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
    borderRadius: 21,
    paddingBottom: 5,
  },
  launchCardFace: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 66,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  launchMark: {
    position: 'absolute',
    right: -12,
    top: -12,
  },
  launchLeft: {
    gap: 2,
    zIndex: 2,
  },
  launchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  launchTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    letterSpacing: -0.4,
  },
  launchSubtitle: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  launchArrowCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },

  // PLAYING PHASE (Full-screen swipe canvas)
  playTopWrap: {
    gap: 12,
    paddingBottom: 4,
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
    fontSize: 20,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.3,
  },
  qCountText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    fontVariant: ['tabular-nums'],
  },
  fullSwipeZone: {
    flex: 1,
    position: 'relative',
  },
  edgeGlowLeft: {
    position: 'absolute',
    left: 0,
    top: 24,
    bottom: 24,
    width: 4,
    borderTopRightRadius: 4,
    borderBottomRightRadius: 4,
    zIndex: 5,
  },
  edgeGlowRight: {
    position: 'absolute',
    right: 0,
    top: 24,
    bottom: 24,
    width: 4,
    borderTopLeftRadius: 4,
    borderBottomLeftRadius: 4,
    zIndex: 5,
  },
  playContentCol: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
    justifyContent: 'space-between',
    gap: 16,
  },
  swipeCardWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  questionCard: {
    flex: 1,
    maxHeight: 420,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 24,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  dragStamp: {
    position: 'absolute',
    top: 18,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1.5,
    zIndex: 6,
  },
  dragStampSkip: {
    right: 18,
    transform: [{ rotate: '8deg' }],
  },
  dragStampSolve: {
    left: 18,
    transform: [{ rotate: '-8deg' }],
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
    gap: 10,
  },
  topicTagText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 1.3,
  },
  examTagText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  questionBodyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: 12,
  },
  questionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    letterSpacing: -0.25,
  },
  cardSubtleCue: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  feedbackBanner: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 4,
  },
  feedbackHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  feedbackLabel: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    letterSpacing: 0.7,
    fontVariant: ['tabular-nums'],
  },
  feedbackReason: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 14,
    lineHeight: 20,
  },
  tapNextHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    marginTop: 2,
  },
  thumbCueArea: {
    gap: 10,
  },
  swipeInstruction: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    textAlign: 'center',
  },
  decisionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  cleanActionPill: {
    flex: 1,
    height: 52,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  cleanActionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 15,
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
    fontFamily: 'PlusJakartaSans_800ExtraBold',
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
