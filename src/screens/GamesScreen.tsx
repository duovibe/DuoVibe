import { CookingGame } from '../components/CookingGame';
import { Carrom } from '../components/Carrom';
import { MORE } from '../components/MoreGames';
import { BOARD } from '../components/BoardGames';
import { GameArt } from '../components/GameArt';
import { TOOLS } from '../components/Tools';
import { useEffect, useState, type ComponentType } from 'react';
import { createPortal } from 'react-dom';
import { ARCADE } from '../components/ArcadeGames';
import { MINI } from '../components/MiniGames';
import { PARTY_NAMES, PartyGames } from '../components/PartyGames';
import { SpinWheel } from '../components/Extras';
import type { GameType } from '../types';

interface GamesScreenProps { onSelectGame: (game: GameType) => void }

const PLAY: Record<string, ComponentType> = { '🎯 Carrom': Carrom, ...MINI, ...ARCADE, ...TOOLS, ...BOARD, ...MORE, '🎡 Spin the Wheel': SpinWheel };

export function GamesScreen(_props: GamesScreenProps) {
  const [tab, setTab] = useState<'arcade' | 'party'>('arcade');
  const [game, setGame] = useState<string | null>(null);
  // Close this screen when a bottom button is used
  useEffect(() => {
    const close = () => setGame(null);
    window.addEventListener('duovibe-tab', close);
    return () => window.removeEventListener('duovibe-tab', close);
  }, []);
  const Game = game ? PLAY[game] : null;
  const names = tab === 'arcade' ? Object.keys(PLAY) : PARTY_NAMES;

  return (
    <div className="scroll-y-smooth h-full px-5 pb-28 safe-pt">
      <div className="mx-auto max-w-md space-y-4">
        <h1 className="font-display text-2xl font-extrabold text-[#FAF2EE]">Games</h1>
        <CookingGame />
        <div className="grid grid-cols-2 gap-2">
          {(['arcade', 'party'] as const).map((t) => (
            <button key={t} type="button" className={`rounded-xl py-2 text-sm font-bold ${tab === t ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => setTab(t)}>
              {t === 'arcade' ? '🕹️ Arcade' : '🎉 Party'}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {names.map((n) => {
            const [, ...words] = n.split(' ');
            return (
              <button key={n} type="button" className="glass-card rounded-3xl px-2 py-5 text-center" onClick={() => setGame(n)}>
                <GameArt name={words.join(' ')} />
                <span className="mt-2 block text-xs font-bold">{words.join(' ')}</span>
              </button>
            );
          })}
        </div>
      </div>
      {game && createPortal(
        <div className="drawer fixed inset-0 z-50 overflow-y-auto bg-[#07060d] p-5 text-center safe-pt safe-pb">
          <button data-back type="button" className="mb-4 block text-lg font-bold" onClick={() => setGame(null)}>‹ Games</button>
          <h2 className="mb-4 font-display text-2xl font-extrabold">{game.slice(game.indexOf(' ') + 1)}</h2>
          {Game ? <Game /> : <PartyGames key={game} only={game} />}
        </div>,
        document.body,
      )}
    </div>
  );
}
