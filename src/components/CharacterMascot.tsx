import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, View } from 'react-native';

export type MascotId = 'flame' | 'knight' | 'knight1' | 'knight2' | 'knight3';

/**
 * Switch the app mascot here to preview each option across every screen:
 * 'flame' | 'knight' | 'knight1' | 'knight2' | 'knight3'
 */
const ACTIVE_MASCOT: MascotId = 'knight';

interface MascotSpec {
  source: ImageSourcePropType;
  heightFrac: number;
  topFrac: number;
  trimWidthFrac: number;
  leftShiftFrac: number;
}

const MASCOT_ASSETS: Record<MascotId, MascotSpec> = {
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
}

/**
 * Illustrated mascot character.
 * - "left": trims source PNG padding and optically aligns body mass left.
 * - "trim": trims transparent edges cleanly while preserving centered stance.
 */
export function CharacterMascot({
  size = 164,
  align = 'center',
  variant = ACTIVE_MASCOT,
}: CharacterMascotProps) {
  const spec = MASCOT_ASSETS[variant];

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
    <Image
      source={spec.source}
      style={[styles.image, { width: size, height: size }]}
      resizeMode="contain"
    />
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
});
