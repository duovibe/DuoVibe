import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { dare } from '../lib/endless';

const btn = 'rounded-full rg-gradient px-6 py-3 text-sm font-bold text-[#1A0E16]';
interface Player { name: string; taps: number; dice: number }
interface Bomb { secret: number; low: number; high: number; note: string }
const newBomb = (): Bomb => ({ secret: 2 + Math.floor(Math.random() * 98), low: 1, high: 100, note: 'Guess, but do not hit the bomb' });

// A live room: everyone in the group who opens it plays together on their own phone
export function GroupPlay({ groupId }: { groupId: string }) {
  const { user } = useAuth();
  const [game, setGame] = useState<'Tap race' | 'Dice' | 'Number bomb'>('Tap race');
  const [players, setPlayers] = useState<Record<string, Player>>({});
  const [bomb, setBomb] = useState<Bomb | null>(null);
  const [text, setText] = useState('');
  const channel = useRef<any>(null);
  const me = useRef<Player>({ name: user!.name, taps: 0, dice: 0 });

  const send = (event: string, payload: object) => channel.current?.send({ type: 'broadcast', event, payload });
  const update = (change: Partial<Player>) => {
    me.current = { ...me.current, ...change };
    setPlayers((p) => ({ ...p, [user!.id]: me.current }));
    send('player', { id: user!.id, player: me.current });
  };

  useEffect(() => {
    const ch = supabase!.channel(`room-${groupId}`)
      .on('broadcast', { event: 'player' }, ({ payload }) => setPlayers((p) => ({ ...p, [payload.id]: payload.player })))
      .on('broadcast', { event: 'bomb' }, ({ payload }) => setBomb(payload as Bomb))
      .on('broadcast', { event: 'reset' }, () => update({ taps: 0, dice: 0 }))
      .on('broadcast', { event: 'hello' }, () => send('player', { id: user!.id, player: me.current }))
      .subscribe((s) => { if (s === 'SUBSCRIBED') { send('hello', {}); update({}); } });
    channel.current = ch;
    return () => { supabase!.removeChannel(ch); };
  }, [groupId]);

  const list = Object.entries(players).sort((a, b) => (game === 'Dice' ? b[1].dice - a[1].dice : b[1].taps - a[1].taps));
  const champion = list.find(([, p]) => p.taps >= 50)?.[1].name;
  const guess = () => {
    const n = Number(text);
    setText('');
    if (!bomb || !(n > bomb.low && n < bomb.high)) return;
    const next = n === bomb.secret ? { ...bomb, note: `💥 ${user!.name} hit the bomb! Dare: ${dare()}` }
      : { ...bomb, low: n < bomb.secret ? n : bomb.low, high: n > bomb.secret ? n : bomb.high, note: `${user!.name} guessed ${n}. Safe!` };
    setBomb(next);
    send('bomb', next);
  };

  return (
    <div className="glass-card space-y-3 rounded-3xl p-4 text-center">
      <div className="grid grid-cols-3 gap-1">{(['Tap race', 'Dice', 'Number bomb'] as const).map((g) => <button key={g} type="button" className={`rounded-full py-2 text-xs font-bold ${g === game ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => setGame(g)}>{g}</button>)}</div>
      <p className="text-xs opacity-60">{list.length} in the room</p>
      {game === 'Number bomb' ? (
        <>
          {bomb && <><p className="font-bold">{bomb.note}</p><p className="text-3xl">{bomb.low} – {bomb.high}</p><div className="flex gap-2"><input type="number" className="velvet-input min-w-0 flex-1 rounded-full px-4" value={text} onChange={(e) => setText(e.target.value)} /><button type="button" className={btn} onClick={guess}>Guess</button></div></>}
          <button type="button" className="text-xs underline" onClick={() => { const b = newBomb(); setBomb(b); send('bomb', b); }}>New bomb</button>
        </>
      ) : (
        <>
          {list.map(([id, p]) => <div key={id} className="flex justify-between text-sm"><span>{p.name}</span><b>{game === 'Dice' ? p.dice || '-' : p.taps}</b></div>)}
          {game === 'Tap race' && champion && <p className="font-bold">🏆 {champion} wins</p>}
          <button type="button" className={btn} disabled={game === 'Tap race' && Boolean(champion)} onClick={() => update(game === 'Dice' ? { dice: 1 + Math.floor(Math.random() * 6) } : { taps: me.current.taps + 1 })}>{game === 'Dice' ? '🎲 Roll' : 'TAP! First to 50'}</button>
          <button type="button" className="block w-full text-xs underline" onClick={() => { update({ taps: 0, dice: 0 }); send('reset', {}); }}>New round</button>
        </>
      )}
    </div>
  );
}
