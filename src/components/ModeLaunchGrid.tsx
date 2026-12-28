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
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { ArrowRightIcon } from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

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
  subtitle?: string;
  ctaLabel: string;
  kicker: string;
  isPrimary?: boolean;
}

export const PRACTICE_MODES: PracticeModeCardMeta[] = [
  {
    id: 'ranked-drill',
    title: 'Ranked PYQ',
    eyebrow: '+ELO · RATED ARENA',
    subtitle: 'Every solve shifts your Elo rating',
    ctaLabel: 'Climb',
    kicker: 'RATED PYQ · ELO ENABLED',
    isPrimary: true,
  },
  {
    id: 'practice',
    title: 'Free Practice',
    eyebrow: 'NO ELO · SOLO & GROUP',
    subtitle: 'Zero rating risk · chill & room chat',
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
    eyebrow: 'SPEED TEST · 10 Qs',
    ctaLabel: 'Start',
    kicker: 'RAPID MOCK · 5 MIN',
  },
  {
    id: 'calc-blitz',
    title: 'Calc Blitz',
    eyebrow: '60S NUMPAD · AUTO-SUBMIT',
    subtitle: 'Mental speed & combo multiplier',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
];

interface KeycapPalette {
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  pillBg: string;
  pillLedge: string;
  pillBorder: string;
  pillText: string;
}

function getKeycapPalette(
  id: PracticeModeId,
  theme: ThemePalette
): KeycapPalette {
  const dark = theme.isDark;

  // Main Hero: high-contrast inverted parchment (Dark) / obsidian ink (Light)
  if (id === 'ranked-drill') {
    return dark
      ? {
          bg: '#EFECE6',
          ledge: '#B7AEA0',
          border: '#E2DBD0',
          bevel: '#FFFFFF',
          title: '#141215',
          subtitle: '#575049',
          eyebrow: theme.accentCrimson,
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
          subtitle: '#B8B0A6',
          eyebrow: '#D47B71',
          pillBg: '#FAF8F4',
          pillLedge: '#C7BEB2',
          pillBorder: '#FFFFFF',
          pillText: '#1E1B18',
        };
  }

  const baseDark: KeycapPalette = {
    bg: '#1D1C22',
    ledge: '#0C0B0F',
    border: '#2E2C36',
    bevel: '#3E3B48',
    title: '#F7F5F2',
    subtitle: '#8D8781',
    eyebrow: '#9A948E',
    pillBg: '#2A2831',
    pillLedge: '#131217',
    pillBorder: '#3B3844',
    pillText: '#F7F5F2',
  };

  const baseLight: KeycapPalette = {
    bg: '#F7F3ED',
    ledge: '#CBC2B6',
    border: '#DDD5C9',
    bevel: '#FFFFFF',
    title: '#1E1B18',
    subtitle: '#78716C',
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
      border: dark
        ? 'rgba(229, 169, 60, 0.24)'
        : 'rgba(180, 120, 20, 0.22)',
    };
  }

  if (id === 'practice') {
    const sage = dark ? '#56B881' : '#2E7D4F';
    return {
      ...base,
      eyebrow: sage,
      border: dark
        ? 'rgba(86, 184, 129, 0.22)'
        : 'rgba(46, 125, 79, 0.2)',
    };
  }

  if (id === 'mini-mock') {
    return {
      ...base,
      eyebrow: theme.accentCrimson,
      border: dark
        ? 'rgba(196, 98, 88, 0.26)'
        : 'rgba(168, 88, 79, 0.22)',
    };
  }

  if (id === 'rapid-mock') {
    const steel = dark ? '#7EA6D6' : '#3E6594';
    return {
      ...base,
      eyebrow: steel,
      border: dark
        ? 'rgba(126, 166, 214, 0.24)'
        : 'rgba(62, 101, 148, 0.2)',
    };
  }

  return base;
}

/**
 * Restrained Braun/Swiss-inspired embossed geometric & typographic marks.
 */
function CardMark({
  id,
  theme,
}: {
  id: PracticeModeId;
  theme: ThemePalette;
}) {
  if (id === 'ranked-drill') {
    const ink = theme.isDark ? '#141215' : '#FAF8F4';
    return (
      <Svg
        width={132}
        height={118}
        viewBox="0 0 132 118"
        style={styles.markHeroRight}
        pointerEvents="none"
      >
        {/* Ascending Elo Rank Ladder */}
        <Rect
          x={14}
          y={72}
          width={12}
          height={24}
          rx={3}
          fill={ink}
          fillOpacity={0.08}
        />
        <Rect
          x={31}
          y={58}
          width={12}
          height={38}
          rx={3}
          fill={ink}
          fillOpacity={0.12}
        />
        <Rect
          x={48}
          y={42}
          width={12}
          height={54}
          rx={3}
          fill={theme.accentCrimson}
          fillOpacity={0.28}
          stroke={theme.accentCrimson}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
        {/* Precision Elo Target Dial */}
        <Circle
          cx={92}
          cy={48}
          r={29}
          fill="none"
          stroke={ink}
          strokeOpacity={0.12}
          strokeWidth={1.5}
        />
        <Circle
          cx={92}
          cy={48}
          r={18}
          fill="none"
          stroke={theme.accentCrimson}
          strokeOpacity={0.48}
          strokeWidth={1.7}
        />
        <Circle
          cx={92}
          cy={48}
          r={5.5}
          fill={theme.accentCrimson}
          fillOpacity={0.82}
        />
        <Path
          d="M92 12 L92 22 M92 74 L92 84 M56 48 L66 48 M118 48 L128 48"
          stroke={ink}
          strokeOpacity={0.2}
          strokeWidth={1.5}
          strokeLinecap="round"
        />
      </Svg>
    );
  }

  if (id === 'practice') {
    const ink = theme.isDark ? '#F7F5F2' : '#1E1B18';
    const sage = theme.isDark ? '#56B881' : '#2E7D4F';
    return (
      <Svg
        width={106}
        height={92}
        viewBox="0 0 106 92"
        style={styles.markInlineRight}
        pointerEvents="none"
      >
        <G rotation={-11} origin="48, 46">
          <Rect
            x={18}
            y={18}
            width={38}
            height={48}
            rx={7}
            fill="none"
            stroke={ink}
            strokeOpacity={0.14}
            strokeWidth={1.3}
          />
        </G>
        <G rotation={-3} origin="56, 46">
          <Rect
            x={30}
            y={16}
            width={40}
            height={50}
            rx={7}
            fill={theme.isDark ? '#1D1C22' : '#F7F3ED'}
            stroke={ink}
            strokeOpacity={0.24}
            strokeWidth={1.4}
          />
          <Circle cx={40} cy={27} r={3} fill={sage} fillOpacity={0.85} />
          <Line
            x1={47}
            y1={27}
            x2={61}
            y2={27}
            stroke={sage}
            strokeOpacity={0.6}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Line
            x1={38}
            y1={37}
            x2={62}
            y2={37}
            stroke={ink}
            strokeOpacity={0.28}
            strokeWidth={1.7}
            strokeLinecap="round"
          />
          <Line
            x1={38}
            y1={45}
            x2={56}
            y2={45}
            stroke={ink}
            strokeOpacity={0.16}
            strokeWidth={1.5}
            strokeLinecap="round"
          />
          <Rect
            x={38}
            y={52}
            width={11}
            height={6}
            rx={2}
            fill={sage}
            fillOpacity={0.22}
          />
          <Rect
            x={52}
            y={52}
            width={11}
            height={6}
            rx={2}
            fill={ink}
            fillOpacity={0.1}
          />
        </G>
      </Svg>
    );
  }

  if (id === 'mini-mock') {
    const ink = theme.isDark ? '#F7F5F2' : '#1E1B18';
    const cx = 60;
    const cy = 34;
    return (
      <Svg
        width={102}
        height={94}
        viewBox="0 0 102 94"
        style={styles.markTopRight}
        pointerEvents="none"
      >
        <Circle
          cx={cx}
          cy={cy}
          r={22}
          fill="none"
          stroke={ink}
          strokeOpacity={0.09}
          strokeWidth={1}
        />
        {Array.from({ length: 16 }, (_, idx) => {
          const ang = ((idx / 16) * 360 - 90) * (Math.PI / 180);
          const isQuarter = idx % 4 === 0;
          const rIn = isQuarter ? 25 : 28.5;
          const rOut = 34;
          return (
            <Line
              key={`tk-${idx}`}
              x1={cx + Math.cos(ang) * rIn}
              y1={cy + Math.sin(ang) * rIn}
              x2={cx + Math.cos(ang) * rOut}
              y2={cy + Math.sin(ang) * rOut}
              stroke={ink}
              strokeOpacity={isQuarter ? 0.34 : 0.14}
              strokeWidth={isQuarter ? 1.9 : 1.1}
              strokeLinecap="round"
            />
          );
        })}
        <Path
          d="M60 0 A34 34 0 0 1 94 34"
          stroke={theme.accentCrimson}
          strokeOpacity={0.82}
          strokeWidth={2.4}
          strokeLinecap="round"
          fill="none"
        />
        <Line
          x1={cx}
          y1={cy}
          x2={cx + 15}
          y2={cy}
          stroke={theme.accentCrimson}
          strokeOpacity={0.75}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Circle cx={cx} cy={cy} r={2.8} fill={theme.accentCrimson} />
      </Svg>
    );
  }

  if (id === 'rapid-mock') {
    const steel = theme.isDark ? '#7EA6D6' : '#3E6594';
    const ink = theme.isDark
      ? 'rgba(247, 245, 242, 0.08)'
      : 'rgba(30, 27, 24, 0.07)';
    return (
      <>
        <Svg
          width={96}
          height={86}
          viewBox="0 0 96 86"
          style={styles.markTopRight}
          pointerEvents="none"
        >
          <Path
            d="M42 14 A24 24 0 1 1 26 52"
            stroke={steel}
            strokeOpacity={0.34}
            strokeWidth={2}
            strokeLinecap="round"
            fill="none"
          />
          <Path
            d="M52 10 L46 24 L56 24 L49 38"
            stroke={steel}
            strokeOpacity={0.75}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
        <View style={styles.typoMarkWrap} pointerEvents="none">
          <Text style={[styles.typoMarkText, { color: ink }]}>5m</Text>
        </View>
      </>
    );
  }

  // Calc Blitz: 3x3 Braun pocket keypad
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
      style={styles.markInlineRight}
      pointerEvents="none"
    >
      <G rotation={-10} origin="52, 48">
        {keys.map((k) => {
          const x = 18 + k.c * 21;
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
                fillOpacity={k.accent ? 0.28 : 0.08}
              />
              <Rect
                x={x}
                y={y}
                width={16.5}
                height={16.5}
                rx={4.5}
                fill={theme.isDark ? '#1D1C22' : '#F7F3ED'}
                stroke={k.accent ? amber : ink}
                strokeOpacity={k.accent ? 0.85 : 0.2}
                strokeWidth={k.accent ? 1.4 : 1.0}
              />
            </G>
          );
        })}
      </G>
    </Svg>
  );
}

const KEY_TRAVEL_PX = 4;

interface ModeCardProps {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  cardMinHeight: number;
  compact?: boolean;
  layout?: 'horizontal' | 'square';
  entranceAnim?: Animated.Value;
  onPress: () => void;
}

function ModeCard({
  mode,
  theme,
  cardMinHeight,
  compact = false,
  layout = 'square',
  entranceAnim,
  onPress,
}: ModeCardProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const palette = getKeycapPalette(mode.id, theme);
  const isHorizontal = layout === 'horizontal';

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
      style={[
        isHorizontal ? styles.fullSlot : styles.cardSlot,
        entranceStyle,
      ]}
    >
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
              isHorizontal && styles.cardHorizontal,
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
            accessibilityLabel={`${mode.title}, ${mode.eyebrow}`}
          >
            <Image
              source={RUG_TEXTURE}
              resizeMode="cover"
              style={[
                StyleSheet.absoluteFill,
                { opacity: theme.isDark ? 0.04 : 0.025 },
              ]}
              pointerEvents="none"
            />
            <CardMark id={mode.id} theme={theme} />

            {isHorizontal ? (
              <View style={styles.horizontalInner}>
                <View style={styles.horizontalCopy}>
                  <View style={styles.eyebrowRow}>
                    <View
                      style={[
                        styles.eyebrowDot,
                        { backgroundColor: palette.eyebrow },
                      ]}
                    />
                    <Text
                      style={[styles.eyebrowText, { color: palette.eyebrow }]}
                      numberOfLines={1}
                    >
                      {mode.eyebrow}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.cardTitle,
                      mode.isPrimary && styles.heroTitle,
                      compact && styles.cardTitleCompact,
                      { color: palette.title },
                    ]}
                    numberOfLines={1}
                  >
                    {mode.title}
                  </Text>
                  {mode.subtitle ? (
                    <Text
                      style={[
                        styles.subtitleText,
                        { color: palette.subtitle },
                      ]}
                      numberOfLines={1}
                    >
                      {mode.subtitle}
                    </Text>
                  ) : null}
                </View>

                <View
                  style={[
                    styles.ctaPillLedge,
                    styles.ctaPillRight,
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
            ) : (
              <>
                <View style={styles.topRow}>
                  <View style={styles.eyebrowRow}>
                    <View
                      style={[
                        styles.eyebrowDot,
                        { backgroundColor: palette.eyebrow },
                      ]}
                    />
                    <Text
                      style={[styles.eyebrowText, { color: palette.eyebrow }]}
                      numberOfLines={1}
                    >
                      {mode.eyebrow}
                    </Text>
                  </View>
                </View>

                <View style={styles.bottomBlock}>
                  <Text
                    style={[
                      styles.cardTitle,
                      mode.isPrimary && styles.heroTitle,
                      compact && styles.cardTitleCompact,
                      { color: palette.title },
                    ]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {mode.title}
                  </Text>
                  {mode.subtitle ? (
                    <Text
                      style={[
                        styles.subtitleText,
                        { color: palette.subtitle },
                      ]}
                      numberOfLines={1}
                    >
                      {mode.subtitle}
                    </Text>
                  ) : null}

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
                        style={[
                          styles.ctaPillText,
                          { color: palette.pillText },
                        ]}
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
              </>
            )}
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
 * Categorized tactile keycap lobby:
 * 1. PYQ ARENA (Hero: Ranked PYQ with +Elo vs Free Practice without Elo)
 * 2. TESTS (15m Mini Mock & 5m Rapid Mock)
 * 3. SPEED MATHS (Calc Blitz)
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  cardMinHeight = 122,
  compact = false,
  entranceAnims,
}: ModeLaunchGridProps) {
  const rankedMode = PRACTICE_MODES[0];
  const freePracticeMode = PRACTICE_MODES[1];
  const miniMockMode = PRACTICE_MODES[2];
  const rapidMockMode = PRACTICE_MODES[3];
  const calcBlitzMode = PRACTICE_MODES[4];

  const heroHeight = compact ? 124 : 146;
  const practiceHeight = compact ? 88 : 102;
  const mockHeight = compact ? 118 : Math.max(cardMinHeight, 136);
  const blitzHeight = compact ? 92 : 106;

  return (
    <View style={[styles.sectionWrap, compact && styles.sectionWrapCompact]}>
      {/* Category 1: PYQ Arena (Elo vs Unrated) */}
      <View style={styles.categoryGroup}>
        <View style={styles.categoryHeaderRow}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            PYQ ARENA
          </Text>
          <Text style={[styles.categoryHint, { color: theme.textMuted }]}>
            RATED VS UNRATED
          </Text>
        </View>

        <ModeCard
          mode={rankedMode}
          theme={theme}
          cardMinHeight={heroHeight}
          compact={compact}
          layout="square"
          entranceAnim={entranceAnims?.[0]}
          onPress={() => onSelectMode(rankedMode)}
        />

        <ModeCard
          mode={freePracticeMode}
          theme={theme}
          cardMinHeight={practiceHeight}
          compact={compact}
          layout="horizontal"
          entranceAnim={entranceAnims?.[1]}
          onPress={() => onSelectMode(freePracticeMode)}
        />
      </View>

      {/* Category 2: Tests */}
      <View style={styles.categoryGroup}>
        <View style={styles.categoryHeaderRow}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            TESTS
          </Text>
          <Text style={[styles.categoryHint, { color: theme.textMuted }]}>
            +2 / −0.5 MARKING
          </Text>
        </View>

        <View style={[styles.row, compact && styles.rowCompact]}>
          <ModeCard
            mode={miniMockMode}
            theme={theme}
            cardMinHeight={mockHeight}
            compact={compact}
            layout="square"
            entranceAnim={entranceAnims?.[2]}
            onPress={() => onSelectMode(miniMockMode)}
          />
          <ModeCard
            mode={rapidMockMode}
            theme={theme}
            cardMinHeight={mockHeight}
            compact={compact}
            layout="square"
            entranceAnim={entranceAnims?.[3]}
            onPress={() => onSelectMode(rapidMockMode)}
          />
        </View>
      </View>

      {/* Category 3: Speed Maths */}
      <View style={styles.categoryGroup}>
        <View style={styles.categoryHeaderRow}>
          <Text style={[styles.sectionEyebrow, { color: theme.textMuted }]}>
            SPEED MATHS
          </Text>
          <Text style={[styles.categoryHint, { color: theme.textMuted }]}>
            MENTAL CALCULATION
          </Text>
        </View>

        <ModeCard
          mode={calcBlitzMode}
          theme={theme}
          cardMinHeight={blitzHeight}
          compact={compact}
          layout="horizontal"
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
    gap: 20,
  },
  sectionWrapCompact: {
    gap: 14,
  },
  categoryGroup: {
    gap: 11,
  },
  categoryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  categoryHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    opacity: 0.78,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 12,
  },
  rowCompact: {
    gap: 10,
  },
  cardSlot: {
    flex: 1,
  },
  fullSlot: {
    width: '100%',
  },
  keyWell: {
    borderRadius: 26,
    paddingBottom: 5.5,
  },
  keyWellCompact: {
    borderRadius: 22,
    paddingBottom: 4.5,
  },
  card: {
    width: '100%',
    borderRadius: 25,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 18,
    paddingVertical: 17,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  cardHorizontal: {
    justifyContent: 'center',
    paddingVertical: 16,
  },
  cardCompact: {
    borderRadius: 21,
    paddingHorizontal: 15,
    paddingVertical: 13,
  },
  horizontalInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    zIndex: 2,
  },
  horizontalCopy: {
    flex: 1,
    gap: 3,
  },
  markHeroRight: {
    position: 'absolute',
    top: 10,
    right: 6,
  },
  markTopRight: {
    position: 'absolute',
    top: 2,
    right: -2,
  },
  markInlineRight: {
    position: 'absolute',
    top: 4,
    right: 92,
    opacity: 0.85,
  },
  eyebrowRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  eyebrowDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  typoMarkWrap: {
    position: 'absolute',
    top: -8,
    right: 8,
  },
  typoMarkText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 64,
    lineHeight: 72,
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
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
    letterSpacing: 1.05,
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
  heroTitle: {
    fontSize: 20,
    lineHeight: 24,
  },
  cardTitleCompact: {
    fontSize: 15.5,
    lineHeight: 19,
  },
  subtitleText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    lineHeight: 16,
  },
  ctaPillLedge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingBottom: 2.5,
  },
  ctaPillRight: {
    alignSelf: 'center',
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
