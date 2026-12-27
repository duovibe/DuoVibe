export type Gender = 'female' | 'male' | 'non-binary' | 'prefer-not-to-say';
export type VibeMode = 'best-friend' | 'couple' | 'both';
export type Audience = 'female-bff' | 'male-bff' | 'couple' | 'deep' | 'mixed-bff';
export type QuestionCategory =
  | 'All'
  | 'Fun'
  | 'Deep'
  | 'Flirty'
  | 'Memories'
  | 'Hot Takes'
  | 'Dreams'
  | 'Childhood'
  | 'Secret';

export type TabId = 'home' | 'games' | 'questions' | 'room' | 'profile';

export type GameType =
  | 'guess-my-vibe'
  | 'this-or-that'
  | 'whos-more-likely'
  | 'would-you-rather'
  | 'rate-it'
  | 'truth-or-dare';

export type RelationshipMode = 'female-bff' | 'male-bff' | 'couple' | 'mixed';

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  gender: Gender;
  vibeMode: VibeMode;
  avatarEmoji: string;
  streakCount: number;
  isDemo: boolean;
  createdAt: string;
}

export interface QuestionItem {
  id: string;
  text: string;
  audience: Audience;
  category: Exclude<QuestionCategory, 'All'>;
  intensity?: 'chill' | 'warm' | 'spicy';
  isCustom?: boolean;
  isGenerated?: boolean;
}

export interface GameRound {
  id: string;
  prompt: string;
  options: string[];
  kind: 'choice-guess' | 'binary-match' | 'player-vote' | 'slider-guess' | 'truth-dare';
  subLabel?: string;
  dareText?: string;
  truthText?: string;
}

export interface RoomPlayer {
  id: string;
  name: string;
  gender: Gender;
  avatarEmoji: string;
  isHost: boolean;
  ready: boolean;
  score: number;
}

export interface RoundAnswer {
  playerId: string;
  selfAnswer: string;
  guessAnswer?: string;
  submittedAt: string;
}

export interface GameRoom {
  id: string;
  code: string;
  hostId: string;
  gameType: GameType;
  relationshipMode: RelationshipMode;
  totalRounds: number;
  currentRound: number;
  status: 'waiting' | 'playing' | 'revealed' | 'finished';
  players: RoomPlayer[];
  rounds: GameRound[];
  answers: Record<number, Record<string, RoundAnswer>>;
  playMode: 'online' | 'pass-and-play';
  createdAt: string;
  updatedAt: string;
}

export interface GameMeta {
  id: GameType;
  title: string;
  shortTitle: string;
  tagline: string;
  description: string;
  accent: string;
  badge: string;
  minRounds: number;
  defaultRounds: number;
  iconName: string;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'error' | 'info';
}
