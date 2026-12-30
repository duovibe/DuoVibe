import { pickDate } from '../lib/picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Camera, Mic, Square, Image as ImageIcon, Smile, Plus, Send, Search, Bell, BellOff, Palette, Timer, AtSign } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { say, askText, confirmBox } from '../lib/dialog';
import { Photo } from './Extras';
import type { Friend } from './Friends';

interface Msg { id: string; sender: string; body: string; is_question: boolean; image?: string; audio?: string; reply?: string; liked?: boolean; pinned?: boolean; seen_at?: string; created_at: string }
const FONTS: Record<string, string> = { Default: 'inherit', Serif: 'Georgia, serif', Editor: 'monospace', Bubble: '"Comic Sans MS", cursive' };
const THEMES = ['#000000', '#1b1033', '#08233a', '#0f2a1d', '#33101c'];
const TIMERS: [string, number][] = [['Off', 0], ['24 hours', 86400000], ['7 days', 604800000]];
const threads = new Map<string, Msg[]>();

function useSaved(key: string, start: string) {
  const [v, setV] = useState(() => localStorage.getItem(key) ?? start);
  return [v, (n: string) => { setV(n); try { localStorage.setItem(key, n); } catch { say('That picture is too large'); } }] as const;
}

function shrink(file: File, max: number) {
  return createImageBitmap(file).then((img) => {
    const s = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = img.width * s; c.height = img.height * s;
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.6);
  });
}

export function ChatView({ friend, stickers, onBack }: { friend: Friend; stickers: string[]; onBack: () => void }) {
  const { user } = useAuth();
  const id = friend.user_id;
  const [msgs, setMsgs] = useState<Msg[]>(() => threads.get(id) || []);
  const [text, setText] = useState('');
  const [reply, setReply] = useState('');
  const [picked, setPicked] = useState('');
  const [sheet, setSheet] = useState<'' | 'stickers' | 'schedule'>('');
  const [page, setPage] = useState<'chat' | 'info' | 'custom' | 'timer'>('chat');
  const [later, setLater] = useState('');
  const [query, setQuery] = useState<string | null>(null);
  const [rec, setRec] = useState<MediaRecorder | null>(null);
  const [nick, setNick] = useSaved(`nick_${id}`, '');
  const [wall, setWall] = useSaved(`wall_${id}`, '#000000');
  const [font, setFont] = useSaved(`font_${id}`, 'Default');
  const [mute, setMute] = useSaved(`mute_${id}`, '');
  const [timer, setTimer] = useSaved(`timer_${id}`, '0');
  const hold = useRef(0);
  const tapped = useRef({ id: '', at: 0 });
  const [typing, setTyping] = useState(false);
  const typingCh = useRef<any>(null);
  useEffect(() => {
    let off = 0;
    const ch = supabase!.channel(`typing-${[user!.id, id].sort().join('-')}`)
      .on('broadcast', { event: 'typing' }, () => { setTyping(true); clearTimeout(off); off = window.setTimeout(() => setTyping(false), 2000); })
      .subscribe();
    typingCh.current = ch;
    return () => { clearTimeout(off); supabase!.removeChannel(ch); };
  }, [id]);
  // one tap opens the menu, a quick second tap likes, as in Instagram
  const tap = (mid: string) => {
    const twice = tapped.current.id === mid && Date.now() - tapped.current.at < 300;
    tapped.current = { id: mid, at: Date.now() };
    if (twice) act('toggle_like', mid);
    else setPicked(picked === mid ? '' : mid);
  };
  const name = nick || friend.name;

  const load = useCallback(async () => {
    const { data } = await supabase!.from('messages').select('*').or(`sender.eq.${id},receiver.eq.${id}`).order('created_at', { ascending: false }).limit(100);
    if (!data) return;
    const list = data.reverse() as Msg[];
    threads.set(id, list);
    setMsgs(list);
    if (localStorage.getItem('duovibe_receipts') !== 'off' && list.some((m) => m.sender === id && !m.seen_at)) await supabase!.rpc('mark_seen', { p_from: id });
  }, [id]);
  useEffect(() => {
    load();
    const ch = supabase!.channel(`view-${id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, load).subscribe();
    return () => { supabase!.removeChannel(ch); };
  }, [load]);

  const post = async (body: string, extra: object = {}) => {
    const at = later ? Date.parse(later) : Date.now();
    const { error } = await supabase!.from('messages').insert({ sender: user!.id, receiver: id, body, reply: reply || undefined,
      created_at: later ? new Date(at).toISOString() : undefined, expires_at: Number(timer) ? new Date(at + Number(timer)).toISOString() : undefined, ...extra });
    if (error) return say('Not sent: ' + error.message);
    setReply(''); setLater(''); setSheet(''); load();
  };
  const send = () => { const body = text.trim(); if (body) { setText(''); post(body); } };
  const photo = async (file?: File) => { if (file) post('📷 Photo', { image: await shrink(file, 800) }); };
  const record = async () => {
    if (rec) return rec.stop();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      const parts: Blob[] = [];
      r.ondataavailable = (e) => parts.push(e.data);
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop()); setRec(null);
        const reader = new FileReader();
        reader.onload = () => post('🎤 Voice note', { audio: reader.result });
        reader.readAsDataURL(new Blob(parts, { type: r.mimeType }));
      };
      r.start(); setRec(r);
      setTimeout(() => { if (r.state === 'recording') r.stop(); }, 30000);
    } catch { say('Allow the microphone to record'); }
  };
  const act = async (fn: string, mid: string) => { setPicked(''); await supabase!.rpc(fn, { p_id: mid }); load(); };
  const unsend = async (mid: string) => { setPicked(''); if (await confirmBox('Unsend this message?')) { await supabase!.from('messages').delete().eq('id', mid); load(); } };

  const head = (title: string, to: 'chat' | 'info') => (
    <div className="flex items-center gap-4 pb-4"><button type="button" aria-label="Back" onClick={() => setPage(to)}><ArrowLeft /></button><b className="text-lg">{title}</b></div>
  );
  const row = (Icon: typeof Bell, label: string, sub: string, run: () => void) => (
    <button type="button" className="flex w-full items-center gap-4 py-3 text-left" onClick={run}><Icon className="h-6 w-6" /><span><b className="block text-sm">{label}</b>{sub && <span className="text-xs opacity-60">{sub}</span>}</span></button>
  );
  const screen = 'absolute inset-0 flex flex-col bg-black p-4 text-white safe-pt safe-pb';

  if (page === 'timer') return (
    <div className={screen}>{head('Disappearing messages', 'info')}
      {TIMERS.map(([label, ms]) => <button key={label} type="button" className="flex justify-between py-4" onClick={() => setTimer(String(ms))}><span>{label}</span><span>{Number(timer) === ms ? '◉' : '○'}</span></button>)}
      <p className="text-xs opacity-60">New messages you send are hidden after this time.</p>
    </div>
  );
  if (page === 'custom') return (
    <div className={screen}>{head('Customize', 'info')}
      <b className="text-sm">Theme</b>
      <div className="flex gap-3 py-3">{THEMES.map((c) => <button key={c} type="button" aria-label="Theme" className={`h-10 w-10 rounded-full border-2 ${wall === c ? 'border-white' : 'border-white/20'}`} style={{ background: c }} onClick={() => setWall(c)} />)}</div>
      <label className="rounded-xl bg-white/10 py-3 text-center text-sm font-bold">Use a photo as wallpaper<input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setWall(await shrink(f, 1000)); }} /></label>
      <b className="pt-5 text-sm">Font</b>
      <div className="grid grid-cols-2 gap-2 py-3">{Object.keys(FONTS).map((f) => <button key={f} type="button" className={`rounded-2xl border py-6 ${font === f ? 'border-blue-500' : 'border-white/10'} bg-white/5`} style={{ fontFamily: FONTS[f] }} onClick={() => setFont(f)}>{f}</button>)}</div>
    </div>
  );
  if (page === 'info') return (
    <div className={`${screen} overflow-y-auto`}>{head('', 'chat')}
      <div className="flex flex-col items-center gap-3"><Photo id={id} fallback={name.slice(0, 1)} size="h-24 w-24" /><b className="text-xl">{name}</b>
        <div className="flex gap-10 py-2 text-[11px]">
          <button type="button" className="flex flex-col items-center gap-1" onClick={() => { setQuery(''); setPage('chat'); }}><Search />Search</button>
          <button type="button" className="flex flex-col items-center gap-1" onClick={() => setMute(mute ? '' : '1')}>{mute ? <BellOff /> : <Bell />}{mute ? 'Unmute' : 'Mute'}</button>
        </div>
      </div>
      {row(Palette, 'Customize', 'Theme and font', () => setPage('custom'))}
      {row(Timer, 'Disappearing messages', TIMERS.find((t) => t[1] === Number(timer))?.[0] || 'Off', () => setPage('timer'))}
      {row(AtSign, 'Nicknames', nick, async () => { const n = await askText(`Nickname for ${friend.name}`); if (n !== null) setNick(n.trim().slice(0, 30)); })}
      <div className="grid grid-cols-3 gap-0.5 pt-4">{msgs.filter((m) => m.image?.startsWith('data:image/j')).map((m) => <img key={m.id} src={m.image} alt="" className="aspect-square object-cover" />)}</div>
    </div>
  );

  const shown = msgs.filter((m) => !query || m.body.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="absolute inset-0 flex flex-col bg-cover bg-center text-white safe-pt safe-pb"
      style={{ fontFamily: FONTS[font], background: wall.startsWith('data:') ? `url(${wall}) center / cover` : wall }}>
      <div className="flex items-center gap-3 px-4 py-3">
        <button type="button" aria-label="Back" onClick={onBack}><ArrowLeft /></button>
        <button type="button" className="flex flex-1 items-center gap-3 text-left" onClick={() => setPage('info')}><Photo id={id} fallback={name.slice(0, 1)} size="h-9 w-9" /><span><b className="block leading-tight">{name}</b>{typing && <span className="text-xs opacity-70">typing...</span>}</span></button>
        <button type="button" aria-label="Search" onClick={() => setQuery(query === null ? '' : null)}><Search className="h-5 w-5" /></button>
      </div>
      {query !== null && <input autoFocus className="mx-4 rounded-full bg-black/70 px-4 py-2 text-sm" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} />}
      {msgs.filter((m) => m.pinned).slice(-2).map((m) => <button key={m.id} type="button" className="mx-4 mt-1 truncate rounded-xl bg-black/70 px-3 py-1 text-left text-xs" onClick={() => act('toggle_pin', m.id)}>📌 {m.body}</button>)}
      <div className="flex flex-1 flex-col-reverse overflow-y-auto px-3 py-2">
        <div className="space-y-1">
          {shown.map((m, i) => {
            const mine = m.sender === user!.id;
            const lastOfTheirs = !mine && shown[i + 1]?.sender !== m.sender;
            return (
              <div key={m.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : ''}`}>
                {!mine && <span className="w-7">{lastOfTheirs && <Photo id={id} fallback={name.slice(0, 1)} size="h-7 w-7" />}</span>}
                <div className={`flex max-w-[76%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                  <div onClick={() => tap(m.id)} className={`rounded-[22px] text-[15px] leading-snug ${m.image ? '' : `px-4 py-2.5 ${mine ? 'bg-black' : 'bg-[#262626]'} ${mine ? 'ring-1 ring-white/10' : ''}`}`}>
                    {m.reply && <p className="mb-1 border-l-2 border-white/50 pl-2 text-xs opacity-60">{m.reply}</p>}
                    {m.image ? <img src={m.image} alt="" className="max-h-72 rounded-[22px]" /> : m.audio ? <audio controls src={m.audio} className="h-8 w-52" /> : m.body.split(' · ')[0]}
                  </div>
                  {(m.liked || (mine && i === shown.length - 1)) && <span className="px-2 text-[10px] opacity-70">{m.liked && '❤️ '}{mine && i === shown.length - 1 && (Date.parse(m.created_at) > Date.now() ? 'Scheduled' : m.seen_at ? 'Seen' : 'Sent')}</span>}
                  {picked === m.id && (
                    <div className="my-1 flex gap-4 rounded-2xl bg-[#262626] px-4 py-2 text-xs">
                      <button type="button" onClick={() => act('toggle_like', m.id)}>❤️</button>
                      <button type="button" onClick={() => { setReply(m.body.slice(0, 120)); setPicked(''); }}>Reply</button>
                      <button type="button" onClick={() => { navigator.clipboard?.writeText(m.body); setPicked(''); }}>Copy</button>
                      <button type="button" onClick={() => act('toggle_pin', m.id)}>Pin</button>
                      {mine && <button type="button" className="text-red-400" onClick={() => unsend(m.id)}>Unsend</button>}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {reply && <button type="button" className="mx-4 truncate text-left text-xs opacity-70" onClick={() => setReply('')}>Replying to: {reply} ✕</button>}
      {sheet === 'stickers' && <div className="grid grid-cols-3 gap-2 bg-[#121212] p-3">{stickers.map((s) => <button key={s} type="button" onClick={() => post('Sticker', { image: s })}><img src={s} alt="Sticker" /></button>)}</div>}
      {sheet === 'schedule' && (
        <div className="space-y-2 rounded-t-3xl bg-[#121212] p-4 text-center">
          <b className="text-sm">Schedule message</b>
          <button type="button" className="w-full rounded-xl bg-white/10 px-3 py-3" onClick={async () => { const v = await pickDate(later, true); if (v) setLater(v); }}>{later ? later.replace('T', ' ') : '📅 Choose date and time'}</button>
          <p className="text-xs opacity-60">Choose a time, type your message and press send.</p>
          <button data-back type="button" className="text-sm font-bold text-blue-400" onClick={() => setSheet('')}>Done</button>
        </div>
      )}
      <div className="m-3 flex items-center gap-3 rounded-full bg-[#262626] p-1.5 pr-4">
        <label className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black"><Camera className="h-5 w-5" /><input type="file" accept="image/*" capture="environment" hidden onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ''; }} /></label>
        <input className="min-w-0 flex-1 bg-transparent text-[15px] outline-none" placeholder={later ? 'Scheduled message...' : 'Message...'} value={text} onChange={(e) => { setText(e.target.value); typingCh.current?.send({ type: 'broadcast', event: 'typing', payload: {} }); }} />
        {text.trim() ? (
          <button type="button" aria-label="Send" className="rounded-full bg-black px-4 py-2" onClick={send}
            onPointerDown={() => { hold.current = window.setTimeout(() => setSheet('schedule'), 600); }} onPointerUp={() => clearTimeout(hold.current)}><Send className="h-5 w-5" /></button>
        ) : (
          <>
            <button type="button" aria-label="Voice" onClick={record}>{rec ? <Square /> : <Mic />}</button>
            <label aria-label="Gallery"><ImageIcon /><input type="file" accept="image/*" hidden onChange={(e) => { photo(e.target.files?.[0]); e.target.value = ''; }} /></label>
            <button type="button" aria-label="Stickers" onClick={() => setSheet(sheet === 'stickers' ? '' : 'stickers')}><Smile /></button>
          </>
        )}
        <button type="button" aria-label="Schedule" onClick={() => setSheet(sheet === 'schedule' ? '' : 'schedule')}><Plus /></button>
      </div>
    </div>
  );
}
