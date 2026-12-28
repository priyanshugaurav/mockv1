import React, { useEffect, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Swords, Users, X } from 'lucide-react-native';
import { GHOST_OPPONENTS } from '../../data/rankData';
import { ThemePalette } from '../../theme/colors';
import { hapticLight, hapticSuccess } from '../../utils/haptics';

const RUG_TEXTURE = require('../../../assets/rug-texture.png');

export type MatchmakingKind = 'duel-1v1' | 'group-fight';

interface MatchmakingOverlayProps {
  kind: MatchmakingKind;
  roomCode?: string;
  theme: ThemePalette;
  userRp: number;
  onMatched: () => void;
  onCancel: () => void;
}

/**
 * Full-screen 5-second matchmaking overlay (hides bottom nav):
 * - Counts down from 5.0s searching live players near user's RP
 * - Falls back cleanly to an async ghost rival (1v1) or 10-player room (Group)
 * - Launches directly into the rated Arena after a short matched confirmation
 */
export function MatchmakingOverlay({
  kind,
  roomCode,
  theme,
  userRp,
  onMatched,
  onCancel,
}: MatchmakingOverlayProps) {
  const insets = useSafeAreaInsets();
  const isDuel = kind === 'duel-1v1';
  const [elapsedMs, setElapsedMs] = useState(0);
  const [phase, setPhase] = useState<'searching' | 'matched'>('searching');
  const [ghost] = useState(
    () =>
      GHOST_OPPONENTS[Math.floor(Math.random() * GHOST_OPPONENTS.length)]
  );
  const [pulse] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [pulse]);

  useEffect(() => {
    const totalSearchMs = isDuel ? 5000 : roomCode ? 1600 : 2800;
    const start = Date.now();
    const id = setInterval(() => {
      const e = Math.min(totalSearchMs, Date.now() - start);
      setElapsedMs(e);
      if (e >= totalSearchMs) {
        clearInterval(id);
        hapticSuccess();
        setPhase('matched');
      }
    }, 100);
    return () => clearInterval(id);
  }, [isDuel, roomCode]);

  useEffect(() => {
    if (phase !== 'matched') return;
    const id = setTimeout(() => {
      onMatched();
    }, 950);
    return () => clearTimeout(id);
  }, [onMatched, phase]);

  const accent = isDuel
    ? theme.isDark
      ? '#CC6D62'
      : '#9E473D'
    : theme.accentWarm;
  const remainingSec = Math.max(
    0,
    ((isDuel ? 5000 : roomCode ? 1600 : 2800) - elapsedMs) / 1000
  );

  const ringScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.85],
  });
  const ringOpacity = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.45, 0],
  });

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.root,
        {
          backgroundColor: theme.isDark ? '#0A0A0C' : '#E7DED7',
          paddingTop: Math.max(insets.top, 20) + 12,
          paddingBottom: Math.max(insets.bottom, 20) + 16,
        },
      ]}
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

      <View style={styles.topRow}>
        <Text style={[styles.kicker, { color: accent }]}>
          {isDuel ? '1V1 DUEL · ±RP (K=32)' : 'GROUP FIGHT · ±RP (K=28)'}
        </Text>
        <TouchableOpacity
          onPress={() => {
            hapticLight();
            onCancel();
          }}
          style={[
            styles.cancelBtn,
            {
              backgroundColor: theme.isDark ? '#17161B' : '#FAF8F4',
              borderColor: theme.isDark ? '#2B2933' : '#DCD3C6',
            },
          ]}
        >
          <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
        </TouchableOpacity>
      </View>

      <View style={styles.center}>
        <View style={styles.radarWrap}>
          {phase === 'searching' ? (
            <Animated.View
              style={[
                styles.radarRing,
                {
                  borderColor: accent,
                  opacity: ringOpacity,
                  transform: [{ scale: ringScale }],
                },
              ]}
            />
          ) : null}
          <View
            style={[
              styles.radarCore,
              {
                backgroundColor: theme.isDark ? '#18171C' : '#FAF8F4',
                borderColor: accent,
              },
            ]}
          >
            {isDuel ? (
              <Swords size={28} color={accent} strokeWidth={2} />
            ) : (
              <Users size={28} color={accent} strokeWidth={2} />
            )}
          </View>
        </View>

        {phase === 'searching' ? (
          <>
            <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>
              {isDuel
                ? 'Finding live rival…'
                : roomCode
                  ? `Joining ${roomCode}…`
                  : 'Filling 10-player room…'}
            </Text>
            <Text style={[styles.subText, { color: theme.textSecondary }]}>
              {isDuel
                ? `Searching near ${userRp.toLocaleString('en-US')} RP · ghost fallback in ${remainingSec.toFixed(1)}s`
                : `Matching rated contenders · ${remainingSec.toFixed(1)}s`}
            </Text>
          </>
        ) : (
          <>
            <Text style={[styles.mainTitle, { color: theme.textPrimary }]}>
              {isDuel
                ? 'Ghost Rival Matched'
                : roomCode
                  ? `Room ${roomCode} Ready`
                  : '10-Player Room Ready'}
            </Text>
            <Text style={[styles.subText, { color: accent }]}>
              {isDuel
                ? `${ghost.name} · ${ghost.tier} · ${ghost.rp} RP (avg ${ghost.avgSec}s/Q)`
                : 'Entering rated arena…'}
            </Text>
          </>
        )}
      </View>

      <View style={styles.footer}>
        <Text style={[styles.footerNote, { color: theme.textMuted }]}>
          {isDuel
            ? 'No live opponent available — async ghost preserves fair K=32 RP'
            : 'All 10 players solve identical Tier-1 PYQs'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 900,
    elevation: 20,
    paddingHorizontal: 22,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.5,
  },
  cancelBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    alignItems: 'center',
    gap: 14,
  },
  radarWrap: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  radarRing: {
    position: 'absolute',
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 2,
  },
  radarCore: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  subText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
  },
  footerNote: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    textAlign: 'center',
  },
});
