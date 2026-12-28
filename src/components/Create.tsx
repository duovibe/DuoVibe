import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

const field = 'velvet-input w-full rounded-xl px-3 py-2 text-sm';
const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const COLOURS = ['#ff6f91', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#312e81'];

function CardMaker() {
  const [title, setTitle] = useState('Happy Birthday');
  const [note, setNote] = useState('You make every day better');
  const [colour, setColour] = useState(COLOURS[0]);
  const share = async () => {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1350;
    const g = c.getContext('2d')!;
    g.fillStyle = colour; g.fillRect(0, 0, 1080, 1350);
    g.fillStyle = 'rgba(255,255,255,0.15)';
    [[150, 180, 220], [950, 1150, 300], [900, 250, 90]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 100px sans-serif'; g.fillText(title, 540, 560, 960);
    g.font = '52px sans-serif'; g.fillText(note, 540, 720, 960);
    const url = c.toDataURL('image/png');
    try {
      if (Capacitor.isNativePlatform()) {
        const file = await Filesystem.writeFile({ path: 'card.png', data: url.split(',')[1], directory: Directory.Cache });
        await Share.share({ files: [file.uri] });
      } else {
        const a = document.createElement('a');
        a.href = url; a.download = 'card.png'; a.click();
      }
    } catch { /* sharing was cancelled */ }
  };
  return (
    <div className="space-y-2">
      <div className="rounded-2xl p-8 text-center text-white" style={{ background: colour }}>
        <p className="text-2xl font-bold">{title}</p><p className="text-sm">{note}</p>
      </div>
      <input className={field} maxLength={28} value={title} onChange={(e) => setTitle(e.target.value)} />
      <input className={field} maxLength={50} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="flex gap-2">{COLOURS.map((c) => <button key={c} type="button" aria-label="Colour" className="h-8 w-8 rounded-full" style={{ background: c }} onClick={() => setColour(c)} />)}</div>
      <button type="button" className={btn} onClick={share}>Share card</button>
    </div>
  );
}

const face = (bg: number, skin: number, hair: number, mouth: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="0 0 100 100"><rect width="100" height="100" fill="${COLOURS[bg]}"/><circle cx="50" cy="56" r="28" fill="${['#f8d5bd', '#e0ac85', '#b97a57', '#8a5a3c'][skin]}"/><path d="${['M22 52Q20 22 50 22t28 30Q66 36 50 38T22 52z', 'M20 78V48Q22 20 50 20t30 28v30H70V46Q52 44 42 34 36 46 30 46v32z', 'M24 44q0-22 14-18 4-12 16-6 16-4 16 10 10 4 6 16-26-14-52-2z'][hair]}" fill="#2b1830"/><circle cx="40" cy="55" r="3" fill="#2b1830"/><circle cx="60" cy="55" r="3" fill="#2b1830"/><path d="${['M40 68q10 9 20 0', 'M40 70h20', 'M42 66q8 14 16 0z'][mouth]}" stroke="#2b1830" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`;

function AvatarMaker() {
  const { user } = useAuth();
  const [look, setLook] = useState([0, 0, 0, 0]);
  const [status, setStatus] = useState('');
  const limits = [COLOURS.length, 4, 3, 3];
  const svg = face(look[0], look[1], look[2], look[3]);
  const use = () => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = 300; c.height = 300;
      c.getContext('2d')!.drawImage(img, 0, 0);
      c.toBlob(async (blob) => {
        if (!blob || !supabase || !user) return;
        const { error } = await supabase.storage.from('avatars').upload(user.id, blob, { upsert: true, contentType: 'image/png' });
        if (!error) localStorage.setItem('photo_version', String(Date.now()));
        setStatus(error ? error.message : 'Saved as your profile photo. Reopen the app to see it everywhere.');
      });
    };
    img.src = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  };
  return (
    <div className="space-y-3 text-center">
      <img src={`data:image/svg+xml,${encodeURIComponent(svg)}`} alt="Your avatar" className="mx-auto h-40 w-40 rounded-full" />
      <div className="grid grid-cols-4 gap-2">
        {['Colour', 'Skin', 'Hair', 'Smile'].map((label, i) => (
          <button key={label} type="button" className="glass-soft rounded-xl py-2 text-xs font-bold" onClick={() => setLook(look.map((v, j) => (j === i ? (v + 1) % limits[i] : v)))}>{label}</button>
        ))}
      </div>
      <button type="button" className={btn} onClick={use}>Use as profile photo</button>
      {status && <p className="text-xs">{status}</p>}
    </div>
  );
}

function BillSplit() {
  const [mine, setMine] = useState('');
  const [theirs, setTheirs] = useState('');
  const diff = (Number(mine) - Number(theirs)) / 2;
  return (
    <div className="space-y-2">
      <input className={field} type="number" inputMode="decimal" placeholder="I paid (₹)" value={mine} onChange={(e) => setMine(e.target.value)} />
      <input className={field} type="number" inputMode="decimal" placeholder="They paid (₹)" value={theirs} onChange={(e) => setTheirs(e.target.value)} />
      <p className="text-center text-lg font-bold">{diff === 0 ? 'You are even' : diff > 0 ? `They owe you ₹${diff.toFixed(2)}` : `You owe them ₹${(-diff).toFixed(2)}`}</p>
    </div>
  );
}

function Focus() {
  const [end, setEnd] = useState(0);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [end]);
  const left = Math.max(0, Math.round((end - now) / 1000));
  return (
    <div className="space-y-3 text-center">
      <p className="text-5xl font-bold">{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
      <p className="text-xs opacity-70">{end && !left ? 'Time is up. Take a break!' : 'Study or work at the same time'}</p>
      <div className="flex justify-center gap-2">{[15, 25, 45].map((m) => <button key={m} type="button" className={btn} onClick={() => { setNow(Date.now()); setEnd(Date.now() + m * 60000); }}>{m} min</button>)}</div>
    </div>
  );
}

function MyWheel() {
  const [text, setText] = useState(() => localStorage.getItem('duovibe_wheel') || 'Movie, Walk, Cook, Call');
  const [result, setResult] = useState('');
  const spin = () => {
    const options = text.split(',').map((o) => o.trim()).filter(Boolean);
    setResult(options[Math.floor(Math.random() * options.length)] || 'Add some choices');
  };
  return (
    <div className="space-y-3 text-center">
      <input className={field} value={text} onChange={(e) => { setText(e.target.value); localStorage.setItem('duovibe_wheel', e.target.value); }} />
      <p className="text-3xl font-bold">{result || '?'}</p>
      <button type="button" className={btn} onClick={spin}>Choose for us</button>
    </div>
  );
}

function Scoreboard() {
  const [score, setScore] = useState<number[]>(() => JSON.parse(localStorage.getItem('duovibe_score') || '[0,0]'));
  const save = (next: number[]) => { setScore(next); localStorage.setItem('duovibe_score', JSON.stringify(next)); };
  return (
    <div className="space-y-3 text-center">
      <div className="grid grid-cols-2 gap-3">
        {['Me', 'Them'].map((name, i) => (
          <button key={name} type="button" className="glass-soft rounded-2xl py-6" onClick={() => save(score.map((v, j) => (i === j ? v + 1 : v)))}>
            <span className="block text-4xl font-bold">{score[i]}</span>
            <span className="text-xs">{name} · tap for +1</span>
          </button>
        ))}
      </div>
      <button type="button" className="text-xs underline" onClick={() => save([0, 0])}>Reset</button>
    </div>
  );
}

const TOOLS = { 'My wheel': MyWheel, 'Scoreboard': Scoreboard, 'Card maker': CardMaker, 'Avatar maker': AvatarMaker, 'Bill split': BillSplit, 'Focus timer': Focus };

export function Create() {
  const [name, setName] = useState<keyof typeof TOOLS>('Card maker');
  const Tool = TOOLS[name];
  return (
    <div className="glass-card space-y-3 rounded-3xl p-4">
      <div className="grid grid-cols-2 gap-2">
        {(Object.keys(TOOLS) as (keyof typeof TOOLS)[]).map((n) => <button key={n} type="button" className={`rounded-xl py-2 text-xs font-bold ${n === name ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => setName(n)}>{n}</button>)}
      </div>
      <Tool />
    </div>
  );
}
