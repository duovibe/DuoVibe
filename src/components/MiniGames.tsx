import { useState } from 'react';

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const deal = () => '🍕🐶🌙🎈🍩🌸🚀🎧'.match(/./gu)!.flatMap((e) => [e, e]).sort(() => Math.random() - 0.5);
const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const tile = 'glass-soft h-16 rounded-xl text-3xl';

function TicTacToe() {
  const [b, setB] = useState<string[]>(Array(9).fill(''));
  const win = LINES.find(([x, y, z]) => b[x] && b[x] === b[y] && b[x] === b[z]);
  const turn = b.filter(Boolean).length % 2 ? '💙' : '💗';
  return (
    <div className="space-y-2">
      <p>{win ? `${b[win[0]]} wins! 🎉` : b.every(Boolean) ? 'Draw' : `Turn: ${turn}`}</p>
      <div className="grid grid-cols-3 gap-2">
        {b.map((v, i) => (
          <button key={i} type="button" className={tile} onClick={() => !v && !win && setB(b.map((o, j) => (j === i ? turn : o)))}>
            <span key={v} className="pop inline-block">{v}</span>
          </button>
        ))}
      </div>
      <button type="button" className={btn} onClick={() => setB(Array(9).fill(''))}>New game</button>
    </div>
  );
}

function Memory() {
  const [cards, setCards] = useState(deal);
  const [open, setOpen] = useState<number[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const flip = (i: number) => {
    if (open.length === 2 || open.includes(i) || done.includes(cards[i])) return;
    const next = [...open, i];
    setOpen(next);
    if (next.length < 2) return;
    setMoves(moves + 1);
    setTimeout(() => {
      if (cards[next[0]] === cards[next[1]]) setDone((d) => [...d, cards[i]]);
      setOpen([]);
    }, 700);
  };
  return (
    <div className="space-y-2">
      <p>{done.length === 8 ? `You won in ${moves} moves 🎉` : `Moves: ${moves}`}</p>
      <div className="grid grid-cols-4 gap-2">
        {cards.map((c, i) => (
          <button key={i} type="button" className={tile} onClick={() => flip(i)}>
            {open.includes(i) || done.includes(c) ? <span className="pop inline-block">{c}</span> : '❔'}
          </button>
        ))}
      </div>
      <button type="button" className={btn} onClick={() => { setCards(deal()); setOpen([]); setDone([]); setMoves(0); }}>New game</button>
    </div>
  );
}

function TapBattle() {
  const [s, setS] = useState([0, 0]);
  const over = Math.max(...s) >= 30;
  const player = (p: number) => (
    <button type="button" className="rg-gradient h-24 w-full rounded-2xl text-xl font-bold text-[#1A0E16]"
      onClick={() => !over && setS((o) => (Math.max(...o) >= 30 ? o : o.map((v, i) => (i === p ? v + 1 : v))))}>
      Player {p + 1}: {s[p]}
    </button>
  );
  return (
    <div className="space-y-2">
      {player(0)}
      <p>{over ? `Player ${s[0] > s[1] ? 1 : 2} wins! 🏆` : 'First to 30 taps'}</p>
      {player(1)}
      <button type="button" className={btn} onClick={() => setS([0, 0])}>Reset</button>
    </div>
  );
}

const GAMES = { '❌ Tic Tac Toe': TicTacToe, '🧠 Memory Match': Memory, '👆 Tap Battle': TapBattle };

export function MiniGames() {
  const [name, setName] = useState<keyof typeof GAMES | null>(null);
  const Game = name && GAMES[name];
  return (
    <div className="glass-card rounded-[24px] p-4 space-y-3 text-center">
      <b>Mini Games · play together</b>
      <div className="grid grid-cols-3 gap-2">
        {(Object.keys(GAMES) as (keyof typeof GAMES)[]).map((n) => (
          <button key={n} type="button" className="glass-soft rounded-xl px-1 py-3 text-xs font-bold" onClick={() => setName(n)}>{n}</button>
        ))}
      </div>
      {Game && <Game />}
    </div>
  );
}
