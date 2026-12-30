import { Us } from '../components/Us';
import { SpecialDays } from '../components/Memories';
import { DailyQuestion } from '../components/DailyQuestion';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Users,
  Heart,
  Flame,
  ArrowRight,
  KeyRound,
  Infinity as InfinityIcon,
  MessageCircleHeart,
  Play,
} from 'lucide-react';
import { GAMES } from '../data/games';
import { haptics } from '../lib/haptics';
import type { Audience, GameRoom, GameType, TabId, UserProfile } from '../types';

interface HomeScreenProps {
  user: UserProfile;
  stats: { questionsSwiped: number; gamesPlayed: number; streakCount: number };
  favoritesCount: number;
  activeRoom: GameRoom | null;
  onNavigate: (tab: TabId) => void;
  onOpenQuestions: (audience: Audience) => void;
  onLaunchGame: (gameType: GameType) => void;
  onOpenJoinRoom: () => void;
}

const DAILY_SPOTLIGHT =
  'If we had one completely free midnight with no rules tomorrow, what are we doing first?';

export function HomeScreen({
  user,
  stats,
  favoritesCount,
  activeRoom,
  onNavigate,
  onOpenQuestions,
  onLaunchGame,
  onOpenJoinRoom,
}: HomeScreenProps) {
  const firstName = user.name.split(' ')[0];

  const audienceCards: Array<{
    id: Audience;
    title: string;
    sub: string;
    emoji: string;
    glow: string;
  }> = [
    {
      id: 'female-bff',
      title: 'Female Bestie',
      sub: 'Unlimited questions for her',
      emoji: '🦋',
      glow: 'from-[#F5CDB8]/25 to-[#C96B84]/15',
    },
    {
      id: 'male-bff',
      title: 'Male Bestie',
      sub: 'Unlimited questions for him',
      emoji: '⚡',
      glow: 'from-[#D6B8F5]/22 to-[#7A5488]/18',
    },
    {
      id: 'couple',
      title: 'Couples Deck',
      sub: 'Deep, cute & flirty prompts',
      emoji: '💗',
      glow: 'from-[#F4A6AE]/26 to-[#9F4562]/18',
    },
    {
      id: 'deep',
      title: 'Late Night',
      sub: '2 AM honest conversations',
      emoji: '🌙',
      glow: 'from-[#C8B2D8]/22 to-[#513B66]/20',
    },
  ];

  return (
    <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
      <div className="mx-auto max-w-md space-y-5">
        {/* Top Greeting Header */}
        <div className="flex items-center justify-between pt-1">
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-[#C89DA3]">
              Welcome back
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">
              Hey, <span className="rg-text">{firstName}</span> {user.avatarEmoji}
            </h1>
          </div>
          <div className="glass-soft flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-[#F5CDB8]">
            <Flame className="h-3.5 w-3.5 fill-[#F5CDB8]/30 text-[#F5CDB8]" />
            {stats.streakCount}d streak
          </div>
        </div>

        {/* Resume active room banner */}
        {activeRoom && activeRoom.status !== 'finished' && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            onClick={() => {
              haptics.medium();
              onNavigate('room');
            }}
            className="w-full rounded-[24px] rg-gradient p-[1px] text-left shadow-[0_14px_34px_-14px_rgba(217,140,142,0.55)] active:scale-[0.98] transition"
          >
            <div className="flex items-center justify-between rounded-[23px] bg-[#160F1D]/92 px-4 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl rg-gradient text-[#1A0E16]">
                  <Play className="h-4.5 w-4.5 fill-current" />
                </div>
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#F5CDB8]">
                    Continue Live Game
                  </div>
                  <div className="text-sm font-semibold text-[#FAF2EE]">
                    Code {activeRoom.code} · Round {activeRoom.currentRound + 1}/{activeRoom.totalRounds}
                  </div>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#F5CDB8]" />
            </div>
          </motion.button>
        )}

        <DailyQuestion />

        <div className="grid grid-cols-3 gap-3">
          {([['games', '🎮', 'Play'], ['questions', '💬', 'Ask'], ['room', '👥', 'Room']] as const).map(([id, icon, label]) => (
            <button key={id} type="button" className="glass-card rounded-3xl py-5" onClick={() => onNavigate(id)}>
              <span className="block text-3xl">{icon}</span>
              <span className="text-xs font-bold">{label}</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {([['Live', 'Two-phone games', '🕹️'], ['Group', 'Group hangout', '👥'], ['Lists', 'Plans and wishes', '📝'], ['Pet', 'Pet and habits', '🐾']] as const).map(([id, label, icon]) => (
            <button key={id} type="button" className="glass-card flex items-center gap-3 rounded-full px-4 py-3 text-left text-xs font-bold" onClick={() => window.dispatchEvent(new CustomEvent('duovibe-space', { detail: [id, label] }))}>
              <span className="text-2xl">{icon}</span>{label}
            </button>
          ))}
        </div>

        <SpecialDays />
        <Us />
      </div>
    </div>
  );
}
