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
 * Calm, editorial 360x450 (4:5) share poster captured at 1080x1350.
 * Zero box soup — crisp typography, hairline dividers, and generous breathing room.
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

  const progressPct = Math.max(
    4,
    Math.round((data.masteredChapters / Math.max(1, data.totalChapters)) * 100)
  );

  return (
    <View collapsable={false} style={styles.canvas}>
      <Svg
        width={360}
        height={450}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        <Defs>
          <RadialGradient id={spotId} cx="50%" cy="24%" r="60%">
            <Stop offset="0%" stopColor="#1D1B22" stopOpacity="1" />
            <Stop offset="65%" stopColor="#100F13" stopOpacity="1" />
            <Stop offset="100%" stopColor="#0A0A0C" stopOpacity="1" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="360" height="450" fill={`url(#${spotId})`} />
      </Svg>

      <Image
        source={RUG_TEXTURE}
        resizeMode="cover"
        style={[StyleSheet.absoluteFill, styles.rug]}
        pointerEvents="none"
      />

      {/* Top row */}
      <View style={styles.topRow}>
        <Text style={styles.brandText}>SSC CGL QUANT</Text>
        <Text style={[styles.tierText, { color: tierColor }]}>
          {data.tierLabel}
        </Text>
      </View>

      {/* Hero identity */}
      <View style={styles.heroBlock}>
        <View style={styles.avatarWrap}>
          <CharacterMascot size={88} rankTier={data.rankTier} />
          <Svg
            width={110}
            height={14}
            viewBox="0 0 110 14"
            style={styles.floorShadow}
            pointerEvents="none"
          >
            <Ellipse
              cx={55}
              cy={7}
              rx={34}
              ry={4.5}
              fill="#000000"
              opacity={0.58}
            />
          </Svg>
        </View>
        <Text style={styles.name} numberOfLines={1}>
          {data.displayName}
        </Text>
        <Text style={styles.meta}>
          {`${data.handle}  ·  ${data.solvedToday} today  ·  ${data.dailyStreak}d streak`}
        </Text>
      </View>

      {/* Clean hairline-divided 3-column ratings strip */}
      <View style={styles.ratingsStrip}>
        <View style={styles.ratingCol}>
          <Text style={styles.ratingValue}>
            {data.soloElo.toLocaleString('en-US')}
          </Text>
          <Text style={[styles.ratingLabel, { color: '#C86D63' }]}>
            Solo Elo
          </Text>
          <Text style={styles.ratingSub} numberOfLines={1}>
            {data.eloPaceLabel}
          </Text>
        </View>

        <View style={styles.vertRule} />

        <View style={styles.ratingCol}>
          <Text style={styles.ratingValue}>
            {data.arenaRp.toLocaleString('en-US')}
          </Text>
          <Text style={[styles.ratingLabel, { color: '#4C9A7A' }]}>
            Arena Rank
          </Text>
          <Text style={styles.ratingSub} numberOfLines={1}>
            {`#${data.leagueRank} · ${data.winRateLabel}`}
          </Text>
        </View>

        <View style={styles.vertRule} />

        <View style={styles.ratingCol}>
          <Text style={styles.ratingValue}>{`${data.blitzBestQpm}/m`}</Text>
          <Text style={[styles.ratingLabel, { color: '#F0AD3A' }]}>
            Blitz Speed
          </Text>
          <Text style={styles.ratingSub} numberOfLines={1}>
            {`LV ${data.blitzLevel} PB`}
          </Text>
        </View>
      </View>

      {/* Clean bottom mastery footer */}
      <View style={styles.footer}>
        <View style={styles.footerTop}>
          <Text style={styles.footerLabel}>
            {`Syllabus Mastery · Level ${data.masteryLevel}`}
          </Text>
          <Text style={styles.footerRight}>
            {`${data.masteredChapters} / ${data.totalChapters}`}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
        </View>
        <Text style={styles.footerSub}>
          {`${data.totalSolved.toLocaleString('en-US')} questions solved`}
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  canvas: {
    width: 360,
    height: 450,
    backgroundColor: '#0A0A0C',
    paddingHorizontal: 26,
    paddingTop: 26,
    paddingBottom: 24,
    justifyContent: 'space-between',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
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
  tierText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  heroBlock: {
    alignItems: 'center',
    gap: 3,
  },
  avatarWrap: {
    alignItems: 'center',
    marginBottom: 8,
  },
  floorShadow: {
    position: 'absolute',
    bottom: -3,
  },
  name: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 25,
    letterSpacing: -0.6,
    color: '#F4F0E8',
  },
  meta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    color: '#9C958F',
    fontVariant: ['tabular-nums'],
  },
  ratingsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 16,
  },
  ratingCol: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 4,
  },
  vertRule: {
    width: StyleSheet.hairlineWidth,
    height: 36,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  ratingValue: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 21,
    letterSpacing: -0.5,
    color: '#F4F0E8',
    fontVariant: ['tabular-nums'],
  },
  ratingLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
  },
  ratingSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 9.5,
    color: '#78716C',
    fontVariant: ['tabular-nums'],
  },
  footer: {
    gap: 7,
  },
  footerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  footerLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    color: '#E7E2D8',
  },
  footerRight: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    color: '#4C9A7A',
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2.5,
    backgroundColor: '#4C9A7A',
  },
  footerSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10.5,
    color: '#78716C',
    fontVariant: ['tabular-nums'],
  },
});
