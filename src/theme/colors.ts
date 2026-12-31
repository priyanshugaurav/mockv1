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

export type CtaSurfaceId =
  | 'knight_plum'   // Sampled from Knight belt (#4E3645) + #231E24 plum glow
  | 'knight_slate'  // Sampled from Knight steel armor (#525866)
  | 'cream'         // Warm parchment keycap (Calc Blitz default)
  | 'sandstone'     // Softer muted taupe stone
  | 'obsidian'      // Sleek matte dark keycap (minimal dark mode)
  | 'charcoal_warm' // Warm espresso charcoal
  | 'terracotta'    // Deep muted terracotta (matches Rank green weight)
  | 'sage';         // Deep muted sage-emerald (Rank-style tone)

/**
 * Switch the Home "Start Practice" button background in ONE line.
 * Default 'knight_plum' matches the Knitted Knight's belt (#4E3645) & bg glow (#231E24).
 */
export const ACTIVE_CTA_SURFACE: CtaSurfaceId = 'knight_plum';

export interface CtaSurfaceTokens {
  bg: string;
  ledge: string;
  border: string;
  ink: string;
  muted: string;
  arrowBg: string;
  /** Color for Play icon and checked MCQ deck tile on this surface. */
  accentIcon: string;
  /** Checkmark stroke inside the checked MCQ deck tile. */
  checkColor: string;
  isLightFace: boolean;
}

export const CTA_SURFACE_PRESETS: Record<
  CtaSurfaceId,
  { label: string; dark: CtaSurfaceTokens; light: CtaSurfaceTokens }
> = {
  knight_plum: {
    label: 'Knight Plum',
    dark: {
      bg: '#533646',
      ledge: '#2E1C26',
      border: 'rgba(182, 134, 160, 0.36)',
      ink: '#F5F0EC',
      muted: 'rgba(245, 240, 236, 0.72)',
      arrowBg: 'rgba(245, 240, 236, 0.14)',
      accentIcon: '#F5F0EC',
      checkColor: '#533646',
      isLightFace: false,
    },
    light: {
      bg: '#4E3645',
      ledge: '#2D1D27',
      border: 'rgba(78, 54, 69, 0.48)',
      ink: '#FAF6F4',
      muted: 'rgba(250, 246, 244, 0.76)',
      arrowBg: 'rgba(250, 246, 244, 0.16)',
      accentIcon: '#FAF6F4',
      checkColor: '#4E3645',
      isLightFace: false,
    },
  },
  knight_slate: {
    label: 'Knight Slate',
    dark: {
      bg: '#454D5C',
      ledge: '#262B35',
      border: 'rgba(164, 176, 198, 0.32)',
      ink: '#F5F4F2',
      muted: 'rgba(245, 244, 242, 0.7)',
      arrowBg: 'rgba(245, 244, 242, 0.13)',
      accentIcon: '#F5F4F2',
      checkColor: '#454D5C',
      isLightFace: false,
    },
    light: {
      bg: '#454D5C',
      ledge: '#262B35',
      border: 'rgba(69, 77, 92, 0.45)',
      ink: '#FAF9F7',
      muted: 'rgba(250, 249, 247, 0.76)',
      arrowBg: 'rgba(250, 249, 247, 0.15)',
      accentIcon: '#FAF9F7',
      checkColor: '#454D5C',
      isLightFace: false,
    },
  },
  cream: {
    label: 'Warm Parchment',
    dark: {
      bg: '#EFECE6',
      ledge: '#B7AEA0',
      border: '#E2DBD0',
      ink: '#141215',
      muted: '#6C655D',
      arrowBg: 'rgba(20, 18, 21, 0.1)',
      accentIcon: '#944C44',
      checkColor: '#FAF8F4',
      isLightFace: true,
    },
    light: {
      bg: '#1E1B18',
      ledge: '#090807',
      border: '#2D2926',
      ink: '#FAF8F4',
      muted: '#A8A29E',
      arrowBg: 'rgba(250, 248, 244, 0.14)',
      accentIcon: '#CC6D62',
      checkColor: '#FAF8F4',
      isLightFace: false,
    },
  },
  sandstone: {
    label: 'Muted Sandstone',
    dark: {
      bg: '#D8CFC2',
      ledge: '#9E9384',
      border: '#C7BCB0',
      ink: '#181512',
      muted: '#5D554B',
      arrowBg: 'rgba(24, 21, 18, 0.1)',
      accentIcon: '#944C44',
      checkColor: '#FAF8F4',
      isLightFace: true,
    },
    light: {
      bg: '#3B342E',
      ledge: '#1F1B17',
      border: '#4D443D',
      ink: '#FAF6F0',
      muted: '#C8BFAF',
      arrowBg: 'rgba(250, 246, 240, 0.14)',
      accentIcon: '#E0867B',
      checkColor: '#2A2420',
      isLightFace: false,
    },
  },
  obsidian: {
    label: 'Matte Obsidian',
    dark: {
      bg: '#1E1C24',
      ledge: '#09080C',
      border: '#322F3C',
      ink: '#F7F5F2',
      muted: '#9A9490',
      arrowBg: 'rgba(247, 245, 242, 0.09)',
      accentIcon: '#CC6D62',
      checkColor: '#FAF8F4',
      isLightFace: false,
    },
    light: {
      bg: '#FAF8F4',
      ledge: '#CFC6B9',
      border: '#DDD5C9',
      ink: '#1E1B18',
      muted: '#78716C',
      arrowBg: 'rgba(30, 27, 24, 0.07)',
      accentIcon: '#944C44',
      checkColor: '#FAF8F4',
      isLightFace: true,
    },
  },
  charcoal_warm: {
    label: 'Warm Charcoal',
    dark: {
      bg: '#2A2423',
      ledge: '#120F0F',
      border: '#3F3634',
      ink: '#F7F3EE',
      muted: '#ABA09B',
      arrowBg: 'rgba(247, 243, 238, 0.1)',
      accentIcon: '#CC6D62',
      checkColor: '#FAF8F4',
      isLightFace: false,
    },
    light: {
      bg: '#332B29',
      ledge: '#181312',
      border: '#483D3A',
      ink: '#FAF6F2',
      muted: '#BEB2AC',
      arrowBg: 'rgba(250, 246, 242, 0.14)',
      accentIcon: '#E0867B',
      checkColor: '#241E1D',
      isLightFace: false,
    },
  },
  terracotta: {
    label: 'Deep Terracotta',
    dark: {
      bg: '#7A3C36',
      ledge: '#441F1C',
      border: 'rgba(204, 109, 98, 0.4)',
      ink: '#F7F3EE',
      muted: 'rgba(247, 243, 238, 0.72)',
      arrowBg: 'rgba(247, 243, 238, 0.16)',
      accentIcon: '#F7F3EE',
      checkColor: '#7A3C36',
      isLightFace: false,
    },
    light: {
      bg: '#944C44',
      ledge: '#5A2B26',
      border: 'rgba(148, 76, 68, 0.45)',
      ink: '#FAF8F4',
      muted: 'rgba(250, 248, 244, 0.76)',
      arrowBg: 'rgba(250, 248, 244, 0.16)',
      accentIcon: '#FAF8F4',
      checkColor: '#944C44',
      isLightFace: false,
    },
  },
  sage: {
    label: 'Deep Sage',
    dark: {
      bg: '#25483A',
      ledge: '#13271F',
      border: 'rgba(76, 154, 122, 0.38)',
      ink: '#F2F5F3',
      muted: 'rgba(242, 245, 243, 0.72)',
      arrowBg: 'rgba(242, 245, 243, 0.14)',
      accentIcon: '#73C29F',
      checkColor: '#13271F',
      isLightFace: false,
    },
    light: {
      bg: '#2D6E52',
      ledge: '#183F2E',
      border: 'rgba(45, 110, 82, 0.4)',
      ink: '#F5F7F5',
      muted: 'rgba(245, 247, 245, 0.76)',
      arrowBg: 'rgba(245, 247, 245, 0.16)',
      accentIcon: '#F5F7F5',
      checkColor: '#2D6E52',
      isLightFace: false,
    },
  },
};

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
  activePillBg: '#1E1B18',
  activePillText: '#FAF8F4',
  checkIcon: '#FAF8F4',
  streakDoneColors: ['#D6CFC7', '#78716C', '#44403C', '#1E1B18'],
  streakEmptyBg: '#FAF8F4',
  streakEmptyBorder: '#DFD7CE',
  shadowOpacity: 0.06,
};
