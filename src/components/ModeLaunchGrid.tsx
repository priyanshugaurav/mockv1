import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, Ellipse, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

const KNIGHT_IMG = require('../../assets/knight.png');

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
    eyebrow: 'NO ELO',
    ctaLabel: 'Play',
    kicker: 'SOLO & GROUP · NO ELO',
  },
  {
    id: 'mini-mock',
    title: '15m Mini Mock',
    eyebrow: '+ELO · 25 Qs',
    ctaLabel: 'Start',
    kicker: 'TIER 1 TIMER · 15 MIN',
  },
  {
    id: 'rapid-mock',
    title: '5m Rapid Mock',
    eyebrow: '+ELO · 10 Qs',
    ctaLabel: 'Start',
    kicker: 'RAPID MOCK · 5 MIN',
  },
  {
    id: 'calc-blitz',
    title: 'Calc Blitz',
    eyebrow: 'NO ELO · SPEED',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
];

interface ModePalette {
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  title: string;
  sub: string;
  accent: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
}

function getModePalette(id: PracticeModeId, theme: ThemePalette): ModePalette {
  const dark = theme.isDark;

  // 1. Ranked PYQ — Warm Parchment Hero with Terracotta competitive accent
  if (id === 'ranked-drill') {
    return dark
      ? {
          bg: '#F2EDE4',
          ledge: '#B2A696',
          border: '#E1D9CC',
          bevel: '#FFFFFF',
          title: '#161316',
          sub: '#625951',
          accent: '#A8483E',
          pillBg: 'rgba(168, 72, 62, 0.13)',
          pillText: '#9E3E34',
          pillBorder: 'rgba(168, 72, 62, 0.28)',
        }
      : {
          bg: '#1D1A18',
          ledge: '#090807',
          border: '#35302B',
          bevel: '#504943',
          title: '#FAF6F0',
          sub: '#B3AAA0',
          accent: '#E07A6E',
          pillBg: 'rgba(224, 122, 110, 0.18)',
          pillText: '#EB978D',
          pillBorder: 'rgba(224, 122, 110, 0.34)',
        };
  }

  // 2. 15m Mini Mock — Deep Exam Crimson (real Tier-1 CBT pressure)
  if (id === 'mini-mock') {
    return dark
      ? {
          bg: '#211417',
          ledge: '#10090B',
          border: 'rgba(224, 110, 100, 0.34)',
          bevel: 'rgba(224, 110, 100, 0.42)',
          title: '#FCF3F2',
          sub: '#BC9996',
          accent: '#E06E64',
          pillBg: 'rgba(224, 110, 100, 0.16)',
          pillText: '#F09A92',
          pillBorder: 'rgba(224, 110, 100, 0.34)',
        }
      : {
          bg: '#FBEFED',
          ledge: '#D8BCB7',
          border: 'rgba(184, 71, 53, 0.26)',
          bevel: '#FFFFFF',
          title: '#2C1816',
          sub: '#7E5A56',
          accent: '#B84735',
          pillBg: 'rgba(184, 71, 53, 0.1)',
          pillText: '#9E3A2B',
          pillBorder: 'rgba(184, 71, 53, 0.24)',
        };
  }

  // 3. 5m Rapid Mock — Deep Electric Slate Cobalt (fast lightning warm-up)
  if (id === 'rapid-mock') {
    return dark
      ? {
          bg: '#121926',
          ledge: '#080C14',
          border: 'rgba(109, 162, 255, 0.34)',
          bevel: 'rgba(109, 162, 255, 0.42)',
          title: '#F0F5FF',
          sub: '#95A9C8',
          accent: '#6DA2FF',
          pillBg: 'rgba(109, 162, 255, 0.16)',
          pillText: '#9BC1FF',
          pillBorder: 'rgba(109, 162, 255, 0.34)',
        }
      : {
          bg: '#EDF3FC',
          ledge: '#BFCDE3',
          border: 'rgba(47, 95, 214, 0.24)',
          bevel: '#FFFFFF',
          title: '#152036',
          sub: '#526584',
          accent: '#2F5FD6',
          pillBg: 'rgba(47, 95, 214, 0.1)',
          pillText: '#254DB0',
          pillBorder: 'rgba(47, 95, 214, 0.24)',
        };
  }

  // 4. Free Practice — Deep Botanical Sage-Emerald (calm social study room)
  if (id === 'practice') {
    return dark
      ? {
          bg: '#121E1A',
          ledge: '#08100D',
          border: 'rgba(79, 179, 128, 0.32)',
          bevel: 'rgba(79, 179, 128, 0.4)',
          title: '#EFFAF4',
          sub: '#8EB3A3',
          accent: '#4FB380',
          pillBg: 'rgba(79, 179, 128, 0.15)',
          pillText: '#7AD4A6',
          pillBorder: 'rgba(79, 179, 128, 0.32)',
        }
      : {
          bg: '#EDF7F2',
          ledge: '#BAD5C7',
          border: 'rgba(45, 110, 82, 0.24)',
          bevel: '#FFFFFF',
          title: '#13261E',
          sub: '#4E7060',
          accent: '#2D6E52',
          pillBg: 'rgba(45, 110, 82, 0.1)',
          pillText: '#245B43',
          pillBorder: 'rgba(45, 110, 82, 0.24)',
        };
  }

  // 5. Calc Blitz — Deep Espresso Signal Amber (Braun/Matiks arcade speed)
  return dark
    ? {
        bg: '#211A10',
        ledge: '#100C07',
        border: 'rgba(240, 173, 58, 0.36)',
        bevel: 'rgba(240, 173, 58, 0.44)',
        title: '#FFF8EC',
        sub: '#BCAA8A',
        accent: '#F0AD3A',
        pillBg: 'rgba(240, 173, 58, 0.16)',
        pillText: '#F6C66F',
        pillBorder: 'rgba(240, 173, 58, 0.34)',
      }
    : {
        bg: '#FCF4E4',
        ledge: '#DCC8A4',
        border: 'rgba(201, 123, 14, 0.26)',
        bevel: '#FFFFFF',
        title: '#2A1F0D',
        sub: '#7D6740',
        accent: '#C97B0E',
        pillBg: 'rgba(201, 123, 14, 0.11)',
        pillText: '#9F6008',
        pillBorder: 'rgba(201, 123, 14, 0.26)',
      };
}

/**
 * Rich, meaningful, zero-gradient flat illustrations that literally depict
 * what each mode IS — fast 60fps rendering with unmistakable personality.
 */
function ModeScene({
  id,
  palette,
  isDark,
}: {
  id: PracticeModeId;
  palette: ModePalette;
  isDark: boolean;
}) {
  // 1. 15m Mini Mock — Mini CBT Exam Palette with 15:00 digital header & colored bubbles
  if (id === 'mini-mock') {
    const sheetBg = isDark ? '#2D1B1F' : '#FFFFFF';
    const sheetStroke = isDark ? 'rgba(224,110,100,0.4)' : 'rgba(184,71,53,0.28)';
    const bubbles = [
      '#4FB380', '#4FB380', '#E8A530', '#4FB380',
      '#4FB380', '#E06E64', '#4FB380', 'idle',
      'idle', '#E8A530', 'idle', 'idle',
    ];
    return (
      <Svg
        width={68}
        height={64}
        viewBox="0 0 68 64"
        style={styles.sceneSquare}
        pointerEvents="none"
      >
        <G rotation={-6} origin="34, 34">
          {/* Exam sheet shadow */}
          <Rect x={10} y={10} width={50} height={50} rx={8} fill="#000000" fillOpacity={0.22} />
          {/* CBT sheet */}
          <Rect x={10} y={7} width={50} height={50} rx={8} fill={sheetBg} stroke={sheetStroke} strokeWidth={1.1} />
          {/* Top timer bar */}
          <Rect x={15} y={12} width={40} height={12} rx={3.5} fill={palette.accent} fillOpacity={0.22} />
          <SvgText
            x={35}
            y={21}
            fontSize="8.5"
            fontWeight="800"
            fill={palette.accent}
            textAnchor="middle"
          >
            15:00
          </SvgText>
          {/* 4x3 miniature CBT status grid */}
          {bubbles.map((fill, idx) => {
            const col = idx % 4;
            const row = Math.floor(idx / 4);
            const isIdle = fill === 'idle';
            return (
              <Rect
                key={idx}
                x={16 + col * 10}
                y={29 + row * 8.5}
                width={7.5}
                height={6}
                rx={1.8}
                fill={isIdle ? (isDark ? 'rgba(255,255,255,0.1)' : 'rgba(30,27,24,0.1)') : fill}
                fillOpacity={isIdle ? 1 : 0.88}
              />
            );
          })}
        </G>
      </Svg>
    );
  }

  // 2. 5m Rapid Mock — Digital cobalt sprint stopwatch with sweeping arc & bolt
  if (id === 'rapid-mock') {
    const faceBg = isDark ? '#1A2438' : '#FFFFFF';
    return (
      <Svg
        width={68}
        height={64}
        viewBox="0 0 68 64"
        style={styles.sceneSquare}
        pointerEvents="none"
      >
        <G rotation={8} origin="34, 34">
          {/* Speed motion lines */}
          <Line x1={2} y1={24} x2={11} y2={24} stroke={palette.accent} strokeOpacity={0.5} strokeWidth={1.8} strokeLinecap="round" />
          <Line x1={0} y1={33} x2={9} y2={33} stroke={palette.accent} strokeOpacity={0.32} strokeWidth={1.6} strokeLinecap="round" />
          <Line x1={4} y1={42} x2={12} y2={42} stroke={palette.accent} strokeOpacity={0.45} strokeWidth={1.6} strokeLinecap="round" />
          {/* Top crown button */}
          <Rect x={32} y={4} width={10} height={4.5} rx={2} fill={palette.accent} fillOpacity={0.85} />
          <Rect x={35} y={8} width={4} height={4} fill={palette.accent} fillOpacity={0.55} />
          {/* Shadow */}
          <Circle cx={37} cy={36} r={22} fill="#000000" fillOpacity={0.22} />
          {/* Watch face */}
          <Circle
            cx={37}
            cy={33}
            r={22}
            fill={faceBg}
            stroke={palette.accent}
            strokeOpacity={0.5}
            strokeWidth={1.3}
          />
          {/* Sweeping timer ring */}
          <Path
            d="M37 15 A18 18 0 1 1 20.5 40"
            fill="none"
            stroke={palette.accent}
            strokeWidth={2.8}
            strokeLinecap="round"
          />
          <SvgText
            x={37}
            y={36.5}
            fontSize="10.5"
            fontWeight="800"
            fill={palette.title}
            textAnchor="middle"
          >
            5:00
          </SvgText>
        </G>
      </Svg>
    );
  }

  // 3. Free Practice — Study Room #142 peer avatar bubbles + live dot + chat pill
  if (id === 'practice') {
    const bubbleStroke = isDark ? '#121E1A' : '#EDF7F2';
    const peers = [
      { cx: 18, cy: 36, ch: 'A', bg: '#4FB380' },
      { cx: 34, cy: 36, ch: 'M', bg: '#3E8F6B' },
      { cx: 50, cy: 36, ch: 'R', bg: '#2B6E52' },
    ];
    return (
      <Svg
        width={68}
        height={64}
        viewBox="0 0 68 64"
        style={styles.sceneSquare}
        pointerEvents="none"
      >
        {/* Chat bubble floating above peers */}
        <Rect
          x={14}
          y={7}
          width={40}
          height={18}
          rx={7}
          fill={isDark ? '#1F332B' : '#FFFFFF'}
          stroke={palette.accent}
          strokeOpacity={0.45}
          strokeWidth={1.1}
        />
        <Path
          d="M28 25 L33 25 L26 30 Z"
          fill={isDark ? '#1F332B' : '#FFFFFF'}
          stroke={palette.accent}
          strokeOpacity={0.45}
          strokeWidth={1}
        />
        <Circle cx={26} cy={16} r={2.2} fill={palette.accent} />
        <SvgText
          x={40}
          y={19}
          fontSize="7.8"
          fontWeight="800"
          fill={palette.title}
          textAnchor="middle"
        >
          #142
        </SvgText>

        {/* Overlapping peer avatar circles */}
        {peers.map((p) => (
          <G key={p.ch}>
            <Circle
              cx={p.cx}
              cy={p.cy + 8}
              r={11}
              fill={p.bg}
              stroke={bubbleStroke}
              strokeWidth={2}
            />
            <SvgText
              x={p.cx}
              y={p.cy + 11.5}
              fontSize="9.5"
              fontWeight="800"
              fill="#F2FAF6"
              textAnchor="middle"
            >
              {p.ch}
            </SvgText>
          </G>
        ))}

        {/* Small emerald live indicator dot */}
        <Circle
          cx={58}
          cy={35}
          r={4}
          fill="#4FB380"
          stroke={bubbleStroke}
          strokeWidth={1.8}
        />
      </Svg>
    );
  }

  // 4. Calc Blitz — Tilted pocket numpad with real digits & glowing amber + key
  const keys = ['7', '8', '9', '4', '+', '6', '1', '2', '3'];
  const padBg = isDark ? '#2B2214' : '#FFFFFF';
  return (
    <Svg
      width={68}
      height={64}
      viewBox="0 0 68 64"
      style={styles.sceneSquare}
      pointerEvents="none"
    >
      <G rotation={-9} origin="34, 34">
        <Rect x={10} y={8} width={50} height={52} rx={8.5} fill="#000000" fillOpacity={0.22} />
        <Rect
          x={10}
          y={5}
          width={50}
          height={52}
          rx={8.5}
          fill={padBg}
          stroke={palette.accent}
          strokeOpacity={0.44}
          strokeWidth={1.1}
        />
        {keys.map((label, idx) => {
          const r = Math.floor(idx / 3);
          const c = idx % 3;
          const isOp = label === '+';
          const x = 15 + c * 14;
          const y = 11 + r * 14;
          return (
            <G key={`${r}-${c}`}>
              <Rect
                x={x}
                y={y}
                width={12}
                height={12}
                rx={3}
                fill={
                  isOp
                    ? palette.accent
                    : isDark
                      ? 'rgba(255,255,255,0.09)'
                      : 'rgba(30,27,24,0.07)'
                }
              />
              <SvgText
                x={x + 6}
                y={y + 9}
                fontSize={isOp ? '10' : '7.5'}
                fontWeight="800"
                fill={isOp ? '#141215' : palette.title}
                textAnchor="middle"
              >
                {label}
              </SvgText>
            </G>
          );
        })}
      </G>
    </Svg>
  );
}

const MODE_SUBTITLES: Record<PracticeModeId, string> = {
  'ranked-drill': 'Official Tier-1 PYQs · Climb every answer',
  practice: 'Solo or Room #142',
  'mini-mock': '+2 / −0.5 timer',
  'rapid-mock': 'Quick sprint',
  'calc-blitz': '60s numpad rush',
};

interface ModeCardProps {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  minHeight: number;
  compact: boolean;
  subtitleOverride?: string;
  badgeOverride?: string;
  onPress: () => void;
}

const SquareModeCard = React.memo(function SquareModeCard({
  mode,
  theme,
  minHeight,
  compact,
  subtitleOverride,
  badgeOverride,
  onPress,
}: ModeCardProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const palette = getModePalette(mode.id, theme);

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View style={styles.halfSlot}>
      <View style={[styles.keyWell, { backgroundColor: palette.ledge }]}>
        <Animated.View style={{ transform: [{ translateY }] }}>
          <Pressable
            onPressIn={() => {
              hapticLight();
              Animated.timing(pressAnim, {
                toValue: 1,
                duration: 40,
                easing: Easing.out(Easing.quad),
                useNativeDriver: true,
              }).start();
            }}
            onPressOut={() => {
              Animated.spring(pressAnim, {
                toValue: 0,
                damping: 12,
                stiffness: 380,
                useNativeDriver: true,
              }).start();
            }}
            onPress={() => {
              hapticMedium();
              onPress();
            }}
            style={[
              styles.squareCard,
              compact && styles.squareCardCompact,
              {
                minHeight,
                backgroundColor: palette.bg,
                borderColor: palette.border,
                borderTopColor: palette.bevel,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${mode.title}. ${badgeOverride ?? mode.eyebrow}`}
          >
            <View style={styles.squareTopRow}>
              <Text
                style={[
                  styles.pill,
                  {
                    color: palette.pillText,
                    backgroundColor: palette.pillBg,
                    borderColor: palette.pillBorder,
                  },
                ]}
                numberOfLines={1}
              >
                {badgeOverride ?? mode.eyebrow}
              </Text>
            </View>

            <View style={styles.sceneStage}>
              <ModeScene id={mode.id} palette={palette} isDark={theme.isDark} />
            </View>

            <View style={styles.squareBottom}>
              <Text
                style={[
                  styles.cardTitle,
                  compact && styles.cardTitleCompact,
                  { color: palette.title },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.86}
              >
                {mode.title}
              </Text>
              <Text
                style={[styles.cardSub, { color: palette.sub }]}
                numberOfLines={1}
              >
                {subtitleOverride ?? MODE_SUBTITLES[mode.id]}
              </Text>
            </View>
          </Pressable>
        </Animated.View>
      </View>
    </View>
  );
});

const RankedHeroCard = React.memo(function RankedHeroCard({
  mode,
  theme,
  compact,
  liveElo,
  onPress,
}: {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  compact: boolean;
  liveElo?: number;
  onPress: () => void;
}) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const palette = getModePalette('ranked-drill', theme);

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View style={[styles.keyWell, { backgroundColor: palette.ledge }]}>
      <Animated.View style={{ transform: [{ translateY }] }}>
        <Pressable
          onPressIn={() => {
            hapticLight();
            Animated.timing(pressAnim, {
              toValue: 1,
              duration: 40,
              easing: Easing.out(Easing.quad),
              useNativeDriver: true,
            }).start();
          }}
          onPressOut={() => {
            Animated.spring(pressAnim, {
              toValue: 0,
              damping: 12,
              stiffness: 380,
              useNativeDriver: true,
            }).start();
          }}
          onPress={() => {
            hapticMedium();
            onPress();
          }}
          style={[
            styles.heroCard,
            compact && styles.heroCardCompact,
            {
              backgroundColor: palette.bg,
              borderColor: palette.border,
              borderTopColor: palette.bevel,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Ranked PYQ. Affects your Elo rating. ${typeof liveElo === 'number' ? liveElo : ''}`}
        >
          {/* Left Copy */}
          <View style={styles.heroLeft}>
            <View style={styles.heroBadgeRow}>
              <Text
                style={[
                  styles.pill,
                  {
                    color: palette.pillText,
                    backgroundColor: palette.pillBg,
                    borderColor: palette.pillBorder,
                  },
                ]}
              >
                +ELO · RATED
              </Text>
              {typeof liveElo === 'number' ? (
                <Text style={[styles.heroElo, { color: palette.accent }]}>
                  {liveElo.toLocaleString('en-US')}
                </Text>
              ) : null}
            </View>

            <View style={styles.heroTextBlock}>
              <Text
                style={[
                  styles.heroTitle,
                  compact && styles.heroTitleCompact,
                  { color: palette.title },
                ]}
              >
                {mode.title}
              </Text>
              <Text
                style={[styles.heroSub, { color: palette.sub }]}
                numberOfLines={1}
              >
                {MODE_SUBTITLES['ranked-drill']}
              </Text>
            </View>
          </View>

          {/* Right Real Knitted Knight Standing on #1 Pedestal */}
          <View style={styles.heroArt} pointerEvents="none">
            <Svg
              width={92}
              height={32}
              viewBox="0 0 92 32"
              style={styles.pedestalSvg}
            >
              <Ellipse cx={46} cy={22} rx={34} ry={7} fill={palette.accent} fillOpacity={0.22} />
              <Rect x={24} y={16} width={44} height={11} rx={3.5} fill={palette.accent} fillOpacity={0.92} />
              <SvgText
                x={46}
                y={24.5}
                fontSize="8"
                fontWeight="800"
                fill="#FAF6F0"
                textAnchor="middle"
              >
                #1
              </SvgText>
            </Svg>
            <Image
              source={KNIGHT_IMG}
              resizeMode="contain"
              style={[
                styles.heroKnight,
                compact && styles.heroKnightCompact,
              ]}
            />
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
});

interface ModeLaunchGridProps {
  onSelectMode: (mode: PracticeModeCardMeta) => void;
  theme: ThemePalette;
  cardMinHeight?: number;
  compact?: boolean;
  showEyebrow?: boolean;
  liveElo?: number;
  blitzLevel?: number;
  blitzBestQpm?: number;
}

/**
 * High-personality 1 + 2 + 2 Game Lobby Grid:
 * - Hero: Ranked PYQ (Warm Parchment + real Knitted Knight on #1 pedestal)
 * - Row 2 (Tests · +Elo): 15m Mini Mock (Crimson CBT grid) | 5m Rapid Mock (Cobalt stopwatch)
 * - Row 3 (Chill & Speed · No Elo): Free Practice (Emerald Room #142) | Calc Blitz (Amber numpad)
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  compact = false,
  liveElo,
  blitzLevel,
  blitzBestQpm,
}: ModeLaunchGridProps) {
  const rankedMode = PRACTICE_MODES[0];
  const freePracticeMode = PRACTICE_MODES[1];
  const miniMockMode = PRACTICE_MODES[2];
  const rapidMockMode = PRACTICE_MODES[3];
  const calcBlitzMode = PRACTICE_MODES[4];

  const squareH = compact ? 128 : 146;

  const blitzSub =
    blitzBestQpm && blitzBestQpm > 0
      ? `PB ${blitzBestQpm}/m · LV ${blitzLevel ?? 1}`
      : '60s numpad rush';

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {/* Hero: Competitive Climb */}
      <RankedHeroCard
        mode={rankedMode}
        theme={theme}
        compact={compact}
        liveElo={liveElo}
        onPress={() => onSelectMode(rankedMode)}
      />

      {/* Row 2: Timed Mocks (+Elo) */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          TIMED MOCKS · +ELO
        </Text>
        <View style={styles.row}>
          <SquareModeCard
            mode={miniMockMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            badgeOverride="25 Qs"
            onPress={() => onSelectMode(miniMockMode)}
          />
          <SquareModeCard
            mode={rapidMockMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            badgeOverride="10 Qs"
            onPress={() => onSelectMode(rapidMockMode)}
          />
        </View>
      </View>

      {/* Row 3: Chill & Speed (No Elo) */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          CHILL & SPEED · NO ELO
        </Text>
        <View style={styles.row}>
          <SquareModeCard
            mode={freePracticeMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            badgeOverride="ROOM #142"
            onPress={() => onSelectMode(freePracticeMode)}
          />
          <SquareModeCard
            mode={calcBlitzMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            badgeOverride="SPEED MATH"
            subtitleOverride={blitzSub}
            onPress={() => onSelectMode(calcBlitzMode)}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    maxWidth: 420,
    gap: 14,
  },
  wrapCompact: {
    gap: 11,
  },
  section: {
    gap: 7,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.35,
    paddingHorizontal: 3,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  halfSlot: {
    flex: 1,
  },
  keyWell: {
    borderRadius: 21,
    paddingBottom: 4.5,
  },

  /* Hero Card */
  heroCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    minHeight: 114,
    paddingLeft: 17,
    paddingRight: 10,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  heroCardCompact: {
    minHeight: 98,
    paddingVertical: 11,
  },
  heroLeft: {
    flex: 1,
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    gap: 10,
    paddingRight: 6,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroElo: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  heroTextBlock: {
    gap: 2,
  },
  heroTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.6,
    lineHeight: 26,
  },
  heroTitleCompact: {
    fontSize: 19.5,
    lineHeight: 23,
  },
  heroSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  heroArt: {
    width: 96,
    height: 88,
    alignItems: 'center',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  pedestalSvg: {
    position: 'absolute',
    bottom: -4,
  },
  heroKnight: {
    width: 80,
    height: 80,
    marginBottom: 8,
  },
  heroKnightCompact: {
    width: 68,
    height: 68,
    marginBottom: 7,
  },

  /* Square Mode Cards */
  squareCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 13,
    paddingTop: 12,
    paddingBottom: 12,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  squareCardCompact: {
    borderRadius: 18,
    paddingHorizontal: 11,
    paddingTop: 10,
    paddingBottom: 10,
  },
  squareTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  pill: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.7,
    paddingHorizontal: 7.5,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    overflow: 'hidden',
    fontVariant: ['tabular-nums'],
  },
  sceneStage: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  sceneSquare: {
    alignSelf: 'center',
  },
  squareBottom: {
    gap: 1.5,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    lineHeight: 20,
    letterSpacing: -0.4,
  },
  cardTitleCompact: {
    fontSize: 15,
    lineHeight: 18,
  },
  cardSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
});
