import { GroupPlay } from './GroupPlay';
import { dare } from '../lib/endless';
import { pickDate } from '../lib/picker';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { say, confirmBox, askText } from '../lib/dialog';
import type { Friend } from './Friends';

const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';
const field = 'velvet-input w-full rounded-xl px-3 py-2 text-sm';

export function Groups() {
  const { user } = useAuth();
  const [groups, setGroups] = useState<{ id: string; name: string }[]>([]);
  const [open, setOpen] = useState<{ id: string; name: string } | null>(null);
  const [msgs, setMsgs] = useState<{ id: string; sender: string; name: string; body: string }[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [text, setText] = useState('');
  const [playing, setPlaying] = useState(false);
  const [people, setPeople] = useState<{ user_id: string; name: string }[]>([]);
  useEffect(() => {
    setPeople([]);
    if (open) supabase!.rpc('group_people', { g: open.id }).then(({ data }) => setPeople(data || []));
  }, [open?.id]);
  const post = async (body: string) => {
    const { error } = await supabase!.from('group_messages').insert({ group_id: open!.id, sender: user!.id, name: user!.name, body: body.slice(0, 1000) });
    if (error) say(error.message); else loadMsgs();
  };
  const anyOf = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  const newPoll = async () => {
    const q = (await askText('Poll question'))?.trim();
    if (!q) return;
    const options = (await askText('Choices, separated by commas'))?.split(',').map((o) => o.trim()).filter(Boolean).slice(0, 6);
    if (options && options.length > 1) post(`📊|${q.split('|').join(' ')}|${options.join('|').slice(0, 500)}`);
  };
  const tools: [string, () => void][] = [
    ['❓ Question', () => post(`❓ ${anyOf(['What made your week?', 'Best memory with this group?', 'What should we all do this month?', 'Which food should we try together?', 'What song is stuck in your head?', 'One thing you are proud of?'])}`)],
    ['📊 Poll', newPoll],
    ['👑 Most likely', () => people.length > 1 && post(`📊|Who is most likely to ${anyOf(['arrive late', 'become famous', 'forget a birthday', 'sleep through an alarm', 'plan the next trip', 'finish all the snacks'])}?|${people.map((x) => x.name.split('|').join(' ')).join('|')}`)],
    ['🎯 Pick one', () => people.length && post(`🎯 ${anyOf(people.map((x) => x.name))} goes first!`)],
    ['🔥 Dare', () => people.length && post(`🔥 ${anyOf(people.map((x) => x.name))}: ${dare()}`)],
  ];
  const votes = (pollId: string) => {
    const latest = new Map<string, number>();
    msgs.forEach((m) => { const [tag, id, n] = m.body.split('|'); if (tag === '🗳️' && id === pollId) latest.set(m.sender, Number(n)); });
    return latest;
  };

  const loadGroups = useCallback(async () => {
    const g = await supabase!.from('groups').select('id,name');
    setGroups(g.data || []);
    const f = await supabase!.from('friend_codes').select('user_id,name').neq('user_id', user!.id);
    setFriends(f.data || []);
  }, [user?.id]);
  useEffect(() => { loadGroups(); }, [loadGroups]);

  const loadMsgs = useCallback(async () => {
    if (!open) return;
    const { data } = await supabase!.from('group_messages').select('*').eq('group_id', open.id).order('created_at', { ascending: false }).limit(100);
    setMsgs((data || []).reverse());
  }, [open?.id]);
  useEffect(() => {
    if (!open) return;
    setMsgs([]);
    loadMsgs();
    const ch = supabase!.channel(`group-${open.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'group_messages', filter: `group_id=eq.${open.id}` }, loadMsgs).subscribe();
    return () => { supabase!.removeChannel(ch); };
  }, [open?.id, loadMsgs]);

  const create = async () => {
    if (!text.trim() || !picked.length) return say('Type a name and choose people');
    const { error } = await supabase!.rpc('create_group', { p_name: text.trim().slice(0, 40), p_ids: picked });
    if (error) return say(error.message);
    setText(''); setPicked([]); loadGroups();
  };
  const send = async () => {
    if (!text.trim() || !open) return;
    const { error } = await supabase!.from('group_messages').insert({ group_id: open.id, sender: user!.id, name: user!.name, body: text.trim() });
    if (error) return say(error.message);
    setText(''); loadMsgs();
  };
  const leave = async () => {
    if (!(await confirmBox(`Leave ${open!.name}?`))) return;
    await supabase!.from('group_members').delete().eq('group_id', open!.id).eq('user_id', user!.id);
    setOpen(null); loadGroups();
  };

  if (open) return (
    <div className="space-y-2">
      <div className="flex justify-between"><button data-back type="button" className="font-bold" onClick={() => { setOpen(null); setText(''); }}>‹ {open.name}</button><button type="button" className="text-xs underline" onClick={leave}>Leave</button></div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {tools.map(([label, run]) => <button key={label} type="button" className="glass-soft shrink-0 rounded-full px-3 py-2 text-xs font-bold" onClick={run}>{label}</button>)}
      </div>
      <button type="button" className="w-full rounded-full rg-gradient py-3 text-sm font-bold text-[#1A0E16]" onClick={() => setPlaying(!playing)}>{playing ? 'Close game room' : '🎮 Open game room'}</button>
      {playing && <GroupPlay key={open.id} groupId={open.id} />}
      <p className="text-xs opacity-60">{people.map((x) => x.name).join(', ')}</p>
      {msgs.filter((m) => !m.body.startsWith('🗳️|')).map((m) => m.body.startsWith('📊|') ? (
        <div key={m.id} className="glass-card space-y-2 rounded-3xl p-4">
          <p className="text-[10px] opacity-60">Poll by {m.name}</p>
          <b className="text-sm">{m.body.split('|')[1]}</b>
          {m.body.split('|').slice(2).map((option, n) => {
            const all = votes(m.id);
            const count = [...all.values()].filter((v) => v === n).length;
            return (
              <button key={option} type="button" className={`flex w-full justify-between rounded-full px-4 py-2 text-xs font-bold ${all.get(user!.id) === n ? 'rg-gradient text-[#1A0E16]' : 'bg-white/10'}`} onClick={() => post(`🗳️|${m.id}|${n}`)}>
                <span>{option}</span><span>{count}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div key={m.id} className={m.sender === user!.id ? 'text-right' : ''}>
          <div className={`inline-block max-w-[80%] rounded-3xl px-4 py-2 text-left text-sm ${m.sender === user!.id ? 'rg-gradient text-[#1A0E16]' : 'bg-white/10'}`}>
            {m.sender !== user!.id && <p className="text-[10px] font-bold opacity-70">{m.name}</p>}{m.body}
          </div>
        </div>
      ))}
      <div className="flex gap-2"><input className={field} placeholder="Message group..." value={text} onChange={(e) => setText(e.target.value)} /><button type="button" className={btn} onClick={send}>Send</button></div>
    </div>
  );
  return (
    <div className="space-y-3">
      {groups.map((g) => <button key={g.id} type="button" className="glass-card block w-full rounded-3xl p-4 text-left font-bold" onClick={() => { setText(''); setOpen(g); }}>👥 {g.name}</button>)}
      <div className="glass-card space-y-2 rounded-3xl p-4">
        <b>New group</b>
        <input className={field} placeholder="Group name" value={text} onChange={(e) => setText(e.target.value)} />
        <div className="flex flex-wrap gap-2">{friends.map((f) => <button key={f.user_id} type="button" className={`rounded-full px-3 py-1.5 text-xs font-bold ${picked.includes(f.user_id) ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => setPicked(picked.includes(f.user_id) ? picked.filter((x) => x !== f.user_id) : [...picked, f.user_id])}>{f.name}</button>)}</div>
        <button type="button" className={btn} onClick={create}>Create</button>
      </div>
    </div>
  );
}

// Scrapbook pages and voice capsules
export function Keepsakes({ friend }: { friend: Friend }) {
  const { user } = useAuth();
  const [items, setItems] = useState<{ id: string; kind: string; body: string; image?: string; audio?: string; unlock?: string }[]>([]);
  const [caption, setCaption] = useState('');
  const [date, setDate] = useState('');
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const load = useCallback(async () => {
    const id = friend.user_id;
    const { data } = await supabase!.from('together').select('id,kind,body,image,audio,unlock').in('kind', ['scrap', 'voice'])
      .or(`owner.eq.${id},friend.eq.${id}`).order('created_at', { ascending: false }).limit(30);
    setItems(data || []);
  }, [friend.user_id]);
  useEffect(() => { load(); }, [load]);

  const remove = async (id: string) => {
    if (!(await confirmBox('Delete this?'))) return;
    const { error } = await supabase!.from('together').delete().eq('id', id);
    if (error) say(error.message);
    load();
  };
  const add = async (row: object) => {
    const { error } = await supabase!.from('together').insert({ owner: user!.id, friend: friend.user_id, ...row });
    if (error) return say(error.message);
    setCaption(''); load(); say('Saved');
  };
  const photo = async (file?: File) => {
    if (!file) return;
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 800 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = img.width * scale; c.height = img.height * scale;
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    add({ kind: 'scrap', body: caption.trim() || 'A memory', image: c.toDataURL('image/jpeg', 0.6) });
  };
  const record = async () => {
    if (rec) return rec.stop();
    if (!date) return say('Choose the opening date first');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec(null);
        const reader = new FileReader();
        reader.onload = () => add({ kind: 'voice', body: caption.trim() || 'Voice capsule', audio: reader.result, unlock: date });
        reader.readAsDataURL(new Blob(parts, { type: r.mimeType }));
      };
      r.start();
      setRec(r);
      setTimeout(() => { if (r.state === 'recording') r.stop(); }, 30000);
    } catch { say('Allow the microphone to record'); }
  };

  return (
    <div className="space-y-3">
      <div className="glass-card space-y-2 rounded-3xl p-4">
        <input className={field} maxLength={200} placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
        <label className={btn}>📷 Add scrapbook photo<input type="file" accept="image/*" hidden onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ''; }} /></label>
        <button type="button" className={field} onClick={async () => { const v = await pickDate(date, false); if (v) setDate(v); }}>{date ? date.replace('T', ' ') : '📅 Choose date'}</button>
        <button type="button" className={btn} onClick={record}>{rec ? '⏹ Stop' : '🎤 Record voice capsule'}</button>
      </div>
      {items.map((i) => (
        <div key={i.id} className="glass-card rounded-3xl p-3">
          {i.image && <img src={i.image} alt="" className="rounded-2xl" />}
          <p className="pt-2 text-sm">{i.body}{i.unlock ? ` · opens ${i.unlock}` : ''}</p>
          {i.audio && <audio controls src={i.audio} className="w-full" />}
          <button type="button" className="text-xs text-red-300" onClick={() => remove(i.id)}>Delete</button>
        </div>
      ))}
    </div>
  );
}
