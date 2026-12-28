import React, { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  LinearGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { TrendingDown, TrendingUp } from 'lucide-react-native';
import { CharacterMascot } from './CharacterMascot';
import { ThemePalette } from '../theme/colors';

const RUG_TEXTURE = require('../../assets/rug-texture.png');

export interface MiniMockFlexData {
  score: number;
  maxScore?: number;
  mockLabel?: string;
  eloDelta: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracyPct: number;
  avgSecPerQ: number;
  weakestTopicLine: string;
}

interface MiniMockShareCardProps {
  theme: ThemePalette;
  data: MiniMockFlexData;
}

/**
 * Thick physical collectible Mini Mock autopsy card matching Calc Blitz's
 * Run Complete card aesthetic (cardWell depth, woven rug grain, Knight hero,
 * tabular X.X / 50 + K=24 Elo pill, 3 mini keycaps, and weakest topic line).
 */
export const MiniMockShareCard = React.memo(function MiniMockShareCard({
  theme,
  data,
}: MiniMockShareCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const bgId = `mmCard-${uid}`;
  const isDark = theme.isDark;

  const emerald = isDark ? '#3EB370' : '#2E7D4F';
  const crimson = isDark ? '#D06259' : '#A93F39';
  const eloPos = data.eloDelta >= 0;
  const eloColor = eloPos ? emerald : crimson;
  const eloBg = eloPos
    ? isDark
      ? 'rgba(62, 179, 112, 0.14)'
      : 'rgba(46, 125, 79, 0.1)'
    : isDark
      ? 'rgba(208, 98, 89, 0.14)'
      : 'rgba(169, 63, 57, 0.1)';

  const cardLedge = isDark ? '#070609' : '#C9BFB2';
  const cardBorder = isDark ? '#2B2932' : '#DDD5C9';
  const keyWellBg = isDark ? '#0A090D' : '#CFC6B9';
  const keyFaceBg = isDark ? '#1B1920' : '#FCFBF8';
  const keyBorder = isDark
    ? 'rgba(255, 255, 255, 0.09)'
    : 'rgba(30, 27, 24, 0.1)';

  const scoreStr = Number.isInteger(data.score)
    ? `${data.score}.0`
    : data.score.toFixed(1);
  const eloStr =
    data.eloDelta >= 0 ? `+${data.eloDelta} ELO` : `${data.eloDelta} ELO`;

  return (
    <View
      collapsable={false}
      style={[styles.cardWell, { backgroundColor: cardLedge }]}
    >
      <View
        style={[
          styles.cardOuter,
          {
            backgroundColor: isDark ? '#131217' : '#F4EFE8',
            borderColor: cardBorder,
          },
        ]}
      >
        <Svg
          width="100%"
          height="100%"
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        >
          <Defs>
            <LinearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop
                offset="0%"
                stopColor={isDark ? '#211D24' : '#FCFBF8'}
                stopOpacity="1"
              />
              <Stop
                offset="58%"
                stopColor={isDark ? '#141318' : '#F3EEE7'}
                stopOpacity="1"
              />
              <Stop
                offset="100%"
                stopColor={isDark ? '#0D0C10' : '#EAE3D9'}
                stopOpacity="1"
              />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${bgId})`} />
        </Svg>

        <Image
          source={RUG_TEXTURE}
          resizeMode="cover"
          style={[
            StyleSheet.absoluteFill,
            { opacity: isDark ? 0.05 : 0.032 },
          ]}
          pointerEvents="none"
        />

        {/* Top pill */}
        <View
          style={[
            styles.modeBadge,
            {
              backgroundColor: isDark ? '#18161E' : '#FBF8F3',
              borderColor: isDark
                ? 'rgba(255, 255, 255, 0.1)'
                : 'rgba(30, 27, 24, 0.1)',
            },
          ]}
        >
          <View
            style={[
              styles.modeDot,
              { backgroundColor: theme.accentCrimson },
            ]}
          />
          <Text style={[styles.modeBadgeText, { color: theme.textSecondary }]}>
            TIER-1 MINI MOCK · 25 QS
          </Text>
        </View>

        {/* Centered Knight */}
        <View style={styles.knightStage}>
          <Svg
            width={106}
            height={16}
            viewBox="0 0 106 16"
            style={styles.knightShadow}
            pointerEvents="none"
          >
            <Ellipse
              cx={53}
              cy={8}
              rx={38}
              ry={6}
              fill={isDark ? '#050407' : '#C2B6A7'}
              opacity={isDark ? 0.65 : 0.44}
            />
          </Svg>
          <CharacterMascot size={102} />
        </View>

        {/* Hero X.X / 50 Score + K=24 ELO Badge */}
        <View style={styles.heroCenter}>
          <View style={styles.scoreLine}>
            <Text style={[styles.heroScore, { color: theme.textPrimary }]}>
              {scoreStr}
            </Text>
            <Text style={[styles.heroDenom, { color: theme.textSecondary }]}>
              {`/ ${data.maxScore ?? 50}`}
            </Text>
          </View>

          <View
            style={[
              styles.eloPill,
              { backgroundColor: eloBg, borderColor: eloColor },
            ]}
          >
            {eloPos ? (
              <TrendingUp size={12} color={eloColor} strokeWidth={2.5} />
            ) : (
              <TrendingDown size={12} color={eloColor} strokeWidth={2.5} />
            )}
            <Text style={[styles.eloPillText, { color: eloColor }]}>
              {eloStr}
            </Text>
          </View>
        </View>

        {/* Compact Breakdown Mini Keycaps */}
        <View style={styles.miniKeysRow}>
          <View style={[styles.miniKeyWell, { backgroundColor: keyWellBg }]}>
            <View
              style={[
                styles.miniKeyFace,
                { backgroundColor: keyFaceBg, borderColor: keyBorder },
              ]}
            >
              <Text style={[styles.miniKeyVal, { color: theme.textPrimary }]}>
                <Text style={{ color: emerald }}>{data.correctCount}</Text>
                <Text style={{ color: theme.textMuted }}>·</Text>
                <Text style={{ color: crimson }}>{data.wrongCount}</Text>
                <Text style={{ color: theme.textMuted }}>·</Text>
                <Text style={{ color: theme.textSecondary }}>
                  {data.skippedCount}
                </Text>
              </Text>
              <Text style={[styles.miniKeyLbl, { color: theme.textMuted }]}>
                C · W · S
              </Text>
            </View>
          </View>

          <View style={[styles.miniKeyWell, { backgroundColor: keyWellBg }]}>
            <View
              style={[
                styles.miniKeyFace,
                { backgroundColor: keyFaceBg, borderColor: keyBorder },
              ]}
            >
              <Text style={[styles.miniKeyVal, { color: theme.textPrimary }]}>
                {data.accuracyPct}%
              </Text>
              <Text style={[styles.miniKeyLbl, { color: theme.textMuted }]}>
                ACCURACY
              </Text>
            </View>
          </View>

          <View style={[styles.miniKeyWell, { backgroundColor: keyWellBg }]}>
            <View
              style={[
                styles.miniKeyFace,
                { backgroundColor: keyFaceBg, borderColor: keyBorder },
              ]}
            >
              <Text style={[styles.miniKeyVal, { color: theme.textPrimary }]}>
                {data.avgSecPerQ}s
              </Text>
              <Text style={[styles.miniKeyLbl, { color: theme.textMuted }]}>
                AVG / Q
              </Text>
            </View>
          </View>
        </View>

        {/* Weakest Topic Autopsy Footer */}
        <View
          style={[
            styles.cardFooter,
            {
              borderTopColor: isDark
                ? 'rgba(255, 255, 255, 0.07)'
                : 'rgba(30, 27, 24, 0.08)',
            },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[styles.weakestText, { color: theme.textSecondary }]}
          >
            {data.weakestTopicLine}
          </Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  cardWell: {
    borderRadius: 28,
    paddingBottom: 5,
  },
  cardOuter: {
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 16,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  modeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 2,
  },
  modeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  modeBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.15,
    fontVariant: ['tabular-nums'],
  },
  knightStage: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 8,
    marginBottom: -4,
    zIndex: 2,
  },
  knightShadow: {
    position: 'absolute',
    bottom: 2,
  },
  heroCenter: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    zIndex: 2,
  },
  scoreLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  heroScore: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 64,
    lineHeight: 68,
    letterSpacing: -3,
    fontVariant: ['tabular-nums'],
  },
  heroDenom: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  eloPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  eloPillText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 11.5,
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  miniKeysRow: {
    width: '100%',
    flexDirection: 'row',
    gap: 8,
    zIndex: 2,
  },
  miniKeyWell: {
    flex: 1,
    borderRadius: 15,
    paddingBottom: 3,
  },
  miniKeyFace: {
    borderRadius: 13.5,
    borderWidth: 1,
    paddingVertical: 11,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  miniKeyVal: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 16,
    letterSpacing: -0.3,
    fontVariant: ['tabular-nums'],
  },
  miniKeyLbl: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 8.5,
    letterSpacing: 0.9,
  },
  cardFooter: {
    width: '100%',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    paddingHorizontal: 4,
    marginTop: 14,
    zIndex: 2,
  },
  weakestText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
});
