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
  accentCrimson: string;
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
  bgCenter: '#1A2B24',
  bgMid: '#0F1412',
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
  bg: '#E3E6E0',
  bgCenter: '#F6F9F4',
  bgMid: '#ECEFE9',
  bgEdge: '#E3E6E0',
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
  activePillBg: '#1E1B18',
  activePillText: '#FAF8F4',
  checkIcon: '#FAF8F4',
  streakDoneColors: ['#D6CFC7', '#78716C', '#44403C', '#1E1B18'],
  streakEmptyBg: '#FAF8F4',
  streakEmptyBorder: '#DFD7CE',
  shadowOpacity: 0.06,
};
