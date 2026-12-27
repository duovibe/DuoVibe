import { useRef, useState } from 'react';

const btn = 'rounded-xl rg-gradient px-4 py-3 text-sm font-bold text-[#1A0E16]';
const rand = (n: number) => Math.floor(Math.random() * n);

function Reaction() {
  const [state, setState] = useState<'idle' | 'wait' | 'go'>('idle');
  const [msg, setMsg] = useState('Tap to start, then tap again when it turns green');
  const timer = useRef(0);
  const start = useRef(0);
  const tap = () => {
    if (state === 'idle') {
      setState('wait');
      setMsg('Wait for green...');
      timer.current = window.setTimeout(() => { start.current = Date.now(); setState('go'); setMsg('TAP!'); }, 1500 + rand(3000));
      return;
    }
    clearTimeout(timer.current);
    setMsg(state === 'go' ? `${Date.now() - start.current} ms. Tap to retry` : 'Too early! Tap to retry');
    setState('idle');
  };
  return <button type="button" onClick={tap} className={`h-72 w-full rounded-3xl p-4 text-xl font-bold ${state === 'go' ? 'bg-green-500' : state === 'wait' ? 'bg-red-500' : 'glass-soft'}`}>{msg}</button>;
}

const sum = () => { const a = 2 + rand(11); const b = 2 + rand(11); return { a, b, options: [a * b, a * b + a, a * b - b].sort(() => Math.random() - 0.5) }; };
function MathDuel() {
  const [q, setQ] = useState(sum);
  const [score, setScore] = useState(0);
  return (
    <div className="space-y-4">
      <p>Score: {score}</p>
      <p className="text-4xl font-bold">{q.a} × {q.b}</p>
      <div className="grid grid-cols-3 gap-2">
        {q.options.map((o) => <button key={o} type="button" className={btn} onClick={() => { setScore(o === q.a * q.b ? score + 1 : 0); setQ(sum()); }}>{o}</button>)}
      </div>
    </div>
  );
}

const WORDS = 'friend|holiday|chocolate|rainbow|cricket|birthday|journey|sunshine|promise|laughter|biryani|festival|monsoon|secret'.split('|');
const scramble = () => { const word = WORDS[rand(WORDS.length)]; return { word, mix: [...word].sort(() => Math.random() - 0.5).join(' ') }; };
function Scramble() {
  const [q, setQ] = useState(scramble);
  const [guess, setGuess] = useState('');
  const right = guess.trim().toLowerCase() === q.word;
  return (
    <div className="space-y-4">
      <p className="text-3xl font-bold uppercase">{q.mix}</p>
      <input className="velvet-input w-full rounded-xl px-3 py-3 text-center" placeholder="Your guess" value={guess} onChange={(e) => setGuess(e.target.value)} />
      <p>{right ? 'Correct! 🎉' : ' '}</p>
      <button type="button" className={btn} onClick={() => { setQ(scramble()); setGuess(''); }}>Next word</button>
    </div>
  );
}

function RockPaper() {
  const icons = ['✊', '✋', '✌️'];
  const [result, setResult] = useState('Pick one');
  const play = (i: number) => {
    const c = rand(3);
    setResult(`${icons[i]} vs ${icons[c]} · ${i === c ? 'Draw' : (i - c + 3) % 3 === 1 ? 'You win! 🎉' : 'Phone wins'}`);
  };
  return (
    <div className="space-y-6">
      <p className="text-2xl">{result}</p>
      <div className="grid grid-cols-3 gap-2">
        {icons.map((e, i) => <button key={e} type="button" className="glass-soft rounded-2xl py-6 text-5xl" onClick={() => play(i)}>{e}</button>)}
      </div>
    </div>
  );
}

export const ARCADE = { '⚡ Reaction Time': Reaction, '➗ Math Duel': MathDuel, '🔤 Word Scramble': Scramble, '✊ Rock Paper Scissors': RockPaper };
