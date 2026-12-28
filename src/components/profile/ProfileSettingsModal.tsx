import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Bell,
  ChevronRight,
  FileText,
  RotateCcw,
  Shield,
  Volume2,
  Vibrate,
  X,
} from 'lucide-react-native';
import { LangCode } from '../LanguageSwitcher';
import { ThemePalette } from '../../theme/colors';
import { hapticLight, hapticWarning, isHapticsEnabled, setHapticsEnabled } from '../../utils/haptics';
import {
  loadSprintReminderEnabled,
  saveSprintReminderEnabled,
} from '../../utils/sprintReminderStore';
import {
  setSoundEnabled,
  updateProfileIdentity,
} from '../../utils/profileStore';

interface ProfileSettingsModalProps {
  visible: boolean;
  theme: ThemePalette;
  displayName: string;
  handle: string;
  selectedLang: LangCode;
  soundEnabled: boolean;
  onSelectLang: (lang: LangCode) => void;
  onIdentityChange: (name: string, handle: string) => void;
  onSoundChange: (enabled: boolean) => void;
  onLoadSampleData: () => void;
  onResetAllData: () => void;
  onClose: () => void;
}

const LANG_OPTIONS: { code: LangCode; label: string }[] = [
  { code: 'HIN', label: 'HIN' },
  { code: 'ENG', label: 'ENG' },
  { code: 'HING', label: 'HING' },
];

export function ProfileSettingsModal({
  visible,
  theme,
  displayName,
  handle,
  selectedLang,
  soundEnabled,
  onSelectLang,
  onIdentityChange,
  onSoundChange,
  onLoadSampleData,
  onResetAllData,
  onClose,
}: ProfileSettingsModalProps) {
  const insets = useSafeAreaInsets();
  const isDark = theme.isDark;

  const [nameDraft, setNameDraft] = useState(displayName);
  const [handleDraft, setHandleDraft] = useState(handle.replace(/^@/, ''));
  const [reminderOn, setReminderOn] = useState(() => loadSprintReminderEnabled());
  const [hapticsOn, setHapticsOn] = useState(() => isHapticsEnabled());
  const [legalDoc, setLegalDoc] = useState<'privacy' | 'terms' | null>(null);

  const bg = isDark ? '#0A0A0C' : '#EFEBE4';
  const surface = isDark ? '#141418' : '#FAF8F4';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(30,27,24,0.09)';
  const divider = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(30,27,24,0.07)';
  const emerald = isDark ? '#4C9A7A' : '#2D6E52';
  const crimson = isDark ? '#C86D63' : '#944C44';

  const handleSaveAndClose = () => {
    hapticLight();
    const updated = updateProfileIdentity(nameDraft, handleDraft);
    onIdentityChange(updated.displayName, updated.handle);
    onClose();
  };

  const handleToggleReminder = (next: boolean) => {
    setReminderOn(next);
    saveSprintReminderEnabled(next);
    hapticLight();
  };

  const handleToggleHaptics = (next: boolean) => {
    setHapticsOn(next);
    setHapticsEnabled(next);
    if (next) hapticLight();
  };

  const handleToggleSound = (next: boolean) => {
    setSoundEnabled(next);
    onSoundChange(next);
    hapticLight();
  };

  const handleResetPress = () => {
    hapticWarning();
    Alert.alert(
      'Reset All Data?',
      'This clears your mock scores, Calc Blitz PBs, Elo history, mistakes progress, and local preferences on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset Data',
          style: 'destructive',
          onPress: () => {
            onResetAllData();
            setNameDraft('Aspirant');
            setHandleDraft('aspirant');
            setReminderOn(false);
            setHapticsOn(true);
            onClose();
          },
        },
      ]
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleSaveAndClose}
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
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.textPrimary }]}>
            Settings
          </Text>
          <TouchableOpacity
            onPress={handleSaveAndClose}
            hitSlop={10}
            style={[
              styles.closeBtn,
              { backgroundColor: surface, borderColor: border },
            ]}
            accessibilityLabel="Close settings"
          >
            <X size={18} color={theme.textPrimary} strokeWidth={2.2} />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, 16) + 28 },
          ]}
        >
          {/* Identity */}
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            IDENTITY
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <View
              style={[
                styles.inputRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                Display Name
              </Text>
              <TextInput
                value={nameDraft}
                onChangeText={setNameDraft}
                onBlur={() => {
                  const updated = updateProfileIdentity(nameDraft, handleDraft);
                  onIdentityChange(updated.displayName, updated.handle);
                }}
                placeholder="Aspirant"
                placeholderTextColor={theme.textMuted}
                maxLength={28}
                style={[styles.inputField, { color: theme.textPrimary }]}
              />
            </View>
            <View style={styles.inputRow}>
              <Text style={[styles.inputLabel, { color: theme.textSecondary }]}>
                Handle
              </Text>
              <TextInput
                value={handleDraft}
                onChangeText={(t) => setHandleDraft(t.replace(/^@+/, ''))}
                onBlur={() => {
                  const updated = updateProfileIdentity(nameDraft, handleDraft);
                  onIdentityChange(updated.displayName, updated.handle);
                }}
                placeholder="aspirant"
                placeholderTextColor={theme.textMuted}
                autoCapitalize="none"
                maxLength={20}
                style={[styles.inputField, { color: theme.textPrimary }]}
              />
            </View>
          </View>

          {/* Default Language */}
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            DEFAULT LANGUAGE
          </Text>
          <View
            style={[
              styles.langRow,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            {LANG_OPTIONS.map((opt) => {
              const active = selectedLang === opt.code;
              return (
                <Pressable
                  key={opt.code}
                  onPress={() => {
                    hapticLight();
                    onSelectLang(opt.code);
                  }}
                  style={[
                    styles.langCell,
                    active && {
                      backgroundColor: isDark ? '#F4F0E8' : '#1E1B18',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.langCellText,
                      {
                        color: active
                          ? isDark
                            ? '#141215'
                            : '#FAF8F4'
                          : theme.textSecondary,
                      },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Preferences */}
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            PREFERENCES
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <View
              style={[
                styles.prefRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <View style={styles.prefLeft}>
                <Bell size={16} color={theme.textSecondary} strokeWidth={2} />
                <View style={styles.prefTextCol}>
                  <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
                    9 PM Sprint Reminder
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Nightly Tier-1 live arena alert
                  </Text>
                </View>
              </View>
              <Switch
                value={reminderOn}
                onValueChange={handleToggleReminder}
                trackColor={{
                  false: isDark ? '#2B2932' : '#D6CFC7',
                  true: emerald,
                }}
                thumbColor="#F4F0E8"
              />
            </View>

            <View
              style={[
                styles.prefRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <View style={styles.prefLeft}>
                <Vibrate size={16} color={theme.textSecondary} strokeWidth={2} />
                <View style={styles.prefTextCol}>
                  <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
                    Haptics
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Tactile tap and key feedback
                  </Text>
                </View>
              </View>
              <Switch
                value={hapticsOn}
                onValueChange={handleToggleHaptics}
                trackColor={{
                  false: isDark ? '#2B2932' : '#D6CFC7',
                  true: emerald,
                }}
                thumbColor="#F4F0E8"
              />
            </View>

            <View style={styles.prefRow}>
              <View style={styles.prefLeft}>
                <Volume2 size={16} color={theme.textSecondary} strokeWidth={2} />
                <View style={styles.prefTextCol}>
                  <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
                    Sound Effects
                  </Text>
                  <Text style={[styles.prefSub, { color: theme.textMuted }]}>
                    Subtle answer and timer chimes
                  </Text>
                </View>
              </View>
              <Switch
                value={soundEnabled}
                onValueChange={handleToggleSound}
                trackColor={{
                  false: isDark ? '#2B2932' : '#D6CFC7',
                  true: emerald,
                }}
                thumbColor="#F4F0E8"
              />
            </View>
          </View>

          {/* Legal */}
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            ABOUT & LEGAL
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                hapticLight();
                setLegalDoc('privacy');
              }}
              style={[
                styles.linkRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <View style={styles.prefLeft}>
                <Shield size={16} color={theme.textSecondary} strokeWidth={2} />
                <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
                  Privacy Policy
                </Text>
              </View>
              <ChevronRight size={15} color={theme.textMuted} strokeWidth={2.2} />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                hapticLight();
                setLegalDoc('terms');
              }}
              style={styles.linkRow}
            >
              <View style={styles.prefLeft}>
                <FileText size={16} color={theme.textSecondary} strokeWidth={2} />
                <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
                  Terms of Service
                </Text>
              </View>
              <ChevronRight size={15} color={theme.textMuted} strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          {/* Danger Zone */}
          <Text style={[styles.sectionKicker, { color: theme.textMuted }]}>
            DATA
          </Text>
          <View
            style={[
              styles.card,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={() => {
                hapticLight();
                onLoadSampleData();
                onClose();
              }}
              style={[
                styles.linkRow,
                { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: divider },
              ]}
            >
              <Text style={[styles.prefLabel, { color: theme.textPrimary }]}>
                Load sample data
              </Text>
              <ChevronRight size={15} color={theme.textMuted} strokeWidth={2.2} />
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.78}
              onPress={handleResetPress}
              style={styles.linkRow}
            >
              <View style={styles.prefLeft}>
                <RotateCcw size={15} color={crimson} strokeWidth={2.2} />
                <Text style={[styles.prefLabel, { color: crimson }]}>
                  Reset Data
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {/* Inline Privacy / Terms sheet */}
        <Modal
          visible={legalDoc !== null}
          transparent
          animationType="fade"
          onRequestClose={() => setLegalDoc(null)}
        >
          <View style={styles.legalBackdrop}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onPress={() => setLegalDoc(null)}
            />
            <View
              style={[
                styles.legalCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <View style={styles.legalHeader}>
                <Text style={[styles.legalTitle, { color: theme.textPrimary }]}>
                  {legalDoc === 'privacy' ? 'Privacy Policy' : 'Terms of Service'}
                </Text>
                <TouchableOpacity onPress={() => setLegalDoc(null)} hitSlop={8}>
                  <X size={18} color={theme.textSecondary} strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
              <Text style={[styles.legalBody, { color: theme.textSecondary }]}>
                {legalDoc === 'privacy'
                  ? 'All practice logs, Elo trends, Calc Blitz records, mistake queues, and preferences are stored locally on your device using SQLite storage. No personal data leaves your device unless you explicitly share a stats card.'
                  : 'This app provides independent SSC CGL quantitative aptitude practice drills and mock simulations. Resetting local data permanently removes your saved scores, preferences, and mistake queue on this device.'}
              </Text>
            </View>
          </View>
        </Modal>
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
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  title: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 27,
    letterSpacing: -0.7,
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
    gap: 10,
  },
  sectionKicker: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
    marginTop: 8,
    marginLeft: 2,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  inputLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13,
  },
  inputField: {
    flex: 1,
    textAlign: 'right',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 13.5,
    paddingVertical: 0,
  },
  langRow: {
    flexDirection: 'row',
    borderRadius: 14,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  langCell: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  langCellText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontSize: 12,
    letterSpacing: 0.7,
  },
  prefRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 13,
    gap: 12,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 15,
  },
  prefLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  prefTextCol: {
    gap: 1,
    flex: 1,
  },
  prefLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontSize: 13.5,
  },
  prefSub: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 11.5,
  },
  legalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  legalCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  legalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legalTitle: {
    fontFamily: 'PlusJakartaSans_800ExtraBold',
    fontSize: 18,
  },
  legalBody: {
    fontFamily: 'PlusJakartaSans_500Medium',
    fontSize: 13.5,
    lineHeight: 21,
  },
});
