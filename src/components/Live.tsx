import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import type { Friend } from './Friends';

type Game = 'Tic Tac Toe' | 'Connect Four' | 'Rock Paper Scissors';
interface State { game: Game; cells: string[]; last: string; picks: Record<string, number> }
const fresh = (game: Game): State => ({ game, cells: Array(game === 'Connect Four' ? 42 : 9).fill(''), last: '', picks: {} });
const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const HANDS = ['✊', '✋', '✌️'];

function winner(cells: string[], cols: number, need: number) {
  const rows = cells.length / cols;
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) continue;
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      let n = 1;
      let r = Math.floor(i / cols) + dr;
      let c = (i % cols) + dc;
      while (r < rows && c >= 0 && c < cols && cells[r * cols + c] === cells[i]) { n++; r += dr; c += dc; }
      if (n >= need) return cells[i];
    }
  }
  return '';
}

// Both phones keep the same board; each move is sent straight to the other one
export function Live({ friend }: { friend: Friend }) {
  const { user } = useAuth();
  const me = user!.id;
  const [state, setState] = useState<State>(fresh('Tic Tac Toe'));
  const [here, setHere] = useState(false);
  const latest = useRef(state);
  latest.current = state;
  const channel = useRef<any>(null);

  useEffect(() => {
    const ch = supabase!.channel(`live-${[me, friend.user_id].sort().join('-')}`);
    ch.on('broadcast', { event: 'state' }, ({ payload }) => {
      setHere(true);
      // keep both hands when the two players pick at the same moment
      setState((old) => (Object.keys(payload.picks).length ? { ...payload, picks: { ...old.picks, ...payload.picks } } : payload));
    })
      .on('broadcast', { event: 'hello' }, () => { setHere(true); ch.send({ type: 'broadcast', event: 'state', payload: latest.current }); })
      .subscribe((status) => { if (status === 'SUBSCRIBED') ch.send({ type: 'broadcast', event: 'hello', payload: {} }); });
    channel.current = ch;
    return () => { supabase!.removeChannel(ch); };
  }, [friend.user_id]);

  const push = (next: State) => {
    latest.current = next;
    setState(next);
    channel.current?.send({ type: 'broadcast', event: 'state', payload: next });
  };

  const four = state.game === 'Connect Four';
  const cols = four ? 7 : 3;
  const won = winner(state.cells, cols, four ? 4 : 3);
  const tap = (i: number) => {
    if (won || state.last === me) return;
    let at = i;
    if (four) {
      at = 35 + (i % 7);
      while (at >= 0 && state.cells[at]) at -= 7;
    }
    if (at < 0 || state.cells[at]) return;
    push({ ...state, cells: state.cells.map((v, j) => (j === at ? me : v)), last: me });
  };
  const mine = state.picks[me];
  const theirs = state.picks[friend.user_id];
  const both = mine !== undefined && theirs !== undefined;

  return (
    <div className="glass-card space-y-3 rounded-3xl p-4 text-center">
      <div className="grid grid-cols-3 gap-1">
        {(['Tic Tac Toe', 'Connect Four', 'Rock Paper Scissors'] as Game[]).map((g) => <button key={g} type="button" className={`rounded-xl py-2 text-[11px] font-bold ${state.game === g ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => push(fresh(g))}>{g}</button>)}
      </div>
      <p className="text-xs opacity-70">{here ? `${friend.name} is here` : `Ask ${friend.name} to open Our Space → Live and choose you`}</p>
      {state.game === 'Rock Paper Scissors' ? (
        <>
          <div className="grid grid-cols-3 gap-2">{HANDS.map((h, i) => <button key={h} type="button" className={`rounded-2xl py-6 text-4xl ${mine === i ? 'rg-gradient' : 'glass-soft'}`} onClick={() => mine === undefined && push({ ...state, picks: { ...state.picks, [me]: i } })}>{h}</button>)}</div>
          <p>{both ? `${HANDS[mine]} vs ${HANDS[theirs]} · ${mine === theirs ? 'Draw' : (mine - theirs + 3) % 3 === 1 ? 'You win! 🎉' : `${friend.name} wins`}` : mine === undefined ? 'Pick one' : 'Waiting...'}</p>
        </>
      ) : (
        <>
          <p>{won ? (won === me ? 'You win! 🎉' : `${friend.name} wins`) : state.cells.every(Boolean) ? 'Draw' : state.last === me ? `${friend.name}'s turn` : 'Your turn'}</p>
          <div className={`grid gap-1 ${four ? 'grid-cols-7' : 'grid-cols-3'}`}>{state.cells.map((v, i) => <button key={i} type="button" aria-label={`Cell ${i + 1}`} className={`aspect-square ${four ? 'rounded-full' : 'rounded-xl'} ${!v ? 'bg-white/10' : v === me ? 'bg-pink-400' : 'bg-sky-400'}`} onClick={() => tap(i)} />)}</div>
          <p className="text-xs">You are pink</p>
        </>
      )}
      <button type="button" className={btn} onClick={() => push(fresh(state.game))}>New round</button>
    </div>
  );
}
