import { confirmBox } from '../lib/dialog';
import { pickDate } from '../lib/picker';
import { GameArt } from './GameArt';
import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Friends, type Friend } from './Friends';

const LISTS: Record<string, [string, string]> = {
  bucket: ['Bucket List', 'Something we should do together'],
  capsule: ['Time Capsule', 'A letter they can open later'],
  journal: ['Memory Journal', 'A moment to remember'],
  movies: ['Movie List', 'A film to watch together'],
  places: ['Places To Visit', 'Where should we go?'],
  gratitude: ['Thank You Jar', 'Something you are thankful for'],
  promises: ['Our Promises', 'A promise to each other'],
  jokes: ['Inside Jokes', 'Only we understand this'],
  recipes: ['Cook Together', 'A dish to try'],
  todo: ['To Do List', 'Something to get done'],
  goals: ['Shared Goals', 'A goal for both of us'],
};

interface Item { id: string; owner: string; kind: string; body: string; unlock: string | null; done: boolean }
const TOPICS = 'Tell about the best part of your day.|What should we learn together?|Share an old photo and its story.|Plan a trip with a small budget.|What did you believe as a child?|Teach each other one new word.|What song should the other hear today?|What is one goal for this month?|Cook the same dish and compare.|What made you proud recently?'.split('|');
const today = () => new Date().toLocaleDateString('en-CA');

export function Together() {
  const { user } = useAuth();
  const [kind, setKind] = useState<string | null>(null);
  const [friend, setFriend] = useState<Friend | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [topic, setTopic] = useState(() => Math.floor(Math.random() * TOPICS.length));

  const load = useCallback(async () => {
    if (!supabase || !friend || !kind) return setItems([]);
    const id = friend.user_id;
    const { data, error } = await supabase.from('together').select('*').eq('kind', kind).or(`owner.eq.${id},friend.eq.${id}`).order('created_at', { ascending: false });
    if (error) return setStatus(error.message);
    setItems(data || []);
  }, [friend?.user_id, kind]);
  useEffect(() => { load(); }, [load]);

  const add = async () => {
    if (!supabase || !user || !friend || !text.trim()) return;
    if (kind === 'capsule' && !date) return setStatus('Choose the opening date');
    const { error } = await supabase.from('together').insert({ owner: user.id, friend: friend.user_id, kind, body: text.trim().slice(0, 1000), unlock: kind === 'capsule' ? date : null });
    if (error) return setStatus(error.message);
    setText('');
    setStatus('Saved');
    load();
  };

  const remove = async (id: string) => {
    if (!(await confirmBox('Delete this?'))) return;
    const { error } = await supabase!.from('together').delete().eq('id', id);
    if (error) setStatus(error.message);
    load();
  };

  const toggle = async (i: Item) => {
    await supabase!.rpc('toggle_done', { p_id: i.id });
    load();
  };

  return (
    <>
      <div className="glass-card rounded-3xl p-4 space-y-2">
        <p className="text-xs opacity-60">Nothing to talk about? Try this</p>
        <p key={topic} className="pop font-bold">{TOPICS[topic]}</p>
        <button type="button" className="text-xs underline" onClick={() => setTopic((topic + 1) % TOPICS.length)}>Another topic</button>
      </div>
      <div className="grid grid-cols-3 gap-3">
        {Object.entries(LISTS).map(([id, [name]]) => (
          <button key={id} type="button" className="glass-card rounded-3xl px-1 py-3 text-[11px] font-bold" onClick={() => { setItems([]); setKind(id); }}>
            <GameArt name={name} />
            <span className="mt-2 block">{name}</span>
          </button>
        ))}
      </div>
      {kind && createPortal(
        <div className="drawer fixed inset-0 z-[46] space-y-4 overflow-y-auto bg-[#07060d] p-5 safe-pt safe-pb">
          <button data-back type="button" className="text-lg font-bold" onClick={() => { setKind(null); setStatus(''); }}>‹ {LISTS[kind][0]}</button>
          <Friends friend={friend} onSelect={setFriend} onNotify={setStatus} />
          {friend && (
            <div className="glass-card space-y-2 rounded-3xl p-4">
              <textarea className="velvet-input w-full rounded-xl px-3 py-2 text-sm" placeholder={LISTS[kind][1]} value={text} onChange={(e) => setText(e.target.value)} />
              {kind === 'capsule' && <button type="button" className="velvet-input w-full rounded-xl px-3 py-2 text-sm" onClick={async () => { const v = await pickDate(date, false); if (v) setDate(v); }}>{date ? date.replace('T', ' ') : '📅 Choose date'}</button>}
              <button type="button" className="w-full rounded-xl rg-gradient py-2 text-sm font-bold text-[#1A0E16]" onClick={add}>Save</button>
            </div>
          )}
          {status && <p className="text-xs opacity-70">{status}</p>}
          {items.map((i) => (
            <div key={i.id} className="glass-card rounded-3xl p-4">
              <button type="button" className="float-right pl-3 text-xs text-red-300" onClick={() => remove(i.id)}>Delete</button>
              {i.kind !== 'capsule' ? (
                <button type="button" className={`w-full text-left ${i.done ? 'line-through opacity-50' : ''}`} onClick={() => toggle(i)}>{i.done ? '✅' : '⬜'} {i.body}</button>
              ) : (
                <><p className="text-xs opacity-60">{i.unlock && i.unlock > today() ? `🔒 Opens ${i.unlock}` : '💌 Opened'} · {i.owner === user?.id ? 'from you' : `from ${friend?.name}`}</p><p>{i.body}</p></>
              )}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </>
  );
}
