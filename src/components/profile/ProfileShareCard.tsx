import React, { useId } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Defs,
  Ellipse,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { CharacterMascot, RankTier } from '../CharacterMascot';

const RUG_TEXTURE = require('../../../assets/rug-texture.png');

export interface ProfileShareData {
  displayName: string;
  handle: string;
  tierLabel: string;
  rankTier: RankTier;
  solvedToday: number;
  dailyStreak: number;
  soloElo: number;
  eloPaceLabel: string;
  arenaRp: number;
  leagueRank: number;
  winRateLabel: string;
  blitzBestQpm: number;
  blitzLevel: number;
  masteryLevel: number;
  masteredChapters: number;
  totalChapters: number;
  totalSolved: number;
}

interface ProfileShareCardProps {
  data: ProfileShareData;
}

/**
 * Fixed 360x450 (4:5 aspect ratio) dark obsidian share card.
 * Captured via react-native-view-shot at 1080x1350 for crisp WhatsApp sharing.
 */
export const ProfileShareCard = React.memo(function ProfileShareCard({
  data,
}: ProfileShareCardProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const spotId = `pf-share-spot-${uid}`;

  const tierColor =
    data.rankTier === 'inspector'
      ? '#F0AD3A'
      : data.rankTier === 'gold'
        ? '#D9A14A'
        : '#9AA4B2';

  return (
    <View collapsable={false} style={styles.canvas}>
      {/* Subtle obsidian spotlight behind knight */}
      <Svg
        width={360}
        height={450}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={spotId} cx="50%" cy="22%" r="60%">
            <Stop offset="0%" stopColor="#1E1C24" stopOpacity="1" />
            <Stop offset="62%" stopColor="#100F14" stopOpacity="1" />
            <Stop offset="100%" stopColor="#0A0A0C" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="450" fill={`url(#${spotId})`} />
      </Svg>

      {/* Subtle woven texture */}
      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, styles.rug]}
        pointerEvents="none"
      />

      {/* Top kicker bar */}
      <View style={styles.topRow}>
        <Text style={styles.brandText}>SSC CGL QUANT</Text>
        <View style={[styles.tierPill, { borderColor: `${tierColor}55` }]}>
          <View style={[styles.tierDot, { backgroundColor: tierColor }]} />
          <Text style={[styles.tierPillText, { color: tierColor }]}>
            {data.tierLabel}
          </Text>
        </View>
      </View>

      {/* Knight + Identity */}
      <View style={styles.heroBlock}>
        <View style={styles.avatarRingWrap}>
          <View
            style={[
              styles.avatarRing,
              { borderColor: `${tierColor}66` },
            ]}
          >
            <CharacterMascot size={78} rankTier={data.rankTier} />
          </View>
          <Svg
            width={100}
            height={14}
            viewBox="0 0 100 14"
            style={styles.floorShadow}
            pointerEvents="none"
          >
            <Ellipse
              cx={50}
              cy={7}
              rx={32}
              ry={4.5}
              fill="#000000"
              opacity={0.55}
            />
          </Svg>
        </View>

        <Text style={styles.name} numberOfLines={1}>
          {data.displayName}
        </Text>
        <Text style={styles.handle}>{data.handle}</Text>

        <View style={styles.todayStrip}>
          <Text style={styles.todayText}>
            {`${data.solvedToday} Qs solved today`}
          </Text>
          <Text style={styles.todaySep}>·</Text>
          <Text style={styles.todayText}>
            {`${data.dailyStreak}d streak`}
          </Text>
        </View>
      </View>

      {/* 3-Column Ratings Strip */}
      <View style={styles.ratingsRow}>
        <View style={styles.ratingBox}>
          <Text style={[styles.ratingLabel, { color: '#C86D63' }]}>
            SOLO ELO
          </Text>
          <Text style={styles.ratingValue}>
            {data.soloElo.toLocaleString('en-US')}
          </Text>
          <Text style={styles.ratingSub} numberOfLines={1}>
            {data.eloPaceLabel}
          </Text>
        </View>

        <View style={styles.ratingBox}>
          <Text style={[styles.ratingLabel, { color: '#4C9A7A' }]}>
            ARENA RP
          </Text>
          <Text style={styles.ratingValue}>
            {data.arenaRp.toLocaleString('en-US')}
          </Text>
          <Text style={styles.ratingSub} numberOfLines={1}>
            {`#${data.leagueRank} · ${data.winRateLabel}`}
          </Text>
        </View>

        <View style={styles.ratingBox}>
          <Text style={[styles.ratingLabel, { color: '#F0AD3A' }]}>
            CALC BLITZ
          </Text>
          <Text style={styles.ratingValue}>{`${data.blitzBestQpm}/m`}</Text>
          <Text style={styles.ratingSub} numberOfLines={1}>
            {`PB · LV ${data.blitzLevel}`}
          </Text>
        </View>
      </View>

      {/* Mastery progress footer */}
      <View style={styles.footerCard}>
        <View style={styles.footerTop}>
          <Text style={styles.footerKicker}>MASTERY</Text>
          <Text style={styles.footerRight}>
            {`${data.masteredChapters} / ${data.totalChapters} Chapters`}
          </Text>
        </View>
        <View style={styles.footerStats}>
          <Text style={styles.footerStatBig}>{`LV ${data.masteryLevel}`}</Text>
          <Text style={styles.footerStatMuted}>/ 10</Text>
          <View style={styles.footerSpacer} />
          <Text style={styles.footerTotal}>{`${data.totalSolved} total Qs`}</Text>
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  canvas: {
    width: 360,
    height: 450,
    backgroundColor: '#0A0A0C',
    paddingHorizontal: 24,
    paddingTop: 24,
    paddingBottom: 22,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.09)',
  },
  rug: {
    opacity: 0.05,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.6,
    color: '#78716C',
  },
  tierPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  tierDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  tierPillText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.1,
  },
  heroBlock: {
    alignItems: 'center',
    gap: 4,
  },
  avatarRingWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  avatarRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  floorShadow: {
    position: 'absolute',
    bottom: -6,
  },
  name: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 24,
    letterSpacing: -0.6,
    color: '#F4F0E8',
  },
  handle: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    color: '#78716C',
  },
  todayStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  todayText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    color: '#E7E2D8',
    fontVariant: ['tabular-nums'],
  },
  todaySep: {
    color: '#78716C',
    fontSize: 11,
  },
  ratingsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  ratingBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(20, 20, 24, 0.85)',
    paddingHorizontal: 10,
    paddingVertical: 11,
    gap: 2,
  },
  ratingLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 8.5,
    letterSpacing: 1.05,
  },
  ratingValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 19,
    letterSpacing: -0.5,
    color: '#F4F0E8',
    fontVariant: ['tabular-nums'],
  },
  ratingSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 9.5,
    color: '#A8A29E',
    fontVariant: ['tabular-nums'],
  },
  footerCard: {
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(20, 20, 24, 0.72)',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  footerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9,
    letterSpacing: 1.2,
    color: '#4C9A7A',
  },
  footerRight: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    color: '#A8A29E',
    fontVariant: ['tabular-nums'],
  },
  footerStats: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  footerStatBig: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
    color: '#F4F0E8',
    fontVariant: ['tabular-nums'],
  },
  footerStatMuted: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    color: '#78716C',
    fontVariant: ['tabular-nums'],
  },
  footerSpacer: {
    flex: 1,
  },
  footerTotal: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    color: '#A8A29E',
    fontVariant: ['tabular-nums'],
  },
});
