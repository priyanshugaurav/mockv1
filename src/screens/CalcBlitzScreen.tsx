import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  LayoutChangeEvent,
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewShot from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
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
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Delete,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  Share2,
  Shuffle,
  SkipForward,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react-native';
import {
  CalcBlitzShareCard,
  getBlitzVerdict,
} from '../components/CalcBlitzShareCard';
import { CharacterMascot } from '../components/CharacterMascot';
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
  elapsedSec: number;
  solved: number;
  attempts: number;
  skipped: number;
  score: number;
  qpm: number;
  accuracy: number;
  bestCombo: number;
  isNewPb: boolean;
  prevPb: number;
  xpEarned: number;
  leveledUp: boolean;
}

interface CalcBlitzScreenProps {
  theme: ThemePalette;
  onExit: () => void;
  onChallengeDuel?: (summary: CalcBlitzRunSummary) => void;
}

const DURATION_OPTIONS: { key: BlitzDuration; label: string }[] = [
  { key: 30, label: '30s' },
  { key: 60, label: '60s' },
  { key: 90, label: '90s' },
  { key: 'infinite', label: '∞' },
];

const FOCUS_DISPLAY: Record<CalcCategory, { glyph: string; label: string }> = {
  mix: { glyph: '', label: 'Mix' },
  mul_div: { glyph: '×÷', label: 'Mul & Div' },
  pct_frac: { glyph: '%', label: 'Percent' },
  sq_cube: { glyph: 'x²', label: 'Squares' },
  add_sub: { glyph: '+−', label: 'Add & Sub' },
  mixed: { glyph: '( )', label: 'BODMAS' },
};

const TRACK_PAD = 3;

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function getExpressionFontSize(expr: string, compact: boolean): number {
  const len = expr.length;
  if (len <= 7) return compact ? 44 : 52;
  if (len <= 10) return compact ? 40 : 46;
  if (len <= 13) return compact ? 34 : 40;
  return compact ? 30 : 35;
}

/**
 * Pure radial-lit Knight medallion matching Home's DottedStatsRing verbatim:
 * soft RadialGradient stage, grounded floor shadow under the Knight's feet,
 * clean circular XP progress arc, and subtle glowing tip dot. Zero stickers.
 */
const KnightBlitzMedallion = React.memo(function KnightBlitzMedallion({
  theme,
  size,
  progress,
  accentColor,
  children,
}: {
  theme: ThemePalette;
  size: number;
  progress: number;
  accentColor: string;
  children: React.ReactNode;
}) {
  const rawUid = useId();
  const gradId = `blitzGlow-${rawUid.replace(/[^a-zA-Z0-9]/g, '')}`;
  const center = size / 2;
  const strokeWidth = size >= 140 ? 4.5 : 3.5;
  const radius = center - strokeWidth - 5;
  const medallionRadius = radius - 7;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0.05, Math.min(1, progress));
  const strokeDashoffset = circumference * (1 - clamped);

  const tipAngle = clamped * 2 * Math.PI - Math.PI / 2;
  const tipX = center + radius * Math.cos(tipAngle);
  const tipY = center + radius * Math.sin(tipAngle);

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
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

        {/* Soft atmospheric radial medallion */}
        <Circle
          cx={center}
          cy={center}
          r={medallionRadius}
          fill={`url(#${gradId})`}
          stroke={theme.border}
          strokeWidth={1}
        />

        {/* Soft grounded floor shadow beneath the Knight */}
        <Ellipse
          cx={center}
          cy={center + medallionRadius * 0.62}
          rx={medallionRadius * 0.38}
          ry={Math.max(4, medallionRadius * 0.085)}
          fill={theme.isDark ? '#060508' : '#C9BFB2'}
          opacity={theme.isDark ? 0.62 : 0.42}
        />

        {/* Base progress track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={theme.track}
          strokeWidth={strokeWidth}
        />

        {/* Real Blitz XP progress arc */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={accentColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference}`}
          strokeDashoffset={`${strokeDashoffset}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />

        {/* Signature glowing tip dot matching Home ring */}
        <Circle cx={tipX} cy={tipY} r={strokeWidth * 1.9} fill={accentColor} opacity={0.18} />
        <Circle cx={tipX} cy={tipY} r={strokeWidth * 0.95} fill={accentColor} />
      </Svg>

      {children}
    </View>
  );
});

/**
 * Braun 3×3 pocket-calculator key matrix clipped inside the right side of the
 * Launch Keycap card — matching ModeLaunchGrid's iconic Calc Blitz card DNA.
 */
const BraunLaunchMark = React.memo(function BraunLaunchMark({
  ink,
  amber,
  isDark,
}: {
  ink: string;
  amber: string;
  isDark: boolean;
}) {
  return (
    <Svg
      width={94}
      height={94}
      viewBox="0 0 94 94"
      style={styles.launchMark}
      pointerEvents="none"
    >
      <G rotation={-11} origin="47, 47">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const isCenter = r === 1 && c === 1;
            const x = 15 + c * 22;
            const y = 15 + r * 22;
            return (
              <G key={`lm-${r}-${c}`}>
                <Rect
                  x={x}
                  y={y + 2}
                  width={17}
                  height={17}
                  rx={4.5}
                  fill={isCenter ? amber : ink}
                  fillOpacity={isCenter ? 0.25 : 0.06}
                />
                <Rect
                  x={x}
                  y={y}
                  width={17}
                  height={17}
                  rx={4.5}
                  fill={isCenter ? amber : ink}
                  fillOpacity={isCenter ? (isDark ? 0.28 : 0.34) : 0.08}
                  stroke={isCenter ? amber : ink}
                  strokeOpacity={isCenter ? 0.55 : 0.14}
                  strokeWidth={1}
                />
                {isCenter ? (
                  <Path
                    d={`M${x + 5.2} ${y + 8.5} H${x + 11.8} M${x + 8.5} ${y + 5.2} V${y + 11.8}`}
                    stroke={amber}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                ) : (
                  <Circle
                    cx={x + 8.5}
                    cy={y + 8.5}
                    r={1.7}
                    fill={ink}
                    fillOpacity={0.22}
                  />
                )}
              </G>
            );
          })
        )}
      </G>
    </Svg>
  );
});

interface DurationSliderProps {
  value: BlitzDuration;
  onChange: (next: BlitzDuration) => void;
  theme: ThemePalette;
  amber: string;
}

const DurationSlider = React.memo(function DurationSlider({
  value,
  onChange,
  theme,
  amber,
}: DurationSliderProps) {
  const activeIdx = Math.max(
    0,
    DURATION_OPTIONS.findIndex((o) => o.key === value)
  );
  const [trackW, setTrackW] = useState(0);
  const segW =
    trackW > TRACK_PAD * 2
      ? (trackW - TRACK_PAD * 2) / DURATION_OPTIONS.length
      : 0;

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
        stiffness: 390,
        mass: 0.58,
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

  const activeInk = theme.isDark ? '#141215' : '#FAF8F4';

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.durationTrack,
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
            styles.durationThumb,
            { width: segW, backgroundColor: amber },
            thumbStyle,
          ]}
        />
      ) : null}

      {DURATION_OPTIONS.map((opt) => {
        const active = opt.key === value;
        const isInf = opt.key === 'infinite';
        return (
          <Pressable
            key={String(opt.key)}
            onPress={() => {
              hapticSelection();
              if (opt.key !== value) onChange(opt.key);
            }}
            style={styles.durationBtn}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={
              isInf ? 'Infinite practice mode' : `${opt.label} Blitz`
            }
          >
            {isInf ? (
              <InfinityIcon
                size={20}
                color={active ? activeInk : theme.textSecondary}
                strokeWidth={active ? 2.6 : 2.1}
              />
            ) : (
              <Text
                style={[
                  styles.durationLabel,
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
            )}
          </Pressable>
        );
      })}
    </View>
  );
});

interface DrillKeycapProps {
  catKey: CalcCategory;
  active: boolean;
  theme: ThemePalette;
  amber: string;
  onSelect: (key: CalcCategory) => void;
}

/**
 * True 3D physical ModeLaunchGrid keycap tile: solid keyWell ledge beneath
 * with ONLY two crisp centered elements (bold math glyph + 1 concise label).
 */
const DrillKeycap = React.memo(function DrillKeycap({
  catKey,
  active,
  theme,
  amber,
  onSelect,
}: DrillKeycapProps) {
  const pressY = useSharedValue(0);
  const info = FOCUS_DISPLAY[catKey];

  const capStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: pressY.value * 3 }],
  }));

  const handlePressIn = useCallback(() => {
    pressY.set(withTiming(1, { duration: 42 }));
  }, [pressY]);

  const handlePressOut = useCallback(() => {
    pressY.set(withSpring(0, { damping: 18, stiffness: 420 }));
  }, [pressY]);

  const handlePress = useCallback(() => {
    hapticSelection();
    onSelect(catKey);
  }, [catKey, onSelect]);

  const ledgeColor = active
    ? theme.isDark
      ? '#7A5110'
      : '#9B600D'
    : theme.isDark
      ? '#0B0A0E'
      : '#CBC2B6';

  const faceBg = active
    ? theme.isDark
      ? '#251F16'
      : '#FBF4E6'
    : theme.isDark
      ? '#1D1C22'
      : '#FAF8F4';

  const faceBorder = active
    ? amber
    : theme.isDark
      ? '#2E2C36'
      : '#DDD5C9';

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={styles.drillKeyFlex}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
    >
      <View style={[styles.drillKeyWell, { backgroundColor: ledgeColor }]}>
        <Animated.View
          style={[
            styles.drillKeyFace,
            { backgroundColor: faceBg, borderColor: faceBorder },
            capStyle,
          ]}
        >
          {catKey === 'mix' ? (
            <Shuffle
              size={19}
              color={active ? amber : theme.textPrimary}
              strokeWidth={2.3}
            />
          ) : (
            <Text
              style={[
                styles.drillGlyphBig,
                { color: active ? amber : theme.textPrimary },
              ]}
            >
              {info.glyph}
            </Text>
          )}
          <Text
            numberOfLines={1}
            style={[
              styles.drillLabel,
              {
                color: active ? theme.textPrimary : theme.textSecondary,
                fontFamily: active
                  ? 'PlusJakartaSans_800ExtraBold'
                  : 'PlusJakartaSans_600SemiBold',
              },
            ]}
          >
            {info.label}
          </Text>
        </Animated.View>
      </View>
    </Pressable>
  );
});

interface NumpadKeyProps {
  label?: string;
  variant?: 'digit' | 'skip' | 'backspace';
  theme: ThemePalette;
  keyHeight: number;
  accentDot?: boolean;
  onTrigger: () => void;
  accessibilityLabel: string;
}

/**
 * Physical 3D depressing Braun calculator keycap for instant zero-latency input.
 */
const NumpadKey = React.memo(function NumpadKey({
  label,
  variant = 'digit',
  theme,
  keyHeight,
  accentDot = false,
  onTrigger,
  accessibilityLabel,
}: NumpadKeyProps) {
  const pressSV = useSharedValue(0);

  const ledgeColor =
    variant === 'digit'
      ? theme.isDark
        ? '#0B0A0E'
        : '#CBC2B6'
      : theme.isDark
        ? '#0E0D12'
        : '#D8CFC3';

  const idleBg =
    variant === 'digit'
      ? theme.isDark
        ? '#1D1C22'
        : '#FAF8F4'
      : theme.isDark
        ? '#15141A'
        : '#EFEAE2';

  const activeBg =
    variant === 'digit'
      ? theme.isDark
        ? '#2B2832'
        : '#EAE2D7'
      : theme.isDark
        ? 'rgba(232, 165, 48, 0.14)'
        : 'rgba(201, 123, 14, 0.12)';

  const idleBorder = theme.isDark ? '#2E2C36' : '#DDD5C9';
  const activeBorder = theme.isDark
    ? 'rgba(232, 165, 48, 0.45)'
    : 'rgba(201, 123, 14, 0.4)';

  const faceStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pressSV.value, [0, 1], [idleBg, activeBg]),
    borderColor: interpolateColor(
      pressSV.value,
      [0, 1],
      [idleBorder, activeBorder]
    ),
    transform: [{ translateY: pressSV.value * 3 }],
  }));

  const handlePressIn = useCallback(() => {
    pressSV.set(withTiming(1, { duration: 34 }));
    hapticSelection();
    onTrigger();
  }, [onTrigger, pressSV]);

  const handlePressOut = useCallback(() => {
    pressSV.set(
      withTiming(0, { duration: 100, easing: Easing.out(Easing.cubic) })
    );
  }, [pressSV]);

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.numKeyFlex}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.numKeyWell, { backgroundColor: ledgeColor }]}>
        <Animated.View
          style={[
            styles.numKeyFace,
            { minHeight: keyHeight - 4 },
            faceStyle,
          ]}
        >
          {variant === 'digit' ? (
            <View style={styles.digitInner}>
              <Text style={[styles.numKeyDigit, { color: theme.textPrimary }]}>
                {label}
              </Text>
              {accentDot ? (
                <View
                  style={[styles.braunDot, { backgroundColor: theme.accentWarm }]}
                />
              ) : null}
            </View>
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
      </View>
    </Pressable>
  );
});

/**
 * Calc Blitz screen crafted directly from Home's serene DottedStatsRing Knight
 * medallion and ModeLaunchGrid's tactile 3D physical keycap universe.
 */
export function CalcBlitzScreen({
  theme,
  onExit,
  onChallengeDuel,
}: CalcBlitzScreenProps) {
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const isCompact = screenHeight < 710;

  const [phase, setPhase] = useState<BlitzPhase>('setup');
  const [durationSec, setDurationSec] = useState<BlitzDuration>(60);
  const [category, setCategory] = useState<CalcCategory>('mix');
  const [stats, setStats] = useState<CalcBlitzStats>(() => loadCalcBlitzStats());

  const [question, setQuestion] = useState<CalcQuestion>(() =>
    generateCalcQuestion('mix', 0)
  );
  const [typedInput, setTypedInput] = useState('');
  const [clockSec, setClockSec] = useState<number>(60);
  const [solved, setSolved] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [lastPopText, setLastPopText] = useState('');
  const [result, setResult] = useState<CalcBlitzRunSummary | null>(null);
  const [rollNumber, setRollNumber] = useState(0);
  const [duelHintVisible, setDuelHintVisible] = useState(false);
  const [isSharing, setIsSharing] = useState(false);

  const shareCardRef = useRef<React.ComponentRef<typeof ViewShot>>(null);
  const runActiveRef = useRef(false);
  const startTimeRef = useRef(0);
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

  const mascotFloatY = useSharedValue(0);
  const ctaPressSV = useSharedValue(0);
  const sharePressSV = useSharedValue(0);
  const duelPressSV = useSharedValue(0);
  const resRingScale = useSharedValue(0.45);
  const resRingOpacity = useSharedValue(0);
  const resKnightScale = useSharedValue(1);
  const resStampScale = useSharedValue(1);
  const resStampOpacity = useSharedValue(1);
  const resCardScale = useSharedValue(1);
  const resXpFill = useSharedValue(0);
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

  const amber = theme.isDark ? '#E8A530' : '#C97B0E';
  const amberSoft = theme.isDark
    ? 'rgba(232, 165, 48, 0.14)'
    : 'rgba(201, 123, 14, 0.1)';
  const amberBorder = theme.isDark
    ? 'rgba(232, 165, 48, 0.44)'
    : 'rgba(201, 123, 14, 0.36)';
  const emerald = theme.isDark ? '#3CA368' : '#2E7D4F';
  const emeraldBg = theme.isDark
    ? 'rgba(60, 163, 104, 0.22)'
    : 'rgba(46, 125, 79, 0.14)';
  const crimson = theme.isDark ? '#C95A52' : '#A93F39';
  const crimsonBg = theme.isDark
    ? 'rgba(201, 90, 82, 0.2)'
    : 'rgba(169, 63, 57, 0.12)';
  const lcdBg = theme.isDark ? '#111015' : '#F3EFE9';
  const ctaBg = theme.isDark ? '#EFECE6' : '#1E1B18';
  const ctaLedge = theme.isDark ? '#B7AEA0' : '#090807';
  const ctaBorder = theme.isDark ? '#E2DBD0' : '#2D2926';
  const ctaInk = theme.isDark ? '#141215' : '#FAF8F4';
  const ctaMuted = theme.isDark ? '#6C655D' : '#A8A29E';

  const stopTimer = useCallback(() => {
    if (tickTimerRef.current) {
      clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (phase === 'playing') {
      mascotFloatY.set(0);
      return;
    }
    mascotFloatY.set(
      withRepeat(
        withSequence(
          withTiming(-4, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1800, easing: Easing.inOut(Easing.sin) })
        ),
        -1,
        true
      )
    );
  }, [mascotFloatY, phase]);

  const finishRun = useCallback(() => {
    if (!runActiveRef.current) return;
    runActiveRef.current = false;
    stopTimer();

    const dur = durationRef.current;
    const isInf = dur === 'infinite';
    const elapsedSec = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000)
    );
    const effectiveSec = isInf ? elapsedSec : dur;

    const totalSolved = solvedRef.current;
    const totalAttempts = attemptsRef.current;
    const totalSkipped = skippedRef.current;
    const finalScore = scoreRef.current;
    const bestCombo = bestComboRef.current;
    const qpm = Math.round((totalSolved / effectiveSec) * 60);
    const accuracy =
      totalAttempts > 0
        ? Math.min(100, Math.round((totalSolved / totalAttempts) * 100))
        : 0;

    const prevStatsSnapshot = loadCalcBlitzStats();
    const prevPb =
      dur === 'infinite'
        ? prevStatsSnapshot.bestInfiniteStreak
        : (prevStatsSnapshot.bestQpmByDuration[dur] ?? 0);

    const recorded = recordCalcBlitzRun({
      durationSec: dur,
      elapsedSec: effectiveSec,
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
      elapsedSec: effectiveSec,
      solved: totalSolved,
      attempts: totalAttempts,
      skipped: totalSkipped,
      score: finalScore,
      qpm,
      accuracy,
      bestCombo,
      isNewPb: recorded.isNewPb,
      prevPb,
      xpEarned: recorded.xpEarned,
      leveledUp: recorded.leveledUp,
    });
    setDuelHintVisible(false);
    setRollNumber(0);
    setPhase('result');

    if (recorded.isNewPb || totalSolved >= 8) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  }, [stopTimer]);

  const startRun = useCallback(() => {
    stopTimer();
    const cat = category;
    const dur = durationSec;
    const isInf = dur === 'infinite';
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
    setClockSec(isInf ? 0 : dur);
    setSolved(0);
    setScore(0);
    setStreak(0);
    setLastPopText('');
    setResult(null);
    setDuelHintVisible(false);
    setPhase('playing');

    runActiveRef.current = true;
    const now = Date.now();
    startTimeRef.current = now;
    endTimeRef.current = isInf ? 0 : now + dur * 1000;

    correctFlash.set(0);
    errorFlash.set(0);
    inputShakeX.set(0);
    inputScale.set(1);
    exprEnter.set(1);
    popOpacity.set(0);
    timerPulse.set(1);

    if (isInf) {
      timerProgress.set(1);
      let lastElapsed = 0;
      tickTimerRef.current = setInterval(() => {
        if (!runActiveRef.current) return;
        const nextElapsed = Math.floor((Date.now() - startTimeRef.current) / 1000);
        if (nextElapsed !== lastElapsed) {
          lastElapsed = nextElapsed;
          setClockSec(nextElapsed);
        }
      }, 200);
    } else {
      timerProgress.set(1);
      timerProgress.set(
        withTiming(0, {
          duration: dur * 1000,
          easing: Easing.linear,
        })
      );
      let lastShownSec: number = dur;
      tickTimerRef.current = setInterval(() => {
        if (!runActiveRef.current) return;
        const remMs = endTimeRef.current - Date.now();
        if (remMs <= 0) {
          setClockSec(0);
          finishRun();
          return;
        }
        const nextSec = Math.ceil(remMs / 1000);
        if (nextSec !== lastShownSec) {
          lastShownSec = nextSec;
          setClockSec(nextSec);
        }
      }, 100);
    }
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

  useEffect(() => {
    if (
      phase === 'playing' &&
      durationSec !== 'infinite' &&
      clockSec <= 10 &&
      clockSec > 0
    ) {
      timerPulse.set(
        withSequence(
          withTiming(1.1, { duration: 90, easing: Easing.out(Easing.cubic) }),
          withTiming(1, { duration: 190, easing: Easing.out(Easing.cubic) })
        )
      );
    }
  }, [clockSec, durationSec, phase, timerPulse]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (phase === 'playing') {
        if (durationRef.current === 'infinite' && solvedRef.current > 0) {
          finishRun();
        } else {
          runActiveRef.current = false;
          stopTimer();
          setPhase('setup');
        }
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
  }, [finishRun, onExit, phase, stopTimer]);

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

      if (skipToNext) skippedRef.current += 1;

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
      if (digit === '0' && cur.length === 0) return;
      if (cur.length >= 6) return;

      const next = cur + digit;
      const target = questionRef.current.answer;
      const targetLen = String(target).length;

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
        popOpacity.set(withDelay(180, withTiming(0, { duration: 240 })));

        if (nextStreak >= 3) {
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
    if (!runActiveRef.current || inputRef.current.length === 0) return;
    const next = inputRef.current.slice(0, -1);
    inputRef.current = next;
    setTypedInput(next);
  }, []);

  const handleSkip = useCallback(() => {
    if (!runActiveRef.current) return;
    triggerErrorShake(true);
  }, [triggerErrorShake]);

  const handleLeftAction = useCallback(() => {
    if (durationRef.current === 'infinite' && solvedRef.current > 0) {
      finishRun();
      return;
    }
    runActiveRef.current = false;
    stopTimer();
    setPhase('setup');
  }, [finishRun, stopTimer]);

  const handleCtaPressIn = useCallback(() => {
    ctaPressSV.set(withTiming(1, { duration: 48 }));
  }, [ctaPressSV]);

  const handleCtaPressOut = useCallback(() => {
    ctaPressSV.set(withSpring(0, { damping: 17, stiffness: 400 }));
  }, [ctaPressSV]);

  const handleSharePressIn = useCallback(() => {
    sharePressSV.set(withTiming(1, { duration: 42 }));
  }, [sharePressSV]);

  const handleSharePressOut = useCallback(() => {
    sharePressSV.set(withSpring(0, { damping: 17, stiffness: 420 }));
  }, [sharePressSV]);

  const handleDuelPressIn = useCallback(() => {
    duelPressSV.set(withTiming(1, { duration: 42 }));
  }, [duelPressSV]);

  const handleDuelPressOut = useCallback(() => {
    duelPressSV.set(withSpring(0, { damping: 17, stiffness: 420 }));
  }, [duelPressSV]);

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
          dialogTitle: 'Share Calc Blitz Card',
          UTI: 'public.png',
        });
        return;
      }
      throw new Error('File sharing unavailable');
    } catch {
      const modeLabel =
        result.durationSec === 'infinite'
          ? '∞ Endless'
          : `${result.durationSec}s`;
      const focusLabel = FOCUS_DISPLAY[result.category].label;
      const headline =
        result.durationSec === 'infinite'
          ? `${result.solved} solved (${result.qpm} Q/min)`
          : `${result.qpm} Q/min (${result.solved} solved)`;
      await Share.share({
        message: `Calc Blitz · ${modeLabel} ${focusLabel}\n${headline}\n${result.accuracy}% accuracy · ${result.bestCombo}x best combo${result.isNewPb ? ' · NEW PB!' : ''}`,
      }).catch(() => {});
    } finally {
      setIsSharing(false);
    }
  }, [isSharing, result]);

  const mascotFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: mascotFloatY.value }],
  }));

  const ctaFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: ctaPressSV.value * 4 }],
  }));

  const shareFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: sharePressSV.value * 3 }],
  }));

  const duelFaceStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: duelPressSV.value * 3 }],
  }));

  const resCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: resCardScale.value }],
  }));

  const resRingStyle = useAnimatedStyle(() => ({
    opacity: resRingOpacity.value,
    transform: [{ scale: resRingScale.value }],
  }));

  const resKnightStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: mascotFloatY.value },
      { scale: resKnightScale.value },
    ],
  }));

  const resStampStyle = useAnimatedStyle(() => ({
    opacity: resStampOpacity.value,
    transform: [{ scale: resStampScale.value }],
  }));

  const resXpStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: resXpFill.value }],
  }));

  // 5-stage dopamine victory choreography on entering Result screen
  useEffect(() => {
    if (phase !== 'result' || !result) return;
    const isInfRes = result.durationSec === 'infinite';
    const targetVal = isInfRes ? result.solved : result.qpm;
    const targetXpProg = Math.max(0.05, getBlitzLevelInfo(stats.xp).progress);

    resCardScale.set(0.94);
    resCardScale.set(
      withSpring(1, { damping: 16, stiffness: 260, mass: 0.75 })
    );

    resRingScale.set(0.42);
    resRingOpacity.set(0.85);
    resRingScale.set(
      withTiming(1.62, { duration: 640, easing: Easing.out(Easing.cubic) })
    );
    resRingOpacity.set(
      withDelay(
        80,
        withTiming(0, { duration: 560, easing: Easing.out(Easing.quad) })
      )
    );

    resKnightScale.set(0.62);
    resKnightScale.set(
      withSpring(1, { damping: 11, stiffness: 260, mass: 0.7 })
    );

    resStampOpacity.set(0);
    resStampScale.set(1.48);
    resStampOpacity.set(
      withDelay(240, withTiming(1, { duration: 120, easing: Easing.out(Easing.quad) }))
    );
    resStampScale.set(
      withDelay(
        240,
        withSpring(1, { damping: 13, stiffness: 320, mass: 0.65 })
      )
    );

    resXpFill.set(0);
    resXpFill.set(
      withDelay(
        340,
        withTiming(targetXpProg, {
          duration: 520,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        })
      )
    );

    if (targetVal <= 0) {
      return;
    }

    let rafId = 0;
    const durationMs = 420;
    const startTs = Date.now();
    let landed = false;

    const tick = () => {
      const t = Math.min(1, (Date.now() - startTs) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(eased * targetVal);
      setRollNumber(next);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else if (!landed) {
        landed = true;
        setRollNumber(targetVal);
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    phase,
    resCardScale,
    resKnightScale,
    resRingOpacity,
    resRingScale,
    resStampOpacity,
    resStampScale,
    resXpFill,
    result,
    stats.xp,
  ]);

  const progressBarStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: timerProgress.value }],
    backgroundColor: interpolateColor(
      timerProgress.value,
      [0, 0.16, 0.38, 1],
      [crimson, crimson, amber, amber]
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
        ? interpolateColor(correctFlash.value, [0, 1], [theme.border, emerald])
        : interpolateColor(errorFlash.value, [0, 1], [theme.border, crimson]);
    const bgCol =
      correctFlash.value > errorFlash.value
        ? interpolateColor(correctFlash.value, [0, 1], [lcdBg, emeraldBg])
        : interpolateColor(errorFlash.value, [0, 1], [lcdBg, crimsonBg]);
    return {
      borderColor: borderCol,
      backgroundColor: bgCol,
      transform: [{ translateX: inputShakeX.value }, { scale: inputScale.value }],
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
  const isInfiniteSelected = durationSec === 'infinite';
  const selectedDurPb = isInfiniteSelected
    ? stats.bestInfiniteStreak
    : (stats.bestQpmByDuration[durationSec] ?? 0);
  const isPlayingInfinite = durationSec === 'infinite';
  const comboMult = getComboMultiplier(streak);
  const exprFontSize = getExpressionFontSize(question.expression, isCompact);
  const numKeyHeight = Math.max(
    62,
    Math.min(72, Math.round(screenHeight * 0.088))
  );
  const isUrgent = !isPlayingInfinite && clockSec <= 10;
  const heroRingSize = isCompact ? 156 : 186;
  const mascotSize = Math.round(heroRingSize * 0.66);
  const selectedModeLabel = isInfiniteSelected ? 'Endless' : `${durationSec}s`;
  const selectedFocusLabel = FOCUS_DISPLAY[category].label;

  // ══════════════════════════════════════════════════════════════════
  // PLAYING PHASE (Full-screen, recessed LCD readout, 3D Braun numpad)
  // ══════════════════════════════════════════════════════════════════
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
            {isPlayingInfinite ? (
              <View
                style={[
                  styles.progressFill,
                  { backgroundColor: amber, opacity: 0.7 },
                ]}
              />
            ) : (
              <Animated.View style={[styles.progressFill, progressBarStyle]} />
            )}
          </View>

          <View style={styles.hudRow}>
            <View style={styles.hudSideLeft}>
              {isPlayingInfinite && solved > 0 ? (
                <Pressable
                  onPress={handleLeftAction}
                  hitSlop={8}
                  style={({ pressed }) => [
                    styles.finishPillBtn,
                    {
                      borderColor: amberBorder,
                      backgroundColor: amberSoft,
                      opacity: pressed ? 0.7 : 1,
                    },
                  ]}
                  accessibilityLabel="Finish infinite session and view summary"
                >
                  <Check size={13} color={amber} strokeWidth={2.6} />
                  <Text style={[styles.finishPillText, { color: amber }]}>
                    Finish
                  </Text>
                </Pressable>
              ) : (
                <Pressable
                  onPress={handleLeftAction}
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
              )}
            </View>

            <Animated.View style={[styles.clockWrap, timerTextAnimStyle]}>
              {isPlayingInfinite ? (
                <View style={styles.infClockRow}>
                  <InfinityIcon size={15} color={amber} strokeWidth={2.3} />
                  <Text style={[styles.clockText, { color: theme.textPrimary }]}>
                    {formatClock(clockSec)}
                  </Text>
                </View>
              ) : (
                <Text
                  style={[
                    styles.clockText,
                    { color: isUrgent ? crimson : theme.textPrimary },
                  ]}
                >
                  {formatClock(clockSec)}
                </Text>
              )}
            </Animated.View>

            <View style={[styles.hudSideRight, styles.hudRightStats]}>
              {comboMult > 1 ? (
                <Animated.View
                  style={[
                    styles.comboPill,
                    { backgroundColor: amberSoft, borderColor: amberBorder },
                    comboAnimStyle,
                  ]}
                >
                  <Flame size={11} color={amber} strokeWidth={2.4} />
                  <Text style={[styles.comboPillText, { color: amber }]}>
                    ×{comboMult}
                  </Text>
                </Animated.View>
              ) : null}

              <View
                style={[
                  styles.scoreBadge,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}
              >
                <Text
                  style={[styles.scoreBadgeCount, { color: theme.textPrimary }]}
                >
                  {solved}
                </Text>
                <Text style={[styles.scoreBadgeSep, { color: theme.textMuted }]}>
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

        <View style={styles.playMiddleSection}>
          <View style={styles.catLedRow}>
            <View style={[styles.catLedDot, { backgroundColor: amber }]} />
            <Text style={[styles.catEyebrow, { color: amber }]}>
              {getCalcCategoryBadge(question.category)}
            </Text>
          </View>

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
                      { backgroundColor: amber },
                      caretAnimStyle,
                    ]}
                  />
                </View>
              ) : (
                <Animated.View
                  style={[
                    styles.caret,
                    styles.caretIdle,
                    { backgroundColor: amber },
                    caretAnimStyle,
                  ]}
                />
              )}
            </Animated.View>
          </View>
        </View>

        <View style={styles.numpadWrap}>
          {[
            ['1', '2', '3'],
            ['4', '5', '6'],
            ['7', '8', '9'],
          ].map((row, rIdx) => (
            <View key={rIdx} style={styles.numpadRow}>
              {row.map((d) => (
                <NumpadKey
                  key={d}
                  label={d}
                  theme={theme}
                  keyHeight={numKeyHeight}
                  accentDot={d === '5'}
                  onTrigger={() => handleDigit(d)}
                  accessibilityLabel={d}
                />
              ))}
            </View>
          ))}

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

  // ══════════════════════════════════════════════════════════════════
  // RESULT PHASE (Shareable Flex Poster Card + 3D Keycap Controls)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'result' && result) {
    const isInfResult = result.durationSec === 'infinite';
    const shareLedge = theme.isDark ? '#0B0A0E' : '#CBC2B6';
    const shareFaceBg = theme.isDark ? '#1D1C22' : '#FAF8F4';
    const shareFaceBorder = theme.isDark ? '#2E2C36' : '#DDD5C9';
    const replaySubtitle = isInfResult
      ? `Endless · ${FOCUS_DISPLAY[result.category].label}`
      : `${result.durationSec}s · ${FOCUS_DISPLAY[result.category].label}`;

    const curMetric = isInfResult ? result.bestCombo : result.qpm;
    const activePb =
      result.durationSec === 'infinite'
        ? Math.max(stats.bestInfiniteStreak, curMetric)
        : Math.max(stats.bestQpmByDuration[result.durationSec] ?? 0, curMetric);
    const delta = curMetric - result.prevPb;
    const pbUnit = isInfResult ? 'streak' : 'Q/min';

    const headlineText = result.isNewPb
      ? isInfResult
        ? 'Best Streak!'
        : 'New Record'
      : 'Run Complete';
    const sublineText = result.isNewPb
      ? result.prevPb > 0
        ? `Beat your previous ${result.prevPb} ${pbUnit} by +${delta}`
        : `First ${isInfResult ? 'endless' : `${result.durationSec}s`} mark locked in`
      : activePb > curMetric
        ? `${activePb - curMetric} ${pbUnit} shy of your best`
        : activePb > 0
          ? `Matched your personal best`
          : 'Solve a few to set your first PB';

    const verdictLabel = getBlitzVerdict(
      result.qpm,
      isInfResult,
      result.solved,
      result.isNewPb
    );
    const victoryAccent = result.isNewPb ? emerald : amber;

    const victoryKnightNode = (
      <View style={styles.victoryKnightBox}>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.victoryShockRing,
            { borderColor: victoryAccent },
            resRingStyle,
          ]}
        />
        <Svg
          width={118}
          height={18}
          viewBox="0 0 118 18"
          style={styles.victoryFloorShadow}
          pointerEvents="none"
        >
          <Ellipse
            cx={59}
            cy={9}
            rx={42}
            ry={6.5}
            fill={theme.isDark ? '#050407' : '#C2B6A7'}
            opacity={theme.isDark ? 0.68 : 0.45}
          />
        </Svg>
        <Animated.View style={resKnightStyle}>
          <CharacterMascot size={118} />
        </Animated.View>
      </View>
    );

    const victoryHeroNode = (
      <View style={styles.victoryNumRow}>
        <Text style={[styles.victoryBigNum, { color: theme.textPrimary }]}>
          {rollNumber}
        </Text>
        <Text style={[styles.victoryBigUnit, { color: theme.textSecondary }]}>
          {isInfResult ? 'solved' : 'Q/min'}
        </Text>
      </View>
    );

    const victoryStampNode = (
      <Animated.View
        style={[
          styles.victoryStamp,
          {
            backgroundColor: result.isNewPb
              ? theme.isDark
                ? 'rgba(62, 179, 112, 0.16)'
                : 'rgba(46, 125, 79, 0.12)'
              : theme.isDark
                ? 'rgba(240, 173, 58, 0.14)'
                : 'rgba(201, 123, 14, 0.1)',
            borderColor: victoryAccent,
          },
          resStampStyle,
        ]}
      >
        {result.isNewPb ? (
          <Trophy size={12} color={victoryAccent} strokeWidth={2.5} />
        ) : result.qpm >= 38 ? (
          <Flame size={12} color={victoryAccent} strokeWidth={2.5} />
        ) : (
          <Zap size={11.5} color={victoryAccent} fill={victoryAccent} strokeWidth={2} />
        )}
        <Text style={[styles.victoryStampText, { color: victoryAccent }]}>
          {verdictLabel}
        </Text>
      </Animated.View>
    );

    return (
      <View
        style={[
          styles.root,
          styles.setupPad,
          {
            paddingTop: Math.max(insets.top, 12) + 6,
            paddingBottom: Math.max(insets.bottom, 16) + 10,
          },
        ]}
      >
        {/* Minimal airy top bar */}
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
            accessibilityLabel="Back to Calc Blitz setup"
          >
            <ArrowLeft
              size={19}
              color={theme.textPrimary}
              strokeWidth={2.2}
            />
            <Text style={[styles.bareBackText, { color: theme.textSecondary }]}>
              Setup
            </Text>
          </Pressable>

          <Text style={[styles.victoryTopTitle, { color: amber }]}>
            {headlineText}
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
            accessibilityLabel="Done and return home"
          >
            <Text style={[styles.doneTopText, { color: theme.textSecondary }]}>
              Done
            </Text>
          </Pressable>
        </View>

        {/* Centerpiece: Dramatic Dopamine Victory Poster (Knight + Braun Keys + Rolling Stat) */}
        <View style={styles.flexStage}>
          <Animated.View style={resCardStyle}>
            <ViewShot
              ref={shareCardRef}
              options={{ format: 'png', quality: 1, result: 'tmpfile' }}
              style={styles.shareCaptureWrap}
            >
              <CalcBlitzShareCard
                theme={theme}
                data={{
                  focusLabel: FOCUS_DISPLAY[result.category].label,
                  durationSec: result.durationSec,
                  elapsedSec: result.elapsedSec,
                  solved: result.solved,
                  score: result.score,
                  qpm: result.qpm,
                  accuracy: result.accuracy,
                  bestCombo: result.bestCombo,
                  isNewPb: result.isNewPb,
                  prevPb: result.prevPb,
                  activePb,
                  totalSolvedLifetime: stats.totalSolved,
                  dailyStreak: stats.dailyStreak,
                  xpEarned: result.xpEarned,
                  level: levelInfo.level,
                  levelProgress: levelInfo.progress,
                  leveledUp: result.leveledUp,
                }}
                displayedHeroValue={rollNumber}
                knightWrap={victoryKnightNode}
                heroSlot={victoryHeroNode}
                stampSlot={victoryStampNode}
              />
            </ViewShot>
          </Animated.View>

          {/* Animated XP sweep bar beneath the poster */}
          <View style={styles.xpFootOutside}>
            <View style={styles.xpFootTop}>
              <Text style={[styles.xpFootGain, { color: amber }]}>
                +{result.xpEarned} XP
                {result.leveledUp ? ` · Level ${levelInfo.level}!` : ''}
              </Text>
              <Text style={[styles.xpFootMeta, { color: theme.textMuted }]}>
                LV {levelInfo.level} · {sublineText}
              </Text>
            </View>
            <View style={[styles.xpRailTrack, { backgroundColor: theme.track }]}>
              <Animated.View
                style={[
                  styles.xpRailFill,
                  {
                    backgroundColor: result.leveledUp ? emerald : amber,
                    transformOrigin: 'left',
                  },
                  resXpStyle,
                ]}
              />
            </View>
          </View>

          {duelHintVisible ? (
            <Text style={[styles.duelToastText, { color: amber }]}>
              1v1 Calc Duels coming soon — share your card to flex for now
            </Text>
          ) : null}
        </View>

        {/* Grounded 3D Keycap Action Dock: Labeled Share | 1v1 Duel + Play Again */}
        <View style={styles.resultDock}>
          <View style={styles.shareActionRow}>
            <Pressable
              onPressIn={handleSharePressIn}
              onPressOut={handleSharePressOut}
              onPress={handleShareCard}
              disabled={isSharing}
              style={styles.shareBtnFlex}
              accessibilityRole="button"
              accessibilityLabel="Share score card as image"
            >
              <View style={[styles.shareKeyWell, { backgroundColor: shareLedge }]}>
                <Animated.View
                  style={[
                    styles.shareKeyFace,
                    { backgroundColor: shareFaceBg, borderColor: shareFaceBorder },
                    shareFaceStyle,
                  ]}
                >
                  {isSharing ? (
                    <ActivityIndicator size="small" color={amber} />
                  ) : (
                    <Share2 size={16} color={amber} strokeWidth={2.3} />
                  )}
                  <Text
                    style={[
                      styles.shareKeyText,
                      { color: theme.textPrimary },
                    ]}
                  >
                    {isSharing ? 'Preparing…' : 'Share Card'}
                  </Text>
                </Animated.View>
              </View>
            </Pressable>

            <Pressable
              onPressIn={handleDuelPressIn}
              onPressOut={handleDuelPressOut}
              onPress={() => {
                hapticSelection();
                if (onChallengeDuel) {
                  onChallengeDuel(result);
                } else {
                  setDuelHintVisible(true);
                }
              }}
              style={styles.shareBtnFlex}
              accessibilityRole="button"
              accessibilityLabel="Challenge 1v1 Duel"
            >
              <View style={[styles.shareKeyWell, { backgroundColor: shareLedge }]}>
                <Animated.View
                  style={[
                    styles.shareKeyFace,
                    { backgroundColor: shareFaceBg, borderColor: shareFaceBorder },
                    duelFaceStyle,
                  ]}
                >
                  <Swords size={16} color={theme.textSecondary} strokeWidth={2.2} />
                  <Text
                    style={[
                      styles.shareKeyText,
                      { color: theme.textPrimary },
                    ]}
                  >
                    1v1 Duel
                  </Text>
                </Animated.View>
              </View>
            </Pressable>
          </View>

          <Pressable
            onPressIn={handleCtaPressIn}
            onPressOut={handleCtaPressOut}
            onPress={() => {
              hapticSelection();
              startRun();
            }}
            accessibilityRole="button"
            accessibilityLabel="Play Calc Blitz again"
          >
            <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
              <Animated.View
                style={[
                  styles.launchCardFace,
                  { backgroundColor: ctaBg, borderColor: ctaBorder },
                  ctaFaceStyle,
                ]}
              >
                <BraunLaunchMark
                  ink={ctaInk}
                  amber={amber}
                  isDark={theme.isDark}
                />

                <View style={styles.launchLeft}>
                  <View style={styles.launchTitleRow}>
                    <RotateCcw size={17} color={amber} strokeWidth={2.6} />
                    <Text style={[styles.launchTitle, { color: ctaInk }]}>
                      Play Again
                    </Text>
                  </View>
                  <Text style={[styles.launchSubtitle, { color: ctaMuted }]}>
                    {replaySubtitle}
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
  // SETUP PHASE (Pure Home Knight Medallion + 3D Keycaps + Braun Launch)
  // ══════════════════════════════════════════════════════════════════
  return (
    <View
      style={[
        styles.root,
        styles.setupPad,
        {
          paddingTop: Math.max(insets.top, 12) + 6,
          paddingBottom: Math.max(insets.bottom, 16) + 10,
        },
      ]}
    >
      {/* Minimal Header matching Home calm */}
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
            styles.pbChip,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          {isInfiniteSelected ? (
            <InfinityIcon size={13} color={amber} strokeWidth={2.3} />
          ) : (
            <Trophy size={12} color={amber} strokeWidth={2.3} />
          )}
          <Text style={[styles.pbChipValue, { color: theme.textPrimary }]}>
            {isInfiniteSelected
              ? selectedDurPb > 0
                ? `BEST ${selectedDurPb}`
                : 'ZEN'
              : selectedDurPb > 0
                ? `${selectedDurPb}/m`
                : 'PB —'}
          </Text>
        </View>
      </View>

      {/* Pure Home-style Hero: radial-lit Knight, XP arc, ground shadow, zero stickers */}
      <View style={styles.heroStage}>
        <KnightBlitzMedallion
          theme={theme}
          size={heroRingSize}
          progress={levelInfo.progress}
          accentColor={amber}
        >
          <Animated.View style={mascotFloatStyle}>
            <CharacterMascot size={mascotSize} />
          </Animated.View>
        </KnightBlitzMedallion>

        <Text style={[styles.heroEyebrow, { color: theme.textSecondary }]}>
          LV {levelInfo.level}
          <Text style={{ color: theme.textMuted }}> · </Text>
          {stats.totalSolved} SOLVED
          {stats.dailyStreak > 0 ? ` · ${stats.dailyStreak}D` : ''}
        </Text>
        <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
          Calc Blitz
        </Text>
      </View>

      {/* Grounded 3D Keycap Controls + Signature Braun Launch Trigger */}
      <View style={styles.bottomDock}>
        <View style={styles.controlsStack}>
          {/* 4-Way Duration Rail */}
          <DurationSlider
            value={durationSec}
            onChange={setDurationSec}
            theme={theme}
            amber={amber}
          />

          {/* 3×2 Physical 3D Keycaps (glyph + 1 clean label only) */}
          <View style={styles.drillGrid}>
            {[0, 1].map((rowIdx) => (
              <View key={rowIdx} style={styles.drillRow}>
                {CALC_CATEGORIES.slice(rowIdx * 3, rowIdx * 3 + 3).map(
                  (item) => (
                    <DrillKeycap
                      key={item.key}
                      catKey={item.key}
                      active={category === item.key}
                      theme={theme}
                      amber={amber}
                      onSelect={setCategory}
                    />
                  )
                )}
              </View>
            ))}
          </View>
        </View>

        {/* Signature 3D Inverted Launch Keycap featuring the clipped Braun 3×3 matrix */}
        <Pressable
          onPressIn={handleCtaPressIn}
          onPressOut={handleCtaPressOut}
          onPress={() => {
            hapticSelection();
            startRun();
          }}
          accessibilityRole="button"
          accessibilityLabel={
            isInfiniteSelected ? 'Start Endless Calc Blitz' : 'Start Calc Blitz'
          }
        >
          <View style={[styles.ctaWell, { backgroundColor: ctaLedge }]}>
            <Animated.View
              style={[
                styles.launchCardFace,
                { backgroundColor: ctaBg, borderColor: ctaBorder },
                ctaFaceStyle,
              ]}
            >
              <BraunLaunchMark
                ink={ctaInk}
                amber={amber}
                isDark={theme.isDark}
              />

              <View style={styles.launchLeft}>
                <View style={styles.launchTitleRow}>
                  {isInfiniteSelected ? (
                    <InfinityIcon size={18} color={amber} strokeWidth={2.6} />
                  ) : (
                    <Zap size={17} color={amber} fill={amber} strokeWidth={2} />
                  )}
                  <Text style={[styles.launchTitle, { color: ctaInk }]}>
                    {isInfiniteSelected ? 'Start Endless' : 'Start Blitz'}
                  </Text>
                </View>
                <Text style={[styles.launchSubtitle, { color: ctaMuted }]}>
                  {selectedModeLabel} · {selectedFocusLabel}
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  setupPad: {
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
  pbChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 32,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  pbChipLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  pbChipValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },

  // PURE HOME-STYLE HERO
  heroStage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 6,
  },
  heroEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.4,
    marginTop: 14,
    fontVariant: ['tabular-nums'],
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 36,
    letterSpacing: -1.2,
    lineHeight: 40,
    marginTop: 2,
  },

  // GROUNDED 3D KEYCAP CONTROLS
  bottomDock: {
    gap: 18,
  },
  controlsStack: {
    gap: 12,
  },
  durationTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 15,
    borderWidth: 1,
    padding: TRACK_PAD,
  },
  durationThumb: {
    position: 'absolute',
    left: TRACK_PAD,
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    borderRadius: 11,
  },
  durationBtn: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationLabel: {
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },

  // 3D PHYSICAL DRILL KEYCAPS
  drillGrid: {
    gap: 9,
  },
  drillRow: {
    flexDirection: 'row',
    gap: 9,
  },
  drillKeyFlex: {
    flex: 1,
  },
  drillKeyWell: {
    borderRadius: 17,
    paddingBottom: 3.5,
  },
  drillKeyFace: {
    minHeight: 68,
    borderRadius: 15.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 6,
  },
  drillGlyphBig: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    lineHeight: 22,
    letterSpacing: -0.4,
  },
  drillLabel: {
    fontSize: 11.5,
    letterSpacing: -0.1,
  },

  // 3D LAUNCH KEYCAP WITH CLIPPED BRAUN 3×3 MATRIX
  ctaWell: {
    borderRadius: 21,
    paddingBottom: 5,
  },
  launchCardFace: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 68,
    borderRadius: 19,
    borderWidth: 1,
    paddingHorizontal: 20,
    overflow: 'hidden',
  },
  launchMark: {
    position: 'absolute',
    right: -24,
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
    letterSpacing: 0.2,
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
  ctaSimpleFace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 54,
    borderRadius: 18,
    borderWidth: 1,
  },
  ctaSimpleText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    letterSpacing: -0.2,
  },
  secondaryCta: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1,
  },
  secondaryCtaText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14.5,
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
  finishPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 34,
    paddingHorizontal: 11,
    borderRadius: 12,
    borderWidth: 1,
  },
  finishPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  clockWrap: {
    alignItems: 'center',
    flexShrink: 0,
  },
  infClockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  clockText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  hudRightStats: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  comboPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    height: 30,
    paddingHorizontal: 8,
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
  catLedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  catLedDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 3,
  },
  catEyebrow: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.5,
  },
  exprStage: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 64,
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
  numKeyWell: {
    borderRadius: 15,
    paddingBottom: 3.5,
  },
  numKeyFace: {
    borderRadius: 13.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  numKeyDigit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 26,
    fontVariant: ['tabular-nums'],
  },
  braunDot: {
    position: 'absolute',
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
    opacity: 0.85,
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

  // RESULT PHASE (Shareable Flex Poster Card + 3D Keycap Dock)
  doneTopBtn: {
    height: 36,
    paddingLeft: 10,
    justifyContent: 'center',
  },
  doneTopText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  victoryTopTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    letterSpacing: 0.3,
  },
  victoryKnightBox: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  victoryShockRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
  },
  victoryFloorShadow: {
    position: 'absolute',
    bottom: 2,
  },
  victoryNumRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'center',
    gap: 8,
  },
  victoryBigNum: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 78,
    lineHeight: 80,
    letterSpacing: -3.6,
    fontVariant: ['tabular-nums'],
  },
  victoryBigUnit: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 19,
    letterSpacing: -0.4,
  },
  victoryStamp: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 5.5,
    borderRadius: 999,
    borderWidth: 1.25,
  },
  victoryStampText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: 1.35,
  },
  flexStage: {
    flex: 1,
    justifyContent: 'center',
    gap: 16,
  },
  shareCaptureWrap: {
    borderRadius: 28,
  },
  xpFootOutside: {
    paddingHorizontal: 6,
    gap: 7,
  },
  xpFootTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  xpFootGain: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  xpFootMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
    flexShrink: 1,
  },
  xpRailTrack: {
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
    width: '100%',
  },
  xpRailFill: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
  },
  duelToastText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    textAlign: 'center',
  },
  resultDock: {
    gap: 12,
  },
  shareActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shareBtnFlex: {
    flex: 1,
  },
  shareKeyWell: {
    borderRadius: 17,
    paddingBottom: 3.5,
  },
  shareKeyFace: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 50,
    borderRadius: 15.5,
    borderWidth: 1,
  },
  shareKeyText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
});
