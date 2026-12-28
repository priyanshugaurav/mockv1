import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Copy, KeyRound, Trophy, Users, X } from 'lucide-react-native';
import {
  getDivisionProgress,
  LAST_SPRINT_RESULTS,
  LeaderboardEntry,
  RECENT_RANK_MATCHES,
  WEEKLY_LEADERBOARD_TOP,
} from '../../data/rankData';
import { ThemePalette } from '../../theme/colors';
import { hapticLight, hapticMedium, hapticSuccess } from '../../utils/haptics';

function getMedalColor(rank: number, isDark: boolean): string {
  if (rank === 1) return '#D9A441';
  if (rank === 2) return isDark ? '#B9C0C8' : '#7E858E';
  if (rank === 3) return '#C07A55';
  return isDark ? '#78716C' : '#8A837C';
}

interface WeeklyLeaderboardModalProps {
  visible: boolean;
  theme: ThemePalette;
  userRank: number;
  userTier: string;
  userRp: number;
  weeklyGain: number;
  resetLabel: string;
  onClose: () => void;
}

export function WeeklyLeaderboardModal({
  visible,
  theme,
  userRank,
  userTier,
  userRp,
  weeklyGain,
  resetLabel,
  onClose,
}: WeeklyLeaderboardModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;
  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const surfaceBg = isDark ? '#0F0E12' : '#F3EEE7';
  const cardBg = isDark ? '#17161B' : '#FAF8F4';
  const borderColor = isDark ? '#28262F' : '#DFD7CE';

  const youEntry: LeaderboardEntry = {
    rank: userRank,
    name: 'You',
    handle: '@you',
    tier: userTier,
    rp: userRp,
    weeklyGain,
    isYou: true,
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.tallSheet,
            {
              backgroundColor: surfaceBg,
              borderColor,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: borderColor }]} />

          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <Text style={[styles.modalEyebrow, { color: theme.accentWarm }]}>
                WEEKLY LEAGUE
              </Text>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                Gold Division
              </Text>
              <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                {`Top 10 promote to Platinum · ${resetLabel}`}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                onClose();
              }}
              style={[
                styles.closeBtn,
                { backgroundColor: cardBg, borderColor },
              ]}
              hitSlop={8}
            >
              <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetScroll}
          >
            {WEEKLY_LEADERBOARD_TOP.map((entry, idx) => {
              const showPromoLine = idx === 10;
              return (
                <React.Fragment key={entry.handle}>
                  {showPromoLine ? (
                    <View style={styles.promoDivider}>
                      <View
                        style={[styles.promoLine, { backgroundColor: emerald }]}
                      />
                      <Text style={[styles.promoText, { color: emerald }]}>
                        PROMOTION CUTOFF
                      </Text>
                      <View
                        style={[styles.promoLine, { backgroundColor: emerald }]}
                      />
                    </View>
                  ) : null}
                  <View
                    style={[
                      styles.lbRow,
                      {
                        backgroundColor: cardBg,
                        borderColor,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.lbRank,
                        { color: getMedalColor(entry.rank, isDark) },
                      ]}
                    >
                      {`#${entry.rank}`}
                    </Text>
                    <View style={styles.lbMeta}>
                      <Text
                        style={[styles.lbName, { color: theme.textPrimary }]}
                        numberOfLines={1}
                      >
                        {entry.name}
                      </Text>
                      <Text
                        style={[styles.lbTier, { color: theme.textMuted }]}
                        numberOfLines={1}
                      >
                        {entry.tier}
                      </Text>
                    </View>
                    <View style={styles.lbRight}>
                      <Text
                        style={[styles.lbRp, { color: theme.textPrimary }]}
                      >
                        {entry.rp.toLocaleString('en-US')}
                      </Text>
                      <Text style={[styles.lbGain, { color: emerald }]}>
                        {`+${entry.weeklyGain} wk`}
                      </Text>
                    </View>
                  </View>
                </React.Fragment>
              );
            })}

            <View style={styles.youSpacer}>
              <Text style={[styles.dotsText, { color: theme.textMuted }]}>
                • • •
              </Text>
            </View>

            <View
              style={[
                styles.lbRow,
                {
                  backgroundColor: isDark
                    ? 'rgba(244, 240, 232, 0.08)'
                    : 'rgba(30, 27, 24, 0.06)',
                  borderColor: isDark
                    ? 'rgba(244, 240, 232, 0.28)'
                    : 'rgba(30, 27, 24, 0.24)',
                },
              ]}
            >
              <Text style={[styles.lbRank, { color: theme.accentWarm }]}>
                {`#${youEntry.rank}`}
              </Text>
              <View style={styles.lbMeta}>
                <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                  You
                </Text>
                <Text style={[styles.lbTier, { color: theme.textSecondary }]}>
                  {youEntry.tier}
                </Text>
              </View>
              <View style={styles.lbRight}>
                <Text style={[styles.lbRp, { color: theme.textPrimary }]}>
                  {youEntry.rp.toLocaleString('en-US')}
                </Text>
                <Text style={[styles.lbGain, { color: emerald }]}>
                  {`+${youEntry.weeklyGain} today`}
                </Text>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

interface SprintResultsModalProps {
  visible: boolean;
  theme: ThemePalette;
  onClose: () => void;
}

export function SprintResultsModal({
  visible,
  theme,
  onClose,
}: SprintResultsModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;
  const emerald = isDark ? '#4FB380' : '#2E7D4F';
  const surfaceBg = isDark ? '#0F0E12' : '#F3EEE7';
  const cardBg = isDark ? '#17161B' : '#FAF8F4';
  const borderColor = isDark ? '#28262F' : '#DFD7CE';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.compactSheet,
            {
              backgroundColor: surfaceBg,
              borderColor,
              paddingBottom: Math.max(insets.bottom, 16) + 10,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: borderColor }]} />
          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <View style={styles.eyebrowIconRow}>
                <Trophy size={12} color={theme.accentWarm} strokeWidth={2.2} />
                <Text style={[styles.modalEyebrow, { color: theme.accentWarm }]}>
                  9 PM SPRINT · K=36
                </Text>
              </View>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                Latest Results
              </Text>
              <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                Finalized at 21:05 IST · 25 Tier-1 PYQs
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                onClose();
              }}
              style={[
                styles.closeBtn,
                { backgroundColor: cardBg, borderColor },
              ]}
              hitSlop={8}
            >
              <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <View style={styles.sheetScroll}>
            {LAST_SPRINT_RESULTS.map((row) => (
              <View
                key={row.name}
                style={[
                  styles.lbRow,
                  {
                    backgroundColor: row.isYou
                      ? isDark
                        ? 'rgba(244, 240, 232, 0.08)'
                        : 'rgba(30, 27, 24, 0.06)'
                      : cardBg,
                    borderColor: row.isYou
                      ? isDark
                        ? 'rgba(244, 240, 232, 0.28)'
                        : 'rgba(30, 27, 24, 0.24)'
                      : borderColor,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.lbRank,
                    { color: getMedalColor(row.rank, isDark) },
                  ]}
                >
                  {`#${row.rank}`}
                </Text>
                <View style={styles.lbMeta}>
                  <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                    {row.name}
                  </Text>
                  <Text style={[styles.lbTier, { color: theme.textMuted }]}>
                    {`${row.score} · ${Math.floor(row.timeSec / 60)}m ${row.timeSec % 60}s`}
                  </Text>
                </View>
                <Text style={[styles.sprintRp, { color: emerald }]}>
                  {`+${row.rpDelta} RP`}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface GroupFightModalProps {
  visible: boolean;
  theme: ThemePalette;
  onJoinPublicRoom: () => void;
  onJoinWithCode: (code: string) => void;
  onClose: () => void;
}

const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function makeRandomCode(): string {
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function GroupFightModal({
  visible,
  theme,
  onJoinPublicRoom,
  onJoinWithCode,
  onClose,
}: GroupFightModalProps) {
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [copiedHint, setCopiedHint] = useState(false);

  const handleClose = () => {
    setCode('');
    setCopiedHint(false);
    onClose();
  };

  const isDark = theme.isDark;
  const amber = theme.accentWarm;
  const surfaceBg = isDark ? '#0F0E12' : '#F3EEE7';
  const cardBg = isDark ? '#17161B' : '#FAF8F4';
  const borderColor = isDark ? '#28262F' : '#DFD7CE';
  const cleanCode = code.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  const codeReady = cleanCode.length === 6;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
        <View
          style={[
            styles.compactSheet,
            {
              backgroundColor: surfaceBg,
              borderColor,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: borderColor }]} />

          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <Text style={[styles.modalEyebrow, { color: amber }]}>
                ±RP · K=28
              </Text>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                Group Fight
              </Text>
              <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                10-player rated room or private 6-char code
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                handleClose();
              }}
              style={[
                styles.closeBtn,
                { backgroundColor: cardBg, borderColor },
              ]}
              hitSlop={8}
            >
              <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <View style={styles.groupBody}>
            {/* Public 10-player room button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                hapticMedium();
                handleClose();
                onJoinPublicRoom();
              }}
              style={[
                styles.primaryRoomBtn,
                {
                  backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
                },
              ]}
            >
              <View style={styles.roomBtnLeft}>
                <Users
                  size={18}
                  color={isDark ? '#141215' : '#FAF8F4'}
                  strokeWidth={2.2}
                />
                <View>
                  <Text
                    style={[
                      styles.roomBtnTitle,
                      { color: isDark ? '#141215' : '#FAF8F4' },
                    ]}
                  >
                    Join 10-Player Room
                  </Text>
                  <Text
                    style={[
                      styles.roomBtnSub,
                      { color: isDark ? '#5A534C' : '#B8B0A6' },
                    ]}
                  >
                    Instant matchmaking · rated K=28
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.roomBtnArrow,
                  { color: isDark ? '#141215' : '#FAF8F4' },
                ]}
              >
                →
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.orRow}>
              <View style={[styles.orLine, { backgroundColor: borderColor }]} />
              <Text style={[styles.orText, { color: theme.textMuted }]}>
                OR FRIEND CODE
              </Text>
              <View style={[styles.orLine, { backgroundColor: borderColor }]} />
            </View>

            {/* 6-char friend code input */}
            <View style={styles.codeCard}>
              <View style={styles.codeInputRow}>
                <View
                  style={[
                    styles.codeInputBox,
                    { backgroundColor: cardBg, borderColor },
                  ]}
                >
                  <KeyRound size={15} color={theme.textMuted} strokeWidth={2} />
                  <TextInput
                    value={cleanCode}
                    onChangeText={(txt) => {
                      setCopiedHint(false);
                      setCode(txt.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6));
                    }}
                    placeholder="6-CHAR CODE"
                    placeholderTextColor={theme.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    maxLength={6}
                    style={[styles.codeInput, { color: theme.textPrimary }]}
                  />
                </View>

                <TouchableOpacity
                  onPress={() => {
                    hapticSuccess();
                    const next = makeRandomCode();
                    setCode(next);
                    setCopiedHint(true);
                  }}
                  style={[
                    styles.genBtn,
                    { backgroundColor: cardBg, borderColor },
                  ]}
                >
                  <Copy size={13} color={theme.textSecondary} strokeWidth={2} />
                  <Text
                    style={[styles.genText, { color: theme.textSecondary }]}
                  >
                    New
                  </Text>
                </TouchableOpacity>
              </View>

              {copiedHint ? (
                <Text style={[styles.codeHint, { color: amber }]}>
                  {`Room code ${cleanCode} generated — share with friends`}
                </Text>
              ) : null}

              <TouchableOpacity
                disabled={!codeReady}
                activeOpacity={0.8}
                onPress={() => {
                  hapticMedium();
                  const targetCode = cleanCode;
                  handleClose();
                  onJoinWithCode(targetCode);
                }}
                style={[
                  styles.joinCodeBtn,
                  {
                    backgroundColor: codeReady
                      ? amber
                      : isDark
                        ? '#1E1D23'
                        : '#E5DDD5',
                    opacity: codeReady ? 1 : 0.6,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.joinCodeText,
                    {
                      color: codeReady ? '#141215' : theme.textMuted,
                    },
                  ]}
                >
                  {codeReady ? `Join Room ${cleanCode} →` : 'Enter 6-char code'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface MatchHistoryModalProps {
  visible: boolean;
  theme: ThemePalette;
  liveRp: number;
  onClose: () => void;
}

export function MatchHistoryModal({
  visible,
  theme,
  liveRp,
  onClose,
}: MatchHistoryModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;
  const accent = isDark ? '#3DA67A' : '#2A7A58';
  const crimson = '#C86D63';
  const surfaceBg = isDark ? '#0F0E12' : '#F3EEE7';
  const cardBg = isDark ? '#17161B' : '#FAF8F4';
  const borderColor = isDark ? '#28262F' : '#DFD7CE';
  const div = getDivisionProgress(liveRp);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          style={[
            styles.compactSheet,
            {
              backgroundColor: surfaceBg,
              borderColor,
              paddingBottom: Math.max(insets.bottom, 16) + 12,
            },
          ]}
        >
          <View style={[styles.handle, { backgroundColor: borderColor }]} />

          <View style={styles.modalHeader}>
            <View style={styles.modalTitleGroup}>
              <Text style={[styles.modalEyebrow, { color: accent }]}>
                MATCH HISTORY
              </Text>
              <Text style={[styles.modalTitle, { color: theme.textPrimary }]}>
                Recent Form
              </Text>
              <Text style={[styles.modalSub, { color: theme.textMuted }]}>
                4W · 1L across last 5 rated matches
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => {
                hapticLight();
                onClose();
              }}
              style={[
                styles.closeBtn,
                { backgroundColor: cardBg, borderColor },
              ]}
              hitSlop={8}
            >
              <X size={16} color={theme.textPrimary} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Division progress summary */}
          <View
            style={[
              styles.histDivCard,
              { backgroundColor: cardBg, borderColor },
            ]}
          >
            <View style={styles.histDivTop}>
              <Text style={[styles.histDivTier, { color: accent }]}>
                {div.currentLabel}
              </Text>
              <Text style={[styles.histDivRem, { color: theme.textMuted }]}>
                {div.nextLabel === 'PEAK'
                  ? 'Peak reached'
                  : `${div.remaining} RP to ${div.nextLabel}`}
              </Text>
            </View>
            <View
              style={[
                styles.histTrack,
                {
                  backgroundColor: isDark
                    ? 'rgba(255,255,255,0.08)'
                    : 'rgba(30,27,24,0.1)',
                },
              ]}
            >
              <View
                style={[
                  styles.histFill,
                  {
                    width: `${Math.round(div.progress * 100)}%`,
                    backgroundColor: accent,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.sheetScroll}>
            {RECENT_RANK_MATCHES.map((m) => {
              const isWin = m.result === 'W';
              const tone = isWin ? accent : crimson;
              return (
                <View
                  key={m.id}
                  style={[
                    styles.lbRow,
                    { backgroundColor: cardBg, borderColor },
                  ]}
                >
                  <Text style={[styles.histOutcome, { color: tone }]}>
                    {isWin ? 'WIN' : 'LOSS'}
                  </Text>
                  <View style={styles.lbMeta}>
                    <Text style={[styles.lbName, { color: theme.textPrimary }]}>
                      {m.mode === '1v1'
                        ? '1v1 Duel'
                        : m.mode === 'Group'
                          ? 'Group Fight'
                          : '9 PM Sprint'}
                    </Text>
                    <Text style={[styles.lbTier, { color: theme.textMuted }]}>
                      Rated match
                    </Text>
                  </View>
                  <Text style={[styles.sprintRp, { color: tone }]}>
                    {m.delta > 0 ? `+${m.delta} RP` : `−${Math.abs(m.delta)} RP`}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.62)',
    justifyContent: 'flex-end',
  },
  tallSheet: {
    maxHeight: '84%',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  compactSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 14,
  },
  modalTitleGroup: {
    gap: 2,
    flex: 1,
  },
  eyebrowIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  modalEyebrow: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  modalTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  modalSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 12,
    marginTop: 1,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetScroll: {
    gap: 8,
    paddingBottom: 6,
  },
  promoDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  promoLine: {
    flex: 1,
    height: 1,
    opacity: 0.35,
  },
  promoText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.2,
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 15,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  lbRank: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13.5,
    width: 34,
    fontVariant: ['tabular-nums'],
  },
  lbMeta: {
    flex: 1,
    gap: 1,
  },
  lbName: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 14,
  },
  lbTier: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10,
    letterSpacing: 0.8,
  },
  lbRight: {
    alignItems: 'flex-end',
    gap: 1,
  },
  lbRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14.5,
    fontVariant: ['tabular-nums'],
  },
  lbGain: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 10.5,
    fontVariant: ['tabular-nums'],
  },
  sprintRp: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 13,
    fontVariant: ['tabular-nums'],
  },
  youSpacer: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  dotsText: {
    fontSize: 12,
    letterSpacing: 3,
  },
  groupBody: {
    gap: 14,
    paddingBottom: 4,
  },
  primaryRoomBtn: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  roomBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  roomBtnTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15.5,
  },
  roomBtnSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
    marginTop: 1,
  },
  roomBtnArrow: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  orLine: {
    flex: 1,
    height: 1,
  },
  orText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 9.5,
    letterSpacing: 1.3,
  },
  codeCard: {
    gap: 10,
  },
  codeInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  codeInputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    height: 48,
  },
  codeInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 15,
    letterSpacing: 3,
    fontVariant: ['tabular-nums'],
  },
  genBtn: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  genText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12.5,
  },
  codeHint: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11.5,
    textAlign: 'center',
  },
  joinCodeBtn: {
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  joinCodeText: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 14,
    letterSpacing: 0.2,
  },
  histDivCard: {
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    gap: 8,
    marginBottom: 10,
  },
  histDivTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  histDivTier: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10.5,
    letterSpacing: 1.1,
  },
  histDivRem: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  histTrack: {
    width: '100%',
    height: 3.5,
    borderRadius: 2,
    overflow: 'hidden',
  },
  histFill: {
    height: '100%',
    borderRadius: 2,
  },
  histOutcome: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 10.5,
    letterSpacing: 0.9,
    width: 40,
  },
});
