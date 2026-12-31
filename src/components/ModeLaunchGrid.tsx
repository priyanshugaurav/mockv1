import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { ThemePalette } from '../theme/colors';
import { hapticLight, hapticMedium } from '../utils/haptics';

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
    eyebrow: '+Elo',
    ctaLabel: 'Climb',
    kicker: 'RATED PYQ · ELO ENABLED',
    isPrimary: true,
  },
  {
    id: 'practice',
    title: 'Free Practice',
    eyebrow: 'No Elo',
    ctaLabel: 'Play',
    kicker: 'SOLO & GROUP · NO ELO',
  },
  {
    id: 'mini-mock',
    title: '15m Mini Mock',
    eyebrow: '+Elo',
    ctaLabel: 'Start',
    kicker: 'TIER 1 TIMER · 15 MIN',
  },
  {
    id: 'rapid-mock',
    title: '5m Rapid Mock',
    eyebrow: '+Elo',
    ctaLabel: 'Start',
    kicker: 'RAPID MOCK · 5 MIN',
  },
  {
    id: 'calc-blitz',
    title: 'Calc Blitz',
    eyebrow: 'No Elo',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
];

interface KeycapTheme {
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  title: string;
  sub: string;
  pillText: string;
  pillBg: string;
  pillBorder: string;
}

function getCardTheme(id: PracticeModeId, theme: ThemePalette): KeycapTheme {
  const dark = theme.isDark;

  // Ranked PYQ hero card — warm inverted parchment (kept exact look user liked!)
  if (id === 'ranked-drill') {
    return dark
      ? {
          bg: '#F2EDE4',
          ledge: '#B2A696',
          border: '#E1D9CC',
          bevel: '#FFFFFF',
          title: '#161316',
          sub: '#625951',
          pillText: '#9E3E34',
          pillBg: 'rgba(168, 72, 62, 0.12)',
          pillBorder: 'rgba(168, 72, 62, 0.28)',
        }
      : {
          bg: '#1D1A18',
          ledge: '#090807',
          border: '#35302B',
          bevel: '#504943',
          title: '#FAF6F0',
          sub: '#B3AAA0',
          pillText: '#EB978D',
          pillBg: 'rgba(224, 122, 110, 0.18)',
          pillBorder: 'rgba(224, 122, 110, 0.34)',
        };
  }

  const isRated = id === 'mini-mock' || id === 'rapid-mock';

  if (dark) {
    return {
      bg: '#18171D',
      ledge: '#0A090D',
      border: 'rgba(255, 255, 255, 0.09)',
      bevel: 'rgba(255, 255, 255, 0.15)',
      title: '#F7F5F2',
      sub: '#96908A',
      pillText: isRated ? theme.brandAccent : '#A8A29E',
      pillBg: isRated ? theme.brandAccentSoft : 'rgba(255, 255, 255, 0.06)',
      pillBorder: isRated ? theme.brandAccentBorder : 'transparent',
    };
  }

  return {
    bg: '#FAF8F4',
    ledge: '#CFC6B9',
    border: 'rgba(30, 27, 24, 0.1)',
    bevel: '#FFFFFF',
    title: '#1E1B18',
    sub: '#78716C',
    pillText: isRated ? theme.brandAccent : '#57534E',
    pillBg: isRated ? theme.brandAccentSoft : 'rgba(30, 27, 24, 0.06)',
    pillBorder: isRated ? theme.brandAccentBorder : 'transparent',
  };
}

/**
 * Clean minimal Braun 3x3 key matrix for Calc Blitz (no crammed digits, 60fps flat).
 */
const BlitzDotMatrix = React.memo(function BlitzDotMatrix({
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
      width={78}
      height={74}
      viewBox="0 0 84 80"
      style={styles.blitzMatrix}
      pointerEvents="none"
    >
      <G rotation={-9} origin="42, 40">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const isCenter = r === 1 && c === 1;
            const x = 13 + c * 20;
            const y = 10 + r * 20;
            return (
              <G key={`m-${r}-${c}`}>
                <Rect
                  x={x}
                  y={y}
                  width={15.5}
                  height={15.5}
                  rx={4}
                  fill={isCenter ? amber : ink}
                  fillOpacity={
                    isCenter ? (isDark ? 0.28 : 0.22) : isDark ? 0.08 : 0.06
                  }
                  stroke={isCenter ? amber : ink}
                  strokeOpacity={isCenter ? 0.65 : 0.15}
                  strokeWidth={1}
                />
                {isCenter ? (
                  <Path
                    d={`M${x + 4.7} ${y + 7.75} H${x + 10.8} M${x + 7.75} ${y + 4.7} V${y + 10.8}`}
                    stroke={amber}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                ) : (
                  <Circle
                    cx={x + 7.75}
                    cy={y + 7.75}
                    r={1.5}
                    fill={ink}
                    fillOpacity={0.25}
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

interface TactileShellProps {
  ledge: string;
  bg: string;
  border: string;
  bevel: string;
  totalHeight?: number;
  faceHeight?: number;
  style?: object;
  accessibilityLabel: string;
  onPress: () => void;
  children: React.ReactNode;
}

const TactileShell = React.memo(function TactileShell({
  ledge,
  bg,
  border,
  bevel,
  totalHeight,
  faceHeight,
  style,
  accessibilityLabel,
  onPress,
  children,
}: TactileShellProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View
      style={[
        styles.keyWell,
        { backgroundColor: ledge },
        typeof totalHeight === 'number' && { height: totalHeight },
      ]}
    >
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
            styles.cardBase,
            style,
            typeof faceHeight === 'number' && { height: faceHeight },
            {
              backgroundColor: bg,
              borderColor: border,
              borderTopColor: bevel,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
        >
          {children}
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
 * Clean 2 + 2 + 1 Tactile Game Lobby matching Ranked PYQ's grounded craft:
 * 1. PRACTICE: Ranked PYQ (real Knitted Knight on #1 pedestal) | Free Practice (live Room #142 avatars)
 * 2. TESTS: Mini Mock (15:00 tabular clock) | Rapid Mock (05:00 tabular clock)
 * 3. SPEED MATH: Calc Blitz (minimal Braun 3x3 dot matrix)
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  compact = false,
  liveElo,
  blitzLevel,
  blitzBestQpm,
}: ModeLaunchGridProps) {
  const isDark = theme.isDark;
  const rankedMode = PRACTICE_MODES[0];
  const freeMode = PRACTICE_MODES[1];
  const miniMock = PRACTICE_MODES[2];
  const rapidMock = PRACTICE_MODES[3];
  const blitzMode = PRACTICE_MODES[4];

  const rankedC = getCardTheme('ranked-drill', theme);
  const freeC = getCardTheme('practice', theme);
  const miniC = getCardTheme('mini-mock', theme);
  const rapidC = getCardTheme('rapid-mock', theme);
  const blitzC = getCardTheme('calc-blitz', theme);

  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const amber = isDark ? '#E8A530' : '#C97B0E';
  const squareH = compact ? 142 : 162;
  const squareWellH = squareH + 4.5;
  const blitzH = compact ? 92 : 102;
  const rankedAccent = isDark ? '#A8483E' : '#E07A6E';
  const safeElo = typeof liveElo === 'number' ? liveElo : 1480;
  const eloTier =
    safeElo >= 1600 ? 'PLATINUM' : safeElo >= 1400 ? 'GOLD IV' : 'SILVER II';
  const nextTierGoal = safeElo >= 1600 ? null : safeElo >= 1400 ? 1600 : 1400;
  const tierFloor = safeElo >= 1600 ? 1600 : safeElo >= 1400 ? 1400 : 1200;
  const eloProgress =
    nextTierGoal === null
      ? 1
      : Math.max(0.08, Math.min(1, (safeElo - tierFloor) / 200));
  const eloGoalText =
    nextTierGoal === null
      ? 'Peak tier reached'
      : `${nextTierGoal - safeElo} to ${nextTierGoal === 1600 ? 'Platinum' : 'Gold'}`;

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {/* 1. PRACTICE (Ranked PYQ + Free Practice) */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            PRACTICE
          </Text>
        </View>

        <View style={styles.row}>
          {/* Ranked PYQ — bold live Elo display + tier progress bar (warm parchment kept!) */}
          <View style={styles.halfSlot}>
            <TactileShell
              ledge={rankedC.ledge}
              bg={rankedC.bg}
              border={rankedC.border}
              bevel={rankedC.bevel}
              totalHeight={squareWellH}
              faceHeight={squareH}
              style={[
                styles.squareCard,
                compact && styles.squareCardCompact,
              ]}
              accessibilityLabel={`Ranked PYQ. Current rating ${safeElo}, ${eloGoalText}`}
              onPress={() => onSelectMode(rankedMode)}
            >
              <View style={styles.pairedTopRow}>
                <Text
                  style={[
                    styles.pill,
                    {
                      color: rankedC.pillText,
                      backgroundColor: rankedC.pillBg,
                      borderColor: rankedC.pillBorder,
                      borderWidth: 1,
                    },
                  ]}
                >
                  +Elo
                </Text>
                <Text style={[styles.rankedTierTag, { color: rankedAccent }]}>
                  {eloTier}
                </Text>
              </View>

              <View style={styles.rankedHeroStage}>
                <Text
                  style={[
                    styles.rankedEloHero,
                    compact && styles.rankedEloHeroCompact,
                    { color: rankedC.title },
                  ]}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.82}
                >
                  {safeElo.toLocaleString('en-US')}
                </Text>
                <View style={styles.rankedBarRow}>
                  <View
                    style={[
                      styles.rankedBarTrack,
                      {
                        backgroundColor: isDark
                          ? 'rgba(22, 19, 22, 0.12)'
                          : 'rgba(250, 246, 240, 0.16)',
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.rankedBarFill,
                        {
                          width: `${Math.round(eloProgress * 100)}%`,
                          backgroundColor: rankedAccent,
                        },
                      ]}
                    />
                  </View>
                </View>
              </View>

              <View style={styles.bottomBlock}>
                <Text
                  style={[
                    styles.cardTitle,
                    compact && styles.cardTitleCompact,
                    { color: rankedC.title },
                  ]}
                  numberOfLines={1}
                >
                  Ranked PYQ
                </Text>
                <Text
                  style={[styles.cardSub, { color: rankedC.sub }]}
                  numberOfLines={1}
                >
                  {eloGoalText}
                </Text>
              </View>
            </TactileShell>
          </View>

          {/* Free Practice — exact matched sibling card */}
          <View style={styles.halfSlot}>
            <TactileShell
              ledge={freeC.ledge}
              bg={freeC.bg}
              border={freeC.border}
              bevel={freeC.bevel}
              totalHeight={squareWellH}
              faceHeight={squareH}
              style={[
                styles.squareCard,
                compact && styles.squareCardCompact,
              ]}
              accessibilityLabel="Free Practice, no Elo, solo or room 142"
              onPress={() => onSelectMode(freeMode)}
            >
              <View style={styles.pairedTopRow}>
                <Text
                  style={[
                    styles.pill,
                    {
                      color: freeC.pillText,
                      backgroundColor: freeC.pillBg,
                    },
                  ]}
                >
                  No Elo
                </Text>
                <View style={styles.liveChip}>
                  <View
                    style={[styles.liveDot, { backgroundColor: emerald }]}
                  />
                  <Text style={[styles.liveCount, { color: emerald }]}>
                    12
                  </Text>
                </View>
              </View>

              <View style={styles.peerStage}>
                <View style={styles.avatarRow}>
                  {[
                    { ch: 'A', bg: isDark ? '#2B3A34' : '#DCE9E2' },
                    { ch: 'M', bg: isDark ? '#352D2C' : '#E8DFDA' },
                    { ch: 'R', bg: isDark ? '#2E2E36' : '#E1E1E8' },
                  ].map((peer, idx) => (
                    <View
                      key={peer.ch}
                      style={[
                        styles.peerDot,
                        {
                          backgroundColor: peer.bg,
                          borderColor: freeC.bg,
                          marginLeft: idx === 0 ? 0 : -8,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.peerLetter,
                          { color: freeC.title },
                        ]}
                      >
                        {peer.ch}
                      </Text>
                    </View>
                  ))}
                </View>
                <Text style={[styles.roomText, { color: freeC.sub }]}>
                  Room #142
                </Text>
              </View>

              <View style={styles.bottomBlock}>
                <Text
                  style={[
                    styles.cardTitle,
                    compact && styles.cardTitleCompact,
                    { color: freeC.title },
                  ]}
                  numberOfLines={1}
                >
                  Free Practice
                </Text>
                <Text
                  style={[styles.cardSub, { color: freeC.sub }]}
                  numberOfLines={1}
                >
                  Solo or group
                </Text>
              </View>
            </TactileShell>
          </View>
        </View>
      </View>

      {/* 2. TESTS (15:00 Mini Mock + 05:00 Rapid Mock) */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            TESTS
          </Text>
          <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
            +2 / −0.5
          </Text>
        </View>

        <View style={styles.row}>
          <View style={styles.halfSlot}>
            <TactileShell
              ledge={miniC.ledge}
              bg={miniC.bg}
              border={miniC.border}
              bevel={miniC.bevel}
              totalHeight={squareWellH}
              faceHeight={squareH}
              style={[
                styles.squareCard,
                compact && styles.squareCardCompact,
              ]}
              accessibilityLabel="15 minute Mini Mock, 25 questions, affects Elo"
              onPress={() => onSelectMode(miniMock)}
            >
              <View style={styles.topRow}>
                <Text
                  style={[
                    styles.pill,
                    {
                      color: miniC.pillText,
                      backgroundColor: miniC.pillBg,
                      borderColor: miniC.pillBorder,
                      borderWidth: 1,
                    },
                  ]}
                >
                  +Elo
                </Text>
              </View>

              <Text
                style={[
                  styles.clockDisplay,
                  compact && styles.clockDisplayCompact,
                  { color: miniC.title },
                ]}
              >
                15
                <Text style={{ color: theme.brandAccent }}>:</Text>
                00
              </Text>

              <View style={styles.bottomBlock}>
                <Text
                  style={[
                    styles.cardTitle,
                    compact && styles.cardTitleCompact,
                    { color: miniC.title },
                  ]}
                  numberOfLines={1}
                >
                  Mini Mock
                </Text>
                <Text
                  style={[styles.cardSub, { color: miniC.sub }]}
                  numberOfLines={1}
                >
                  25 Qs · Tier-1
                </Text>
              </View>
            </TactileShell>
          </View>

          <View style={styles.halfSlot}>
            <TactileShell
              ledge={rapidC.ledge}
              bg={rapidC.bg}
              border={rapidC.border}
              bevel={rapidC.bevel}
              totalHeight={squareWellH}
              faceHeight={squareH}
              style={[
                styles.squareCard,
                compact && styles.squareCardCompact,
              ]}
              accessibilityLabel="5 minute Rapid Mock, 10 questions, affects Elo"
              onPress={() => onSelectMode(rapidMock)}
            >
              <View style={styles.topRow}>
                <Text
                  style={[
                    styles.pill,
                    {
                      color: rapidC.pillText,
                      backgroundColor: rapidC.pillBg,
                      borderColor: rapidC.pillBorder,
                      borderWidth: 1,
                    },
                  ]}
                >
                  +Elo
                </Text>
              </View>

              <Text
                style={[
                  styles.clockDisplay,
                  compact && styles.clockDisplayCompact,
                  { color: rapidC.title },
                ]}
              >
                05
                <Text style={{ color: theme.brandAccent }}>:</Text>
                00
              </Text>

              <View style={styles.bottomBlock}>
                <Text
                  style={[
                    styles.cardTitle,
                    compact && styles.cardTitleCompact,
                    { color: rapidC.title },
                  ]}
                  numberOfLines={1}
                >
                  Rapid Mock
                </Text>
                <Text
                  style={[styles.cardSub, { color: rapidC.sub }]}
                  numberOfLines={1}
                >
                  10 Qs · Sprint
                </Text>
              </View>
            </TactileShell>
          </View>
        </View>
      </View>

      {/* 3. SPEED MATH (Full-width Calc Blitz) */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            SPEED MATH
          </Text>
          {blitzBestQpm && blitzBestQpm > 0 ? (
            <Text style={[styles.sectionHint, { color: amber }]}>
              {`PB ${blitzBestQpm}/M · LV ${blitzLevel ?? 1}`}
            </Text>
          ) : null}
        </View>

        <TactileShell
          ledge={blitzC.ledge}
          bg={blitzC.bg}
          border={blitzC.border}
          bevel={blitzC.bevel}
          style={[
            styles.blitzCard,
            compact && styles.blitzCardCompact,
            { minHeight: blitzH },
          ]}
          accessibilityLabel="Calc Blitz, no Elo, 60 second numpad speed drill"
          onPress={() => onSelectMode(blitzMode)}
        >
          <View style={styles.blitzLeft}>
            <Text
              style={[
                styles.pill,
                styles.selfStart,
                {
                  color: blitzC.pillText,
                  backgroundColor: blitzC.pillBg,
                },
              ]}
            >
              No Elo
            </Text>
            <View style={styles.bottomBlock}>
              <Text
                style={[
                  styles.cardTitleWide,
                  compact && styles.cardTitleCompact,
                  { color: blitzC.title },
                ]}
              >
                Calc Blitz
              </Text>
              <Text style={[styles.cardSub, { color: blitzC.sub }]}>
                60s numpad speed drill
              </Text>
            </View>
          </View>

          <BlitzDotMatrix ink={blitzC.title} amber={amber} isDark={isDark} />
        </TactileShell>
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
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 3,
  },
  sectionLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.35,
  },
  sectionHint: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 0.9,
    fontVariant: ['tabular-nums'],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  halfSlot: {
    flex: 1,
  },
  keyWell: {
    borderRadius: 21,
    paddingBottom: 4.5,
  },
  cardBase: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    overflow: 'hidden',
    position: 'relative',
  },
  squareCard: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    justifyContent: 'space-between',
  },
  squareCardCompact: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  selfStart: {
    alignSelf: 'flex-start',
  },
  pill: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    paddingHorizontal: 7.5,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 0,
    overflow: 'hidden',
    fontVariant: ['tabular-nums'],
  },

  /* Ranked PYQ live Elo hero & progress bar */
  pairedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  rankedTierTag: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 9.5,
    letterSpacing: 1.05,
  },
  rankedHeroStage: {
    flex: 1,
    justifyContent: 'center',
    gap: 8,
  },
  rankedEloHero: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 33,
    lineHeight: 36,
    letterSpacing: -1.3,
    fontVariant: ['tabular-nums'],
  },
  rankedEloHeroCompact: {
    fontSize: 28,
    lineHeight: 31,
  },
  rankedBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankedBarTrack: {
    flex: 1,
    height: 4.5,
    borderRadius: 2.25,
    overflow: 'hidden',
  },
  rankedBarFill: {
    height: '100%',
    borderRadius: 2.25,
  },

  /* Free Practice matched sibling interior */
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4.5,
  },
  liveCount: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  peerStage: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  peerDot: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  peerLetter: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11,
  },
  liveDot: {
    width: 5.5,
    height: 5.5,
    borderRadius: 2.75,
  },
  roomText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },

  /* Tests Braun tabular clocks */
  clockDisplay: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 32,
    letterSpacing: -1.4,
    lineHeight: 36,
    fontVariant: ['tabular-nums'],
    marginVertical: 2,
  },
  clockDisplayCompact: {
    fontSize: 27,
    lineHeight: 31,
  },

  /* Calc Blitz wide card */
  blitzCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 17,
    paddingRight: 14,
    paddingVertical: 13,
  },
  blitzCardCompact: {
    borderRadius: 18,
    paddingLeft: 14,
    paddingRight: 10,
    paddingVertical: 11,
  },
  blitzLeft: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'space-between',
    gap: 8,
  },
  blitzMatrix: {
    marginRight: 2,
  },

  bottomBlock: {
    gap: 1.5,
    zIndex: 2,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16.5,
    lineHeight: 20,
    letterSpacing: -0.35,
  },
  cardTitleWide: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    lineHeight: 23,
    letterSpacing: -0.4,
  },
  cardTitleCompact: {
    fontSize: 15,
    lineHeight: 18.5,
  },
  cardSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
