import { say, confirmBox } from '../lib/dialog';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Photo } from './Extras';

export interface Friend { user_id: string; name: string }
interface Msg { id: string; sender: string; body: string; is_question: boolean; audio?: string; image?: string; seen_at?: string; reply?: string; liked?: boolean; pinned?: boolean; created_at: string; receiver: string }
interface Props {
  manage?: boolean;
  friend: Friend | null;
  onSelect: (f: Friend | null) => void;
  onNotify: (m: string, tone?: 'success' | 'error' | 'info') => void;
}

// Remembered between screens, so nothing blinks when you change tabs
const cacheKey = (id?: string) => `friends_cache_${id}`;
const cached = (id?: string): { code: string; list: Friend[] } | null => {
  try {
    return JSON.parse(localStorage.getItem(cacheKey(id)) || 'null');
  } catch {
    return null;
  }
};
const chosen = (list: Friend[]) => list.find((f) => f.user_id === localStorage.getItem('duovibe_friend')) || list[0] || null;

// Our own drawn stickers
const STICKERS = [['Hi!', '#ff6f91'], ['LOL', '#f59e0b'], ['Miss you', '#8b5cf6'], ['Sorry', '#3b82f6'], ['Yay!', '#10b981'], ['Good night', '#312e81']].map(([word, colour]) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="180" height="140" viewBox="0 0 180 140"><path d="M20 10h140q14 0 14 14v70q0 14-14 14H80l-34 28 6-28H20Q6 108 6 94V24Q6 10 20 10z" fill="${colour}" stroke="#fff" stroke-width="6"/><text x="90" y="70" font-family="sans-serif" font-size="30" font-weight="bold" fill="#fff" text-anchor="middle">${word}</text></svg>`)}`);

export function Friends({ friend, onSelect, onNotify, manage }: Props) {
  const [showCode, setShowCode] = useState(false);
  // Step-by-step help while nobody is connected
  const { user } = useAuth();
  const [friends, setFriends] = useState<Friend[]>(() => cached(user?.id)?.list || []);
  const [code, setCode] = useState(() => cached(user?.id)?.code || '');
  const [loaded, setLoaded] = useState(() => Boolean(cached(user?.id)));
  const [input, setInput] = useState('');
  const [text, setText] = useState('');
  // Each person's chat is kept apart, so one never shows in another's screen
  const [threads, setThreads] = useState<Record<string, Msg[]>>({});
  const msgs = (friend && threads[friend.user_id]) || [];
  const [open, setOpen] = useState(false);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [typing, setTyping] = useState(false);
  const typingCh = useRef<any>(null);
  const [view, setView] = useState<'list' | 'chat'>('list');
  const [picked, setPicked] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [recent, setRecent] = useState<Msg[]>([]);
  const [query, setQuery] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('duovibe_chat_theme') || '');
  const [stickers, setStickers] = useState(false);
  const [vanish, setVanish] = useState(false);
  const [later, setLater] = useState('');
  const online = Boolean(supabase && user && !user.isDemo);

  // Show the saved person before the screen is drawn
  useLayoutEffect(() => {
    const saved = cached(user?.id);
    if (saved) onSelect(chosen(saved.list));
  }, [user?.id]);

  // Keep every page on the same chosen person
  useEffect(() => {
    const sync = () => {
      const list = cached(user?.id)?.list;
      if (list) { setFriends(list); setLoaded(true); onSelect(chosen(list)); }
    };
    window.addEventListener('duovibe-pick', sync);
    return () => window.removeEventListener('duovibe-pick', sync);
  }, [user?.id]);

  const loadFriends = useCallback(async () => {
    if (!supabase || !user || user.isDemo) return;
    const mine = await supabase.rpc('my_code', { p_name: user.name });
    if (mine.data) setCode(mine.data);
    const { data, error } = await supabase.from('friend_codes').select('user_id,name').neq('user_id', user.id);
    if (error) return; // keep the saved list when offline
    const list: Friend[] = data || [];
    setFriends(list);
    setLoaded(true);
    const next = JSON.stringify({ code: mine.data || cached(user.id)?.code || '', list });
    if (next !== localStorage.getItem(cacheKey(user.id))) {
      localStorage.setItem(cacheKey(user.id), next);
      window.dispatchEvent(new Event('duovibe-pick'));
    }
    const saved = localStorage.getItem('duovibe_friend');
    onSelect(list.find((f) => f.user_id === saved) || list[0] || null);
  }, [user?.id]);

  useEffect(() => { loadFriends(); }, [loadFriends, open]);

  const loadMsgs = useCallback(async () => {
    if (!supabase || !friend) return;
    const id = friend.user_id;
    const { data } = await supabase.from('messages').select('*')
      .or(`sender.eq.${id},receiver.eq.${id}`)
      .order('created_at', { ascending: false }).limit(100);
    setThreads((t) => ({ ...t, [id]: (data || []).reverse() }));
    if (data?.some((m) => m.sender === id && !m.seen_at)) {
      if (localStorage.getItem('duovibe_receipts') !== 'off') await supabase.rpc('mark_seen', { p_from: id });
    }
  }, [friend?.user_id]);

  useEffect(() => {
    if (!supabase || !open) return;
    loadMsgs();
    const ch = supabase.channel('chat')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, loadMsgs)
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [open, loadMsgs]);

  useEffect(() => {
    if (!supabase || !open || !friend || !user) return;
    let timer = 0;
    const ch = supabase.channel(`typing-${[user.id, friend.user_id].sort().join('-')}`)
      .on('broadcast', { event: 'typing' }, () => {
        setTyping(true);
        clearTimeout(timer);
        timer = window.setTimeout(() => setTyping(false), 2000);
      })
      .subscribe();
    typingCh.current = ch;
    return () => { clearTimeout(timer); setTyping(false); supabase?.removeChannel(ch); };
  }, [open, friend?.user_id]);

  const sendPhoto = (file?: File) => {
    if (!file || !friend) return;
    const to = friend.user_id;
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onerror = () => say('This photo type cannot be opened. Try a screenshot of it.');
    img.onload = async () => {
      setSending(true);
      // make it smaller until it is light enough for mobile data
      let max = 1000;
      let data = '';
      do {
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = img.width * scale;
        c.height = img.height * scale;
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        data = c.toDataURL('image/jpeg', 0.6);
        max *= 0.8;
      } while (data.length > 200000 && max > 300);
      URL.revokeObjectURL(url);
      // try up to 3 times when the network is weak
      let problem = '';
      for (let i = 0; i < 3; i++) {
        const { error } = await supabase!.from('messages').insert({ sender: user!.id, receiver: to, body: '📷 Photo', image: data });
        problem = error?.message || '';
        if (!error) break;
        await new Promise((r) => setTimeout(r, 1500));
      }
      setSending(false);
      if (problem) say('Photo not sent: ' + problem);
      else loadMsgs();
    };
    img.src = url;
  };

  const removeFriend = async () => {
    if (!friend || !(await confirmBox(`Remove ${friend.name}?`))) return;
    const { error } = await supabase!.rpc('remove_friend', { p_friend: friend.user_id });
    if (error) return onNotify(error.message, 'error');
    loadFriends();
  };

  // Latest messages of everyone, for the inbox list
  useEffect(() => {
    if (!supabase || !open || view !== 'list') return;
    supabase.from('messages').select('id,sender,receiver,body,seen_at,created_at,is_question')
      .order('created_at', { ascending: false }).limit(200)
      .then(({ data }) => setRecent((data as Msg[]) || []));
  }, [open, view]);

  const like = async (id: string) => {
    const { error } = await supabase!.rpc('toggle_like', { p_id: id });
    if (error) onNotify(error.message, 'error');
    loadMsgs();
  };

  const pin = async (id: string) => {
    const { error } = await supabase!.rpc('toggle_pin', { p_id: id });
    if (error) onNotify(error.message, 'error');
    loadMsgs();
  };

  useEffect(() => {
    setText('');
    setReplyTo(null);
    setPicked(null);
    setQuery(null);
  }, [friend?.user_id]);

  const addFriend = async () => {
    const { error } = await supabase!.rpc('add_friend', { p_code: input });
    if (error) return onNotify(error.message, 'error');
    setInput('');
    onNotify('Connected!', 'success');
    loadFriends();
  };

  const send = async () => {
    const body = text.trim();
    if (!body) return;
    setText('');
    await post(body);
  };

  const post = async (body: string, audio?: string, image?: string) => {
    if (!friend) return onNotify('Choose a person first', 'error');
    const { error } = await supabase!.from('messages')
      .insert({ sender: user!.id, receiver: friend.user_id, body, audio, image, reply: replyTo || undefined,
        created_at: later ? new Date(later).toISOString() : undefined,
        expires_at: vanish ? new Date((later ? Date.parse(later) : Date.now()) + 86400000).toISOString() : undefined });
    if (error) return onNotify(error.message, 'error');
    setReplyTo(null);
    setLater('');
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
    <div className="no-scrollbar flex min-w-0 flex-1 gap-3 overflow-x-auto py-1">
      {friends.map((f) => {
        const active = f.user_id === friend?.user_id;
        return (
          <button key={f.user_id} type="button" className="flex w-14 shrink-0 flex-col items-center gap-1"
            onClick={() => { localStorage.setItem('duovibe_friend', f.user_id); onSelect(f); window.dispatchEvent(new Event('duovibe-pick')); }}>
            <span className={`rounded-full p-0.5 ${active ? 'rg-gradient' : 'opacity-50'}`}><Photo id={f.user_id} fallback={f.name.slice(0, 1).toUpperCase()} size="h-11 w-11" /></span>
            <span className={`w-full truncate text-[10px] ${active ? 'font-bold' : 'opacity-60'}`}>{f.name}</span>
          </button>
        );
      })}
    </div>
  );
  const btn = 'rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]';

  if (!online) return <p className="mb-2 text-xs text-[#B9A8B8]">Sign in with a real account to connect with people.</p>;

  return (
    <>
      <div className="mb-3 flex items-center gap-2">
        {!loaded ? (
          <div className="h-10 w-full" />
        ) : friends.length === 0 ? (
          <button type="button" className={`${btn} w-full py-3 text-sm`} onClick={() => setOpen(true)}>➕ Connect your bestie or partner</button>
        ) : (
          <>
            {picker}
            <button type="button" className={btn} onClick={() => setOpen(true)}>{manage ? 'Manage' : 'Chat'}</button>
          </>
        )}
      </div>
      {open && createPortal(
        <div className="fixed inset-0 z-50 flex flex-col bg-[#07060d] p-4 safe-pt safe-pb">
          {view === 'list' || !friend ? (
            <div className="flex-1 space-y-3 overflow-y-auto">
              <div className="flex items-center justify-between">
                <b className="text-2xl">Messages</b>
                <button type="button" className={btn} onClick={() => setOpen(false)}>Close</button>
              </div>
              {friends.map((f) => {
                const theirs = recent.filter((m) => m.sender === f.user_id || m.receiver === f.user_id);
                const unread = theirs.filter((m) => m.sender === f.user_id && !m.seen_at).length;
                return (
                  <button key={f.user_id} type="button" className="flex w-full items-center gap-3 py-2 text-left"
                    onClick={() => { localStorage.setItem('duovibe_friend', f.user_id); onSelect(f); window.dispatchEvent(new Event('duovibe-pick')); setView('chat'); }}>
                    <Photo id={f.user_id} />
                    <span className="min-w-0 flex-1">
                      <b className="block">{f.name}</b>
                      <span className={`block truncate text-xs ${unread ? 'font-bold' : 'opacity-60'}`}>{theirs[0]?.body || 'Say hi 👋'}</span>
                    </span>
                    {unread > 0 && <span className="rg-gradient rounded-full px-2 py-0.5 text-xs font-bold text-[#1A0E16]">{unread}</span>}
                  </button>
                );
              })}
              <div className="glass-card space-y-3 rounded-2xl p-3 text-sm">
                <b>➕ New connection</b>
                <p className="opacity-70">Send your code to them, or type theirs.</p>
                <button type="button" className="block" onClick={() => setShowCode(!showCode)}>My code: <b className="select-all tracking-widest">{showCode ? code : '•••••••• (tap to show)'}</b></button>
                <div className="flex gap-2">
                  <input className="velvet-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" placeholder="Their code" value={input} onChange={(e) => setInput(e.target.value)} />
                  <button type="button" className={btn} onClick={addFriend}>Connect</button>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                <button type="button" className="px-2 text-2xl" aria-label="Back" onClick={() => { setView('list'); setReplyTo(null); }}>‹</button>
                <Photo id={friend.user_id} />
                <div className="min-w-0 flex-1">
                  <b className="block truncate">{friend.name}</b>
                  <span className="text-xs opacity-60">{typing ? 'typing...' : 'DuoVibe chat'}</span>
                </div>
                <button type="button" className="text-xs font-bold" onClick={() => setQuery(query === null ? '' : null)}>{query === null ? 'Search' : 'Close search'}</button>
                {manage && <button type="button" className="text-xs underline opacity-60" onClick={removeFriend}>Remove</button>}
              </div>
              <div className="flex gap-2 pt-2">
                {['', '#3b1f4d', '#12324a', '#17382c', '#4a2318'].map((c) => (
                  <button key={c} type="button" aria-label="Chat theme" className={`h-5 w-5 rounded-full border ${theme === c ? 'border-white' : 'border-white/20'}`} style={{ background: c || '#100b16' }}
                    onClick={() => { localStorage.setItem('duovibe_chat_theme', c); setTheme(c); }} />
                ))}
              </div>
              {query !== null && <input autoFocus className="velvet-input mt-2 rounded-full px-4 py-2 text-sm" placeholder="Search this chat" value={query} onChange={(e) => setQuery(e.target.value)} />}
              {msgs.filter((m) => m.pinned).slice(-3).map((m) => (
                <button key={m.id} type="button" className="mt-1 truncate rounded-xl bg-white/10 px-3 py-1 text-left text-xs" onClick={() => pin(m.id)}>📌 {m.body} · tap to unpin</button>
              ))}
              <div className="flex flex-1 flex-col-reverse overflow-y-auto rounded-2xl px-2 py-2" style={{ background: theme || undefined }}>
                <div className="space-y-2">
                  {msgs.filter((m) => !query || m.body.toLowerCase().includes(query.toLowerCase())).map((m, i, shown) => {
                    const mine = m.sender === user!.id;
                    const date = new Date(m.created_at).toDateString();
                    return (
                      <div key={m.id}>
                        {(i === 0 || new Date(shown[i - 1].created_at).toDateString() !== date) && <p className="py-2 text-center text-[10px] opacity-50">{date}</p>}
                        <div className={mine ? 'text-right' : 'text-left'}>
                          <div onClick={() => setPicked(picked === m.id ? null : m.id)} className={`pop inline-block max-w-[80%] rounded-3xl px-4 py-2 text-left text-sm ${mine ? 'rg-gradient text-white' : 'bg-white/10'}`}>
                            {m.reply && <div className="mb-1 border-l-2 border-white/60 pl-2 text-xs opacity-70">{m.reply}</div>}
                            {m.is_question ? (
                              <div className="w-56 space-y-2 rounded-2xl bg-[#1b1622] p-4 text-center text-white">
                                <p className="text-[10px] uppercase tracking-widest text-[#F5CDB8]">DuoVibe question</p>
                                <p className="text-base font-bold">{m.body.split(' · ')[0]}</p>
                                {m.body.includes(' · ') && <p className="rounded-full bg-white/10 px-2 py-1 text-[11px]">✨ {m.body.split(' · ')[1]}</p>}
                                <span className="rg-gradient block rounded-full py-1.5 text-xs font-bold text-[#1A0E16]"
                                  onClick={(e) => { e.stopPropagation(); setReplyTo(m.body.split(' · ')[0].slice(0, 120)); }}>Answer</span>
                              </div>
                            ) : m.body}
                            {m.image && <img src={m.image} alt="" className="mt-1 max-h-60 rounded-2xl" />}
                            {m.audio && <audio controls src={m.audio} className="mt-1 h-8 w-52" />}
                          </div>
                          <div className="text-[10px] opacity-60">
                            {m.liked && '❤️ '}{new Date(m.created_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                            {mine && (Date.parse(m.created_at) > Date.now() ? ' · Scheduled' : m.seen_at ? ' · Seen' : ' · Sent')}
                          </div>
                          {picked === m.id && (
                            <div className="my-1 inline-flex gap-4 rounded-full bg-white/10 px-4 py-2 text-xs">
                              <button type="button" onClick={() => { like(m.id); setPicked(null); }}>❤️ Like</button>
                              <button type="button" onClick={() => { pin(m.id); setPicked(null); }}>{m.pinned ? 'Unpin' : 'Pin'}</button>
                              <button type="button" onClick={() => { setReplyTo(m.body.slice(0, 120)); setPicked(null); }}>Reply</button>
                              <button type="button" onClick={() => { navigator.clipboard?.writeText(m.body); setPicked(null); }}>Copy</button>
                              {mine && <button type="button" className="text-red-300" onClick={() => unsend(m.id)}>Unsend</button>}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              {stickers && (
                <div className="grid grid-cols-3 gap-2 pb-2">
                  {STICKERS.map((s) => <button key={s} type="button" onClick={() => { setStickers(false); post('Sticker', undefined, s); }}><img src={s} alt="Sticker" /></button>)}
                </div>
              )}
              {sending && <p className="pb-1 text-xs opacity-70">Sending photo...</p>}
              {replyTo && <button type="button" className="truncate pb-1 text-left text-xs opacity-70" onClick={() => setReplyTo(null)}>Replying to: {replyTo} ✕</button>}
              <div className="flex items-center gap-2 pb-1 text-[11px]">
                <button type="button" className={`rounded-full px-2 py-1 ${vanish ? 'rg-gradient text-[#1A0E16]' : 'bg-white/10'}`} onClick={() => setVanish(!vanish)}>⏳ {vanish ? 'Disappears in 24h' : 'Disappearing off'}</button>
                <label className="flex items-center gap-1 opacity-80">Send later<input type="datetime-local" className="w-40 rounded bg-white/10 px-1" value={later} onChange={(e) => setLater(e.target.value)} /></label>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" className="text-xs font-bold" onClick={() => setStickers(!stickers)}>Stickers</button>
                <label className="text-2xl">📷<input type="file" accept="image/*" hidden onChange={(e) => { sendPhoto(e.target.files?.[0]); e.target.value = ''; }} /></label>
                <input className="velvet-input min-w-0 flex-1 rounded-full px-4 py-2 text-sm" placeholder="Message..." value={text} onChange={(e) => { setText(e.target.value); typingCh.current?.send({ type: 'broadcast', event: 'typing', payload: {} }); }} />
                {text.trim() ? <button type="button" className={btn} onClick={send}>Send</button> : (
                  <>
                    <button type="button" className="text-2xl" aria-label="Voice note" onClick={record}>{rec ? '⏹' : '🎤'}</button>
                    <button type="button" className="text-2xl" aria-label="Send heart" onClick={() => post('❤️')}>❤️</button>
                  </>
                )}
              </div>
            </>
          )}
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
        if (localStorage.getItem('duovibe_vibrate') !== 'off') navigator.vibrate?.(200);
        onNotify(`New: ${String(m.body).slice(0, 60)}`, 'info');
      })
      .subscribe();
    return () => { supabase?.removeChannel(ch); };
  }, [user?.id]);
  return null;
}
