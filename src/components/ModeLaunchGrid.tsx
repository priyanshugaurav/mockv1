import React, { useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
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
    ctaLabel: 'Play',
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
    eyebrow: 'No Elo · Speed Math',
    ctaLabel: 'Blitz',
    kicker: '60S NUMPAD · SPEED MATH',
  },
];

interface CardPalette {
  bg: string;
  ledge: string;
  border: string;
  bevel: string;
  title: string;
  sub: string;
  badgeText: string;
  badgeBg: string;
  badgeBorder: string;
  accent: string;
  ink: string;
  isHero?: boolean;
}

function getCardPalette(id: PracticeModeId, theme: ThemePalette): CardPalette {
  const dark = theme.isDark;
  const baseDark = {
    bg: '#1A1920',
    ledge: '#0A090D',
    border: 'rgba(255,255,255,0.09)',
    bevel: 'rgba(255,255,255,0.16)',
    title: '#F7F5F2',
    sub: '#9A948E',
    ink: '#F7F5F2',
  };
  const baseLight = {
    bg: '#FAF8F4',
    ledge: '#CEC5B9',
    border: 'rgba(30,27,24,0.1)',
    bevel: '#FFFFFF',
    title: '#1E1B18',
    sub: '#78716C',
    ink: '#1E1B18',
  };

  if (id === 'ranked-drill') {
    const accent = dark ? '#9E473D' : '#CC6D62';
    return dark
      ? {
          bg: '#EFECE6',
          ledge: '#B2A899',
          border: '#E0D9CE',
          bevel: '#FFFFFF',
          title: '#141215',
          sub: '#625B54',
          badgeText: '#9E473D',
          badgeBg: 'rgba(158, 71, 61, 0.12)',
          badgeBorder: 'rgba(158, 71, 61, 0.28)',
          accent,
          ink: '#141215',
          isHero: true,
        }
      : {
          bg: '#1E1B18',
          ledge: '#090807',
          border: '#342F2B',
          bevel: '#4E4743',
          title: '#FAF8F4',
          sub: '#ACA49C',
          badgeText: '#E28C81',
          badgeBg: 'rgba(204, 109, 98, 0.18)',
          badgeBorder: 'rgba(204, 109, 98, 0.36)',
          accent,
          ink: '#FAF8F4',
          isHero: true,
        };
  }

  const base = dark ? baseDark : baseLight;

  if (id === 'practice') {
    const calm = dark ? '#A8A29E' : '#57534E';
    return {
      ...base,
      badgeText: calm,
      badgeBg: dark ? 'rgba(255,255,255,0.06)' : 'rgba(30,27,24,0.06)',
      badgeBorder: 'transparent',
      accent: theme.brandAccent,
    };
  }

  if (id === 'mini-mock' || id === 'rapid-mock') {
    return {
      ...base,
      badgeText: theme.brandAccent,
      badgeBg: theme.brandAccentSoft,
      badgeBorder: theme.brandAccentBorder,
      accent: theme.brandAccent,
    };
  }

  const amber = dark ? '#E8A530' : '#C97B0E';
  return {
    ...base,
    badgeText: dark ? '#A8A29E' : '#57534E',
    badgeBg: dark ? 'rgba(255,255,255,0.06)' : 'rgba(30,27,24,0.06)',
    badgeBorder: 'transparent',
    accent: amber,
    border: dark ? 'rgba(232, 165, 48, 0.24)' : 'rgba(201, 123, 14, 0.22)',
  };
}

/**
 * Lightweight, zero-gradient flat vector marks (60fps-safe) giving each mode
 * distinct game personality without glowing AI-style blobs or heavy shadows.
 */
function ModeMark({
  id,
  palette,
  isDark,
}: {
  id: PracticeModeId;
  palette: CardPalette;
  isDark: boolean;
}) {
  const { ink, accent } = palette;

  // Ranked PYQ: bold tilted 3-step rank podium / ascending Elo bars
  if (id === 'ranked-drill') {
    return (
      <Svg
        width={78}
        height={66}
        viewBox="0 0 78 66"
        style={styles.markCorner}
        pointerEvents="none"
      >
        <G rotation={-8} origin="44, 38">
          <Rect
            x={14}
            y={38}
            width={14}
            height={20}
            rx={4}
            fill={ink}
            fillOpacity={0.1}
          />
          <Rect
            x={32}
            y={26}
            width={14}
            height={32}
            rx={4}
            fill={ink}
            fillOpacity={0.14}
          />
          <Rect x={50} y={12} width={14} height={46} rx={4} fill={accent} />
          <Path
            d="M57 19 V29 M53.5 22.5 L57 19 L60.5 22.5"
            stroke="#FAF8F4"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
          />
        </G>
      </Svg>
    );
  }

  // Free Practice: clean fanned 2-card MCQ quiz deck
  if (id === 'practice') {
    const front = isDark ? '#26252E' : '#FFFFFF';
    return (
      <Svg
        width={74}
        height={64}
        viewBox="0 0 74 64"
        style={styles.markCorner}
        pointerEvents="none"
      >
        <G rotation={-12} origin="34, 34">
          <Rect
            x={18}
            y={13}
            width={32}
            height={38}
            rx={5.5}
            fill={ink}
            fillOpacity={0.07}
            stroke={ink}
            strokeOpacity={0.14}
            strokeWidth={1}
          />
        </G>
        <G rotation={5} origin="44, 34">
          <Rect
            x={28}
            y={12}
            width={32}
            height={38}
            rx={5.5}
            fill={front}
            stroke={ink}
            strokeOpacity={0.18}
            strokeWidth={1}
          />
          <Line
            x1={34}
            y1={21}
            x2={53}
            y2={21}
            stroke={ink}
            strokeOpacity={0.45}
            strokeWidth={2}
            strokeLinecap="round"
          />
          <Line
            x1={34}
            y1={27}
            x2={46}
            y2={27}
            stroke={ink}
            strokeOpacity={0.22}
            strokeWidth={1.8}
            strokeLinecap="round"
          />
          <Rect
            x={34}
            y={34}
            width={9}
            height={7}
            rx={2}
            fill={ink}
            fillOpacity={0.12}
          />
          <Rect x={45} y={34} width={9} height={7} rx={2} fill={accent} />
        </G>
      </Svg>
    );
  }

  // 15m Mini Mock: crisp minimal stopwatch quarter-dial
  if (id === 'mini-mock') {
    const cx = 42;
    const cy = 34;
    return (
      <Svg
        width={74}
        height={64}
        viewBox="0 0 74 64"
        style={styles.markCorner}
        pointerEvents="none"
      >
        <Rect x={cx - 5} y={5} width={10} height={4} rx={2} fill={ink} fillOpacity={0.25} />
        <Circle
          cx={cx}
          cy={cy}
          r={22}
          fill={ink}
          fillOpacity={0.05}
          stroke={ink}
          strokeOpacity={0.18}
          strokeWidth={1.4}
        />
        <Path
          d={`M${cx} ${cy} L${cx} ${cy - 17} A17 17 0 0 1 ${cx + 17} ${cy} Z`}
          fill={accent}
          fillOpacity={0.28}
        />
        <Path
          d={`M${cx} ${cy - 17} A17 17 0 0 1 ${cx + 17} ${cy}`}
          stroke={accent}
          strokeWidth={2}
          strokeLinecap="round"
          fill="none"
        />
        <Line
          x1={cx}
          y1={cy}
          x2={cx + 10}
          y2={cy}
          stroke={accent}
          strokeWidth={2}
          strokeLinecap="round"
        />
        <Circle cx={cx} cy={cy} r={2.6} fill={accent} />
      </Svg>
    );
  }

  // 5m Rapid Mock: crisp quick-sprint bolt bars
  if (id === 'rapid-mock') {
    return (
      <Svg
        width={74}
        height={64}
        viewBox="0 0 74 64"
        style={styles.markCorner}
        pointerEvents="none"
      >
        <G rotation={-10} origin="40, 34">
          <Rect x={16} y={20} width={38} height={8} rx={4} fill={ink} fillOpacity={0.08} />
          <Rect x={16} y={20} width={28} height={8} rx={4} fill={accent} fillOpacity={0.78} />
          <Rect x={16} y={32} width={38} height={8} rx={4} fill={ink} fillOpacity={0.08} />
          <Rect x={16} y={32} width={18} height={8} rx={4} fill={ink} fillOpacity={0.2} />
          <Rect x={16} y={44} width={38} height={8} rx={4} fill={ink} fillOpacity={0.08} />
          <Rect x={16} y={44} width={32} height={8} rx={4} fill={ink} fillOpacity={0.14} />
        </G>
      </Svg>
    );
  }

  // Calc Blitz: iconic Braun 3x3 calculator keypad (flat lightweight version!)
  return (
    <Svg
      width={88}
      height={82}
      viewBox="0 0 88 82"
      style={styles.markBlitz}
      pointerEvents="none"
    >
      <G rotation={-10} origin="44, 41">
        {[0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => {
            const isCenter = r === 1 && c === 1;
            const x = 14 + c * 21;
            const y = 11 + r * 21;
            return (
              <G key={`k-${r}-${c}`}>
                <Rect
                  x={x}
                  y={y}
                  width={16}
                  height={16}
                  rx={4.2}
                  fill={isCenter ? accent : ink}
                  fillOpacity={isCenter ? 0.28 : 0.08}
                  stroke={isCenter ? accent : ink}
                  strokeOpacity={isCenter ? 0.65 : 0.14}
                  strokeWidth={1}
                />
                {isCenter ? (
                  <Path
                    d={`M${x + 4.8} ${y + 8} H${x + 11.2} M${x + 8} ${y + 4.8} V${y + 11.2}`}
                    stroke={accent}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                ) : (
                  <Circle cx={x + 8} cy={y + 8} r={1.6} fill={ink} fillOpacity={0.22} />
                )}
              </G>
            );
          })
        )}
      </G>
    </Svg>
  );
}

const MODE_SUBTITLES: Record<PracticeModeId, string> = {
  'ranked-drill': 'Rated PYQs',
  practice: 'Solo or room',
  'mini-mock': '25 Qs · +2 / −0.5',
  'rapid-mock': '10 Qs · quick sprint',
  'calc-blitz': '60s numpad speed drill',
};

interface TactileModeCardProps {
  mode: PracticeModeCardMeta;
  theme: ThemePalette;
  minHeight: number;
  compact: boolean;
  fullWidth?: boolean;
  badgeOverride?: string;
  subtitleOverride?: string;
  onPress: () => void;
}

const TactileModeCard = React.memo(function TactileModeCard({
  mode,
  theme,
  minHeight,
  compact,
  fullWidth = false,
  badgeOverride,
  subtitleOverride,
  onPress,
}: TactileModeCardProps) {
  const [pressAnim] = useState(() => new Animated.Value(0));
  const palette = getCardPalette(mode.id, theme);

  const translateY = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 4],
  });

  return (
    <View style={fullWidth ? styles.fullSlot : styles.halfSlot}>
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
              styles.card,
              fullWidth && styles.cardWide,
              compact && styles.cardCompact,
              {
                minHeight,
                backgroundColor: palette.bg,
                borderColor: palette.border,
                borderTopColor: palette.bevel,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`${mode.title}, ${badgeOverride ?? mode.eyebrow}`}
          >
            <ModeMark id={mode.id} palette={palette} isDark={theme.isDark} />

            {/* Top Elo / No Elo pill */}
            <View style={styles.topRow}>
              <Text
                style={[
                  styles.badge,
                  {
                    color: palette.badgeText,
                    backgroundColor: palette.badgeBg,
                    borderColor: palette.badgeBorder,
                    borderWidth: palette.badgeBorder === 'transparent' ? 0 : 1,
                  },
                ]}
                numberOfLines={1}
              >
                {badgeOverride ?? mode.eyebrow}
              </Text>
            </View>

            {/* Clean bold title + short plain subtitle (whole card is the button!) */}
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
 * Tactile 2+2+1 Game Lobby grid — keeps the exciting console-like layout,
 * distinct per-mode illustrations, and instant +Elo vs No Elo clarity at 60fps.
 */
export function ModeLaunchGrid({
  onSelectMode,
  theme,
  cardMinHeight = 136,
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

  const squareH = compact ? 116 : Math.max(132, cardMinHeight);
  const blitzH = compact ? 94 : 104;

  const blitzBadge =
    blitzBestQpm && blitzBestQpm > 0
      ? `No Elo · PB ${blitzBestQpm}/m`
      : 'No Elo';
  const blitzSub =
    blitzBestQpm && blitzBestQpm > 0
      ? `Numpad speed · Level ${blitzLevel ?? 1}`
      : '60s numpad speed drill';

  return (
    <View style={[styles.wrap, compact && styles.wrapCompact]}>
      {/* Row 1: Practice (Ranked +Elo vs Free No Elo) */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            PRACTICE
          </Text>
          {typeof liveElo === 'number' ? (
            <Text style={[styles.sectionHint, { color: theme.brandAccent }]}>
              {`${liveElo.toLocaleString('en-US')} ELO`}
            </Text>
          ) : null}
        </View>
        <View style={styles.row}>
          <TactileModeCard
            mode={rankedMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            onPress={() => onSelectMode(rankedMode)}
          />
          <TactileModeCard
            mode={freePracticeMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            onPress={() => onSelectMode(freePracticeMode)}
          />
        </View>
      </View>

      {/* Row 2: Tests (15m Mini + 5m Rapid) */}
      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
            MOCK TESTS
          </Text>
          <Text style={[styles.sectionHint, { color: theme.textMuted }]}>
            +2 / −0.5
          </Text>
        </View>
        <View style={styles.row}>
          <TactileModeCard
            mode={miniMockMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            onPress={() => onSelectMode(miniMockMode)}
          />
          <TactileModeCard
            mode={rapidMockMode}
            theme={theme}
            minHeight={squareH}
            compact={compact}
            onPress={() => onSelectMode(rapidMockMode)}
          />
        </View>
      </View>

      {/* Row 3: Speed Maths (Full-width Calc Blitz) */}
      <View style={styles.section}>
        <Text style={[styles.sectionLabel, { color: theme.textMuted }]}>
          SPEED MATH
        </Text>
        <TactileModeCard
          mode={calcBlitzMode}
          theme={theme}
          minHeight={blitzH}
          compact={compact}
          fullWidth
          badgeOverride={blitzBadge}
          subtitleOverride={blitzSub}
          onPress={() => onSelectMode(calcBlitzMode)}
        />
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
    gap: 10,
  },
  halfSlot: {
    flex: 1,
  },
  fullSlot: {
    width: '100%',
  },
  keyWell: {
    borderRadius: 21,
    paddingBottom: 4.5,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    borderTopWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 13,
    justifyContent: 'space-between',
    overflow: 'hidden',
    position: 'relative',
  },
  cardWide: {
    paddingHorizontal: 17,
    paddingVertical: 14,
  },
  cardCompact: {
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  markCorner: {
    position: 'absolute',
    right: 2,
    top: 10,
  },
  markBlitz: {
    position: 'absolute',
    right: 10,
    top: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  badge: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
    fontVariant: ['tabular-nums'],
  },
  bottomBlock: {
    gap: 2,
    zIndex: 2,
  },
  cardTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 17,
    lineHeight: 21,
    letterSpacing: -0.4,
  },
  cardTitleWide: {
    fontSize: 19,
    lineHeight: 23,
  },
  cardTitleCompact: {
    fontSize: 15.5,
    lineHeight: 19,
  },
  cardSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
