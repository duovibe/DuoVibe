import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Photo } from './Extras';

export interface Friend { user_id: string; name: string }
interface Msg { id: string; sender: string; body: string; is_question: boolean; audio?: string }
interface Props {
  friend: Friend | null;
  onSelect: (f: Friend | null) => void;
  onNotify: (m: string, tone?: 'success' | 'error' | 'info') => void;
}

export function Friends({ friend, onSelect, onNotify }: Props) {
  const { user } = useAuth();
  const [friends, setFriends] = useState<Friend[]>([]);
  const [code, setCode] = useState('');
  const [input, setInput] = useState('');
  const [text, setText] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [open, setOpen] = useState(false);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const online = Boolean(supabase && user && !user.isDemo);

  const loadFriends = useCallback(async () => {
    if (!supabase || !user || user.isDemo) return;
    const mine = await supabase.rpc('my_code', { p_name: user.name });
    if (mine.data) setCode(mine.data);
    const { data } = await supabase.from('friend_codes').select('user_id,name').neq('user_id', user.id);
    const list: Friend[] = data || [];
    setFriends(list);
    const saved = localStorage.getItem('duovibe_friend');
    onSelect(list.find((f) => f.user_id === saved) || list[0] || null);
  }, [user?.id]);

  useEffect(() => { loadFriends(); }, [loadFriends, open]);

  const loadMsgs = useCallback(async () => {
    if (!supabase || !friend) return setMsgs([]);
    const id = friend.user_id;
    const { data } = await supabase.from('messages').select('*')
      .or(`sender.eq.${id},receiver.eq.${id}`)
      .order('created_at', { ascending: false }).limit(100);
    setMsgs((data || []).reverse());
  }, [friend?.user_id]);

  useEffect(() => {
    if (!supabase || !open) return;
    loadMsgs();
    const ch = supabase.channel('chat')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, loadMsgs)
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [open, loadMsgs]);

  const addFriend = async () => {
    const { error } = await supabase!.rpc('add_friend', { p_code: input });
    if (error) return onNotify(error.message, 'error');
    setInput('');
    onNotify('Connected!', 'success');
    loadFriends();
  };

  const send = async () => {
    if (!text.trim() || !friend) return;
    const { error } = await supabase!.from('messages')
      .insert({ sender: user!.id, receiver: friend.user_id, body: text.trim() });
    if (error) return onNotify(error.message, 'error');
    setText('');
    loadMsgs();
  };

  const post = async (body: string, audio?: string) => {
    if (!friend) return onNotify('Choose a person first', 'error');
    const { error } = await supabase!.from('messages')
      .insert({ sender: user!.id, receiver: friend.user_id, body, audio });
    if (error) return onNotify(error.message, 'error');
    loadMsgs();
  };

  const record = async () => {
    if (rec) { if (rec.state === 'recording') rec.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        setRec(null);
        const reader = new FileReader();
        reader.onload = () => post('🎤 Voice note', reader.result as string);
        reader.readAsDataURL(new Blob(parts, { type: r.mimeType }));
      };
      r.start();
      setRec(r);
      setTimeout(() => { if (r.state === 'recording') r.stop(); }, 30000);
    } catch {
      onNotify('Allow microphone permission to record', 'error');
    }
  };

  const unsend = async (id: string) => {
    await supabase!.from('messages').delete().eq('id', id);
    loadMsgs();
  };

  const picker = (
    <select
      className="velvet-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm"
      value={friend?.user_id || ''}
      onChange={(e) => {
        localStorage.setItem('duovibe_friend', e.target.value);
        onSelect(friends.find((f) => f.user_id === e.target.value) || null);
      }}
    >
      {friends.length === 0 && <option value="">No one connected yet</option>}
      {friends.map((f) => <option key={f.user_id} value={f.user_id}>{f.name}</option>)}
    </select>
  );
  const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';

  if (!online) return <p className="mb-2 text-xs text-[#B9A8B8]">Sign in with a real account to connect with people.</p>;

  return (
    <>
      <div className="mb-3 flex gap-2">
        {picker}
        <button type="button" className={btn} onClick={() => setOpen(true)}>Chat / Code</button>
      </div>
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex flex-col gap-3 bg-[#0D0A12] p-4 safe-pt safe-pb">
          <div className="flex gap-2">{friend && <Photo id={friend.user_id} />}{picker}<button type="button" className={btn} onClick={() => setOpen(false)}>Close</button></div>
          <p className="text-sm">My code: <b className="select-all tracking-widest">{code}</b></p>
          <div className="flex gap-2">
            <input className="velvet-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" placeholder="Enter their code" value={input} onChange={(e) => setInput(e.target.value)} />
            <button type="button" className={btn} onClick={addFriend}>Connect</button>
          </div>
          <div className="flex flex-1 flex-col-reverse overflow-y-auto">
            <div className="space-y-2">
              {msgs.map((m) => {
                const mine = m.sender === user!.id;
                return (
                  <div key={m.id} className={mine ? 'text-right' : 'text-left'}>
                    <div className={`inline-block max-w-[80%] rounded-2xl px-3 py-2 text-left text-sm ${mine ? 'bg-[#9F4562]' : 'bg-white/10'}`}>
                      {m.is_question && <div className="text-[10px] opacity-70">Question</div>}
                      {m.body}
                      {m.audio && <audio controls src={m.audio} className="mt-1 h-8 w-52" />}
                    </div>
                    {mine && <button type="button" className="block w-full text-right text-[10px] opacity-60" onClick={() => unsend(m.id)}>Unsend</button>}
                  </div>
                );
              })}
            </div>
          </div>
          <div className="flex gap-2">
            <input className="velvet-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" placeholder="Message..." value={text} onChange={(e) => setText(e.target.value)} />
            <button type="button" className={btn} onClick={send}>Send</button>
            <button type="button" className={btn} onClick={record}>{rec ? '⏹' : '🎤'}</button>
            <button type="button" className={btn} onClick={() => post('💗 Thinking of you')}>💗</button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

// Tells you about new messages while the app is open
export function Notifier({ onNotify }: { onNotify: Props['onNotify'] }) {
  const { user } = useAuth();
  useEffect(() => {
    if (!supabase || !user || user.isDemo) return;
    const ch = supabase.channel('inbox')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver=eq.${user.id}` }, ({ new: m }) => {
        navigator.vibrate?.(200);
        onNotify(`New: ${String(m.body).slice(0, 60)}`, 'info');
      })
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [user?.id]);
  return null;
}
