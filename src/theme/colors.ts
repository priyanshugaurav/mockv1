export type AccentPresetId =
  | 'amber'      // Braun Signal Amber (Calc Blitz warmth)
  | 'emerald'    // Matte Arena Sage-Emerald (Rank calm)
  | 'cobalt'     // Electric Slate Cobalt (crisp modern tech)
  | 'coral'      // Warm Signal Coral (fresh energetic pop)
  | 'violet'     // Soft Iris Violet (evening dark-mode glow)
  | 'terracotta'; // Original muted terracotta-brown

/**
 * Switch the app's primary accent color in ONE line.
 * Try: 'amber' | 'emerald' | 'cobalt' | 'coral' | 'violet' | 'terracotta'
 */
export const ACTIVE_ACCENT: AccentPresetId = 'terracotta';

export interface AccentPreset {
  label: string;
  dark: string;
  light: string;
  /** Stronger shade used over light/cream surfaces (e.g. keycap CTA icon). */
  onCream: string;
  softDark: string;
  softLight: string;
  borderDark: string;
  borderLight: string;
  /** Rich muted tactile button tones (dark mode & light mode). */
  ctaFaceDark: string;
  ctaLedgeDark: string;
  ctaBorderDark: string;
  ctaFaceLight: string;
  ctaLedgeLight: string;
  ctaBorderLight: string;
}

export const ACCENT_PRESETS: Record<AccentPresetId, AccentPreset> = {
  amber: {
    label: 'Signal Amber',
    dark: '#E8A530',
    light: '#C97B0E',
    onCream: '#D18612',
    softDark: 'rgba(232, 165, 48, 0.16)',
    softLight: 'rgba(201, 123, 14, 0.11)',
    borderDark: 'rgba(232, 165, 48, 0.44)',
    borderLight: 'rgba(201, 123, 14, 0.34)',
    ctaFaceDark: '#6B4C1A',
    ctaLedgeDark: '#3B280D',
    ctaBorderDark: 'rgba(232, 165, 48, 0.38)',
    ctaFaceLight: '#B06E0C',
    ctaLedgeLight: '#6E4306',
    ctaBorderLight: 'rgba(176, 110, 12, 0.45)',
  },
  emerald: {
    label: 'Arena Emerald',
    dark: '#4C9A7A',
    light: '#2D6E52',
    onCream: '#2D6E52',
    softDark: 'rgba(76, 154, 122, 0.16)',
    softLight: 'rgba(45, 110, 82, 0.11)',
    borderDark: 'rgba(76, 154, 122, 0.44)',
    borderLight: 'rgba(45, 110, 82, 0.34)',
    ctaFaceDark: '#275944',
    ctaLedgeDark: '#183629',
    ctaBorderDark: 'rgba(76, 154, 122, 0.35)',
    ctaFaceLight: '#2D6E52',
    ctaLedgeLight: '#1E4736',
    ctaBorderLight: 'rgba(45, 110, 82, 0.4)',
  },
  cobalt: {
    label: 'Slate Cobalt',
    dark: '#5B8CFF',
    light: '#2F5FD6',
    onCream: '#2F5FD6',
    softDark: 'rgba(91, 140, 255, 0.16)',
    softLight: 'rgba(47, 95, 214, 0.11)',
    borderDark: 'rgba(91, 140, 255, 0.44)',
    borderLight: 'rgba(47, 95, 214, 0.34)',
    ctaFaceDark: '#284073',
    ctaLedgeDark: '#162442',
    ctaBorderDark: 'rgba(91, 140, 255, 0.38)',
    ctaFaceLight: '#2F5FD6',
    ctaLedgeLight: '#1E3C8C',
    ctaBorderLight: 'rgba(47, 95, 214, 0.42)',
  },
  coral: {
    label: 'Signal Coral',
    dark: '#E06B58',
    light: '#B84735',
    onCream: '#C04A38',
    softDark: 'rgba(224, 107, 88, 0.16)',
    softLight: 'rgba(184, 71, 53, 0.11)',
    borderDark: 'rgba(224, 107, 88, 0.44)',
    borderLight: 'rgba(184, 71, 53, 0.34)',
    ctaFaceDark: '#73352B',
    ctaLedgeDark: '#421C16',
    ctaBorderDark: 'rgba(224, 107, 88, 0.38)',
    ctaFaceLight: '#B84735',
    ctaLedgeLight: '#752C20',
    ctaBorderLight: 'rgba(184, 71, 53, 0.44)',
  },
  violet: {
    label: 'Iris Violet',
    dark: '#9B84F5',
    light: '#6B4FD6',
    onCream: '#6B4FD6',
    softDark: 'rgba(155, 132, 245, 0.16)',
    softLight: 'rgba(107, 79, 214, 0.11)',
    borderDark: 'rgba(155, 132, 245, 0.44)',
    borderLight: 'rgba(107, 79, 214, 0.34)',
    ctaFaceDark: '#44386E',
    ctaLedgeDark: '#261F40',
    ctaBorderDark: 'rgba(155, 132, 245, 0.38)',
    ctaFaceLight: '#6B4FD6',
    ctaLedgeLight: '#432F8F',
    ctaBorderLight: 'rgba(107, 79, 214, 0.42)',
  },
  terracotta: {
    label: 'Terracotta',
    dark: '#A8584F',
    light: '#944C44',
    onCream: '#944C44',
    softDark: 'rgba(168, 88, 79, 0.16)',
    softLight: 'rgba(148, 76, 68, 0.11)',
    borderDark: 'rgba(168, 88, 79, 0.44)',
    borderLight: 'rgba(148, 76, 68, 0.34)',
    ctaFaceDark: '#6E3732',
    ctaLedgeDark: '#3E1D1A',
    ctaBorderDark: 'rgba(200, 109, 99, 0.38)',
    ctaFaceLight: '#8E463F',
    ctaLedgeLight: '#5A2A25',
    ctaBorderLight: 'rgba(148, 76, 68, 0.45)',
  },
};

const currentAccent = ACCENT_PRESETS[ACTIVE_ACCENT];

export interface ThemePalette {
  isDark: boolean;
  bg: string;
  bgCenter: string;
  bgMid: string;
  bgEdge: string;
  medallionCenter: string;
  medallionEdge: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  track: string;
  accent: string;
  accentWarm: string;
  /** Semantic wrong/error color — kept separate from brandAccent. */
  accentCrimson: string;
  /** Editable app-wide brand accent driven by ACTIVE_ACCENT above. */
  brandAccent: string;
  brandAccentOnCream: string;
  brandAccentSoft: string;
  brandAccentBorder: string;
  ctaFace: string;
  ctaLedge: string;
  ctaBorder: string;
  activePillBg: string;
  activePillText: string;
  checkIcon: string;
  streakDoneColors: [string, string, string, string];
  streakEmptyBg: string;
  streakEmptyBorder: string;
  shadowOpacity: number;
}

export const DARK_THEME: ThemePalette = {
  isDark: true,
  bg: '#0B0A0D',
  bgCenter: '#231E24',
  bgMid: '#131216',
  bgEdge: '#09090B',
  medallionCenter: '#2C252A',
  medallionEdge: '#151418',
  surface: '#16151A',
  surfaceElevated: '#1E1D23',
  border: '#2B2932',
  textPrimary: '#F7F5F2',
  textSecondary: '#A8A29E',
  textMuted: '#78716C',
  track: '#27252D',
  accent: '#F7F5F2',
  accentWarm: '#F59E0B',
  accentCrimson: '#A8584F',
  brandAccent: currentAccent.dark,
  brandAccentOnCream: currentAccent.onCream,
  brandAccentSoft: currentAccent.softDark,
  brandAccentBorder: currentAccent.borderDark,
  ctaFace: currentAccent.ctaFaceDark,
  ctaLedge: currentAccent.ctaLedgeDark,
  ctaBorder: currentAccent.ctaBorderDark,
  activePillBg: '#F7F5F2',
  activePillText: '#141215',
  checkIcon: '#141215',
  streakDoneColors: ['#44403C', '#78716C', '#D6D3D1', '#F7F5F2'],
  streakEmptyBg: '#16151A',
  streakEmptyBorder: '#2B2932',
  shadowOpacity: 0.4,
};

export const LIGHT_THEME: ThemePalette = {
  isDark: false,
  bg: '#E7DED7',
  bgCenter: '#FCFBF8',
  bgMid: '#EFEBE4',
  bgEdge: '#E5DDD5',
  medallionCenter: '#FFFFFF',
  medallionEdge: '#F2EDE6',
  surface: '#FAF8F4',
  surfaceElevated: '#FFFFFF',
  border: '#DFD7CE',
  textPrimary: '#1E1B18',
  textSecondary: '#78716C',
  textMuted: '#A8A29E',
  track: '#E4DDD5',
  accent: '#1E1B18',
  accentWarm: '#D97706',
  accentCrimson: '#944C44',
  brandAccent: currentAccent.light,
  brandAccentOnCream: currentAccent.light,
  brandAccentSoft: currentAccent.softLight,
  brandAccentBorder: currentAccent.borderLight,
  ctaFace: currentAccent.ctaFaceLight,
  ctaLedge: currentAccent.ctaLedgeLight,
  ctaBorder: currentAccent.ctaBorderLight,
  activePillBg: '#1E1B18',
  activePillText: '#FAF8F4',
  checkIcon: '#FAF8F4',
  streakDoneColors: ['#D6CFC7', '#78716C', '#44403C', '#1E1B18'],
  streakEmptyBg: '#FAF8F4',
  streakEmptyBorder: '#DFD7CE',
  shadowOpacity: 0.06,
};
