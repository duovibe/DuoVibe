import { useEffect, useState } from 'react';

const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const field = 'velvet-input w-full rounded-xl px-3 py-2 text-sm';
const rand = (n: number) => Math.floor(Math.random() * n);
const load = <T,>(k: string, start: T): T => JSON.parse(localStorage.getItem(`duovibe_${k}`) || 'null') ?? start;
const keep = (k: string, v: unknown) => localStorage.setItem(`duovibe_${k}`, JSON.stringify(v));

const START = [...'♜♞♝♛♚♝♞♜', ...Array(8).fill('♟'), ...Array(32).fill(''), ...Array(8).fill('♙'), ...'♖♘♗♕♔♗♘♖'];
function Chess() {
  const [board, setBoard] = useState<string[]>(START);
  const [from, setFrom] = useState(-1);
  const tap = (i: number) => {
    if (from < 0) return void (board[i] && setFrom(i));
    if (i !== from) setBoard(board.map((p, j) => (j === i ? board[from] : j === from ? '' : p)));
    setFrom(-1);
  };
  return (
    <div className="space-y-2 text-center">
      <p className="text-xs opacity-60">Free board: you both follow the rules yourselves</p>
      <div className="grid grid-cols-8">{board.map((p, i) => <button key={i} type="button" className={`aspect-square text-2xl ${from === i ? 'bg-pink-400' : (i + Math.floor(i / 8)) % 2 ? 'bg-[#7a5a6a]' : 'bg-[#e9d5d0]'} text-black`} onClick={() => tap(i)}>{p}</button>)}</div>
      <button type="button" className={btn} onClick={() => { setBoard(START); setFrom(-1); }}>Reset</button>
    </div>
  );
}

function Ludo() {
  const [pos, setPos] = useState([-1, -1]);
  const [turn, setTurn] = useState(0);
  const [note, setNote] = useState('Roll a 6 to start. First to 30 wins.');
  const over = pos.includes(30);
  const roll = () => {
    const d = 1 + rand(6);
    const p = pos[turn];
    const to = p < 0 ? (d === 6 ? 0 : -1) : p + d <= 30 ? p + d : p;
    const next = pos.map((v, i) => (i === turn ? to : to > 0 && to < 30 && v === to ? -1 : v));
    setPos(next);
    setNote(to === 30 ? `Player ${turn + 1} wins! 🎉` : `Player ${turn + 1} rolled ${d}`);
    if (d !== 6) setTurn(1 - turn);
  };
  return (
    <div className="space-y-2 text-center">
      <p>{note}</p>
      <div className="grid grid-cols-6 gap-1">{Array.from({ length: 30 }, (_, i) => <span key={i} className="glass-soft flex h-9 items-center justify-center rounded text-xs">{pos[0] === i + 1 ? '🔴' : pos[1] === i + 1 ? '🔵' : i + 1}</span>)}</div>
      <p className="text-xs">Red: {pos[0] < 0 ? 'home' : pos[0]} · Blue: {pos[1] < 0 ? 'home' : pos[1]}</p>
      <button type="button" className={btn} onClick={() => { if (over) { setPos([-1, -1]); setTurn(0); setNote('New race'); } else roll(); }}>{over ? 'Again' : `Roll · Player ${turn + 1}`}</button>
    </div>
  );
}

const fleet = () => { const s = new Set<number>(); while (s.size < 7) s.add(rand(36)); return [...s]; };
function Battleship() {
  const [ships, setShips] = useState(fleet);
  const [shots, setShots] = useState<number[]>([]);
  const hits = shots.filter((s) => ships.includes(s)).length;
  return (
    <div className="space-y-2 text-center">
      <p>{hits === 7 ? `Fleet sunk in ${shots.length} shots!` : `Take turns · Hits ${hits}/7`}</p>
      <div className="grid grid-cols-6 gap-1">{Array.from({ length: 36 }, (_, i) => <button key={i} type="button" className="glass-soft h-10 rounded" onClick={() => !shots.includes(i) && hits < 7 && setShots([...shots, i])}>{shots.includes(i) ? (ships.includes(i) ? '💥' : '🌊') : ''}</button>)}</div>
      <button type="button" className={btn} onClick={() => { setShips(fleet()); setShots([]); }}>New battle</button>
    </div>
  );
}

const letters = () => Array.from({ length: 8 }, (_, i) => (i < 3 ? 'AEIOU'[rand(5)] : 'BCDGHLMNPRST'[rand(12)])).join(' ');
function WordBattle() {
  const [set, setSet] = useState(letters);
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="space-y-3 text-center">
      <p className="text-3xl font-bold">{set}</p>
      <p>{left ? `${left}s: both write words using these letters` : 'Longest word wins'}</p>
      <button type="button" className={btn} onClick={() => { setSet(letters()); setLeft(60); }}>Start 60s</button>
    </div>
  );
}

const GK = 'Largest planet?|Jupiter;Capital of Japan?|Tokyo;Days in a leap year?|366;Fastest land animal?|Cheetah;National bird of India?|Peacock;Colours in a rainbow?|7;Longest river in India?|Ganga;H2O is?|Water'.split(';').map((r) => r.split('|'));
function QuizDuel() {
  const [i, setI] = useState(0);
  const [show, setShow] = useState(false);
  const [score, setScore] = useState([0, 0]);
  const win = (p: number) => { setScore(score.map((v, j) => (j === p ? v + 1 : v))); setI(i + 1); setShow(false); };
  return (
    <div className="space-y-3 text-center">
      <p>{score[0]} : {score[1]}</p>
      {i < GK.length ? (
        <>
          <p className="text-lg font-bold">{GK[i][0]}</p>
          {show ? <><p>{GK[i][1]}</p><button type="button" className={btn} onClick={() => win(0)}>Player 1 first</button>{' '}<button type="button" className={btn} onClick={() => win(1)}>Player 2 first</button></> : <button type="button" className={btn} onClick={() => setShow(true)}>Show answer</button>}
        </>
      ) : <button type="button" className={btn} onClick={() => { setI(0); setScore([0, 0]); }}>Play again</button>}
    </div>
  );
}

function ListTool({ id, hint, votes }: { id: string; hint: string; votes?: boolean }) {
  const [items, setItems] = useState<{ t: string; n: number }[]>(() => load(id, []));
  const [text, setText] = useState('');
  const save = (next: { t: string; n: number }[]) => { setItems(next); keep(id, next); };
  return (
    <div className="space-y-2">
      {[...items].sort((a, b) => b.n - a.n).map((x) => (
        <div key={x.t} className="flex justify-between text-sm">
          <span>{x.t}</span>
          <span className="flex gap-3">{votes && <button type="button" onClick={() => save(items.map((y) => (y.t === x.t ? { ...y, n: y.n + 1 } : y)))}>👍 {x.n}</button>}<button type="button" onClick={() => save(items.filter((y) => y.t !== x.t))}>✕</button></span>
        </div>
      ))}
      <input className={field} placeholder={hint} value={text} onChange={(e) => setText(e.target.value)} />
      <button type="button" className={btn} onClick={() => { const t = text.trim(); if (t && !items.some((x) => x.t === t)) { save([...items, { t, n: 0 }]); setText(''); } }}>Add</button>
    </div>
  );
}
const WatchVote = () => <ListTool id="watch" hint="Film or show to watch" votes />;
const MyQuiz = () => <ListTool id="myquiz" hint="Your question and answer" />;

const SECRETS = 'What is something you never told me?|What did you first think of me?|What do you worry about at night?|When did you last pretend to be fine?'.split('|');
function Secret() {
  const [q, setQ] = useState(0);
  const [answers, setAnswers] = useState<string[]>([]);
  const [text, setText] = useState('');
  return (
    <div className="space-y-2 text-center">
      <p className="font-bold">{SECRETS[q]}</p>
      {answers.length < 2 ? (
        <>
          <input type="password" className={field} placeholder={`Person ${answers.length + 1}, type secretly`} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className={btn} onClick={() => { if (text.trim()) { setAnswers([...answers, text.trim()]); setText(''); } }}>Lock in</button>
        </>
      ) : answers.map((a, i) => <p key={i}>Person {i + 1}: {a}</p>)}
      <button type="button" className="block w-full text-xs underline" onClick={() => { setQ((q + 1) % SECRETS.length); setAnswers([]); setText(''); }}>Next secret</button>
    </div>
  );
}

const cards = (list: string) => function Cards() {
  const all = list.split('|');
  const [i, setI] = useState(() => rand(all.length));
  return <div className="space-y-3 text-center"><p className="text-lg font-bold">{all[i]}</p><button type="button" className={btn} onClick={() => setI((i + 1) % all.length)}>Next</button></div>;
};

export const LAST_TEN = {
  Chess,
  'Ludo race': Ludo,
  Battleship,
  'Word battle': WordBattle,
  'Quiz duel': QuizDuel,
  'Watch vote': WatchVote,
  'My questions': MyQuiz,
  'Secret questions': Secret,
  'தமிழ் கேள்விகள்': cards('உங்களுக்கு மிகவும் பிடித்த உணவு எது?|உங்கள் சிறுவயது நினைவு ஒன்றைச் சொல்லுங்கள்.|நாம் ஒன்றாக எங்கே போகலாம்?|இன்று உங்களை சிரிக்க வைத்தது எது?|உங்கள் கனவு என்ன?|என்னிடம் உங்களுக்கு பிடித்தது என்ன?'),
  'हिंदी सवाल': cards('आपका पसंदीदा खाना क्या है?|बचपन की कोई याद बताइए।|हम साथ में कहाँ घूमने जाएँ?|आज आपको किस बात ने हँसाया?|आपका सपना क्या है?|आपको मुझमें क्या अच्छा लगता है?'),
};
