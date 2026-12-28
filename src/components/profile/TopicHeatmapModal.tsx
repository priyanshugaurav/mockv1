import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { INITIAL_MATHS_CHAPTERS } from '../TopicsBottomSheet';
import { ThemePalette } from '../../theme/colors';
import { hapticLight } from '../../utils/haptics';
import { computeSubTopicLevel, TopicStat } from '../../utils/profileStore';

type HeatmapFilter = 'all' | 'weak' | 'mastered';

interface TopicHeatmapModalProps {
  visible: boolean;
  theme: ThemePalette;
  topicStats: Record<string, TopicStat>;
  onClose: () => void;
}

function getLevelTileColor(level: number, isDark: boolean): string {
  if (level === 0) return isDark ? 'rgba(255,255,255,0.05)' : 'rgba(30,27,24,0.07)';
  if (level <= 3) return isDark ? 'rgba(200, 109, 99, 0.36)' : 'rgba(148, 76, 68, 0.3)';
  if (level <= 6) return isDark ? 'rgba(240, 173, 58, 0.38)' : 'rgba(201, 123, 14, 0.32)';
  if (level <= 9) return isDark ? 'rgba(76, 154, 122, 0.42)' : 'rgba(45, 110, 82, 0.34)';
  return isDark ? '#4C9A7A' : '#2D6E52';
}

export function TopicHeatmapModal({
  visible,
  theme,
  topicStats,
  onClose,
}: TopicHeatmapModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;
  const [filter, setFilter] = useState<HeatmapFilter>('all');

  const bg = isDark ? '#0A0A0C' : '#EFEBE4';
  const surface = isDark ? '#141418' : '#FAF8F4';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(30,27,24,0.07)';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const amber = isDark ? '#F0AD3A' : '#C97B0E';
  const crimson = isDark ? '#C86D63' : '#944C44';

  const allEntries = useMemo(() => {
    const out: {
      id: string;
      name: string;
      chapterName: string;
      level: number;
      questions: number;
      accuracy: number;
      avgSec: number;
      isMastered: boolean;
    }[] = [];
    for (const ch of INITIAL_MATHS_CHAPTERS) {
      for (const sub of ch.subTopics) {
        const info = computeSubTopicLevel(topicStats[sub.id]);
        out.push({
          id: sub.id,
          name: sub.name,
          chapterName: ch.name,
          ...info,
        });
      }
    }
    return out;
  }, [topicStats]);

  const masteredCount = allEntries.filter((e) => e.isMastered).length;
  const startedCount = allEntries.filter((e) => e.questions > 0).length;

  const filteredChapters = useMemo(() => {
    return INITIAL_MATHS_CHAPTERS.map((ch) => {
      const subs = ch.subTopics
        .map((sub) => ({
          ...sub,
          meta: computeSubTopicLevel(topicStats[sub.id]),
        }))
        .filter((s) => {
          if (filter === 'mastered') return s.meta.isMastered;
          if (filter === 'weak') return s.meta.level < 4;
          return true;
        });
      return { ...ch, subs };
    }).filter((ch) => ch.subs.length > 0);
  }, [filter, topicStats]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.root,
          {
            backgroundColor: bg,
            paddingTop: Math.max(insets.top, 14) + 8,
          },
        ]}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.textPrimary }]}>
              43 Topics
            </Text>
            <Text style={[styles.sub, { color: theme.textMuted }]}>
              {`${masteredCount} mastered · ${startedCount} practiced`}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => {
              hapticLight();
              onClose();
            }}
            hitSlop={10}
            style={[
              styles.closeBtn,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <X size={18} color={theme.textPrimary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 24 },
          ]}
        >
          {/* Compact 43-Tile Visual Heatmap */}
          <View
            style={[
              styles.heatmapCard,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <View style={styles.heatmapTop}>
              <Text style={[styles.kicker, { color: theme.textMuted }]}>
                DIAGNOSTIC HEATMAP
              </Text>
              <Text style={[styles.ruleText, { color: theme.textMuted }]}>
                L10: 120+ Qs · ≥85% · ≤40s
              </Text>
            </View>

            <View style={styles.grid}>
              {allEntries.map((entry) => (
                <View
                  key={entry.id}
                  style={[
                    styles.heatTile,
                    {
                      backgroundColor: getLevelTileColor(entry.level, isDark),
                      borderColor: entry.isMastered ? emerald : 'transparent',
                    },
                  ]}
                />
              ))}
            </View>

            <View style={styles.legendRow}>
              {[
                { label: 'L0', color: getLevelTileColor(0, isDark) },
                { label: 'L1–3', color: getLevelTileColor(2, isDark) },
                { label: 'L4–6', color: getLevelTileColor(5, isDark) },
                { label: 'L7–9', color: getLevelTileColor(8, isDark) },
                { label: 'L10', color: getLevelTileColor(10, isDark) },
              ].map((item) => (
                <View key={item.label} style={styles.legendItem}>
                  <View
                    style={[styles.legendSwatch, { backgroundColor: item.color }]}
                  />
                  <Text style={[styles.legendText, { color: theme.textMuted }]}>
                    {item.label}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Filter Pills */}
          <View style={styles.filterRow}>
            {(['all', 'weak', 'mastered'] as HeatmapFilter[]).map((key) => {
              const active = filter === key;
              return (
                <Pressable
                  key={key}
                  onPress={() => {
                    hapticLight();
                    setFilter(key);
                  }}
                  style={[
                    styles.filterPill,
                    {
                      backgroundColor: active
                        ? isDark
                          ? '#F4F0E8'
                          : '#1E1B18'
                        : surface,
                      borderColor: active ? 'transparent' : border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active
                          ? isDark
                            ? '#141215'
                            : '#FAF8F4'
                          : theme.textSecondary,
                      },
                    ]}
                  >
                    {key === 'all'
                      ? 'All (43)'
                      : key === 'weak'
                        ? 'Needs work'
                        : `Mastered (${masteredCount})`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Chapter List */}
          {filteredChapters.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                No topics match this filter yet.
              </Text>
            </View>
          ) : (
            filteredChapters.map((ch) => (
              <View key={ch.id} style={styles.chapterGroup}>
                <Text style={[styles.kicker, { color: theme.textMuted }]}>
                  {ch.name.toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.chapterCard,
                    { backgroundColor: surface, borderColor: border },
                  ]}
                >
                  {ch.subs.map((sub, idx) => {
                    const lvColor = sub.meta.isMastered
                      ? emerald
                      : sub.meta.level === 0
                        ? theme.textMuted
                        : sub.meta.level <= 3
                          ? crimson
                          : sub.meta.level <= 6
                            ? amber
                            : emerald;
                    return (
                      <View
                        key={sub.id}
                        style={[
                          styles.subRow,
                          idx < ch.subs.length - 1 && {
                            borderBottomWidth: StyleSheet.hairlineWidth,
                            borderBottomColor: divider,
                          },
                        ]}
                      >
                        <View style={styles.subLeft}>
                          <Text
                            style={[styles.subName, { color: theme.textPrimary }]}
                            numberOfLines={1}
                          >
                            {sub.name}
                          </Text>
                          <Text
                            style={[styles.subMeta, { color: theme.textMuted }]}
                          >
                            {sub.meta.questions === 0
                              ? 'Not attempted yet'
                              : `${sub.meta.questions} Qs · ${sub.meta.accuracy}% acc · ${sub.meta.avgSec}s avg`}
                          </Text>
                        </View>
                        <View style={styles.subRight}>
                          <Text style={[styles.subLv, { color: lvColor }]}>
                            {`L${sub.meta.level}`}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
  },
  sub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  content: {
    gap: 14,
  },
  heatmapCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 12,
  },
  heatmapTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  kicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.25,
  },
  ruleText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  heatTile: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flexWrap: 'wrap',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendSwatch: {
    width: 10,
    height: 10,
    borderRadius: 3,
  },
  legendText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  chapterGroup: {
    gap: 7,
  },
  chapterCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  subLeft: {
    flex: 1,
    gap: 2,
    minWidth: 0,
  },
  subName: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  subMeta: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  subRight: {
    minWidth: 32,
    alignItems: 'flex-end',
  },
  subLv: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 12.5,
    fontVariant: ['tabular-nums'],
  },
});
