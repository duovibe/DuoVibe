import { confirmBox } from '../lib/dialog';
import { pickDate } from '../lib/picker';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Friends, type Friend } from './Friends';

const SKIP = ['duovibe_profile_v1', 'duovibe_active_room_v1', 'duovibe_local_rooms_v1', 'duovibe_owner'];
const keys = () => Object.keys(localStorage).filter((k) => k.startsWith('duovibe_') && !SKIP.includes(k));

// Keeps a copy of your app data online, and brings it back after a reinstall
export function CloudSync() {
  const { user } = useAuth();
  useEffect(() => {
    if (!supabase || !user || user.isDemo) return;
    const db = supabase;
    let last = '';
    let timer = 0;
    const save = async () => {
      const data = Object.fromEntries(keys().sort().map((k) => [k, localStorage.getItem(k)]));
      const json = JSON.stringify(data);
      if (json === last) return;
      const { error } = await db.from('user_data').upsert({ user_id: user.id, data, updated_at: new Date().toISOString() });
      if (!error) last = json;
    };
    const start = async () => {
      const owner = localStorage.getItem('duovibe_owner');
      if (owner !== user.id) {
        const { data, error } = await db.from('user_data').select('data').eq('user_id', user.id).maybeSingle();
        if (error) return; // never overwrite the backup if it could not be read
        if (owner) keys().forEach((k) => localStorage.removeItem(k));
        localStorage.setItem('duovibe_owner', user.id);
        if (data) {
          Object.entries(data.data as Record<string, string>).forEach(([k, v]) => localStorage.setItem(k, v));
          window.location.reload();
          return;
        }
      }
      save();
      timer = window.setInterval(save, 10000);
    };
    start();
    document.addEventListener('visibilitychange', save);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', save); };
  }, [user?.id]);
  return null;
}

interface Day { id: string; title: string; day: string }

const daysLeft = (date: string) => {
  const [, m, d] = date.split('-').map(Number);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let next = new Date(today.getFullYear(), m - 1, d);
  if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
  return Math.round((next.getTime() - today.getTime()) / 86400000);
};

export function SpecialDays() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  // Close this screen when a bottom button is used
  useEffect(() => {
    const close = () => setOpen(false);
    window.addEventListener('duovibe-tab', close);
    return () => window.removeEventListener('duovibe-tab', close);
  }, []);
  const [friend, setFriend] = useState<Friend | null>(null);
  const [days, setDays] = useState<Day[]>([]);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !user || !friend) return setDays([]);
    const id = friend.user_id;
    const { data, error } = await supabase.from('special_days').select('id,title,day').or(`owner.eq.${id},friend.eq.${id}`);
    if (error) return setStatus(error.message);
    setDays((data || []).sort((a, b) => daysLeft(a.day) - daysLeft(b.day)));
  }, [user?.id, friend?.user_id]);

  useEffect(() => { if (open) load(); }, [open, load]);

  const add = async () => {
    if (!supabase || !user || !friend || !title.trim() || !date) return setStatus('Choose a person, a name and a date');
    const { error } = await supabase.from('special_days').insert({ owner: user.id, friend: friend.user_id, title: title.trim().slice(0, 60), day: date });
    if (error) return setStatus(error.message);
    setTitle('');
    setDate('');
    setStatus('Saved');
    load();
  };

  return (
    <>
      <button type="button" className="glass-card w-full rounded-3xl py-4 text-sm font-bold" onClick={() => setOpen(true)}>🎂 Special Days</button>
      {open && createPortal(
        <div className="drawer fixed inset-0 z-40 space-y-4 overflow-y-auto bg-[#07060d] p-5 safe-pt safe-pb">
          <button data-back type="button" className="text-lg font-bold" onClick={() => setOpen(false)}>‹ Special Days</button>
          <Friends friend={friend} onSelect={setFriend} onNotify={setStatus} />
          {friend && (
            <div className="glass-card space-y-2 rounded-3xl p-4">
              <input className="velvet-input w-full rounded-xl px-3 py-2 text-sm" placeholder="Name, e.g. Birthday" value={title} onChange={(e) => setTitle(e.target.value)} />
              <button type="button" className="velvet-input w-full rounded-xl px-3 py-2 text-sm" onClick={async () => { const v = await pickDate(date, false); if (v) setDate(v); }}>{date ? date.replace('T', ' ') : '📅 Choose date'}</button>
              <button type="button" className="w-full rounded-xl rg-gradient py-2 text-sm font-bold text-[#1A0E16]" onClick={add}>Add day</button>
            </div>
          )}
          {status && <p className="text-xs opacity-70">{status}</p>}
          {days.map((d) => (
            <div key={d.id} className="glass-card flex items-center justify-between rounded-3xl p-4">
              <div><b>{d.title}</b><p className="text-xs opacity-60">{d.day}</p></div>
              <span className="text-sm font-bold">{daysLeft(d.day) === 0 ? 'Today 🎉' : `${daysLeft(d.day)} days`}
                <button type="button" className="ml-3 text-xs text-red-300" onClick={async () => { if (await confirmBox(`Delete ${d.title}?`)) { await supabase!.from('special_days').delete().eq('id', d.id); load(); } }}>Delete</button></span>
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
