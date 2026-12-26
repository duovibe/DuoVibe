import type { GameRoom, QuestionItem, UserProfile } from '../types';

const KEYS = {
  profile: 'duovibe_profile_v1',
  favorites: 'duovibe_favorites_v1',
  customQuestions: 'duovibe_custom_questions_v1',
  seenQuestions: 'duovibe_seen_questions_v1',
  seenGamePrompts: 'duovibe_seen_game_prompts_v1',
  activeRoom: 'duovibe_active_room_v1',
  roomsIndex: 'duovibe_local_rooms_v1',
  stats: 'duovibe_stats_v1',
};

export interface UserStats {
  questionsSwiped: number;
  gamesPlayed: number;
  matchesWon: number;
  lastActiveDate: string;
  streakCount: number;
}

const defaultStats = (): UserStats => ({
  questionsSwiped: 0,
  gamesPlayed: 0,
  matchesWon: 0,
  lastActiveDate: new Date().toISOString().slice(0, 10),
  streakCount: 1,
});

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

export const storage = {
  getProfile: () => readJson<UserProfile | null>(KEYS.profile, null),
  setProfile: (profile: UserProfile | null) => {
    if (!profile) {
      localStorage.removeItem(KEYS.profile);
    } else {
      writeJson(KEYS.profile, profile);
    }
  },

  getFavorites: () => readJson<QuestionItem[]>(KEYS.favorites, []),
  setFavorites: (items: QuestionItem[]) => writeJson(KEYS.favorites, items),

  getCustomQuestions: () => readJson<QuestionItem[]>(KEYS.customQuestions, []),
  setCustomQuestions: (items: QuestionItem[]) => writeJson(KEYS.customQuestions, items),

  getSeenIds: () => readJson<string[]>(KEYS.seenQuestions, []),
  setSeenIds: (ids: string[]) => writeJson(KEYS.seenQuestions, ids.slice(-400)),

  getSeenGamePrompts: (gameType: string): string[] => {
    const map = readJson<Record<string, string[]>>(KEYS.seenGamePrompts, {});
    return map[gameType] || [];
  },
  addSeenGamePrompts: (gameType: string, promptKeys: string[]) => {
    const map = readJson<Record<string, string[]>>(KEYS.seenGamePrompts, {});
    const existing = map[gameType] || [];
    const merged = Array.from(new Set([...existing, ...promptKeys]));
    map[gameType] = merged.slice(-500);
    writeJson(KEYS.seenGamePrompts, map);
  },
  resetSeenGamePrompts: (gameType?: string) => {
    if (!gameType) {
      localStorage.removeItem(KEYS.seenGamePrompts);
      return;
    }
    const map = readJson<Record<string, string[]>>(KEYS.seenGamePrompts, {});
    delete map[gameType];
    writeJson(KEYS.seenGamePrompts, map);
  },

  getActiveRoom: () => readJson<GameRoom | null>(KEYS.activeRoom, null),
  setActiveRoom: (room: GameRoom | null) => {
    if (!room) {
      localStorage.removeItem(KEYS.activeRoom);
    } else {
      writeJson(KEYS.activeRoom, room);
    }
  },

  getLocalRooms: () => readJson<Record<string, GameRoom>>(KEYS.roomsIndex, {}),
  saveLocalRoom: (room: GameRoom) => {
    const all = readJson<Record<string, GameRoom>>(KEYS.roomsIndex, {});
    all[room.code.toUpperCase()] = room;
    writeJson(KEYS.roomsIndex, all);
  },

  getStats: (): UserStats => {
    const current = readJson<UserStats>(KEYS.stats, defaultStats());
    const today = new Date().toISOString().slice(0, 10);
    if (current.lastActiveDate !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const next: UserStats = {
        ...current,
        lastActiveDate: today,
        streakCount: current.lastActiveDate === yesterday ? current.streakCount + 1 : 1,
      };
      writeJson(KEYS.stats, next);
      return next;
    }
    return current;
  },

  bumpStat: (field: 'questionsSwiped' | 'gamesPlayed' | 'matchesWon', by = 1) => {
    const current = storage.getStats();
    const next = { ...current, [field]: current[field] + by };
    writeJson(KEYS.stats, next);
    return next;
  },
};
