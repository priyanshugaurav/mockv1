import React, { useEffect, useId, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  ImageSourcePropType,
  StyleSheet,
  View,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  LinearGradient,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';

export type RankTier = 'silver' | 'gold' | 'inspector';
export type MascotMood = 'idle' | 'correct' | 'wrong' | 'tired' | 'rank_up';
export type MascotId =
  | 'visor'
  | 'flame'
  | 'knight'
  | 'knight1'
  | 'knight2'
  | 'knight3';

export interface MascotSkinOption {
  id: MascotId;
  label: string;
  tagline: string;
}

export const MASCOT_SKINS: MascotSkinOption[] = [
  { id: 'visor', label: 'Sentinel', tagline: 'Reactive open-visor armor' },
  { id: 'flame', label: 'Ember', tagline: 'Warm focus spark' },
  { id: 'knight', label: 'Woolguard', tagline: 'Woven lance knit' },
  { id: 'knight1', label: 'Crusader', tagline: 'Sword & cross shield' },
  { id: 'knight2', label: 'Spearman', tagline: 'Vault bucket helm' },
  { id: 'knight3', label: 'Ronin', tagline: 'Obsidian blade stance' },
];

/**
 * Switch default mascot skin cleanly across the app.
 */
const ACTIVE_MASCOT: MascotId = 'knight';

export function getRankTierFromElo(elo: number): RankTier {
  if (elo >= 1600) return 'inspector';
  if (elo >= 1400) return 'gold';
  return 'silver';
}

interface TierArmorSpec {
  helmTop: string;
  helmBottom: string;
  helmStroke: string;
  trimPrimary: string;
  trimHighlight: string;
  pauldronFill: string;
  chestFill: string;
  cloakFill: string;
  beltFill: string;
  buckleFill: string;
  shieldFace: string;
  shieldStripe: string;
  auraColor: string;
}

const TIER_ARMOR: Record<RankTier, TierArmorSpec> = {
  silver: {
    helmTop: '#A4ABB5',
    helmBottom: '#5D636D',
    helmStroke: '#383C44',
    trimPrimary: '#D2D8E0',
    trimHighlight: '#EAEEF3',
    pauldronFill: '#878E99',
    chestFill: '#6E747F',
    cloakFill: '#844943',
    beltFill: '#4A3A36',
    buckleFill: '#CBD2DC',
    shieldFace: '#C8C1B8',
    shieldStripe: '#844943',
    auraColor: '#94A3B8',
  },
  gold: {
    helmTop: '#8C857D',
    helmBottom: '#4E4944',
    helmStroke: '#2D2926',
    trimPrimary: '#E5A124',
    trimHighlight: '#FDE68A',
    pauldronFill: '#787169',
    chestFill: '#635C55',
    cloakFill: '#A8483E',
    beltFill: '#54352B',
    buckleFill: '#F59E0B',
    shieldFace: '#EFE8DD',
    shieldStripe: '#A8483E',
    auraColor: '#F59E0B',
  },
  inspector: {
    helmTop: '#3C3844',
    helmBottom: '#19171E',
    helmStroke: '#100E13',
    trimPrimary: '#F5B82E',
    trimHighlight: '#FEF08A',
    pauldronFill: '#2E2A35',
    chestFill: '#25222C',
    cloakFill: '#B94238',
    beltFill: '#3B201E',
    buckleFill: '#FBBF24',
    shieldFace: '#27232E',
    shieldStripe: '#F5B82E',
    auraColor: '#FBBF24',
  },
};

interface StaticMascotSpec {
  source: ImageSourcePropType;
  heightFrac: number;
  topFrac: number;
  trimWidthFrac: number;
  leftShiftFrac: number;
}

const STATIC_MASCOTS: Record<Exclude<MascotId, 'visor'>, StaticMascotSpec> = {
  flame: {
    source: require('../../assets/flame-mascot.png'),
    heightFrac: 0.867,
    topFrac: 0.065,
    trimWidthFrac: 0.61,
    leftShiftFrac: 0.194,
  },
  knight: {
    source: require('../../assets/knight.png'),
    heightFrac: 0.88,
    topFrac: 0.06,
    trimWidthFrac: 0.54,
    leftShiftFrac: 0.29,
  },
  knight1: {
    source: require('../../assets/knight1.png'),
    heightFrac: 0.876,
    topFrac: 0.061,
    trimWidthFrac: 0.73,
    leftShiftFrac: 0.17,
  },
  knight2: {
    source: require('../../assets/knight2.png'),
    heightFrac: 0.875,
    topFrac: 0.061,
    trimWidthFrac: 0.42,
    leftShiftFrac: 0.33,
  },
  knight3: {
    source: require('../../assets/knight3.png'),
    heightFrac: 0.875,
    topFrac: 0.061,
    trimWidthFrac: 0.68,
    leftShiftFrac: 0.2,
  },
};

interface CharacterMascotProps {
  size?: number;
  align?: 'center' | 'left' | 'trim';
  variant?: MascotId;
  rankTier?: RankTier;
  mood?: MascotMood;
}

/**
 * State-aware open-visor knight mascot supporting tier armor progression
 * (`silver` -> `gold` -> `inspector`) and live expression reactions (`idle`,
 * `correct`, `wrong`, `tired`, `rank_up`), plus selectable PNG skins.
 */
export function CharacterMascot({
  size = 164,
  align = 'center',
  variant = ACTIVE_MASCOT,
  rankTier = 'gold',
  mood = 'idle',
}: CharacterMascotProps) {
  const [reactScale] = useState(() => new Animated.Value(1));
  const [reactY] = useState(() => new Animated.Value(0));
  const [reactTilt] = useState(() => new Animated.Value(0));
  const prevStateRef = useRef(`${variant}-${rankTier}-${mood}`);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');

  useEffect(() => {
    const sig = `${variant}-${rankTier}-${mood}`;
    if (prevStateRef.current === sig) return;
    prevStateRef.current = sig;

    if (mood === 'wrong') {
      Animated.sequence([
        Animated.timing(reactTilt, {
          toValue: -1,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(reactTilt, {
          toValue: 1,
          duration: 55,
          useNativeDriver: true,
        }),
        Animated.timing(reactTilt, {
          toValue: 0,
          duration: 45,
          useNativeDriver: true,
        }),
      ]).start();
      return;
    }

    if (mood === 'tired') {
      Animated.spring(reactY, {
        toValue: 3,
        damping: 18,
        stiffness: 220,
        useNativeDriver: true,
      }).start();
      return;
    }

    reactY.setValue(0);
    Animated.sequence([
      Animated.timing(reactScale, {
        toValue: mood === 'rank_up' ? 1.09 : 1.05,
        duration: 85,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(reactScale, {
        toValue: 1,
        damping: 14,
        stiffness: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [mood, rankTier, variant, reactScale, reactTilt, reactY]);

  const rotateStr = reactTilt.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-5deg', '0deg', '5deg'],
  });

  if (variant !== 'visor') {
    const spec = STATIC_MASCOTS[variant];
    if (align === 'left' || align === 'trim') {
      const rawSize = Math.round(size / spec.heightFrac);
      const visualWidth = Math.round(rawSize * spec.trimWidthFrac);
      const marginLeft =
        align === 'left'
          ? -Math.round(rawSize * spec.leftShiftFrac)
          : -Math.round((rawSize - visualWidth) / 2);

      return (
        <View
          style={[
            align === 'left' ? styles.leftTrimFrame : styles.centerTrimFrame,
            { width: visualWidth, height: size },
          ]}
        >
          <Image
            source={spec.source}
            style={{
              width: rawSize,
              height: rawSize,
              marginTop: -Math.round(rawSize * spec.topFrac),
              marginLeft,
            }}
            resizeMode="contain"
          />
        </View>
      );
    }

    return (
      <Animated.View
        style={{
          transform: [
            { scale: reactScale },
            { translateY: reactY },
            { rotate: rotateStr },
          ],
        }}
      >
        <Image
          source={spec.source}
          style={[styles.image, { width: size, height: size }]}
          resizeMode="contain"
        />
      </Animated.View>
    );
  }

  const armor = TIER_ARMOR[rankTier];
  const helmGradId = `helm-${uid}`;
  const auraGradId = `aura-${uid}`;
  const isLeftAligned = align === 'left';

  return (
    <Animated.View
      style={[
        isLeftAligned ? styles.visorLeft : styles.visorCenter,
        {
          width: isLeftAligned ? Math.round(size * 0.78) : size,
          height: size,
          transform: [
            { scale: reactScale },
            { translateY: reactY },
            { rotate: rotateStr },
          ],
        },
      ]}
    >
      <Svg
        width={size}
        height={size}
        viewBox="0 0 200 200"
        style={isLeftAligned ? { marginLeft: -Math.round(size * 0.11) } : undefined}
      >
        <Defs>
          <LinearGradient id={helmGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={armor.helmTop} />
            <Stop offset="100%" stopColor={armor.helmBottom} />
          </LinearGradient>
          <RadialGradient id={auraGradId} cx="50%" cy="46%" r="50%">
            <Stop
              offset="0%"
              stopColor={armor.auraColor}
              stopOpacity={rankTier === 'inspector' || mood === 'rank_up' ? '0.28' : '0.12'}
            />
            <Stop offset="100%" stopColor={armor.auraColor} stopOpacity="0" />
          </RadialGradient>
        </Defs>

        {/* Subtle Tier Aura Behind Mascot */}
        <Circle cx="100" cy="96" r="82" fill={`url(#${auraGradId})`} />

        {/* Rank Upgrade / Inspector Cape Drape */}
        {rankTier !== 'silver' ? (
          <Path
            d="M58 118 L40 166 Q66 172 78 158 L122 158 Q136 172 160 164 L142 118 Z"
            fill={armor.cloakFill}
            stroke="#241515"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ) : null}

        {/* Left Weapon / Lance (upgrades from Iron Spear -> Gilded Broadsword) */}
        {rankTier === 'inspector' ? (
          <Path
            d="M40 34 L46 66 L44 128 L36 128 L34 66 Z"
            fill="#E2E8F0"
            stroke="#232127"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        ) : (
          <Path
            d="M41 42 L45 166 L37 166 L39 42 Z"
            fill={rankTier === 'gold' ? '#784830' : '#645A52'}
            stroke="#2A2420"
            strokeWidth={1.6}
          />
        )}
        {rankTier !== 'inspector' ? (
          <Path
            d="M40 24 L48 48 L32 48 Z"
            fill={rankTier === 'gold' ? '#F5B82E' : '#AEB5BF'}
            stroke="#2D2B30"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        ) : (
          <>
            <Rect
              x="29"
              y="124"
              width="22"
              height="6"
              rx="3"
              fill={armor.trimPrimary}
              stroke="#241D12"
              strokeWidth={1.5}
            />
            <Circle cx="40" cy="146" r="4.5" fill={armor.trimPrimary} />
          </>
        )}

        {/* Boots */}
        <Rect
          x="74"
          y="162"
          width="20"
          height="19"
          rx="8"
          fill="#342C29"
          stroke="#1B1615"
          strokeWidth={2}
        />
        <Rect
          x="106"
          y="162"
          width="20"
          height="19"
          rx="8"
          fill="#342C29"
          stroke="#1B1615"
          strokeWidth={2}
        />

        {/* Lower Tunic & Chainmail Hem */}
        <Path
          d="M71 136 L129 136 L133 166 L104 166 L100 158 L96 166 L67 166 Z"
          fill={armor.cloakFill}
          stroke="#261918"
          strokeWidth={2}
          strokeLinejoin="round"
        />

        {/* Armored Chestplate */}
        <Rect
          x="68"
          y="114"
          width="64"
          height="32"
          rx="12"
          fill={armor.chestFill}
          stroke={armor.helmStroke}
          strokeWidth={2.2}
        />

        {/* Chest Belt & Tier Medallion */}
        <Rect
          x="68"
          y="134"
          width="64"
          height="8"
          rx="3"
          fill={armor.beltFill}
        />
        <Rect
          x="93"
          y="132"
          width="14"
          height="12"
          rx="3"
          fill={armor.buckleFill}
          stroke="#211A14"
          strokeWidth={1.5}
        />
        {rankTier === 'gold' ? (
          <Path
            d="M91 122 L100 128 L109 122"
            stroke={armor.trimPrimary}
            strokeWidth={2.4}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
        {rankTier === 'inspector' ? (
          <>
            <Polygon
              points="100,117 102.5,123 109,123.5 104,127.5 105.5,133.5 100,130 94.5,133.5 96,127.5 91,123.5 97.5,123"
              fill={armor.trimHighlight}
              stroke="#78350F"
              strokeWidth={1}
            />
            <Circle cx="82" cy="124" r="2.2" fill={armor.trimPrimary} />
            <Circle cx="118" cy="124" r="2.2" fill={armor.trimPrimary} />
          </>
        ) : null}

        {/* Left Gauntlet Holding Weapon */}
        <Circle
          cx="43"
          cy="132"
          r="10"
          fill={armor.pauldronFill}
          stroke={armor.helmStroke}
          strokeWidth={2}
        />

        {/* Shoulder Pauldrons (layered & trimmed for Gold / Inspector) */}
        <Path
          d="M52 126 Q54 106 74 112 L72 132 Q58 134 52 126 Z"
          fill={armor.pauldronFill}
          stroke={armor.helmStroke}
          strokeWidth={2}
        />
        <Path
          d="M148 126 Q146 106 126 112 L128 132 Q142 134 148 126 Z"
          fill={armor.pauldronFill}
          stroke={armor.helmStroke}
          strokeWidth={2}
        />
        {rankTier !== 'silver' ? (
          <>
            <Path
              d="M53 125 Q56 109 73 113"
              stroke={armor.trimPrimary}
              strokeWidth={2.5}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M147 125 Q144 109 127 113"
              stroke={armor.trimPrimary}
              strokeWidth={2.5}
              strokeLinecap="round"
              fill="none"
            />
          </>
        ) : null}

        {/* Right Shield */}
        <Path
          d="M126 118 L160 112 L158 144 Q156 158 142 165 Q128 158 126 142 Z"
          fill={armor.shieldFace}
          stroke={armor.helmStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
        <Path
          d="M142 117 L142 160 M130 137 L154 134"
          stroke={armor.shieldStripe}
          strokeWidth={3.2}
          strokeLinecap="round"
        />
        <Circle
          cx="142"
          cy="135.5"
          r="4.2"
          fill={armor.trimPrimary}
          stroke={armor.helmStroke}
          strokeWidth={1.3}
        />

        {/* Helmet Plume / Crown Crest */}
        {rankTier === 'silver' ? (
          <Path
            d="M95 36 Q100 22 108 32 Q105 38 100 40 Z"
            fill={armor.cloakFill}
            stroke={armor.helmStroke}
            strokeWidth={1.6}
          />
        ) : null}
        {rankTier === 'gold' ? (
          <Path
            d="M98 40 Q94 16 118 18 Q128 24 120 38 Q112 31 103 41 Z"
            fill={armor.cloakFill}
            stroke="#291515"
            strokeWidth={1.8}
            strokeLinejoin="round"
          />
        ) : null}
        {rankTier === 'inspector' ? (
          <>
            <Path
              d="M98 42 Q88 18 120 14 Q134 22 124 38 Q114 31 104 42 Z"
              fill={armor.cloakFill}
              stroke="#291515"
              strokeWidth={1.8}
            />
            <Polygon
              points="79,43 85,26 94,35 100,22 106,35 115,26 121,43"
              fill={armor.trimPrimary}
              stroke="#451A03"
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
            <Circle cx="100" cy="36" r="2.6" fill="#B94238" />
          </>
        ) : null}

        {/* Main Rounded Knight Helmet */}
        <Path
          d="M54 88 C54 44, 146 44, 146 88 L144 108 C144 118, 56 118, 56 108 Z"
          fill={`url(#${helmGradId})`}
          stroke={armor.helmStroke}
          strokeWidth={2.5}
        />

        {/* Helmet Crown & Center Seam Highlights */}
        <Path
          d="M100 44 L100 66"
          stroke={armor.trimPrimary}
          strokeWidth={rankTier === 'silver' ? 2 : 3}
          strokeLinecap="round"
        />
        <Path
          d="M66 64 Q82 50 100 50"
          stroke="#FFFFFF"
          strokeOpacity={0.28}
          strokeWidth={2.4}
          strokeLinecap="round"
          fill="none"
        />

        {/* Open-Visor Outer Trim Frame */}
        <Path
          d="M56 76 Q100 66 144 76 L142 104 Q100 112 58 104 Z"
          fill="#161419"
          stroke={armor.trimPrimary}
          strokeWidth={rankTier === 'silver' ? 2.6 : 3.2}
          strokeLinejoin="round"
        />

        {/* Subtle Inner Visor Ambient Shadow Depth */}
        <Ellipse cx="100" cy="89" rx="34" ry="12" fill="#231F29" fillOpacity={0.75} />

        {/* State-Aware Expressive Eyes Inside Open Visor */}
        {mood === 'correct' ? (
          <>
            {/* Joyful curved eyes */}
            <Path
              d="M73 91 Q83 78 93 91"
              stroke="#FAF8F4"
              strokeWidth={4}
              strokeLinecap="round"
              fill="none"
            />
            <Path
              d="M107 91 Q117 78 127 91"
              stroke="#FAF8F4"
              strokeWidth={4}
              strokeLinecap="round"
              fill="none"
            />
            {/* Warm happy cheek glints */}
            <Ellipse cx="70" cy="96" rx="4.5" ry="2.2" fill="#E06B58" fillOpacity={0.85} />
            <Ellipse cx="130" cy="96" rx="4.5" ry="2.2" fill="#E06B58" fillOpacity={0.85} />
            {/* Emerald celebratory sparks */}
            <Polygon
              points="162,48 164,54 170,56 164,58 162,64 160,58 154,56 160,54"
              fill="#34D399"
            />
            <Circle cx="36" cy="56" r="2.6" fill="#FBBF24" />
          </>
        ) : null}

        {mood === 'rank_up' ? (
          <>
            {/* Radiant Wide Eyes + Gold Star Highlights */}
            <Circle cx="83" cy="89" r="9.5" fill="#FAF8F4" />
            <Circle cx="117" cy="89" r="9.5" fill="#FAF8F4" />
            <Circle cx="83" cy="89" r="5.5" fill="#18161B" />
            <Circle cx="117" cy="89" r="5.5" fill="#18161B" />
            <Polygon
              points="83,83 84.5,87.5 89,89 84.5,90.5 83,95 81.5,90.5 77,89 81.5,87.5"
              fill="#FBBF24"
            />
            <Polygon
              points="117,83 118.5,87.5 123,89 118.5,90.5 117,95 115.5,90.5 111,89 115.5,87.5"
              fill="#FBBF24"
            />
            {/* Celebratory Golden Sparkles */}
            <Polygon
              points="156,42 158,49 165,51 158,53 156,60 154,53 147,51 154,49"
              fill="#FBBF24"
            />
            <Polygon
              points="46,44 47.5,48.5 52,50 47.5,51.5 46,56 44.5,51.5 40,50 44.5,48.5"
              fill="#FBBF24"
            />
            <Circle cx="144" cy="30" r="2.5" fill="#FDE68A" />
          </>
        ) : null}

        {mood === 'wrong' ? (
          <>
            {/* Surprised sclera + slanted furrowed brows */}
            <Circle cx="83" cy="90" r="9" fill="#FAF8F4" />
            <Circle cx="117" cy="90" r="9" fill="#FAF8F4" />
            <Circle cx="84" cy="91" r="3.6" fill="#18161B" />
            <Circle cx="116" cy="91" r="3.6" fill="#18161B" />
            <Path
              d="M72 80 L92 85"
              stroke="#E06B58"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            <Path
              d="M128 80 L108 85"
              stroke="#E06B58"
              strokeWidth={3.2}
              strokeLinecap="round"
            />
            {/* Tiny wince drop on temple */}
            <Path
              d="M151 74 Q156 80 151 84 Q146 80 151 74 Z"
              fill="#E06B58"
            />
          </>
        ) : null}

        {mood === 'tired' ? (
          <>
            {/* Half-lidded sleepy eyes */}
            <Circle cx="83" cy="89" r="9" fill="#E7E2DA" />
            <Circle cx="117" cy="89" r="9" fill="#E7E2DA" />
            <Circle cx="83" cy="92" r="4" fill="#18161B" />
            <Circle cx="117" cy="92" r="4" fill="#18161B" />
            <Path d="M72 81 H94 V90 H72 Z" fill="#231F29" />
            <Path d="M106 81 H128 V90 H106 Z" fill="#231F29" />
            <Path
              d="M73 90 L93 90 M107 90 L127 90"
              stroke="#FAF8F4"
              strokeWidth={2}
              strokeLinecap="round"
            />
            {/* Small sleepy cue */}
            <Path
              d="M150 56 H158 L150 64 H158"
              stroke="#A8A29E"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
          </>
        ) : null}

        {mood === 'idle' ? (
          <>
            {/* Alert warm open-visor eyes with crisp catchlight */}
            <Ellipse cx="83" cy="89" rx="8.8" ry="9.8" fill="#FAF8F4" />
            <Ellipse cx="117" cy="89" rx="8.8" ry="9.8" fill="#FAF8F4" />
            <Circle cx="84.5" cy="89" r="5" fill="#18161B" />
            <Circle cx="115.5" cy="89" r="5" fill="#18161B" />
            <Circle cx="86.5" cy="86.5" r="2" fill="#FFFFFF" />
            <Circle cx="117.5" cy="86.5" r="2" fill="#FFFFFF" />
          </>
        ) : null}

        {/* Gold/Inspector Side Cheek Rivets */}
        <Circle cx="61" cy="70" r="1.6" fill={armor.trimHighlight} />
        <Circle cx="139" cy="70" r="1.6" fill={armor.trimHighlight} />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  image: {
    alignSelf: 'center',
  },
  leftTrimFrame: {
    alignSelf: 'flex-start',
    overflow: 'visible',
  },
  centerTrimFrame: {
    alignSelf: 'center',
    overflow: 'visible',
  },
  visorLeft: {
    alignItems: 'flex-start',
    justifyContent: 'center',
    overflow: 'visible',
  },
  visorCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
});
