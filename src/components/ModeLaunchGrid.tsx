import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { ArrowRightIcon } from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

export type PracticeModeId =
  | 'mini-mock'
  | 'practice'
  | 'calc-blitz'
  | 'sprint-9pm';

export interface PracticeModeCardMeta {
  id: PracticeModeId;
  title: string;
  eyebrow: string;
  ctaLabel: string;
  kicker: string;
  isPrimary?: boolean;
  isLiveCountdown?: boolean;
}

export const PRACTICE_MODES: PracticeModeCardMeta[] = [
  {
    id: 'mini-mock',
    title: '15m Mini Mock',
    eyebrow: 'TIER 1 · 15 MIN',
    ctaLabel: 'Start',
    kicker: 'TIER 1 TIMER · 15 MIN',
    isPrimary: true,
  },
  {
    id: 'practice',
    title: 'Practice',
    eyebrow: 'SOLO & GROUP',
    ctaLabel: 'Open',
    kicker: 'SOLO & GROUP · PYQ FEED',
  },
  {
    id: 'calc-blitz',
    title: 'Calc Blitz',
    eyebrow: '60S NUMPAD',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
  {
    id: 'sprint-9pm',
    title: '9 PM Sprint',
    eyebrow: 'DAILY ARENA',
    ctaLabel: 'Enter',
    kicker: 'DAILY 9 PM · LIVE ARENA',
    isLiveCountdown: true,
  },
];

interface KeycapPalette {
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  title: string;
  eyebrow: string;
  pillBg: string;
  pillLedge: string;
  pillBorder: string;
  pillText: string;
}

function getKeycapPalette(
  id: PracticeModeId,
  theme: ThemePalette,
  isLiveNow: boolean
): KeycapPalette {
  const dark = theme.isDark;

  // Primary Hero CTA: clean inverted parchment (Dark) / obsidian ink (Light)
  if (id === 'mini-mock') {
    return dark
      ? {
        bg: '#EFECE6',
        ledge: '#B7AEA0',
        border: '#E2DBD0',
        bevel: '#FFFFFF',
        title: '#141215',
        eyebrow: '#6C655D',
        pillBg: '#181619',
        pillLedge: '#080709',
        pillBorder: '#2A272C',
        pillText: '#FAF8F4',
      }
      : {
        bg: '#1E1B18',
        ledge: '#090807',
        border: '#2D2926',
        bevel: '#3F3A36',
        title: '#FAF8F4',
        eyebrow: '#A8A29E',
        pillBg: '#FAF8F4',
        pillLedge: '#C7BEB2',
        pillBorder: '#FFFFFF',
        pillText: '#1E1B18',
      };
  }

  // Unified matte editorial keycap surface for the 3 secondary modes
  const baseDark = {
    bg: '#1D1C22',
    ledge: '#0C0B0F',
    border: '#2E2C36',
    bevel: '#3E3B48',
    title: '#F7F5F2',
    eyebrow: '#9A948E',
    pillBg: '#2A2831',
    pillLedge: '#131217',
    pillBorder: '#3B3844',
    pillText: '#F7F5F2',
  };

  const baseLight = {
    bg: '#F7F3ED',
    ledge: '#CBC2B6',
    border: '#DDD5C9',
    bevel: '#FFFFFF',
    title: '#1E1B18',
    eyebrow: '#78716C',
    pillBg: '#FFFFFF',
    pillLedge: '#CFC6B9',
    pillBorder: '#DDD5C9',
    pillText: '#1E1B18',
  };

  const base = dark ? baseDark : baseLight;

  if (id === 'calc-blitz') {
    return {
      ...base,
      eyebrow: theme.accentWarm,
    };
  }

  if (id === 'sprint-9pm') {
    const accent = isLiveNow
      ? dark
        ? '#43A06A'
        : '#2E7D4F'
      : dark
        ? '#C86D63'
        : '#944C44';
    return {
      ...base,
      eyebrow: accent,
      border: isLiveNow
        ? dark
          ? 'rgba(67, 160, 106, 0.36)'
          : 'rgba(46, 125, 79, 0.28)'
        : dark
          ? 'rgba(168, 88, 79, 0.38)'
          : 'rgba(148, 76, 68, 0.28)',
      pillBg: isLiveNow
        ? '#2E7D4F'
        : dark
          ? '#A8584F'
          : '#944C44',
      pillLedge: isLiveNow
        ? '#184A2D'
        : dark
          ? '#632E28'
          : '#602D28',
      pillBorder: isLiveNow
        ? '#43A06A'
        : dark
          ? '#BF6E65'
          : '#AB5E55',
      pillText: '#FAF8F4',
    };
  }

  return base;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatSprintCountdown(nowMs: number): {
  label: string;
  isLiveNow: boolean;
} {
  const now = new Date(nowMs);
  const startToday = new Date(now);
  startToday.setHours(21, 0, 0, 0);
  const liveEndToday = new Date(startToday.getTime() + 15 * 60 * 1000);

  if (nowMs >= startToday.getTime() && nowMs < liveEndToday.getTime()) {
    const remSec = Math.max(
      0,
      Math.ceil((liveEndToday.getTime() - nowMs) / 1000)
    );
    const m = Math.floor(remSec / 60);
    const s = remSec % 60;
    return { label: `Live ${pad2(m)}:${pad2(s)}`, isLiveNow: true };
  }

  let targetMs = startToday.getTime();
  if (nowMs >= liveEndToday.getTime()) {
    const tomorrow = new Date(startToday);
    tomorrow.setDate(tomorrow.getDate() + 1);
    targetMs = tomorrow.getTime();
  }

  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  if (hrs > 0) {
    return {
      label: `In ${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`,
      isLiveNow: false,
    };
  }
  return { label: `In ${pad2(mins)}:${pad2(secs)}`, isLiveNow: false };
}

/**
 * Restrained Braun/Swiss-inspired embossed geometric & typographic marks.
 * Strictly monochrome + subtle single-accent highlights, zero decorative clutter.
 */
function CardMark({
  id,
  theme,
}: {
  id: PracticeModeId;
  theme: ThemePalette;
}) {
  if (id === 'mini-mock') {
    const ink = theme.isDark ? '#141215' : '#FAF8F4';
    const cx = 64;
    const cy = 28;
    return (
      <Svg
        width={96}
        height={88}
        viewBox="0 0 96 88"
        style={styles.markTopRight}
        pointerEvents="none"
      >
        {/* Minimal 12-tick chronograph arc */}
        {Array.from({ length: 12 }, (_, idx) => {
          const ang = ((idx / 12) * 360 - 90) * (Math.PI / 180);
          const isQuarter = idx % 3 === 0;
          const rIn = isQuarter ? 24 : 28;
          const rOut = 33;
          return (
            <Line
              key={`tk-${idx}`}
              x1={cx + Math.cos(ang) * rIn}
              y1={cy + Math.sin(ang) * rIn}
              x2={cx + Math.cos(ang) * rOut}
              y2={cy + Math.sin(ang) * rOut}
              stroke={ink}
              strokeOpacity={isQuarter ? 0.28 : 0.12}
              strokeWidth={isQuarter ? 1.8 : 1.1}
              strokeLinecap="round"
            />
          );
        })}
        {/* Quarter-hour 15m arc indicator */}
        <Path
          d="M64 -5 A33 33 0 0 1 97 28"
          stroke={theme.accentCrimson}
          strokeOpacity={0.62}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
    );
  }

  if (id === 'practice') {
    const ink = theme.isDark ? '#F7F5F2' : '#1E1B18';
    return (
      <Svg
        width={88}
        height={84}
        viewBox="0 0 88 84"
        style={styles.markTopRight}
        pointerEvents="none"
      >
        {/* Minimal stacked practice cards mark */}
        <G rotation={-8} origin="56, 36">
          <Rect
            x={34}
            y={12}
            width={34}
            height={42}
            rx={6}
            fill="none"
            stroke={ink}
            strokeOpacity={0.14}
            strokeWidth={1.3}
          />
          <Rect
            x={42}
            y={18}
            width={34}
            height={42}
            rx={6}
            fill={theme.isDark ? '#1D1C22' : '#F7F3ED'}
            stroke={ink}
            strokeOpacity={0.26}
            strokeWidth={1.4}
          />
          <Line
            x1={49}
            y1={30}
            x2={69}
            y2={30}
            stroke={theme.accentCrimson}
            strokeOpacity={0.68}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Line
            x1={49}
            y1={38}
            x2={65}
            y2={38}
            stroke={ink}
            strokeOpacity={0.2}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        </G>
      </Svg>
    );
  }

  if (id === 'calc-blitz') {
    // Clean minimal Braun pocket-calculator 3x3 key matrix (tilted subtly)
    const ink = theme.isDark ? '#F7F5F2' : '#1E1B18';
    const amber = theme.accentWarm;
    const keys = [
      { r: 0, c: 0, accent: false },
      { r: 0, c: 1, accent: false },
      { r: 0, c: 2, accent: false },
      { r: 1, c: 0, accent: false },
      { r: 1, c: 1, accent: true },
      { r: 1, c: 2, accent: false },
      { r: 2, c: 0, accent: false },
      { r: 2, c: 1, accent: false },
      { r: 2, c: 2, accent: false },
    ];
    return (
      <Svg
        width={96}
        height={96}
        viewBox="0 0 96 96"
        style={styles.markMidRight}
        pointerEvents="none"
      >
        <G rotation={-10} origin="56, 48">
          {keys.map((k) => {
            const x = 24 + k.c * 21;
            const y = 16 + k.r * 21;
            return (
              <G key={`k-${k.r}-${k.c}`}>
                <Rect
                  x={x}
                  y={y + 2.2}
                  width={16.5}
                  height={16.5}
                  rx={4.5}
                  fill={k.accent ? amber : ink}
                  fillOpacity={k.accent ? 0.22 : 0.06}
                />
                <Rect
                  x={x}
                  y={y}
                  width={16.5}
                  height={16.5}
                  rx={4.5}
                  fill={k.accent ? amber : ink}
                  fillOpacity={
                    k.accent ? (theme.isDark ? 0.34 : 0.24) : theme.isDark ? 0.09 : 0.06
                  }
                  stroke={k.accent ? amber : ink}
                  strokeOpacity={k.accent ? 0.52 : 0.12}
                  strokeWidth={1}
                />
                {k.accent ? (
                  <Path
                    d={`M${x + 5.2} ${y + 8.25} H${x + 11.3} M${x + 8.25} ${y + 5.2} V${y + 11.3}`}
                    stroke={amber}
                    strokeOpacity={0.9}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                  />
                ) : (
                  <Circle
                    cx={x + 8.25}
                    cy={y + 8.25}
                    r={1.5}
                    fill={ink}
                    fillOpacity={0.18}
                  />
                )}
              </G>
            );
          })}
        </G>
      </Svg>
    );
  }

  // 9 PM Sprint: clean blind-embossed typographic time mark ("21")
  return (
    <View style={styles.typoMarkWrap} pointerEvents="none">
      <Text
        style={[
          styles.typoMarkText,
          {
            color: theme.isDark
              ? 'rgba(247, 245, 242, 0.055)'
              : 'rgba(30, 27, 24, 0.06)',
          },
        ]}
      >
        21
      </Text>
    </View>
  );
}

interface ModeCardProps {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  countdownLabel?: string;
  isLiveNow?: boolean;
  cardMinHeight: number;
  compact: boolean;
  dotPulse?: Animated.AnimatedInterpolation<number>;
  entranceAnim?: Animated.Value;
  onPress: () => void;
}

const KEY_TRAVEL_PX = 4.5;

function ModeCard({
  mode,
  theme,
  countdownLabel,
  isLiveNow = false,
  cardMinHeight,
  compact,
  dotPulse,
  entranceAnim,
  onPress,
}: ModeCardProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const isSprint = Boolean(mode.isLiveCountdown);
  const palette = getKeycapPalette(mode.id, theme, isLiveNow);

  const handlePressIn = () => {
    Animated.timing(pressAnim, {
      toValue: 1,
      duration: 50,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressAnim, {
      toValue: 0,
      damping: 12,
      stiffness: 380,
      useNativeDriver: true,
    }).start();
  };

  const pressTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, KEY_TRAVEL_PX],
  });

  const entranceStyle = entranceAnim
    ? {
      opacity: entranceAnim,
      transform: [
        {
          translateY: entranceAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [24, 0],
          }),
        },
        {
          scale: entranceAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [0.93, 1],
          }),
        },
      ],
    }
    : undefined;

  return (
    <Animated.View style={[styles.cardSlot, entranceStyle]}>
      <View
        style={[
          styles.keyWell,
          compact && styles.keyWellCompact,
          { backgroundColor: palette.ledge },
        ]}
      >
        <Animated.View style={{ transform: [{ translateY: pressTranslateY }] }}>
          <Pressable
            style={[
              styles.card,
              compact && styles.cardCompact,
              {
                minHeight: cardMinHeight,
                backgroundColor: palette.bg,
                borderColor: palette.border,
                borderTopColor: palette.bevel,
              },
            ]}
            onPressIn={handlePressIn}
            onPressOut={handlePressOut}
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${mode.title}, ${isSprint && countdownLabel ? countdownLabel : mode.eyebrow}`}
          >
            <CardMark id={mode.id} theme={theme} />

            {/* Top Meta / Live Status Row */}
            <View style={styles.topRow}>
              {isSprint && countdownLabel ? (
                <View style={styles.liveMetaRow}>
                  <Animated.View
                    style={[
                      styles.liveDot,
                      {
                        backgroundColor: palette.eyebrow,
                        opacity: dotPulse ?? 1,
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.eyebrowText,
                      styles.tabularText,
                      { color: palette.eyebrow },
                    ]}
                    numberOfLines={1}
                  >
                    {countdownLabel}
                  </Text>
                </View>
              ) : (
                <Text
                  style={[styles.eyebrowText, { color: palette.eyebrow }]}
                  numberOfLines={1}
                >
                  {mode.eyebrow}
                </Text>
              )}
            </View>

            {/* Bottom Title + Tactile Mini Push-Button */}
            <View style={styles.bottomBlock}>
              <Text
                style={[
                  styles.cardTitle,
                  compact && styles.cardTitleCompact,
                  { color: palette.title },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
              >
                {mode.title}
              </Text>

              <View
                style={[
                  styles.ctaPillLedge,
                  { backgroundColor: palette.pillLedge },
                ]}
              >
                <View
                  style={[
                    styles.ctaPill,
                    {
                      backgroundColor: palette.pillBg,
                      borderColor: palette.pillBorder,
                    },
                  ]}
                >
                  <Text
                    style={[styles.ctaPillText, { color: palette.pillText }]}
                  >
                    {isSprint && isLiveNow ? 'Join live' : mode.ctaLabel}
                  </Text>
                  <ArrowRightIcon
                    size={12}
                    color={palette.pillText}
                    strokeWidth={2.4}
                  />
                </View>
              </View>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

interface ModeLaunchGridProps {
  onSelectMode: (mode: PracticeModeCardMeta) => void;
  theme: ThemePalette;
  cardMinHeight?: number;
  compact?: boolean;
  showEyebrow?: boolean;
  entranceAnims?: Animated.Value[];
}

/**
 * Minimal monochrome tactile 2x2 keycap grid honoring the warm parchment /
 * obsidian palette with restrained terracotta and amber accents only.
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  cardMinHeight = 144,
  compact = false,
  showEyebrow = true,
  entranceAnims,
}: ModeLaunchGridProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [pulseAnim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const id = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulseAnim]);

  const dotPulse = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.35, 1],
  });

  const sprint = formatSprintCountdown(nowMs);
  const topRow = PRACTICE_MODES.slice(0, 2);
  const bottomRow = PRACTICE_MODES.slice(2, 4);

  return (
    <View style={styles.sectionWrap}>
      {showEyebrow ? (
        <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
          PLAY NOW
        </Text>
      ) : null}

      <View style={[styles.grid, compact && styles.gridCompact]}>
        <View style={[styles.row, compact && styles.rowCompact]}>
          {topRow.map((mode, idx) => (
            <ModeCard
              key={mode.id}
              mode={mode}
              theme={theme}
              cardMinHeight={cardMinHeight}
              compact={compact}
              entranceAnim={entranceAnims?.[idx]}
              onPress={() => onSelectMode(mode)}
            />
          ))}
        </View>

        <View style={[styles.row, compact && styles.rowCompact]}>
          {bottomRow.map((mode, idx) => (
            <ModeCard
              key={mode.id}
              mode={mode}
              theme={theme}
              cardMinHeight={cardMinHeight}
              compact={compact}
              countdownLabel={mode.isLiveCountdown ? sprint.label : undefined}
              isLiveNow={mode.isLiveCountdown ? sprint.isLiveNow : false}
              dotPulse={mode.isLiveCountdown ? dotPulse : undefined}
              entranceAnim={entranceAnims?.[idx + 2]}
              onPress={() => onSelectMode(mode)}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    width: '100%',
    maxWidth: 420,
    gap: 8,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
    paddingHorizontal: 3,
  },
  grid: {
    width: '100%',
    gap: 11,
  },
  gridCompact: {
    gap: 9,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 11,
  },
  rowCompact: {
    gap: 9,
  },
  cardSlot: {
    flex: 1,
  },
  keyWell: {
    borderRadius: 23,
    paddingBottom: 5.5,
  },
  keyWellCompact: {
    borderRadius: 20,
    paddingBottom: 4.5,
  },
  card: {
    width: '100%',
    borderRadius: 22,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 15,
    paddingVertical: 15,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  cardCompact: {
    borderRadius: 19,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  markTopRight: {
    position: 'absolute',
    top: 2,
    right: -4,
  },
  markMidRight: {
    position: 'absolute',
    top: 8,
    right: -6,
  },
  typoMarkWrap: {
    position: 'absolute',
    top: -10,
    right: 6,
  },
  typoMarkText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 78,
    lineHeight: 84,
    letterSpacing: -4,
    fontVariant: ['tabular-nums'],
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 16,
    zIndex: 2,
  },
  liveMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  eyebrowText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    lineHeight: 13,
    letterSpacing: 1.05,
  },
  tabularText: {
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.4,
    fontSize: 10.5,
  },
  bottomBlock: {
    gap: 10,
    zIndex: 2,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.4,
  },
  cardTitleCompact: {
    fontSize: 15.5,
    lineHeight: 19,
  },
  ctaPillLedge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingBottom: 2.5,
  },
  ctaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 27,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  ctaPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    lineHeight: 14,
  },
});
