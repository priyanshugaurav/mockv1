import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { CheckIcon, FlameIcon } from './icons/NavIcons';
import { ThemePalette } from '../theme/colors';

interface DayEntry {
  day: string;
  date: string;
  level: 0 | 1 | 2 | 3 | 4;
  isToday?: boolean;
}

const WEEK_DATA: DayEntry[] = [
  { day: 'M', date: '8', level: 2 },
  { day: 'T', date: '9', level: 3 },
  { day: 'W', date: '10', level: 4, isToday: true },
  { day: 'T', date: '11', level: 0 },
  { day: 'F', date: '12', level: 0 },
  { day: 'S', date: '13', level: 0 },
  { day: 'S', date: '14', level: 0 },
];

interface StreakStripProps {
  theme: ThemePalette;
}

/**
 * Borderless streak strip integrated directly onto the canvas in Light or Dark mode.
 */
export const StreakStrip = React.memo(function StreakStrip({ theme }: StreakStripProps) {
  const getLevelColor = (level: DayEntry['level']) => {
    if (level === 0) return theme.streakEmptyBg;
    return theme.streakDoneColors[level - 1];
  };

  return (
    <View style={styles.container}>
      {/* Streak header row */}
      <View style={styles.headerRow}>
        <View style={styles.streakTitleGroup}>
          <FlameIcon size={16} />
          <Text style={[styles.streakTitle, { color: theme.textPrimary }]}>
            12 day streak
          </Text>
        </View>

        <View style={styles.legendGroup}>
          <Text style={[styles.bestText, { color: theme.textSecondary }]}>
            Best 19d
          </Text>
          <View style={styles.legendSquares}>
            <View style={[styles.legendBox, { backgroundColor: theme.track }]} />
            <View
              style={[
                styles.legendBox,
                { backgroundColor: theme.streakDoneColors[0] },
              ]}
            />
            <View
              style={[
                styles.legendBox,
                { backgroundColor: theme.streakDoneColors[1] },
              ]}
            />
            <View
              style={[
                styles.legendBox,
                { backgroundColor: theme.streakDoneColors[3] },
              ]}
            />
          </View>
        </View>
      </View>

      {/* 7-day GitHub-style streak sequence */}
      <View style={styles.daysRow}>
        {WEEK_DATA.map((item, idx) => {
          const isCompleted = item.level > 0;
          return (
            <View key={`${item.day}-${idx}`} style={styles.dayColumn}>
              <Text
                style={[
                  styles.dayLabel,
                  { color: theme.textMuted },
                  item.isToday && [
                    styles.dayLabelToday,
                    { color: theme.textPrimary },
                  ],
                ]}
              >
                {item.day}
              </Text>

              <View
                style={[
                  styles.squareOuter,
                  item.isToday && { borderColor: theme.accentWarm },
                ]}
              >
                <View
                  style={[
                    styles.squareCell,
                    { backgroundColor: getLevelColor(item.level) },
                    !isCompleted && {
                      borderWidth: 1,
                      borderColor: theme.streakEmptyBorder,
                    },
                  ]}
                >
                  {isCompleted ? (
                    <CheckIcon
                      size={12}
                      color={theme.checkIcon}
                      strokeWidth={2.7}
                    />
                  ) : (
                    <Text
                      style={[styles.upcomingDate, { color: theme.textMuted }]}
                    >
                      {item.date}
                    </Text>
                  )}
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: 420,
    paddingVertical: 4,
    paddingHorizontal: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  streakTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  streakTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
    letterSpacing: -0.2,
  },
  legendGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bestText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
  },
  legendSquares: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  legendBox: {
    width: 8,
    height: 8,
    borderRadius: 2.5,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  dayLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
  },
  dayLabelToday: {
    fontFamily: 'PlusJakartaSans_700Bold',
  },
  squareOuter: {
    padding: 2.5,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  squareCell: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  upcomingDate: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
});
