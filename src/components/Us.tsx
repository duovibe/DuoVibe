import { Live } from './Live';
import { Groups, Keepsakes } from './Part2';
import { Ten } from './Ten';
import { Create } from './Create';
import { Recap } from './Recap';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Friends, type Friend } from './Friends';
import { MoodCheck } from './Mood';
import { Together } from './Together';

const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const day = (d: string | number | Date) => new Date(d).toLocaleDateString('en-CA');
interface Row { owner: string; kind: string; body: string; created_at: string }

// Counts days in a row, ending today or yesterday
function streak(dates: string[]) {
  const done = new Set(dates.map(day));
  const d = new Date();
  if (!done.has(day(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (done.has(day(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function Care({ friend }: { friend: Friend }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [habit, setHabit] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    const id = friend.user_id;
    const { data } = await supabase!.from('together').select('owner,kind,body,created_at').in('kind', ['pet', 'habit'])
      .or(`owner.eq.${id},friend.eq.${id}`).order('created_at', { ascending: false }).limit(1000);
    setRows(data || []);
  }, [friend.user_id]);
  useEffect(() => { load(); }, [load]);

  const add = async (kind: string, body: string) => {
    const res = await supabase!.from('together').insert({ owner: user!.id, friend: friend.user_id, kind, body });
    setError(res.error?.message || '');
    load();
  };

  const meals = rows.filter((r) => r.kind === 'pet');
  const fedToday = meals.some((r) => r.owner === user?.id && day(r.created_at) === day(Date.now()));
  const size = Math.min(150, 70 + meals.length * 3);
  const hungry = !meals.length || Date.now() - Date.parse(meals[0].created_at) > 86400000;
  const habits = [...new Set(rows.filter((r) => r.kind === 'habit').map((r) => r.body))];

  return (
    <div className="space-y-3">
      <div className="glass-card rounded-3xl p-4 text-center">
        <svg viewBox="0 0 100 100" width={size} height={size} className="mx-auto">
          <path d="M20 40L18 12l22 16h20l22-16-2 28q10 14 4 30-10 22-34 22T16 70q-6-16 4-30z" fill="#f5b39a" />
          <circle cx="37" cy="52" r="5" fill="#2b1830" />
          <circle cx="63" cy="52" r="5" fill="#2b1830" />
          <path d={hungry ? 'M40 76q10-10 20 0' : 'M40 68q10 12 20 0'} stroke="#2b1830" strokeWidth="4" fill="none" strokeLinecap="round" />
        </svg>
        <p className="text-sm">{hungry ? 'Your pet is hungry' : 'Your pet is happy'} · Level {Math.floor(meals.length / 5) + 1}</p>
        <button type="button" className={btn} disabled={fedToday} onClick={() => add('pet', 'fed')}>{fedToday ? 'You fed it today' : 'Feed'}</button>
      </div>
      <div className="glass-card space-y-2 rounded-3xl p-4">
        <b>Habit streaks</b>
        {habits.map((h) => {
          const mine = rows.filter((r) => r.kind === 'habit' && r.body === h && r.owner === user?.id).map((r) => r.created_at);
          const done = mine.some((d) => day(d) === day(Date.now()));
          return (
            <div key={h} className="flex items-center justify-between text-sm">
              <span>{h} · {streak(mine)} days</span>
              <button type="button" className={btn} disabled={done} onClick={() => add('habit', h)}>{done ? 'Done' : 'I did it'}</button>
            </div>
          );
        })}
        <div className="flex gap-2">
          <input className="velvet-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" placeholder="New habit, e.g. Walk" value={habit} onChange={(e) => setHabit(e.target.value)} />
          <button type="button" className={btn} onClick={() => { if (habit.trim()) { add('habit', habit.trim().slice(0, 60)); setHabit(''); } }}>Add</button>
        </div>
      </div>
      {error && <p className="text-xs">{error}</p>}
    </div>
  );
}

// Every photo you two have shared in chat
function Album({ friend }: { friend: Friend }) {
  const [photos, setPhotos] = useState<{ id: string; image: string }[] | null>(null);
  useEffect(() => {
    const id = friend.user_id;
    supabase!.from('messages').select('id,image').not('image', 'is', null).or(`sender.eq.${id},receiver.eq.${id}`)
      .order('created_at', { ascending: false }).limit(60).then(({ data }) => setPhotos(data || []));
  }, [friend.user_id]);
  if (photos && !photos.length) return <p className="text-sm opacity-70">Photos you send in chat appear here.</p>;
  return <div className="grid grid-cols-3 gap-1">{photos?.map((p) => <img key={p.id} src={p.image} alt="" className="aspect-square w-full rounded-lg object-cover" />)}</div>;
}

const TABS = ['Mood', 'Lists', 'Pet', 'Album', 'Recap', 'Create', 'More', 'Group', 'Keep', 'Live'] as const;

export function Us() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<(typeof TABS)[number]>('Mood');
  const [friend, setFriend] = useState<Friend | null>(null);
  // Close this screen when a bottom button is used
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener('duovibe-tab', close);
    return () => window.removeEventListener('duovibe-tab', close);
  }, []);
  return (
    <>
      <button type="button" className="glass-card w-full rounded-3xl py-5 font-bold" onClick={() => setOpen(true)}>💞 Our Space</button>
      {open && createPortal(
        <div className="drawer fixed inset-0 z-[45] space-y-4 overflow-y-auto bg-[#07060d] p-5 safe-pt safe-pb">
          <button data-back type="button" className="text-lg font-bold" onClick={() => setOpen(false)}>‹ Our Space</button>
          <div className="grid grid-cols-3 gap-1">
            {TABS.map((t) => <button key={t} type="button" className={`rounded-xl py-2 text-xs font-bold ${tab === t ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => setTab(t)}>{t}</button>)}
          </div>
          {tab === 'Mood' && <MoodCheck />}
          {tab === 'Group' && <Groups />}
          {tab === 'Create' && <Create />}
          {tab === 'Lists' && <Together />}
          {(tab === 'Pet' || tab === 'Album' || tab === 'Recap' || tab === 'More' || tab === 'Keep' || tab === 'Live') && (
            <>
              <Friends friend={friend} onSelect={setFriend} onNotify={() => {}} />
              {friend && tab === 'Pet' && <Care key={friend.user_id} friend={friend} />}
              {friend && tab === 'Album' && <Album key={friend.user_id} friend={friend} />}
              {friend && tab === 'Live' && <Live key={friend.user_id} friend={friend} />}
              {friend && tab === 'Keep' && <Keepsakes key={friend.user_id} friend={friend} />}
              {friend && tab === 'More' && <Ten key={friend.user_id} friend={friend} />}
              {friend && tab === 'Recap' && <Recap key={friend.user_id} friend={friend} />}
            </>
          )}
        </div>,
        document.body,
      )}
    </>
  );
}
