import React, { useId, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  G,
  Line,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { ArrowRightIcon } from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

export type PracticeModeId =
  | 'ranked-drill'
  | 'practice'
  | 'mini-mock'
  | 'rapid-mock'
  | 'calc-blitz';

export interface PracticeModeCardMeta {
  id: PracticeModeId;
  title: string;
  eyebrow: string;
  ctaLabel: string;
  kicker: string;
  isPrimary?: boolean;
}

export const PRACTICE_MODES: PracticeModeCardMeta[] = [
  {
    id: 'ranked-drill',
    title: 'Ranked PYQ',
    eyebrow: '+ELO · RATED',
    ctaLabel: 'Climb',
    kicker: 'RATED PYQ · ELO ENABLED',
    isPrimary: true,
  },
  {
    id: 'practice',
    title: 'Free Practice',
    eyebrow: 'NO ELO · CHILL',
    ctaLabel: 'Open',
    kicker: 'SOLO & GROUP · NO ELO',
  },
  {
    id: 'mini-mock',
    title: '15m Mini Mock',
    eyebrow: 'TIER 1 · 25 Qs',
    ctaLabel: 'Start',
    kicker: 'TIER 1 TIMER · 15 MIN',
  },
  {
    id: 'rapid-mock',
    title: '5m Rapid Mock',
    eyebrow: 'QUICK · 10 Qs',
    ctaLabel: 'Start',
    kicker: 'RAPID MOCK · 5 MIN',
  },
  {
    id: 'calc-blitz',
    title: 'Calc Blitz',
    eyebrow: '60S NUMPAD · SPEED MATH',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
];

interface KeycapPalette {
  bg: string;
  bgTop: string;
  bgBottom: string;
  ledge: string;
  border: string;
  bevel: string;
  title: string;
  eyebrow: string;
  accent: string;
  glowOpacity: number;
  pillBg: string;
  pillLedge: string;
  pillBorder: string;
  pillBevel: string;
  pillText: string;
}

function getKeycapPalette(
  id: PracticeModeId,
  theme: ThemePalette
): KeycapPalette {
  const dark = theme.isDark;

  const baseDark = {
    bg: '#1D1C22',
    bgTop: '#24222A',
    bgBottom: '#18171D',
    ledge: '#0B0A0E',
    border: '#2F2D37',
    bevel: '#454251',
    title: '#F7F5F2',
    eyebrow: '#9A948E',
    pillBg: '#2A2832',
    pillLedge: '#121116',
    pillBorder: '#3C3946',
    pillBevel: '#504C5E',
    pillText: '#F7F5F2',
  };

  const baseLight = {
    bg: '#F7F3ED',
    bgTop: '#FCF9F4',
    bgBottom: '#EFE9E0',
    ledge: '#C9C0B3',
    border: '#DCD3C6',
    bevel: '#FFFFFF',
    title: '#1E1B18',
    eyebrow: '#78716C',
    pillBg: '#FFFFFF',
    pillLedge: '#CFC6B9',
    pillBorder: '#DDD5C9',
    pillBevel: '#FFFFFF',
    pillText: '#1E1B18',
  };

  // Hero card: inverted warm parchment (Dark) / obsidian ink (Light)
  if (id === 'ranked-drill') {
    const accent = dark ? '#B85A4F' : '#D97C70';
    return dark
      ? {
          bg: '#EFECE6',
          bgTop: '#F8F5F0',
          bgBottom: '#E5DFD6',
          ledge: '#B2A899',
          border: '#E0D9CE',
          bevel: '#FFFFFF',
          title: '#141215',
          eyebrow: '#9E473D',
          accent,
          glowOpacity: 0.11,
          pillBg: '#181619',
          pillLedge: '#080709',
          pillBorder: '#2C292F',
          pillBevel: '#433F48',
          pillText: '#FAF8F4',
        }
      : {
          bg: '#1E1B18',
          bgTop: '#292522',
          bgBottom: '#161412',
          ledge: '#090807',
          border: '#312C29',
          bevel: '#4E4743',
          title: '#FAF8F4',
          eyebrow: '#DF8B80',
          accent,
          glowOpacity: 0.16,
          pillBg: '#FAF8F4',
          pillLedge: '#C7BEB2',
          pillBorder: '#FFFFFF',
          pillBevel: '#FFFFFF',
          pillText: '#1E1B18',
        };
  }

  const base = dark ? baseDark : baseLight;

  if (id === 'practice') {
    const sage = dark ? '#4FB380' : '#2E7D4F';
    return {
      ...base,
      eyebrow: sage,
      accent: sage,
      glowOpacity: dark ? 0.13 : 0.08,
      border: dark ? 'rgba(79, 179, 128, 0.22)' : 'rgba(46, 125, 79, 0.2)',
    };
  }

  if (id === 'mini-mock') {
    const crimson = dark ? '#CC6D62' : '#9E473D';
    return {
      ...base,
      eyebrow: crimson,
      accent: crimson,
      glowOpacity: dark ? 0.14 : 0.08,
      border: dark ? 'rgba(204, 109, 98, 0.24)' : 'rgba(158, 71, 61, 0.2)',
    };
  }

  if (id === 'rapid-mock') {
    const steel = dark ? '#7FA4CE' : '#3C6490';
    return {
      ...base,
      eyebrow: steel,
      accent: steel,
      glowOpacity: dark ? 0.14 : 0.08,
      border: dark ? 'rgba(127, 164, 206, 0.22)' : 'rgba(60, 100, 144, 0.2)',
    };
  }

  // Calc Blitz: warm Braun amber
  const amber = theme.accentWarm;
  return {
    ...base,
    eyebrow: amber,
    accent: amber,
    glowOpacity: dark ? 0.15 : 0.09,
    border: dark ? 'rgba(245, 158, 11, 0.26)' : 'rgba(217, 119, 6, 0.22)',
  };
}

/**
 * Tactile Dieter Rams / Braun-inspired 3D mini-object mark for each mode.
 * Every mark shares Calc Blitz's exact physical recipe:
 * - soft radial light pool behind the object
 * - tilted angle (-8° to -11°)
 * - translucent ink bodies with extruded shadow ledges (+2.2px y)
 * - one glowing semantic accent element carrying a crisp micro-glyph
 */
function CardHardwareMark({
  id,
  theme,
  palette,
}: {
  id: PracticeModeId;
  theme: ThemePalette;
  palette: KeycapPalette;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const dark = theme.isDark;
  const accent = palette.accent;
  const glowId = `glow-${id}-${uid}`;

  // Ranked PYQ: 3D tilted ascending Elo rank keycap staircase (tallest key glows terracotta + ↑)
  if (id === 'ranked-drill') {
    const ink = dark ? '#141215' : '#FAF8F4';
    const bars = [
      { x: 14, y: 46, h: 20, active: false },
      { x: 35, y: 34, h: 32, active: false },
      { x: 56, y: 20, h: 46, active: true },
    ];
    return (
      <Svg
        width={94}
        height={80}
        viewBox="0 0 94 80"
        style={styles.markSquareRight}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={glowId} cx="68%" cy="46%" rx="55%" ry="55%">
            <Stop offset="0%" stopColor={accent} stopOpacity={palette.glowOpacity * 1.45} />
            <Stop offset="100%" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="94" height="80" fill={`url(#${glowId})`} />
        <G rotation={-10} origin="52, 42">
          {bars.map((b, idx) => (
            <G key={`eb-${idx}`}>
              {/* Shadow ledge */}
              <Rect
                x={b.x + 6}
                y={b.y - 2 + 2.6}
                width={16.5}
                height={b.h}
                rx={4.8}
                fill={b.active ? accent : ink}
                fillOpacity={b.active ? 0.34 : dark ? 0.14 : 0.24}
              />
              {/* Key face */}
              <Rect
                x={b.x + 6}
                y={b.y - 2}
                width={16.5}
                height={b.h}
                rx={4.8}
                fill={b.active ? accent : ink}
                fillOpacity={
                  b.active ? (dark ? 0.28 : 0.34) : dark ? 0.08 : 0.12
                }
                stroke={b.active ? accent : ink}
                strokeOpacity={b.active ? 0.65 : dark ? 0.18 : 0.22}
                strokeWidth={1.05}
              />
              {b.active ? (
                <>
                  <Line
                    x1={b.x + 9.2}
                    y1={b.y + 1.5}
                    x2={b.x + 19.3}
                    y2={b.y + 1.5}
                    stroke={dark ? '#9E473D' : '#F4B6AE'}
                    strokeOpacity={0.55}
                    strokeWidth={1.2}
                    strokeLinecap="round"
                  />
                  <Path
                    d={`M${b.x + 14.25} ${b.y + 7} V${b.y + 17} M${b.x + 10.7} ${b.y + 10.6} L${b.x + 14.25} ${b.y + 7} L${b.x + 17.8} ${b.y + 10.6}`}
                    stroke={dark ? '#9E473D' : '#F4B6AE'}
                    strokeWidth={1.7}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </>
              ) : (
                <Circle
                  cx={b.x + 14.25}
                  cy={b.y + 6.5}
                  r={1.6}
                  fill={ink}
                  fillOpacity={0.28}
                />
              )}
            </G>
          ))}
        </G>
      </Svg>
    );
  }

  // Free Practice: 3D tilted dual stacked flashcard deck with soft sage check key
  if (id === 'practice') {
    const ink = dark ? '#F7F5F2' : '#1E1B18';
    const cardFace = dark ? '#25242B' : '#FFFFFF';
    return (
      <Svg
        width={94}
        height={86}
        viewBox="0 0 94 86"
        style={styles.markSquareRight}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={glowId} cx="64%" cy="38%" rx="55%" ry="55%">
            <Stop offset="0%" stopColor={accent} stopOpacity={palette.glowOpacity * 1.5} />
            <Stop offset="100%" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="94" height="86" fill={`url(#${glowId})`} />
        {/* Back card (tilted further) */}
        <G rotation={-15} origin="44, 42">
          <Rect
            x={24}
            y={18}
            width={36}
            height={44}
            rx={6.5}
            fill={ink}
            fillOpacity={dark ? 0.06 : 0.05}
            stroke={ink}
            strokeOpacity={0.14}
            strokeWidth={1}
          />
        </G>
        {/* Front tactile card */}
        <G rotation={-4} origin="54, 42">
          {/* Extruded shadow ledge */}
          <Rect
            x={36}
            y={20.6}
            width={38}
            height={46}
            rx={7}
            fill={ink}
            fillOpacity={dark ? 0.16 : 0.09}
          />
          <Rect
            x={36}
            y={18}
            width={38}
            height={46}
            rx={7}
            fill={cardFace}
            stroke={ink}
            strokeOpacity={dark ? 0.18 : 0.14}
            strokeWidth={1}
          />
          {/* Glowing sage check chip */}
          <Rect
            x={44}
            y={26}
            width={22}
            height={11}
            rx={3.5}
            fill={accent}
            fillOpacity={dark ? 0.28 : 0.2}
            stroke={accent}
            strokeOpacity={0.62}
            strokeWidth={1}
          />
          <Path
            d="M49.5 31.6 L52.2 34 L56.8 29"
            stroke={accent}
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
          {/* Clean ruled question strokes */}
          <Line
            x1={44}
            y1={44}
            x2={66}
            y2={44}
            stroke={ink}
            strokeOpacity={0.22}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Line
            x1={44}
            y1={51}
            x2={59}
            y2={51}
            stroke={ink}
            strokeOpacity={0.13}
            strokeWidth={2}
            strokeLinecap="round"
          />
        </G>
      </Svg>
    );
  }

  // 15m Mini Mock: 3D tilted Braun Chronograph dial with glowing crimson 90° quarter sector
  if (id === 'mini-mock') {
    const ink = dark ? '#F7F5F2' : '#1E1B18';
    const cx = 56;
    const cy = 40;
    const rOuter = 27;
    return (
      <Svg
        width={94}
        height={86}
        viewBox="0 0 94 86"
        style={styles.markSquareRight}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={glowId} cx="62%" cy="42%" rx="55%" ry="55%">
            <Stop offset="0%" stopColor={accent} stopOpacity={palette.glowOpacity * 1.5} />
            <Stop offset="100%" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="94" height="86" fill={`url(#${glowId})`} />
        {/* Side crown lugs (symmetric Braun chronograph pushers) */}
        <Rect
          x={cx + 21}
          y={cy - 20}
          width={7}
          height={5}
          rx={1.8}
          transform={`rotate(42 ${cx + 24} ${cy - 17})`}
          fill={ink}
          fillOpacity={dark ? 0.16 : 0.12}
          stroke={ink}
          strokeOpacity={0.2}
          strokeWidth={0.9}
        />
        <Rect
          x={cx - 28}
          y={cy - 20}
          width={6.5}
          height={4.8}
          rx={1.6}
          transform={`rotate(-42 ${cx - 25} ${cy - 17})`}
          fill={ink}
          fillOpacity={dark ? 0.14 : 0.1}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={0.9}
        />
        {/* Extruded dial shadow ledge */}
        <Circle
          cx={cx}
          cy={cy + 3}
          r={rOuter}
          fill={ink}
          fillOpacity={dark ? 0.2 : 0.1}
        />
        {/* Dial bezel body */}
        <Circle
          cx={cx}
          cy={cy}
          r={rOuter}
          fill={ink}
          fillOpacity={dark ? 0.08 : 0.06}
          stroke={ink}
          strokeOpacity={dark ? 0.2 : 0.16}
          strokeWidth={1.1}
        />
        {/* Glowing crimson 15m quarter-hour wedge */}
        <Path
          d={`M${cx} ${cy} L${cx} ${cy - 21} A21 21 0 0 1 ${cx + 21} ${cy} Z`}
          fill={accent}
          fillOpacity={dark ? 0.34 : 0.26}
        />
        <Path
          d={`M${cx} ${cy - 21} A21 21 0 0 1 ${cx + 21} ${cy}`}
          stroke={accent}
          strokeOpacity={0.85}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        {/* 12 tactile recessed hour dots */}
        {Array.from({ length: 12 }, (_, idx) => {
          const ang = ((idx / 12) * 360 - 90) * (Math.PI / 180);
          const isQ = idx % 3 === 0;
          return (
            <Circle
              key={`dt-${idx}`}
              cx={cx + Math.cos(ang) * 21}
              cy={cy + Math.sin(ang) * 21}
              r={isQ ? 1.8 : 1.05}
              fill={idx <= 3 ? accent : ink}
              fillOpacity={idx <= 3 ? 0.85 : 0.24}
            />
          );
        })}
        {/* Watch hand & cap */}
        <Line
          x1={cx}
          y1={cy}
          x2={cx + 12.5}
          y2={cy}
          stroke={accent}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={3.2}
          fill={accent}
          stroke={dark ? '#1D1C22' : '#F7F3ED'}
          strokeWidth={1}
        />
      </Svg>
    );
  }

  // 5m Rapid Mock: 3D tilted stopwatch pill keys (speed sprint equalizer + glowing steel-blue bolt key)
  if (id === 'rapid-mock') {
    const ink = dark ? '#F7F5F2' : '#1E1B18';
    const slots = [
      { r: 0, c: 0, w: 20, active: true },
      { r: 0, c: 1, w: 20, active: false },
      { r: 1, c: 0, w: 45, active: false },
      { r: 2, c: 0, w: 20, active: false },
      { r: 2, c: 1, w: 20, active: false },
    ];
    return (
      <Svg
        width={94}
        height={86}
        viewBox="0 0 94 86"
        style={styles.markSquareRight}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={glowId} cx="62%" cy="38%" rx="55%" ry="55%">
            <Stop offset="0%" stopColor={accent} stopOpacity={palette.glowOpacity * 1.6} />
            <Stop offset="100%" stopColor={accent} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="94" height="86" fill={`url(#${glowId})`} />
        <G rotation={-11} origin="52, 42">
          {/* Split-second bar gauge: 2x1 fast-keys + full sprint bar */}
          {slots.map((s, idx) => {
            const x = 26 + s.c * 25;
            const y = 17 + s.r * 19;
            const h = 14;
            return (
              <G key={`rm-${idx}`}>
                <Rect
                  x={x}
                  y={y + 2.2}
                  width={s.w}
                  height={h}
                  rx={4.2}
                  fill={s.active ? accent : ink}
                  fillOpacity={s.active ? 0.3 : 0.08}
                />
                <Rect
                  x={x}
                  y={y}
                  width={s.w}
                  height={h}
                  rx={4.2}
                  fill={s.active ? accent : ink}
                  fillOpacity={s.active ? (dark ? 0.32 : 0.25) : dark ? 0.09 : 0.06}
                  stroke={s.active ? accent : ink}
                  strokeOpacity={s.active ? 0.72 : 0.14}
                  strokeWidth={1}
                />
                {s.active ? (
                  <Path
                    d={`M${x + 11.2} ${y + 3} L${x + 7.6} ${y + 7.5} H${x + 10.6} L${x + 8.8} ${y + 11.2}`}
                    stroke={accent}
                    strokeWidth={1.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                ) : s.w > 30 ? (
                  <>
                    <Rect
                      x={x + 6}
                      y={y + 5.2}
                      width={20}
                      height={3.6}
                      rx={1.8}
                      fill={accent}
                      fillOpacity={0.58}
                    />
                    <Circle
                      cx={x + 33}
                      cy={y + 7}
                      r={1.7}
                      fill={ink}
                      fillOpacity={0.22}
                    />
                  </>
                ) : (
                  <Circle
                    cx={x + 10}
                    cy={y + 7}
                    r={1.6}
                    fill={ink}
                    fillOpacity={0.22}
                  />
                )}
              </G>
            );
          })}
        </G>
      </Svg>
    );
  }

  // Calc Blitz: iconic Braun 3x3 pocket-calculator key matrix (restored with full ledges, dots & amber + key!)
  const ink = dark ? '#F7F5F2' : '#1E1B18';
  const amber = palette.accent;
  return (
    <Svg
      width={106}
      height={102}
      viewBox="0 0 96 96"
      style={styles.markBlitzRight}
      pointerEvents="none"
    >
      <Defs>
        <RadialGradient id={glowId} cx="52%" cy="50%" rx="52%" ry="52%">
          <Stop offset="0%" stopColor={amber} stopOpacity={palette.glowOpacity * 1.5} />
          <Stop offset="100%" stopColor={amber} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="96" height="96" fill={`url(#${glowId})`} />
      <G rotation={-11} origin="48, 48">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const isCenter = r === 1 && c === 1;
            const x = 16 + c * 22;
            const y = 16 + r * 22;
            return (
              <G key={`cb-${r}-${c}`}>
                <Rect
                  x={x}
                  y={y + 2.2}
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
                  fillOpacity={
                    isCenter ? (dark ? 0.34 : 0.26) : dark ? 0.09 : 0.06
                  }
                  stroke={isCenter ? amber : ink}
                  strokeOpacity={isCenter ? 0.62 : 0.14}
                  strokeWidth={1}
                />
                {isCenter ? (
                  <>
                    <Rect
                      x={x - 1.8}
                      y={y - 1.8}
                      width={20.6}
                      height={20.6}
                      rx={5.8}
                      fill="none"
                      stroke={amber}
                      strokeOpacity={0.32}
                      strokeWidth={0.9}
                    />
                    <Path
                      d={`M${x + 5.2} ${y + 8.5} H${x + 11.8} M${x + 8.5} ${y + 5.2} V${y + 11.8}`}
                      stroke={amber}
                      strokeWidth={1.6}
                      strokeLinecap="round"
                    />
                  </>
                ) : (
                  <Circle
                    cx={x + 8.5}
                    cy={y + 8.5}
                    r={1.6}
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
}

const KEY_TRAVEL_PX = 4.2;

interface ModeCardProps {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  cardMinHeight: number;
  compact?: boolean;
  fullWidth?: boolean;
  entranceAnim?: Animated.Value;
  onPress: () => void;
}

function ModeCard({
  mode,
  theme,
  cardMinHeight,
  compact = false,
  fullWidth = false,
  entranceAnim,
  onPress,
}: ModeCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const surfaceGradId = `surf-${mode.id}-${uid}`;
  const [pressAnim] = useState(() => new Animated.Value(0));
  const palette = getKeycapPalette(mode.id, theme);

  const handlePressIn = () => {
    hapticLight();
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

  const handlePress = () => {
    hapticMedium();
    onPress();
  };

  const pressTranslateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, KEY_TRAVEL_PX],
  });

  const pressScale = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.986],
  });

  const entranceStyle = entranceAnim
    ? {
        opacity: entranceAnim,
        transform: [
          {
            translateY: entranceAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0],
            }),
          },
          {
            scale: entranceAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.95, 1],
            }),
          },
        ],
      }
    : undefined;

  return (
    <Animated.View
      style={[fullWidth ? styles.fullSlot : styles.cardSlot, entranceStyle]}
    >
      <View
        style={[
          styles.keyWell,
          compact && styles.keyWellCompact,
          { backgroundColor: palette.ledge },
        ]}
      >
        <Animated.View
          style={{
            transform: [{ translateY: pressTranslateY }, { scale: pressScale }],
          }}
        >
          <Pressable
            style={[
              styles.card,
              fullWidth && styles.cardWide,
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
            onPress={handlePress}
            accessibilityRole="button"
            accessibilityLabel={`${mode.title}, ${mode.eyebrow}`}
          >
            {/* Subtle sculpted PBT anodized surface sheen */}
            <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
              <Defs>
                <LinearGradient id={surfaceGradId} x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor={palette.bgTop} stopOpacity="1" />
                  <Stop offset="100%" stopColor={palette.bgBottom} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect
                x="0"
                y="0"
                width="100%"
                height="100%"
                fill={`url(#${surfaceGradId})`}
              />
            </Svg>

            <Image
              source={RUG_TEXTURE}
              resizeMode="cover"
              style={[
                StyleSheet.absoluteFill,
                { opacity: theme.isDark ? 0.038 : 0.024 },
              ]}
              pointerEvents="none"
            />

            <CardHardwareMark id={mode.id} theme={theme} palette={palette} />

            {/* Top Meta Row */}
            <View style={styles.topRow}>
              <Text
                style={[styles.eyebrowText, { color: palette.eyebrow }]}
                numberOfLines={1}
              >
                {mode.eyebrow}
              </Text>
            </View>

            {/* Bottom Title + Tactile Mini Push-Button */}
            <View style={styles.bottomBlock}>
              <Text
                style={[
                  styles.cardTitle,
                  fullWidth && styles.cardTitleWide,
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
                      borderTopColor: palette.pillBevel,
                    },
                  ]}
                >
                  <Text
                    style={[styles.ctaPillText, { color: palette.pillText }]}
                  >
                    {mode.ctaLabel}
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

function SectionSpecHeader({
  label,
  readout,
  accentColor,
  theme,
}: {
  label: string;
  readout: string;
  accentColor?: string;
  theme: ThemePalette;
}) {
  const ruleColor = theme.isDark
    ? 'rgba(255, 255, 255, 0.07)'
    : 'rgba(30, 27, 24, 0.08)';
  return (
    <View style={styles.sectionHeaderRow}>
      <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
        {label}
      </Text>
      <View style={[styles.sectionRule, { backgroundColor: ruleColor }]} />
      <Text
        style={[
          styles.sectionReadout,
          { color: accentColor ?? theme.textMuted },
        ]}
      >
        {readout}
      </Text>
    </View>
  );
}

interface ModeLaunchGridProps {
  onSelectMode: (mode: PracticeModeCardMeta) => void;
  theme: ThemePalette;
  cardMinHeight?: number;
  compact?: boolean;
  showEyebrow?: boolean;
  entranceAnims?: Animated.Value[];
  liveElo?: number;
  blitzLevel?: number;
  blitzBestQpm?: number;
}

/**
 * Categorized Braun/hardware keycap lobby:
 * 1. PYQ ARENA — Equal squares: Ranked PYQ (+Elo) & Free Practice (No Elo)
 * 2. TESTS — Equal squares: 15m Mini Mock & 5m Rapid Mock
 * 3. SPEED MATHS — Full-width Calc Blitz with unblocked 3x3 Braun keypad
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  cardMinHeight = 138,
  compact = false,
  entranceAnims,
  liveElo,
  blitzLevel,
  blitzBestQpm,
}: ModeLaunchGridProps) {
  const rankedMode = PRACTICE_MODES[0];
  const freePracticeMode = PRACTICE_MODES[1];
  const miniMockMode = PRACTICE_MODES[2];
  const rapidMockMode = PRACTICE_MODES[3];
  const calcBlitzMode = PRACTICE_MODES[4];

  const squareHeight = compact ? 122 : Math.max(cardMinHeight, 144);
  const blitzHeight = compact ? 102 : 114;

  const eloReadout =
    typeof liveElo === 'number'
      ? `${liveElo.toLocaleString('en-US')} ELO`
      : 'RATED VS CHILL';
  const blitzReadout =
    blitzBestQpm && blitzBestQpm > 0
      ? `LV ${blitzLevel ?? 1} · PB ${blitzBestQpm}/M`
      : 'AUTO-SUBMIT';

  return (
    <View style={[styles.sectionWrap, compact && styles.sectionWrapCompact]}>
      {/* Category 1: PYQ Arena */}
      <View style={styles.categoryGroup}>
        <SectionSpecHeader
          label="PYQ ARENA"
          readout={eloReadout}
          accentColor={theme.isDark ? '#CC756A' : '#9E473D'}
          theme={theme}
        />
        <View style={[styles.row, compact && styles.rowCompact]}>
          <ModeCard
            mode={rankedMode}
            theme={theme}
            cardMinHeight={squareHeight}
            compact={compact}
            entranceAnim={entranceAnims?.[0]}
            onPress={() => onSelectMode(rankedMode)}
          />
          <ModeCard
            mode={freePracticeMode}
            theme={theme}
            cardMinHeight={squareHeight}
            compact={compact}
            entranceAnim={entranceAnims?.[1]}
            onPress={() => onSelectMode(freePracticeMode)}
          />
        </View>
      </View>

      {/* Category 2: Tests */}
      <View style={styles.categoryGroup}>
        <SectionSpecHeader
          label="TESTS"
          readout="+2 / −0.5"
          theme={theme}
        />
        <View style={[styles.row, compact && styles.rowCompact]}>
          <ModeCard
            mode={miniMockMode}
            theme={theme}
            cardMinHeight={squareHeight}
            compact={compact}
            entranceAnim={entranceAnims?.[2]}
            onPress={() => onSelectMode(miniMockMode)}
          />
          <ModeCard
            mode={rapidMockMode}
            theme={theme}
            cardMinHeight={squareHeight}
            compact={compact}
            entranceAnim={entranceAnims?.[3]}
            onPress={() => onSelectMode(rapidMockMode)}
          />
        </View>
      </View>

      {/* Category 3: Speed Maths */}
      <View style={styles.categoryGroup}>
        <SectionSpecHeader
          label="SPEED MATHS"
          readout={blitzReadout}
          accentColor={theme.accentWarm}
          theme={theme}
        />
        <ModeCard
          mode={calcBlitzMode}
          theme={theme}
          cardMinHeight={blitzHeight}
          compact={compact}
          fullWidth
          entranceAnim={entranceAnims?.[4]}
          onPress={() => onSelectMode(calcBlitzMode)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionWrap: {
    width: '100%',
    maxWidth: 420,
    gap: 16,
  },
  sectionWrapCompact: {
    gap: 12,
  },
  categoryGroup: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  sectionRule: {
    flex: 1,
    height: 1,
  },
  sectionReadout: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
    opacity: 0.85,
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
  fullSlot: {
    width: '100%',
  },
  keyWell: {
    borderRadius: 25,
    paddingBottom: 5.5,
  },
  keyWellCompact: {
    borderRadius: 21,
    paddingBottom: 4.5,
  },
  card: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 15,
    paddingVertical: 15,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  cardWide: {
    paddingHorizontal: 18,
    paddingVertical: 16,
  },
  cardCompact: {
    borderRadius: 20,
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  markSquareRight: {
    position: 'absolute',
    top: 22,
    right: -6,
  },
  markBlitzRight: {
    position: 'absolute',
    top: 5,
    right: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 16,
    zIndex: 2,
  },
  eyebrowText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    lineHeight: 13,
    letterSpacing: 1.0,
  },
  bottomBlock: {
    gap: 10,
    zIndex: 2,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    lineHeight: 20.5,
    letterSpacing: -0.4,
  },
  cardTitleWide: {
    fontSize: 19,
    lineHeight: 23,
  },
  cardTitleCompact: {
    fontSize: 15,
    lineHeight: 18.5,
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
