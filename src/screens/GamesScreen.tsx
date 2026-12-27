import { MiniGames } from '../components/MiniGames';
import { PartyGames } from '../components/PartyGames';
import { useState } from 'react';
import { MoodBar, savedMood } from '../components/Extras';
import { motion } from 'framer-motion';
import {
  Sparkles,
  ArrowLeftRight,
  Users,
  Flame,
  SlidersHorizontal,
  Heart,
  ChevronRight,
} from 'lucide-react';
import { GAMES } from '../data/games';
import { haptics } from '../lib/haptics';
import type { GameType } from '../types';

interface GamesScreenProps {
  onSelectGame: (gameType: GameType) => void;
}

const ICONS: Record<string, typeof Sparkles> = {
  sparkles: Sparkles,
  'arrow-left-right': ArrowLeftRight,
  users: Users,
  flame: Flame,
  sliders: SlidersHorizontal,
  heart: Heart,
};

export function GamesScreen({ onSelectGame }: GamesScreenProps) {
  const [mood, setMood] = useState(savedMood());
  const picks: readonly string[] = mood?.games || [];
  const games = [...GAMES].sort((a, b) => Number(picks.includes(b.id)) - Number(picks.includes(a.id)));
  return (
    <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
      <div className="mx-auto max-w-md space-y-4">
        <div className="pt-1">
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#E2A198]">
            6 Live Sync Games
          </p>
          <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">
            Play Together
          </h1>
          <p className="mt-1 text-xs text-[#B9A8B8]">
            Create a room with an invitation code for 2 phones, or play Pass &amp; Play on one phone.
          </p>
        </div>

        <MoodBar onPick={setMood} />

        <MiniGames />

        <PartyGames />

        <div className="space-y-3">
          {games.map((game, idx) => {
            const Icon = ICONS[game.iconName] || Sparkles;
            return (
              <motion.button
                key={game.id}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.045 }}
                onClick={() => {
                  haptics.medium();
                  onSelectGame(game.id);
                }}
                className="glass-card w-full rounded-[26px] p-4 text-left active:scale-[0.98] transition flex items-start gap-3.5"
              >
                <div
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${game.accent} text-[#1A0E16] shadow-lg`}
                >
                  <Icon className="h-5.5 w-5.5" strokeWidth={2.2} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-display text-base font-bold text-[#FAF2EE] truncate">
                      {game.title}
                    </span>
                    <span className="shrink-0 rounded-full bg-[#F5CDB8]/14 px-2 py-0.5 text-[9px] font-bold tracking-wider text-[#F5CDB8]">
                      {game.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#B9A8B8]">
                    {game.description}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 self-center text-[#A997AE]" />
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
