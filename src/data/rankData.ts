export interface LeaderboardEntry {
  rank: number;
  name: string;
  handle: string;
  tier: string;
  rp: number;
  weeklyGain: number;
  isYou?: boolean;
}

export interface SprintResultEntry {
  rank: number;
  name: string;
  score: string;
  timeSec: number;
  rpDelta: number;
  isYou?: boolean;
}

export const WEEKLY_LEADERBOARD_TOP: LeaderboardEntry[] = [
  {
    rank: 1,
    name: 'Raghav Mehta',
    handle: '@raghav_cgl',
    tier: 'PLATINUM II',
    rp: 1846,
    weeklyGain: 162,
  },
  {
    rank: 2,
    name: 'Ananya Verma',
    handle: '@ananya_maths',
    tier: 'PLATINUM I',
    rp: 1794,
    weeklyGain: 148,
  },
  {
    rank: 3,
    name: 'Kabir Sharma',
    handle: '@kabir_t1',
    tier: 'PLATINUM I',
    rp: 1758,
    weeklyGain: 131,
  },
  {
    rank: 4,
    name: 'Priya Nair',
    handle: '@priya_nair',
    tier: 'GOLD I',
    rp: 1692,
    weeklyGain: 118,
  },
  {
    rank: 5,
    name: 'Rohan Joshi',
    handle: '@rohan_j',
    tier: 'GOLD I',
    rp: 1664,
    weeklyGain: 109,
  },
  {
    rank: 6,
    name: 'Sneha Patel',
    handle: '@sneha_ssc',
    tier: 'GOLD II',
    rp: 1618,
    weeklyGain: 96,
  },
  {
    rank: 7,
    name: 'Devansh Rao',
    handle: '@devansh_r',
    tier: 'GOLD II',
    rp: 1584,
    weeklyGain: 88,
  },
  {
    rank: 8,
    name: 'Neha Kulkarni',
    handle: '@neha_k',
    tier: 'GOLD III',
    rp: 1546,
    weeklyGain: 81,
  },
  {
    rank: 9,
    name: 'Aditya Singh',
    handle: '@adi_quant',
    tier: 'GOLD III',
    rp: 1512,
    weeklyGain: 74,
  },
  {
    rank: 10,
    name: 'Ishita Das',
    handle: '@ishita_d',
    tier: 'GOLD III',
    rp: 1495,
    weeklyGain: 68,
  },
  {
    rank: 11,
    name: 'Vikram Tiwari',
    handle: '@vikram_t',
    tier: 'GOLD IV',
    rp: 1468,
    weeklyGain: 54,
  },
  {
    rank: 12,
    name: 'Meera Iyer',
    handle: '@meera_iyer',
    tier: 'GOLD IV',
    rp: 1441,
    weeklyGain: 49,
  },
];

export const LAST_SPRINT_RESULTS: SprintResultEntry[] = [
  { rank: 1, name: 'Raghav Mehta', score: '24/25', timeSec: 412, rpDelta: 34 },
  { rank: 2, name: 'Ananya Verma', score: '23/25', timeSec: 429, rpDelta: 28 },
  { rank: 3, name: 'Kabir Sharma', score: '22/25', timeSec: 448, rpDelta: 22 },
  {
    rank: 19,
    name: 'You',
    score: '18/25',
    timeSec: 518,
    rpDelta: 12,
    isYou: true,
  },
];

export const GHOST_OPPONENTS = [
  { name: 'Aarav K.', tier: 'GOLD IV', rp: 1435, avgSec: 26 },
  { name: 'Diya S.', tier: 'GOLD III', rp: 1462, avgSec: 24 },
  { name: 'Siddharth M.', tier: 'GOLD IV', rp: 1408, avgSec: 28 },
] as const;

export const STUDY_ROOM_ONLINE_COUNT = 128;
export const STUDY_ROOM_ID = 142;

export const LIVE_ARENA_FEED: {
  id: string;
  actor: string;
  event: string;
  delta: string;
  tone: 'emerald' | 'gold' | 'crimson';
}[] = [
  {
    id: 'f1',
    actor: 'Raghav',
    event: 'won a 1v1 Duel',
    delta: '+18 RP',
    tone: 'emerald',
  },
  {
    id: 'f2',
    actor: 'Ananya',
    event: 'placed #1 in Group Fight',
    delta: '+26 RP',
    tone: 'gold',
  },
  {
    id: 'f3',
    actor: 'Kabir',
    event: 'extended 6-win streak',
    delta: '+14 RP',
    tone: 'emerald',
  },
  {
    id: 'f4',
    actor: 'Priya',
    event: 'entered Study Room #142',
    delta: 'CHILL',
    tone: 'emerald',
  },
  {
    id: 'f5',
    actor: 'Devansh',
    event: 'challenged a Gold I rival',
    delta: 'LIVE',
    tone: 'crimson',
  },
];

export interface MatchHistoryItem {
  id: string;
  mode: '1v1 Duel' | 'Group Fight' | '9 PM Sprint';
  opponent: string;
  score: string;
  rpDelta: number;
  whenLabel: string;
  outcome: 'W' | 'L' | 'P';
}

export const MATCH_HISTORY_SEED: MatchHistoryItem[] = [
  {
    id: 'mh-1',
    mode: '1v1 Duel',
    opponent: 'vs Aarav K. (Ghost)',
    score: '8/10 · 22s avg',
    rpDelta: 18,
    whenLabel: '2h ago',
    outcome: 'W',
  },
  {
    id: 'mh-2',
    mode: 'Group Fight',
    opponent: '10-player room · #2',
    score: '17/20 · 24s avg',
    rpDelta: 14,
    whenLabel: '5h ago',
    outcome: 'W',
  },
  {
    id: 'mh-3',
    mode: '9 PM Sprint',
    opponent: 'Rank #19 · 21:00 IST',
    score: '18/25 · 8m 38s',
    rpDelta: 12,
    whenLabel: 'Yesterday',
    outcome: 'W',
  },
  {
    id: 'mh-4',
    mode: '1v1 Duel',
    opponent: 'vs Diya S.',
    score: '6/10 · 29s avg',
    rpDelta: -11,
    whenLabel: 'Yesterday',
    outcome: 'L',
  },
  {
    id: 'mh-5',
    mode: 'Group Fight',
    opponent: 'Room #K7P2M4 · #1',
    score: '19/20 · 19s avg',
    rpDelta: 22,
    whenLabel: '2d ago',
    outcome: 'W',
  },
];

export function getTierBadgeLabel(rp: number): string {
  if (rp >= 1800) return 'PLATINUM II';
  if (rp >= 1650) return 'PLATINUM I';
  if (rp >= 1575) return 'GOLD I';
  if (rp >= 1500) return 'GOLD II';
  if (rp >= 1450) return 'GOLD III';
  if (rp >= 1350) return 'GOLD IV';
  return 'SILVER II';
}

export function getWeeklyLeagueRank(rp: number): number {
  const delta = Math.round((rp - 1420) / 14);
  return Math.max(4, Math.min(99, 48 - delta));
}

export type SprintWindowState = 'upcoming' | 'live' | 'results';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Returns IST-accurate status for the nightly 9:00 PM Sprint drop:
 * - 'upcoming': before 20:55 IST (counts down to 21:00 IST)
 * - 'live': 20:55:00 – 21:04:59 IST (window open to enter)
 * - 'results': 21:05:00 – 23:59:59 IST (results available; next drop tomorrow 21:00 IST)
 */
export function getSprintClockState(nowMs: number): {
  windowState: SprintWindowState;
  countdown: string;
  subLabel: string;
} {
  const istNow = new Date(nowMs + IST_OFFSET_MS);
  const h = istNow.getUTCHours();
  const m = istNow.getUTCMinutes();
  const s = istNow.getUTCSeconds();
  const secOfDay = h * 3600 + m * 60 + s;

  const liveStart = 20 * 3600 + 55 * 60; // 20:55 IST
  const dropStart = 21 * 3600; // 21:00 IST
  const liveEnd = 21 * 3600 + 5 * 60; // 21:05 IST

  if (secOfDay >= liveStart && secOfDay < liveEnd) {
    const rem = Math.max(0, liveEnd - secOfDay);
    return {
      windowState: 'live',
      countdown: `${pad2(Math.floor(rem / 60))}:${pad2(rem % 60)}`,
      subLabel:
        secOfDay < dropStart
          ? 'Lobby open · starts at 21:00 IST'
          : 'Live now · closing soon',
    };
  }

  if (secOfDay >= liveEnd) {
    const remToNext = 24 * 3600 - secOfDay + dropStart;
    const hrs = Math.floor(remToNext / 3600);
    const mins = Math.floor((remToNext % 3600) / 60);
    const secs = remToNext % 60;
    return {
      windowState: 'results',
      countdown: `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`,
      subLabel: 'Finished · next drop tomorrow 21:00 IST',
    };
  }

  const rem = Math.max(0, dropStart - secOfDay);
  const hrs = Math.floor(rem / 3600);
  const mins = Math.floor((rem % 3600) / 60);
  const secs = rem % 60;
  return {
    windowState: 'upcoming',
    countdown: `${pad2(hrs)}:${pad2(mins)}:${pad2(secs)}`,
    subLabel: 'Starts daily at 21:00 IST',
  };
}

/**
 * Returns IST countdown to Sunday 23:59:59 weekly league reset.
 */
export function getSundayResetLabel(nowMs: number): string {
  const istNow = new Date(nowMs + IST_OFFSET_MS);
  const day = istNow.getUTCDay(); // 0 = Sun, 1 = Mon, ... 6 = Sat
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  const secOfDay =
    istNow.getUTCHours() * 3600 +
    istNow.getUTCMinutes() * 60 +
    istNow.getUTCSeconds();
  const remSec = Math.max(0, daysUntilSunday * 86400 + (86400 - secOfDay));
  const days = Math.floor(remSec / 86400);
  const hours = Math.floor((remSec % 86400) / 3600);
  if (days > 0) return `Reset ${days}d ${pad2(hours)}h`;
  const mins = Math.floor((remSec % 3600) / 60);
  return `Reset ${pad2(hours)}h ${pad2(mins)}m`;
}
