import { Levels, SpecialDay } from '../components/Levels';
import { DailyQuestion } from '../components/DailyQuestion';
import { SpinWheel, StreakCard } from '../components/Extras';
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

        {/* Hero Room Actions */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              haptics.medium();
              onLaunchGame('guess-my-vibe');
            }}
            className="glass-card relative overflow-hidden rounded-[26px] p-4 text-left active:scale-[0.97] transition"
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl rg-gradient text-[#1A0E16] shadow-lg">
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="font-display text-base font-bold text-[#FAF2EE]">Create Room</div>
            <p className="mt-0.5 text-[11px] text-[#B9A8B8]">Play live & get an invite code</p>
          </button>

          <button
            type="button"
            onClick={() => {
              haptics.light();
              onOpenJoinRoom();
            }}
            className="glass-card relative overflow-hidden rounded-[26px] p-4 text-left active:scale-[0.97] transition"
          >
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 border border-[#F5CDB8]/28 text-[#F5CDB8]">
              <KeyRound className="h-5 w-5" />
            </div>
            <div className="font-display text-base font-bold text-[#FAF2EE]">Join by Code</div>
            <p className="mt-0.5 text-[11px] text-[#B9A8B8]">Enter your partner’s 6-char code</p>
          </button>
        </div>

        {/* Daily Spotlight Card */}
        <div className="glass-card rounded-[28px] p-5 relative overflow-hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#D98C8E]/20 blur-2xl" />
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5CDB8]/14 px-2.5 py-1 text-[10px] font-bold tracking-wider text-[#F5CDB8]">
              <MessageCircleHeart className="h-3 w-3" />
              ASK RIGHT NOW
            </span>
            <span className="text-[11px] text-[#B9A8B8] flex items-center gap-1">
              <InfinityIcon className="h-3.5 w-3.5 text-[#D98C8E]" />
              Unlimited Deck
            </span>
          </div>
          <p className="mt-3 font-display text-lg font-semibold leading-snug text-[#FAF2EE]">
            “{DAILY_SPOTLIGHT}”
          </p>
          <button
            type="button"
            onClick={() => {
              haptics.light();
              onNavigate('questions');
            }}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[#F5CDB8]"
          >
            Swipe unlimited questions <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Unlimited Questions Dashboard Grid */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#FAF2EE]">
              Questions Dashboard
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('questions')}
              className="text-xs font-semibold text-[#E2A198]"
            >
              Open All
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {audienceCards.map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  haptics.light();
                  onOpenQuestions(card.id);
                }}
                className={`rounded-[24px] border border-[#F5CDB8]/16 bg-gradient-to-br ${card.glow} p-4 text-left backdrop-blur-md active:scale-[0.97] transition`}
              >
                <div className="text-2xl mb-2">{card.emoji}</div>
                <div className="font-display text-sm font-bold text-[#FAF2EE]">{card.title}</div>
                <div className="mt-0.5 text-[11px] text-[#CFC0D1]">{card.sub}</div>
              </button>
            ))}
          </div>
        </section>

        {/* Mini Stats Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="glass-soft rounded-2xl p-3 text-center">
            <div className="font-display text-lg font-bold rg-text">{stats.questionsSwiped}</div>
            <div className="text-[10px] text-[#B9A8B8]">Swiped</div>
          </div>
          <div className="glass-soft rounded-2xl p-3 text-center">
            <div className="font-display text-lg font-bold rg-text">{favoritesCount}</div>
            <div className="text-[10px] text-[#B9A8B8]">Saved</div>
          </div>
          <div className="glass-soft rounded-2xl p-3 text-center">
            <div className="font-display text-lg font-bold rg-text">{stats.gamesPlayed}</div>
            <div className="text-[10px] text-[#B9A8B8]">Games</div>
          </div>
        </div>

        {/* Featured Games Strip */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#FAF2EE]">
              Play Together
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('games')}
              className="text-xs font-semibold text-[#E2A198]"
            >
              See all 6
            </button>
          </div>
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-1">
            {GAMES.slice(0, 4).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  haptics.light();
                  onLaunchGame(g.id);
                }}
                className="glass-card min-w-[205px] shrink-0 rounded-[24px] p-4 text-left active:scale-[0.97] transition"
              >
                <span className="inline-block rounded-full bg-[#F5CDB8]/14 px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#F5CDB8]">
                  {g.badge}
                </span>
                <div className="mt-2 font-display text-base font-bold text-[#FAF2EE]">{g.title}</div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#B9A8B8]">{g.tagline}</p>
                <div className="mt-3 flex items-center gap-1 text-[11px] font-bold text-[#E2A198]">
                  <Users className="h-3.5 w-3.5" />
                  2-player sync <Heart className="ml-auto h-3.5 w-3.5 opacity-60" />
                </div>
              </button>
            ))}
          </div>
        </section>

        <Levels stats={stats} />

        <DailyQuestion />

        <SpecialDay />

        <SpinWheel />
        <StreakCard room={activeRoom} streak={stats.streakCount} />
      </div>
    </div>
  );
}
