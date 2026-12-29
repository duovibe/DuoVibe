import { useEffect, useState } from 'react';

const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const field = 'velvet-input w-full rounded-xl px-3 py-2 text-sm';
const rand = (n: number) => Math.floor(Math.random() * n);
const pick = (a: string[]) => a[rand(a.length)];
const store = <T,>(key: string, start: T): T => JSON.parse(localStorage.getItem(`duovibe_${key}`) || 'null') ?? start;
const keep = (key: string, v: unknown) => localStorage.setItem(`duovibe_${key}`, JSON.stringify(v));

const cards = (label: string, list: string[]) =>
  function Cards() {
    const [text, setText] = useState(() => pick(list));
    return (
      <div className="space-y-3 text-center">
        <p className="text-lg font-bold">{text}</p>
        <button type="button" className={btn} onClick={() => setText(pick(list))}>{label}</button>
      </div>
    );
  };

function NumberGuess() {
  const [secret, setSecret] = useState(() => 1 + rand(100));
  const [text, setText] = useState('');
  const [hint, setHint] = useState('I picked a number from 1 to 100');
  const [tries, setTries] = useState(0);
  const guess = () => {
    const n = Number(text);
    if (!n) return;
    setTries(tries + 1);
    setHint(n === secret ? `Correct in ${tries + 1} tries! 🎉` : n < secret ? `${n} is too low` : `${n} is too high`);
    setText('');
  };
  return (
    <div className="space-y-2 text-center">
      <p>{hint}</p>
      <input className={field} type="number" value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className={btn} onClick={guess}>Guess</button>{' '}
      <button type="button" className={btn} onClick={() => { setSecret(1 + rand(100)); setTries(0); setHint('New number picked'); }}>Restart</button>
    </div>
  );
}

function Mole() {
  const [at, setAt] = useState(0);
  const [score, setScore] = useState(0);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => { setLeft(left - 1); setAt(rand(9)); }, 800);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="space-y-2 text-center">
      <p>Score {score} · Time {left}</p>
      <div className="grid grid-cols-3 gap-2">{Array.from({ length: 9 }, (_, i) => <button key={i} type="button" className="glass-soft h-16 rounded-xl text-3xl" onClick={() => { if (left && i === at) { setScore(score + 1); setAt(rand(9)); } }}>{left && i === at ? '🐹' : ''}</button>)}</div>
      <button type="button" className={btn} onClick={() => { setScore(0); setLeft(25); }}>Start</button>
    </div>
  );
}

function WordChain() {
  const [words, setWords] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [note, setNote] = useState('Each word starts with the last letter of the one before');
  const add = () => {
    const w = text.trim().toLowerCase();
    const last = words[words.length - 1];
    if (!w) return;
    if (words.includes(w)) return setNote('Already used');
    if (last && w[0] !== last.slice(-1)) return setNote(`Start with "${last.slice(-1)}"`);
    setWords([...words, w]);
    setText('');
    setNote(`Chain of ${words.length + 1}`);
  };
  return (
    <div className="space-y-2 text-center">
      <p className="text-xs opacity-70">{note}</p>
      <p className="font-bold">{words.slice(-5).join(' → ') || 'Start with any word'}</p>
      <input className={field} value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className={btn} onClick={add}>Add</button>{' '}
      <button type="button" className={btn} onClick={() => setWords([])}>Reset</button>
    </div>
  );
}

const LINES = 'the rainy day made our tea taste better|my best friend always steals my snacks|we planned a long trip and slept at home|a small dog chased a very big balloon'.split('|');
function TypingRace() {
  const [line, setLine] = useState(() => pick(LINES));
  const [text, setText] = useState('');
  const [start, setStart] = useState(0);
  const [time, setTime] = useState(0);
  return (
    <div className="space-y-2 text-center">
      <p className="font-bold">{line}</p>
      <input className={field} autoCapitalize="none" value={text} onChange={(e) => {
        const v = e.target.value;
        if (!start) setStart(Date.now());
        setText(v);
        if (v.trim().toLowerCase() === line && !time) setTime((Date.now() - (start || Date.now())) / 1000);
      }} />
      {time > 0 && <p>{time.toFixed(1)} seconds 🎉</p>}
      <button type="button" className={btn} onClick={() => { setLine(pick(LINES)); setText(''); setStart(0); setTime(0); }}>New line</button>
    </div>
  );
}

function Water() {
  const today = new Date().toLocaleDateString('en-CA');
  const [data, setData] = useState(() => store('water', { day: '', glasses: 0 }));
  const glasses = data.day === today ? data.glasses : 0;
  const set = (n: number) => { const next = { day: today, glasses: n }; setData(next); keep('water', next); };
  return (
    <div className="space-y-2 text-center">
      <p className="text-4xl">{'💧'.repeat(glasses) || '🥛'}</p>
      <p>{glasses} glasses today</p>
      <button type="button" className={btn} onClick={() => set(Math.min(20, glasses + 1))}>I drank one</button>{' '}
      <button type="button" className={btn} onClick={() => set(0)}>Reset</button>
    </div>
  );
}

function Packing() {
  const [items, setItems] = useState<{ t: string; done: boolean }[]>(() => store('packing', []));
  const [text, setText] = useState('');
  const save = (next: { t: string; done: boolean }[]) => { setItems(next); keep('packing', next); };
  return (
    <div className="space-y-2">
      {items.map((x, i) => <button key={i} type="button" className={`block text-left text-sm ${x.done ? 'line-through opacity-50' : ''}`} onClick={() => save(items.map((y, j) => (i === j ? { ...y, done: !y.done } : y)))}>{x.done ? '✅' : '⬜'} {x.t}</button>)}
      <input className={field} placeholder="Charger, ticket..." value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className={btn} onClick={() => { if (text.trim()) { save([...items, { t: text.trim(), done: false }]); setText(''); } }}>Add</button>{' '}
      <button type="button" className={btn} onClick={() => save(items.filter((x) => !x.done))}>Clear ticked</button>
    </div>
  );
}

export const MORE_TEN = {
  'Number guess': NumberGuess,
  'Catch the hamster': Mole,
  'Word chain': WordChain,
  'Typing race': TypingRace,
  'Tongue twisters': cards('Another', ['Red lorry, yellow lorry', 'She sells seashells by the seashore', 'Six thick thistle sticks', 'Toy boat, toy boat, toy boat', 'Unique New York, unique New York']),
  'Story dice': cards('Roll', ['A king + a mango + rain', 'A robot + a wedding + a goat', 'A train + a secret + a shoe', 'A ghost + an exam + biryani', 'A pilot + a kite + a lost key']),
  'Talk dice': cards('Roll', ['Tell a childhood story', 'Share one worry', 'Describe your dream house', 'What did you learn this month?', 'Who inspires you and why?']),
  'Kind words': cards('Another', ['I am glad you are in my life', 'You handle hard days with courage', 'Talking to you makes things lighter', 'I like how you care about people', 'You have taught me more than you know']),
  'Water tracker': Water,
  'Packing list': Packing,
};
