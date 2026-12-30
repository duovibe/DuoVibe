import { LAST_TEN } from './Ten3';
import { MORE_TEN } from './Ten2';
import { useEffect, useState, type ComponentType } from 'react';
import { supabase } from '../lib/supabase';
import type { Friend } from './Friends';

interface M { body: string; created_at: string }
const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const day = (d: string | number) => new Date(d).toLocaleDateString('en-CA');
const big = (n: string | number, label: string) => <div className="text-center"><p className="text-4xl font-bold">{n}</p><p className="text-xs opacity-60">{label}</p></div>;
type P = { msgs: M[] };

function OnThisDay({ msgs }: P) {
  const today = day(Date.now());
  const old = msgs.filter((m) => day(m.created_at).slice(5) === today.slice(5) && day(m.created_at) !== today);
  if (!old.length) return <p className="text-sm">No memories from this date yet. They appear after a year.</p>;
  return <div className="space-y-1">{old.slice(0, 8).map((m) => <p key={m.created_at} className="text-sm">{day(m.created_at)}: {m.body}</p>)}</div>;
}

function Milestones({ msgs }: P) {
  if (!msgs.length) return <p className="text-sm">Send your first message to start counting.</p>;
  const days = Math.floor((Date.now() - Date.parse(msgs[msgs.length - 1].created_at)) / 86400000) + 1;
  const next = [7, 30, 100, 200, 365, 730, 1000, 1825, 3650].find((n) => n > days) || days + 365;
  return <div className="space-y-2">{big(days, 'days since your first message')}<p className="text-center text-sm">{next - days} days to your {next}-day milestone 🎉</p></div>;
}

function Streak({ msgs }: P) {
  const days = new Set(msgs.map((m) => day(m.created_at)));
  const d = new Date();
  if (!days.has(day(d.getTime()))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(day(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
  return big(`🔥 ${n}`, 'days in a row you two have chatted');
}

function Year({ msgs }: P) {
  const year = new Date().getFullYear();
  const mine = msgs.filter((m) => new Date(m.created_at).getFullYear() === year);
  return (
    <div className="grid grid-cols-3 gap-2">
      {big(mine.length, `messages in ${year}`)}
      {big(new Set(mine.map((m) => day(m.created_at))).size, 'days talked')}
      {big(mine.filter((m) => m.body === '📷 Photo').length, 'photos')}
    </div>
  );
}

function Garden({ msgs }: P) {
  const flowers = Math.min(60, Math.floor(msgs.length / 10));
  return (
    <div className="space-y-2 text-center">
      <p className="text-3xl leading-relaxed">{Array.from({ length: flowers }, (_, i) => ['🌷', '🌻', '🌸', '🌺', '🌼'][i % 5]).join('') || '🌱'}</p>
      <p className="text-xs opacity-60">A new flower grows with every 10 messages</p>
    </div>
  );
}

function Collage() {
  const [url, setUrl] = useState('');
  const make = async (files: FileList | null) => {
    if (!files?.length) return;
    const c = document.createElement('canvas');
    c.width = 1000; c.height = 1000;
    const g = c.getContext('2d')!;
    const picked = Array.from(files).slice(0, 4);
    for (let i = 0; i < picked.length; i++) {
      const img = await createImageBitmap(picked[i]);
      const side = Math.min(img.width, img.height);
      g.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, (i % 2) * 500 + 6, Math.floor(i / 2) * 500 + 6, 488, 488);
    }
    setUrl(c.toDataURL('image/jpeg', 0.8));
  };
  return (
    <div className="space-y-2 text-center">
      <label className={btn}>Pick up to 4 photos<input type="file" accept="image/*" multiple hidden onChange={(e) => make(e.target.files)} /></label>
      {url && <><img src={url} alt="Your collage" className="rounded-xl" /><p className="text-xs opacity-60">Take a screenshot to keep it</p></>}
    </div>
  );
}

const QUIZ = 'My favourite food?|My favourite colour?|What makes me angry?|My dream place?|My favourite film?|My biggest fear?'.split('|');
function Quiz() {
  const [answers, setAnswers] = useState<string[]>(() => JSON.parse(localStorage.getItem('duovibe_quiz') || '[]'));
  const [i, setI] = useState(0);
  const [mode, setMode] = useState<'set' | 'guess'>('set');
  const [text, setText] = useState('');
  const [score, setScore] = useState(0);
  const next = () => {
    if (mode === 'set') {
      const all = [...answers]; all[i] = text.trim();
      setAnswers(all); localStorage.setItem('duovibe_quiz', JSON.stringify(all));
    } else if (answers[i] && text.trim().toLowerCase() === answers[i].toLowerCase()) setScore(score + 1);
    setText(''); setI(i + 1);
  };
  const start = (m: 'set' | 'guess') => { setMode(m); setI(0); setScore(0); setText(''); };
  return (
    <div className="space-y-2 text-center">
      <div className="flex justify-center gap-2"><button type="button" className={btn} onClick={() => start('set')}>Set my answers</button><button type="button" className={btn} onClick={() => start('guess')}>Friend guesses</button></div>
      {i < QUIZ.length ? (
        <>
          <p className="font-bold">{QUIZ[i]}</p>
          <input className="velvet-input w-full rounded-xl px-3 py-2 text-sm" value={text} onChange={(e) => setText(e.target.value)} />
          <button type="button" className={btn} onClick={next}>Next</button>
        </>
      ) : <p className="font-bold">{mode === 'set' ? 'Saved. Now hand over the phone.' : `Score: ${score} of ${QUIZ.length}`}</p>}
    </div>
  );
}

const PADS = ['#ef4444', '#22c55e', '#3b82f6', '#eab308'];
function Simon() {
  const [seq, setSeq] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [lit, setLit] = useState(-1);
  const play = (next: number[]) => {
    setSeq(next); setStep(0);
    next.forEach((p, i) => { setTimeout(() => setLit(p), 600 * i + 400); setTimeout(() => setLit(-1), 600 * i + 750); });
  };
  const add = (s: number[]) => play([...s, Math.floor(Math.random() * 4)]);
  const tap = (p: number) => {
    if (!seq.length) return;
    if (p !== seq[step]) { setSeq([]); return; }
    if (step + 1 === seq.length) add(seq); else setStep(step + 1);
  };
  return (
    <div className="space-y-2 text-center">
      <div className="grid grid-cols-2 gap-2">{PADS.map((c, i) => <button key={c} type="button" aria-label={`Pad ${i + 1}`} className="h-24 rounded-2xl" style={{ background: c, opacity: lit === i ? 1 : 0.4 }} onClick={() => tap(i)} />)}</div>
      <button type="button" className={btn} onClick={() => add([])}>{seq.length ? `Level ${seq.length}` : 'Start'}</button>
    </div>
  );
}

const spot = () => Math.floor(Math.random() * 25);
function Treasure() {
  const [gold, setGold] = useState(spot);
  const [tried, setTried] = useState<number[]>([]);
  const found = tried.includes(gold);
  const far = (i: number) => Math.abs((i % 5) - (gold % 5)) + Math.abs(Math.floor(i / 5) - Math.floor(gold / 5));
  return (
    <div className="space-y-2 text-center">
      <p className="text-sm">{found ? `Found in ${tried.length} digs!` : 'Take turns. Numbers show how far the gold is.'}</p>
      <div className="grid grid-cols-5 gap-1">{Array.from({ length: 25 }, (_, i) => <button key={i} type="button" className="glass-soft h-12 rounded-lg font-bold" onClick={() => !found && !tried.includes(i) && setTried([...tried, i])}>{tried.includes(i) ? (i === gold ? '💰' : far(i)) : ''}</button>)}</div>
      <button type="button" className={btn} onClick={() => { setGold(spot()); setTried([]); }}>New map</button>
    </div>
  );
}

function Breathe() {
  const [n, setN] = useState(0);
  useEffect(() => { const t = setInterval(() => setN((v) => v + 1), 4000); return () => clearInterval(t); }, []);
  return (
    <div className="space-y-3 text-center">
      <div className="mx-auto h-32 w-32 rounded-full rg-gradient" style={{ transform: n % 2 ? 'scale(1)' : 'scale(0.55)', transition: 'transform 4s ease-in-out' }} />
      <p>{n % 2 ? 'Breathe in' : 'Breathe out'} together</p>
    </div>
  );
}

const ALL: Record<string, ComponentType<{ msgs: M[] }>> = { 'On this day': OnThisDay, Milestones, 'Chat streak': Streak, 'Year recap': Year, Garden, Collage, 'Know me quiz': Quiz, 'Colour memory': Simon, 'Treasure hunt': Treasure, Breathe, ...MORE_TEN, ...LAST_TEN };

export function Ten({ friend }: { friend: Friend }) {
  const [name, setName] = useState('');
  const [query, setQuery] = useState('');
  const [favs, setFavs] = useState<string[]>(() => JSON.parse(localStorage.getItem('duovibe_fav') || '[]'));
  const [msgs, setMsgs] = useState<M[]>([]);
  useEffect(() => {
    const id = friend.user_id;
    supabase!.from('messages').select('body,created_at').or(`sender.eq.${id},receiver.eq.${id}`)
      .order('created_at', { ascending: false }).limit(1000).then(({ data }) => setMsgs(data || []));
  }, [friend.user_id]);
  const View = ALL[name];
  const all = Object.keys(ALL);
  // favourites come first
  const list = all.filter((n) => n.toLowerCase().includes(query.toLowerCase())).sort((a, b) => Number(favs.includes(b)) - Number(favs.includes(a)));
  const star = (n: string) => {
    const next = favs.includes(n) ? favs.filter((f) => f !== n) : [...favs, n];
    setFavs(next);
    localStorage.setItem('duovibe_fav', JSON.stringify(next));
  };

  if (View) return (
    <div className="glass-card space-y-4 rounded-3xl p-4">
      <div className="flex items-center justify-between">
        <button data-back type="button" className="font-bold" onClick={() => setName('')}>‹ {name}</button>
        <button type="button" className="text-2xl" aria-label="Favourite" onClick={() => star(name)}>{favs.includes(name) ? '★' : '☆'}</button>
      </div>
      <View msgs={msgs} />
    </div>
  );
  return (
    <div className="glass-card space-y-3 rounded-3xl p-4">
      <input className="velvet-input w-full rounded-full px-4 py-2 text-sm" placeholder={`Search ${all.length} activities`} value={query} onChange={(e) => setQuery(e.target.value)} />
      <button type="button" className="w-full rounded-xl rg-gradient py-3 text-sm font-bold text-[#1A0E16]" onClick={() => setName(all[Math.floor(Math.random() * all.length)])}>🎲 Surprise us</button>
      <div className="grid grid-cols-2 gap-2">
        {list.map((n) => <button key={n} type="button" className="glass-soft rounded-xl px-1 py-3 text-xs font-bold" onClick={() => setName(n)}>{favs.includes(n) ? '★ ' : ''}{n}</button>)}
      </div>
    </div>
  );
}
