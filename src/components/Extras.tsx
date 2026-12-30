import { dare } from '../lib/endless';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { supabase } from '../lib/supabase';
import type { GameRoom } from '../types';

const card = 'glass-card rounded-[24px] p-4 text-center space-y-3';
const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';

const IDEAS = ['Dare: send your funniest selfie', 'Date idea: cook one dish together', 'Challenge: give 3 compliments', 'Dare: sing one song line', 'Date idea: evening walk and ice cream', 'Challenge: share a childhood memory', 'Dare: talk in a movie style', 'Challenge: 1 minute staring contest'];

export function SpinWheel() {
  const [turn, setTurn] = useState(0);
  const [result, setResult] = useState('');
  const spin = () => {
    const i = Math.floor(Math.random() * IDEAS.length);
    setResult('');
    // bring slice i to the pointer at the top
    setTurn((t) => Math.ceil(t / 360) * 360 + 1800 + 360 - (i * 45 + 22.5));
    setTimeout(() => setResult(i % 2 ? dare() : IDEAS[i]), 3000);
  };
  return (
    <div className={card}>
      <b>Spin the Wheel</b>
      <div>▼</div>
      <button type="button" onClick={spin} aria-label="Spin" className="mx-auto block h-40 w-40 rounded-full border-4 border-[#F5CDB8]"
        style={{ background: 'repeating-conic-gradient(#d98c8e 0 45deg,#5a2f4a 45deg 90deg)', transform: `rotate(${turn}deg)`, transition: 'transform 3s ease-out' }} />
      <p className="text-sm">{result || 'Tap the wheel'}</p>
    </div>
  );
}

export function StreakCard({ room, streak }: { room: GameRoom | null; streak: number }) {
  const rounds = Object.values(room?.answers || {}).map((r) => Object.values(r)).filter((r) => r.length === 2);
  const match = rounds.length ? Math.round((100 * rounds.filter((r) => r[0].selfAnswer === r[1].selfAnswer).length) / rounds.length) : null;
  const share = async () => {
    const c = document.createElement('canvas');
    c.width = 1080; c.height = 1920;
    const x = c.getContext('2d')!;
    x.fillStyle = '#2b1830'; x.fillRect(0, 0, 1080, 1920);
    x.fillStyle = '#f5cdb8'; x.textAlign = 'center';
    const line = (text: string, y: number, size: number) => { x.font = `bold ${size}px sans-serif`; x.fillText(text, 540, y); };
    line('DuoVibe', 500, 110);
    line(match === null ? '—' : `${match}%`, 960, 300);
    line('match score', 1090, 60);
    line(`🔥 ${streak} day streak`, 1400, 80);
    const url = c.toDataURL('image/png');
    try {
      if (Capacitor.isNativePlatform()) {
        const file = await Filesystem.writeFile({ path: 'duovibe.png', data: url.split(',')[1], directory: Directory.Cache });
        await Share.share({ files: [file.uri] });
      } else {
        const a = document.createElement('a');
        a.href = url; a.download = 'duovibe.png'; a.click();
      }
    } catch { /* share cancelled */ }
  };
  return (
    <div className={card}>
      <b>Compatibility: {match === null ? 'play a game first' : `${match}%`}</b>
      <p className="text-sm">🔥 {streak} day streak</p>
      <button type="button" className={btn} onClick={share}>Share card</button>
    </div>
  );
}

export const photoUrl = (id: string) => supabase?.storage.from('avatars').getPublicUrl(id).data.publicUrl;

// People without a photo are remembered, so their letter shows at once
const noPhoto = new Set<string>();

export function Photo({ id, v = 0, fallback = '🙂', size = 'h-10 w-10' }: { id: string; v?: number; fallback?: string; size?: string }) {
  const [bad, setBad] = useState(() => noPhoto.has(`${id}-${v}`));
  useEffect(() => setBad(noPhoto.has(`${id}-${v}`)), [id, v]);
  if (bad || !supabase) return <span className={`${size} flex shrink-0 items-center justify-center rounded-full bg-white/10 text-3xl`}>{fallback}</span>;
  return <img src={`${photoUrl(id)}?v=${v}`} onError={() => { noPhoto.add(`${id}-${v}`); setBad(true); }} alt="" className={`${size} shrink-0 rounded-full object-cover`} />;
}

export function ProfilePhoto({ id, fallback, onNotify }: { fallback?: string; id: string; onNotify: (m: string, t?: 'success' | 'error') => void }) {
  // The number changes only when you upload, so the photo is not downloaded again
  const [v, setV] = useState(() => Number(localStorage.getItem('photo_version')) || 0);
  const upload = async (file?: File) => {
    if (!file || !supabase) return;
    if (file.size > 3_000_000) return onNotify('Choose a photo under 3 MB', 'error');
    const { error } = await supabase.storage.from('avatars').upload(id, file, { upsert: true, contentType: file.type });
    if (error) return onNotify(error.message, 'error');
    const stamp = Date.now();
    localStorage.setItem('photo_version', String(stamp));
    setV(stamp);
    onNotify('Photo updated', 'success');
  };
  return (
    <label className="relative shrink-0">
      <Photo id={id} v={v} fallback={fallback} size="h-20 w-20" />
      <span className="absolute -bottom-1 -right-1 rounded-full rg-gradient px-2 py-1 text-xs">📷</span>
      <input type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
    </label>
  );
}

export const MOODS = [
  { id: 'chill', label: '😌 Chill', category: 'Memories', games: ['this-or-that', 'rate-it'] },
  { id: 'laughs', label: '😂 Laughs', category: 'Fun', games: ['whos-more-likely', 'would-you-rather'] },
  { id: 'deep', label: '🌙 Deep 2 AM', category: 'Deep', games: ['guess-my-vibe'] },
  { id: 'spicy', label: '🌶️ Spicy', category: 'Flirty', games: ['truth-or-dare'] },
] as const;
export type Mood = (typeof MOODS)[number];

export const savedMood = (): Mood | undefined => MOODS.find((m) => m.id === localStorage.getItem('duovibe_mood'));

export function MoodBar({ onPick }: { onPick: (m: Mood) => void }) {
  const [active, setActive] = useState(savedMood()?.id);
  return (
    <div className="no-scrollbar mb-2 flex shrink-0 gap-2 overflow-x-auto">
      {MOODS.map((m) => (
        <button key={m.id} type="button" className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${active === m.id ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`}
          onClick={() => { localStorage.setItem('duovibe_mood', m.id); setActive(m.id); onPick(m); }}>
          {m.label}
        </button>
      ))}
    </div>
  );
}

export function Reactions({ roomId }: { roomId: string }) {
  const [items, setItems] = useState<{ key: number; e: string; left: number }[]>([]);
  const channel = useRef<any>(null);
  const show = (e: string) => {
    const key = Math.random();
    setItems((l) => [...l, { key, e, left: 10 + Math.random() * 80 }]);
    setTimeout(() => setItems((l) => l.filter((i) => i.key !== key)), 2000);
  };
  useEffect(() => {
    if (!supabase) return;
    const ch = supabase.channel(`react-${roomId}`).on('broadcast', { event: 'emoji' }, ({ payload }) => show(payload.e)).subscribe();
    channel.current = ch;
    return () => { supabase?.removeChannel(ch); };
  }, [roomId]);
  return createPortal(
    <>
      {items.map((i) => (
        <span key={i.key} className="pointer-events-none fixed z-50 text-4xl animate-bounce" style={{ left: `${i.left}%`, bottom: '35%' }}>{i.e}</span>
      ))}
      <div className="fixed right-2 top-1/2 z-40 flex -translate-y-1/2 flex-col gap-2">
        {['❤️', '🔥', '😂'].map((e) => (
          <button key={e} type="button" className="rounded-full bg-black/50 p-2 text-lg"
            onClick={() => { show(e); channel.current?.send({ type: 'broadcast', event: 'emoji', payload: { e } }); }}>{e}</button>
        ))}
      </div>
    </>,
    document.body,
  );
}
