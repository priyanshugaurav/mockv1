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
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Delete,
  Flame,
  Infinity as InfinityIcon,
  RotateCcw,
  Shuffle,
  SkipForward,
  Swords,
  Trophy,
  X,
  Zap,
} from 'lucide-react-native';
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
  xpEarned: number;
  leveledUp: boolean;
}

interface CalcBlitzScreenProps {
  theme: ThemePalette;
  onExit: () => void;
  onChallengeDuel?: (summary: CalcBlitzRunSummary) => void;
}

const DURATION_OPTIONS: {
  key: BlitzDuration;
  label: string;
  hint: string;
}[] = [
  { key: 30, label: '30s', hint: 'Rapid fire' },
  { key: 60, label: '60s', hint: 'Classic sprint' },
  { key: 90, label: '90s', hint: 'Endurance' },
  { key: 'infinite', label: '∞', hint: 'Endless Zen' },
];

const CATEGORY_META: Record<
  CalcCategory,
  { glyph: string; hint: string }
> = {
  mix: { glyph: '', hint: 'All 5' },
  mul_div: { glyph: '×÷', hint: 'Base-100' },
  pct_frac: { glyph: '%', hint: 'SSC Frac' },
  sq_cube: { glyph: 'x²', hint: 'Roots' },
  add_sub: { glyph: '+−', hint: 'Carry' },
  mixed: { glyph: '( )', hint: 'BODMAS' },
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
 * Precision Knight medallion echoing Home's DottedStatsRing:
 * 12 radial instrument ticks, real Blitz XP amber arc around the rim,
 * and a crafted 42×42 enamel Braun calpad pin docked at 4 o'clock.
 */
const KnightBlitzMedallion = React.memo(function KnightBlitzMedallion({
  theme,
  size,
  progress,
  amber,
  ringColorOverride,
  showCalpadPin = true,
  children,
}: {
  theme: ThemePalette;
  size: number;
  progress: number;
  amber: string;
  ringColorOverride?: string;
  showCalpadPin?: boolean;
  children: React.ReactNode;
}) {
  const strokeW = 2.5;
  const arcRadius = size / 2 - 9;
  const center = size / 2;
  const circumference = 2 * Math.PI * arcRadius;
  const arcColor = ringColorOverride ?? amber;
  const clamped = Math.max(0.06, Math.min(1, progress));
  const dashOffset = circumference * (1 - clamped);
  const innerDisc = size - 24;
  const tickInk = theme.isDark ? '#F7F5F2' : '#1E1B18';
  const trackStroke = theme.isDark
    ? 'rgba(255, 255, 255, 0.08)'
    : 'rgba(30, 27, 24, 0.09)';

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {/* 12 subtle radial dial ticks */}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * 30 - 90) * (Math.PI / 180);
          const isCardinal = i % 3 === 0;
          const rOuter = size / 2 - 1;
          const rInner = rOuter - (isCardinal ? 5 : 3);
          return (
            <Line
              key={i}
              x1={center + Math.cos(angle) * rInner}
              y1={center + Math.sin(angle) * rInner}
              x2={center + Math.cos(angle) * rOuter}
              y2={center + Math.sin(angle) * rOuter}
              stroke={tickInk}
              strokeOpacity={isCardinal ? 0.34 : 0.14}
              strokeWidth={isCardinal ? 1.5 : 1}
              strokeLinecap="round"
            />
          );
        })}

        {/* Base circular track */}
        <Circle
          cx={center}
          cy={center}
          r={arcRadius}
          fill="none"
          stroke={trackStroke}
          strokeWidth={strokeW}
        />

        {/* Real Blitz XP progress arc */}
        <Circle
          cx={center}
          cy={center}
          r={arcRadius}
          fill="none"
          stroke={arcColor}
          strokeWidth={strokeW}
          strokeDasharray={`${circumference}`}
          strokeDashoffset={`${dashOffset}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
        />
      </Svg>

      {/* Soft recessed disc holding the woven Knight */}
      <View
        style={[
          styles.medallionDisc,
          {
            width: innerDisc,
            height: innerDisc,
            borderRadius: innerDisc / 2,
            backgroundColor: theme.medallionCenter,
            borderColor: theme.isDark
              ? 'rgba(255, 255, 255, 0.06)'
              : 'rgba(30, 27, 24, 0.07)',
          },
        ]}
      >
        {children}
      </View>

      {/* Crafted enamel Braun 3×3 calpad pin seated intentionally on the rim */}
      {showCalpadPin ? (
        <View
          pointerEvents="none"
          style={[
            styles.calpadPinCutout,
            {
              backgroundColor: theme.isDark ? '#151418' : '#EFEBE4',
            },
          ]}
        >
          <View
            style={[
              styles.calpadPinInner,
              {
                backgroundColor: theme.isDark ? '#1E1D25' : '#FAF8F4',
                borderColor: theme.isDark
                  ? 'rgba(232, 165, 48, 0.42)'
                  : 'rgba(201, 123, 14, 0.38)',
              },
            ]}
          >
            <Svg width={28} height={28} viewBox="0 0 28 28">
              {[0, 1, 2].map((r) =>
                [0, 1, 2].map((c) => {
                  const isCenter = r === 1 && c === 1;
                  const x = 3 + c * 8;
                  const y = 3 + r * 8;
                  return (
                    <G key={`${r}-${c}`}>
                      <Rect
                        x={x}
                        y={y}
                        width={6}
                        height={6}
                        rx={1.8}
                        fill={
                          isCenter
                            ? amber
                            : theme.isDark
                              ? 'rgba(247, 245, 242, 0.28)'
                              : 'rgba(30, 27, 24, 0.24)'
                        }
                      />
                      {isCenter ? (
                        <Path
                          d={`M${x + 1.5} ${y + 3} H${x + 4.5} M${x + 3} ${y + 1.5} V${y + 4.5}`}
                          stroke={theme.isDark ? '#141215' : '#FAF8F4'}
                          strokeWidth={1.1}
                          strokeLinecap="round"
                        />
                      ) : null}
                    </G>
                  );
                })
              )}
            </Svg>
          </View>
        </View>
      ) : null}
    </View>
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
          backgroundColor: theme.isDark ? '#100F14' : '#ECE6DD',
          borderColor: theme.isDark
            ? 'rgba(255, 255, 255, 0.065)'
            : 'rgba(30, 27, 24, 0.08)',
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
  label: string;
  active: boolean;
  theme: ThemePalette;
  amber: string;
  amberSoft: string;
  amberBorder: string;
  onSelect: (key: CalcCategory) => void;
}

/**
 * Braun / Teenage Engineering inspired hardware keycap tile with a left glyph
 * badge, corner status LED dot, bold label, and whisper-quiet sublabel.
 */
const DrillKeycap = React.memo(function DrillKeycap({
  catKey,
  label,
  active,
  theme,
  amber,
  amberSoft,
  amberBorder,
  onSelect,
}: DrillKeycapProps) {
  const pressScale = useSharedValue(1);
  const meta = CATEGORY_META[catKey];

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
  }));

  const handlePressIn = useCallback(() => {
    pressScale.set(withTiming(0.955, { duration: 55 }));
  }, [pressScale]);

  const handlePressOut = useCallback(() => {
    pressScale.set(withSpring(1, { damping: 16, stiffness: 420 }));
  }, [pressScale]);

  const handlePress = useCallback(() => {
    hapticSelection();
    onSelect(catKey);
  }, [catKey, onSelect]);

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={styles.drillKeyFlex}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
    >
      <Animated.View
        style={[
          styles.drillKeycap,
          {
            backgroundColor: active
              ? amberSoft
              : theme.isDark
                ? '#1B1A21'
                : '#F3EFE9',
            borderColor: active
              ? amberBorder
              : theme.isDark
                ? 'rgba(255, 255, 255, 0.07)'
                : 'rgba(30, 27, 24, 0.08)',
          },
          animStyle,
        ]}
      >
        <View style={styles.drillKeyTopRow}>
          <View
            style={[
              styles.drillGlyphBadge,
              {
                backgroundColor: active
                  ? theme.isDark
                    ? 'rgba(232, 165, 48, 0.2)'
                    : 'rgba(201, 123, 14, 0.16)'
                  : theme.isDark
                    ? 'rgba(255, 255, 255, 0.05)'
                    : 'rgba(30, 27, 24, 0.055)',
              },
            ]}
          >
            {catKey === 'mix' ? (
              <Shuffle
                size={12.5}
                color={active ? amber : theme.textSecondary}
                strokeWidth={2.3}
              />
            ) : (
              <Text
                style={[
                  styles.drillGlyphText,
                  { color: active ? amber : theme.textSecondary },
                ]}
              >
                {meta.glyph}
              </Text>
            )}
          </View>

          <View
            style={[
              styles.hardwareLed,
              {
                backgroundColor: active
                  ? amber
                  : theme.isDark
                    ? 'rgba(255, 255, 255, 0.12)'
                    : 'rgba(30, 27, 24, 0.14)',
              },
            ]}
          />
        </View>

        <View style={styles.drillKeyBottom}>
          <Text
            numberOfLines={1}
            style={[
              styles.drillKeyTitle,
              {
                color: active ? theme.textPrimary : theme.textSecondary,
                fontFamily: active
                  ? 'PlusJakartaSans_800ExtraBold'
                  : 'PlusJakartaSans_700Bold',
              },
            ]}
          >
            {label}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              styles.drillKeyHint,
              {
                color: active
                  ? theme.isDark
                    ? 'rgba(232, 165, 48, 0.85)'
                    : 'rgba(180, 105, 8, 0.9)'
                  : theme.textMuted,
              },
            ]}
          >
            {meta.hint}
          </Text>
        </View>
      </Animated.View>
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

  const idleBg =
    variant === 'digit'
      ? theme.isDark
        ? '#1B1A21'
        : '#FAF8F4'
      : theme.isDark
        ? 'rgba(255, 255, 255, 0.032)'
        : 'rgba(30, 27, 24, 0.04)';

  const activeBg =
    variant === 'digit'
      ? theme.isDark
        ? '#2A2730'
        : '#EAE2D7'
      : theme.isDark
        ? 'rgba(232, 165, 48, 0.14)'
        : 'rgba(201, 123, 14, 0.12)';

  const idleBorder = theme.isDark
    ? 'rgba(255, 255, 255, 0.075)'
    : 'rgba(30, 27, 24, 0.1)';
  const activeBorder = theme.isDark
    ? 'rgba(232, 165, 48, 0.42)'
    : 'rgba(201, 123, 14, 0.36)';

  const animStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(pressSV.value, [0, 1], [idleBg, activeBg]),
    borderColor: interpolateColor(
      pressSV.value,
      [0, 1],
      [idleBorder, activeBorder]
    ),
    transform: [{ scale: 1 - pressSV.value * 0.048 }],
  }));

  const handlePressIn = useCallback(() => {
    pressSV.set(withTiming(1, { duration: 38 }));
    hapticSelection();
    onTrigger();
  }, [onTrigger, pressSV]);

  const handlePressOut = useCallback(() => {
    pressSV.set(
      withTiming(0, { duration: 110, easing: Easing.out(Easing.cubic) })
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
      <Animated.View style={[styles.numKey, { minHeight: keyHeight }, animStyle]}>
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
    </Pressable>
  );
});

/**
 * Calc Blitz flagship screen blending Home's woven Knight medallion & matte
 * obsidian/parchment craft with Braun pocket-calculator amber hardware UI,
 * supporting Timed (30s/60s/90s) and Infinite (∞) practice modes.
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
  const [duelHintVisible, setDuelHintVisible] = useState(false);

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
    ? 'rgba(232, 165, 48, 0.12)'
    : 'rgba(201, 123, 14, 0.09)';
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
  const ctaInk = theme.isDark ? '#141215' : '#FAF8F4';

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
          withTiming(-3.5, { duration: 1750, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1750, easing: Easing.inOut(Easing.sin) })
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

  const mascotFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: mascotFloatY.value }],
  }));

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
  const selectedModeHint =
    DURATION_OPTIONS.find((o) => o.key === durationSec)?.hint ?? '';
  const isPlayingInfinite = durationSec === 'infinite';
  const comboMult = getComboMultiplier(streak);
  const exprFontSize = getExpressionFontSize(question.expression, isCompact);
  const numKeyHeight = Math.max(
    62,
    Math.min(72, Math.round(screenHeight * 0.088))
  );
  const isUrgent = !isPlayingInfinite && clockSec <= 10;
  const heroRingSize = isCompact ? 138 : 162;
  const mascotSize = Math.round(heroRingSize * 0.66);

  // ══════════════════════════════════════════════════════════════════
  // PLAYING PHASE (Full-screen, recessed LCD readout, Braun numpad)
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
                  { backgroundColor: amber, opacity: 0.68 },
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
  // RESULT PHASE (Knight XP-arc badge + amber PB card + keycap CTA)
  // ══════════════════════════════════════════════════════════════════
  if (phase === 'result' && result) {
    const wasInfinite = result.durationSec === 'infinite';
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
            {wasInfinite ? (
              <InfinityIcon size={13} color={amber} strokeWidth={2.3} />
            ) : (
              <Text style={[styles.pbChipLabel, { color: amber }]}>
                {result.durationSec}s
              </Text>
            )}
            <Text style={[styles.pbChipValue, { color: theme.textPrimary }]}>
              {CALC_CATEGORIES.find((c) => c.key === result.category)?.label}
            </Text>
          </View>
        </View>

        <View style={styles.resultCenter}>
          <View style={styles.resultMascotRow}>
            <KnightBlitzMedallion
              theme={theme}
              size={92}
              progress={levelInfo.progress}
              amber={amber}
              ringColorOverride={result.isNewPb ? emerald : amber}
              showCalpadPin={false}
            >
              <Animated.View style={mascotFloatStyle}>
                <CharacterMascot size={58} />
              </Animated.View>
            </KnightBlitzMedallion>
          </View>

          <View
            style={[
              styles.resultCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
          >
            <View style={styles.resultTopRow}>
              <Text style={[styles.resultEyebrow, { color: amber }]}>
                {wasInfinite ? 'ENDLESS RUN SAVED' : 'BLITZ COMPLETE'}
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
                    {wasInfinite ? 'Best Streak!' : 'New PB!'}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.heroQpmRow}>
              <Text style={[styles.heroQpmValue, { color: theme.textPrimary }]}>
                {wasInfinite ? result.solved : result.qpm}
              </Text>
              <Text style={[styles.heroQpmUnit, { color: theme.textSecondary }]}>
                {wasInfinite ? `solved · ${result.qpm}/m` : 'Q/min'}
              </Text>
            </View>

            <View style={styles.xpRow}>
              <Text style={[styles.xpBadgeText, { color: amber }]}>
                +{result.xpEarned} Blitz XP
              </Text>
              {result.leveledUp ? (
                <Text style={[styles.levelUpText, { color: emerald }]}>
                  · Level {levelInfo.level}!
                </Text>
              ) : (
                <Text style={[styles.xpMutedText, { color: theme.textMuted }]}>
                  · LV {levelInfo.level}
                </Text>
              )}
            </View>

            <View style={[styles.xpBarTrack, { backgroundColor: theme.track }]}>
              <View
                style={[
                  styles.xpBarFill,
                  {
                    width: `${Math.round(levelInfo.progress * 100)}%`,
                    backgroundColor: amber,
                  },
                ]}
              />
            </View>

            <View style={[styles.statGrid, { borderTopColor: theme.border }]}>
              <View
                style={[
                  styles.statCell,
                  styles.statCellRightBorder,
                  { borderColor: theme.border },
                ]}
              >
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  {wasInfinite ? 'TIME' : 'SOLVED'}
                </Text>
                <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                  {wasInfinite ? formatClock(result.elapsedSec) : result.solved}
                </Text>
              </View>
              <View style={styles.statCell}>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  ACCURACY
                </Text>
                <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                  {result.accuracy}%
                </Text>
              </View>
            </View>

            <View style={[styles.statGrid, { borderTopColor: theme.border }]}>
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
                <Text style={[styles.statValue, { color: theme.textPrimary }]}>
                  {result.bestCombo}
                </Text>
              </View>
              <View style={styles.statCell}>
                <Text style={[styles.statLabel, { color: theme.textMuted }]}>
                  SCORE
                </Text>
                <Text style={[styles.statValue, { color: theme.textPrimary }]}>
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
            <Swords size={15} color={amber} strokeWidth={2.1} />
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
                backgroundColor: ctaBg,
                opacity: pressed ? 0.88 : 1,
                transform: [{ scale: pressed ? 0.985 : 1 }],
              },
            ]}
            accessibilityRole="button"
          >
            <RotateCcw size={17} color={amber} strokeWidth={2.5} />
            <Text style={[styles.primaryCtaText, { color: ctaInk }]}>
              Play Again
            </Text>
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

  // ══════════════════════════════════════════════════════════════════
  // SETUP PHASE (Precision Knight Medallion + Enamel Pin + Braun Deck)
  // ══════════════════════════════════════════════════════════════════
  return (
    <View
      style={[
        styles.root,
        styles.setupPad,
        {
          paddingTop: Math.max(insets.top, 12) + 6,
          paddingBottom: Math.max(insets.bottom, 16) + 8,
        },
      ]}
    >
      {/* Minimal Header */}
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
            {
              backgroundColor: theme.surface,
              borderColor: selectedDurPb > 0 ? amberBorder : theme.border,
            },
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

      {/* Symmetrical Hero: Knight inside XP-arc dial + enamel Braun calpad pin */}
      <View style={styles.heroStage}>
        <KnightBlitzMedallion
          theme={theme}
          size={heroRingSize}
          progress={levelInfo.progress}
          amber={amber}
        >
          <Animated.View style={mascotFloatStyle}>
            <CharacterMascot size={mascotSize} />
          </Animated.View>
        </KnightBlitzMedallion>

        <Text style={[styles.heroTitle, { color: theme.textPrimary }]}>
          Calc Blitz
        </Text>
        <Text style={[styles.heroSubMeta, { color: theme.textMuted }]}>
          <Text style={{ color: amber, fontFamily: 'PlusJakartaSans_800ExtraBold' }}>
            LV {levelInfo.level}
          </Text>
          {'  ·  '}
          {stats.totalSolved} solved
          {stats.dailyStreak > 0 ? `  ·  ${stats.dailyStreak}d streak` : ''}
        </Text>
      </View>

      {/* Unified Braun Hardware Console Deck */}
      <View
        style={[
          styles.consoleDeck,
          {
            backgroundColor: theme.surface,
            borderColor: theme.border,
          },
        ]}
      >
        {/* MODE section */}
        <View style={styles.deckSection}>
          <View style={styles.eyebrowRow}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              MODE
            </Text>
            <Text style={[styles.sectionHint, { color: amber }]}>
              {selectedModeHint}
            </Text>
          </View>
          <DurationSlider
            value={durationSec}
            onChange={setDurationSec}
            theme={theme}
            amber={amber}
          />
        </View>

        <View
          style={[styles.deckDivider, { backgroundColor: theme.border }]}
        />

        {/* DRILL FOCUS section */}
        <View style={styles.deckSection}>
          <View style={styles.eyebrowRow}>
            <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
              DRILL FOCUS
            </Text>
            <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
              {CALC_CATEGORIES.find((c) => c.key === category)?.label}
            </Text>
          </View>

          <View style={styles.drillGrid}>
            {[0, 1].map((rowIdx) => (
              <View key={rowIdx} style={styles.drillRow}>
                {CALC_CATEGORIES.slice(rowIdx * 3, rowIdx * 3 + 3).map(
                  (item) => (
                    <DrillKeycap
                      key={item.key}
                      catKey={item.key}
                      label={item.label}
                      active={category === item.key}
                      theme={theme}
                      amber={amber}
                      amberSoft={amberSoft}
                      amberBorder={amberBorder}
                      onSelect={setCategory}
                    />
                  )
                )}
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Signature Inverted Keycap Primary CTA */}
      <Pressable
        onPress={() => {
          hapticSelection();
          startRun();
        }}
        style={({ pressed }) => [
          styles.primaryCta,
          {
            backgroundColor: ctaBg,
            opacity: pressed ? 0.9 : 1,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
        accessibilityRole="button"
      >
        {isInfiniteSelected ? (
          <InfinityIcon size={18} color={amber} strokeWidth={2.6} />
        ) : (
          <Zap size={17} color={amber} fill={amber} strokeWidth={2.2} />
        )}
        <Text style={[styles.primaryCtaText, { color: ctaInk }]}>
          {isInfiniteSelected ? 'Start Endless' : 'Start Blitz'}
        </Text>
        <ArrowRight size={18} color={ctaInk} strokeWidth={2.5} />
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
    height: 33,
    paddingHorizontal: 11,
    borderRadius: 12,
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

  // PRECISION KNIGHT MEDALLION + ENAMEL PIN
  heroStage: {
    alignItems: 'center',
  },
  medallionDisc: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calpadPinCutout: {
    position: 'absolute',
    right: -2,
    bottom: 6,
    width: 44,
    height: 44,
    borderRadius: 13,
    padding: 3.5,
    transform: [{ rotate: '-9deg' }],
    alignItems: 'center',
    justifyContent: 'center',
  },
  calpadPinInner: {
    width: '100%',
    height: '100%',
    borderRadius: 9.5,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 31,
    letterSpacing: -1,
    lineHeight: 35,
    marginTop: 12,
  },
  heroSubMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    marginTop: 4,
    fontVariant: ['tabular-nums'],
  },

  // UNIFIED BRAUN CONSOLE DECK
  consoleDeck: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 14,
    gap: 14,
  },
  deckSection: {
    gap: 9,
  },
  deckDivider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  sectionHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
  },
  durationTrack: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 13,
    borderWidth: 1,
    padding: TRACK_PAD,
  },
  durationThumb: {
    position: 'absolute',
    left: TRACK_PAD,
    top: TRACK_PAD,
    bottom: TRACK_PAD,
    borderRadius: 9.5,
  },
  durationBtn: {
    flex: 1,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationLabel: {
    fontSize: 14,
    fontVariant: ['tabular-nums'],
  },

  // HARDWARE LED DRILL KEYCAPS
  drillGrid: {
    gap: 8,
  },
  drillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  drillKeyFlex: {
    flex: 1,
  },
  drillKeycap: {
    minHeight: 70,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
    justifyContent: 'space-between',
  },
  drillKeyTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  drillGlyphBadge: {
    width: 26,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drillGlyphText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
    letterSpacing: -0.3,
  },
  hardwareLed: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  drillKeyBottom: {
    gap: 1,
    marginTop: 6,
  },
  drillKeyTitle: {
    fontSize: 12.5,
    letterSpacing: -0.2,
  },
  drillKeyHint: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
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
  primaryCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 56,
    borderRadius: 16,
  },
  primaryCtaText: {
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
  numKey: {
    borderRadius: 14,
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

  // RESULT PHASE
  resultCenter: {
    gap: 12,
  },
  resultMascotRow: {
    alignItems: 'center',
    marginBottom: -34,
    zIndex: 2,
  },
  resultCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingTop: 42,
    overflow: 'hidden',
  },
  resultTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  resultEyebrow: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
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
    marginTop: 6,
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
    fontSize: 16,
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
    paddingVertical: 14,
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
