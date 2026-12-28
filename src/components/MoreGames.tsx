import { useRef, useState, type PointerEvent } from 'react';

const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const WORDS = 'cat|house|sun|bicycle|tree|fish|umbrella|train|flower|mango|clock|boat|elephant|kite'.split('|');
const word = () => WORDS[Math.floor(Math.random() * WORDS.length)];

function DrawGuess() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [secret, setSecret] = useState(word);
  const [show, setShow] = useState(false);
  const draw = (e: PointerEvent<HTMLCanvasElement>, start: boolean) => {
    const c = ref.current!;
    const box = c.getBoundingClientRect();
    const x = ((e.clientX - box.left) * c.width) / box.width;
    const y = ((e.clientY - box.top) * c.height) / box.height;
    const g = c.getContext('2d')!;
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.strokeStyle = '#111';
    if (start) { g.beginPath(); g.moveTo(x, y); }
    g.lineTo(x, y);
    g.stroke();
  };
  return (
    <div className="space-y-3">
      <button type="button" className={btn} onClick={() => setShow(!show)}>{show ? `Draw: ${secret}` : 'Drawer: tap to see the word'}</button>
      <canvas ref={ref} width={320} height={320} className="w-full touch-none rounded-2xl bg-white"
        onPointerDown={(e) => draw(e, true)} onPointerMove={(e) => e.buttons && draw(e, false)} />
      <button type="button" className={btn} onClick={() => { ref.current!.getContext('2d')!.clearRect(0, 0, 320, 320); setSecret(word()); setShow(false); }}>New word</button>
    </div>
  );
}

// 3 x 3 boxes: h0..h11 are flat lines, v0..v11 are upright lines
const BOXES = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
  const r = Math.floor(i / 3);
  const c = i % 3;
  return [`h${r * 3 + c}`, `h${(r + 1) * 3 + c}`, `v${r * 4 + c}`, `v${r * 4 + c + 1}`];
});

function DotsBoxes() {
  const [lines, setLines] = useState<string[]>([]);
  const [owner, setOwner] = useState<number[]>(Array(9).fill(0));
  const [turn, setTurn] = useState(1);
  const tap = (id: string) => {
    if (lines.includes(id)) return;
    const next = [...lines, id];
    let won = false;
    const boxes = owner.map((o, i) => {
      if (o || !BOXES[i].every((l) => next.includes(l))) return o;
      won = true;
      return turn;
    });
    setLines(next);
    setOwner(boxes);
    if (!won) setTurn(3 - turn);
  };
  const line = (id: string, flat: boolean) => (
    <button type="button" aria-label={id} onClick={() => tap(id)} className={`flex items-center justify-center ${flat ? 'h-7 w-16' : 'h-16 w-7'}`}>
      <span className={`rounded ${flat ? 'h-2 w-full' : 'h-full w-2'} ${lines.includes(id) ? 'bg-pink-400' : 'bg-white/15'}`} />
    </button>
  );
  const score = (p: number) => owner.filter((o) => o === p).length;
  return (
    <div className="space-y-3">
      <p>{owner.every(Boolean) ? `Player ${score(1) > score(2) ? 1 : 2} wins! 🎉` : `Player ${turn}'s turn`} · {score(1)} : {score(2)}</p>
      <div className="mx-auto grid w-max grid-cols-[repeat(3,1.75rem_4rem)_1.75rem] items-center">
        {Array.from({ length: 7 }, (_, y) => Array.from({ length: 7 }, (_, x) => {
          const key = `${x}-${y}`;
          const r = Math.floor(y / 2);
          const c = Math.floor(x / 2);
          if (y % 2 === 0) return <div key={key}>{x % 2 ? line(`h${r * 3 + c}`, true) : <span className="mx-auto block h-3 w-3 rounded-full bg-white" />}</div>;
          if (x % 2 === 0) return <div key={key}>{line(`v${r * 4 + c}`, false)}</div>;
          return <div key={key} className="text-center text-xl font-bold">{owner[r * 3 + c] || ''}</div>;
        }))}
      </div>
      <button type="button" className={btn} onClick={() => { setLines([]); setOwner(Array(9).fill(0)); setTurn(1); }}>New game</button>
    </div>
  );
}

export const MORE = { '✏️ Draw and Guess': DrawGuess, '🔲 Dots and Boxes': DotsBoxes };
