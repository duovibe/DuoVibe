import { useState } from 'react';

const btn = 'rounded-xl rg-gradient px-5 py-3 text-sm font-bold text-[#1A0E16]';

function ConnectFour() {
  const [cells, setCells] = useState<number[]>(Array(42).fill(0));
  const [turn, setTurn] = useState(1);
  const [winner, setWinner] = useState(0);
  const drop = (col: number) => {
    if (winner) return;
    let row = 5;
    while (row >= 0 && cells[row * 7 + col]) row--;
    if (row < 0) return;
    const next = [...cells];
    next[row * 7 + col] = turn;
    const count = (dr: number, dc: number) => {
      let n = 0;
      for (let r = row + dr, c = col + dc; r >= 0 && r < 6 && c >= 0 && c < 7 && next[r * 7 + c] === turn; r += dr, c += dc) n++;
      return n;
    };
    setCells(next);
    if ([[0, 1], [1, 0], [1, 1], [1, -1]].some(([r, c]) => count(r, c) + count(-r, -c) >= 3)) setWinner(turn);
    else setTurn(3 - turn);
  };
  const colour = ['bg-white/10', 'bg-pink-400', 'bg-sky-400'];
  return (
    <div className="space-y-4">
      <p>{winner ? `Player ${winner} wins! 🎉` : cells.every(Boolean) ? 'Draw' : `Player ${turn}'s turn (${turn === 1 ? 'pink' : 'blue'})`}</p>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((v, i) => (
          <button key={i} type="button" aria-label={`Column ${(i % 7) + 1}`} className={`aspect-square rounded-full ${colour[v]}`} onClick={() => drop(i % 7)} />
        ))}
      </div>
      <button type="button" className={btn} onClick={() => { setCells(Array(42).fill(0)); setTurn(1); setWinner(0); }}>New game</button>
    </div>
  );
}

const JUMPS: Record<number, number> = { 3: 22, 8: 30, 28: 77, 58: 84, 71: 92, 17: 4, 62: 19, 87: 36, 95: 56, 99: 41 };

function SnakesLadders() {
  const [pos, setPos] = useState([0, 0]);
  const [turn, setTurn] = useState(0);
  const [note, setNote] = useState('Roll to start');
  const over = pos.includes(100);
  const roll = () => {
    const dice = 1 + Math.floor(Math.random() * 6);
    let to = pos[turn] + dice > 100 ? pos[turn] : pos[turn] + dice;
    const jump = JUMPS[to];
    setNote(`Player ${turn + 1} rolled ${dice}${jump ? (jump > to ? ', ladder up!' : ', snake down!') : ''}`);
    to = jump || to;
    setPos(pos.map((p, i) => (i === turn ? to : p)));
    setTurn(1 - turn);
  };
  return (
    <div className="space-y-3">
      <p>{over ? `Player ${pos[0] === 100 ? 1 : 2} wins! 🎉` : note}</p>
      <div className="grid grid-cols-10 gap-0.5 text-[9px]">
        {Array.from({ length: 100 }, (_, i) => {
          const row = 9 - Math.floor(i / 10);
          const n = row * 10 + (row % 2 ? 10 - (i % 10) : (i % 10) + 1);
          const tone = JUMPS[n] ? (JUMPS[n] > n ? 'bg-emerald-500/50' : 'bg-red-500/50') : 'bg-white/10';
          return <span key={n} className={`flex aspect-square items-center justify-center rounded ${tone}`}>{pos[0] === n ? '🔴' : pos[1] === n ? '🔵' : n}</span>;
        })}
      </div>
      <button type="button" className={btn} onClick={() => { if (over) { setPos([0, 0]); setTurn(0); setNote('Roll to start'); } else roll(); }}>
        {over ? 'New game' : `Roll · Player ${turn + 1}`}
      </button>
    </div>
  );
}

export const BOARD = { '🔵 Connect Four': ConnectFour, '🐍 Snakes and Ladders': SnakesLadders };
