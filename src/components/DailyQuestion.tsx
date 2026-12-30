import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Friends, type Friend } from './Friends';

const QUESTIONS = [
  'What made you smile today?',
  'What is your favourite memory of us?',
  'Which food could you eat every day?',
  'Where should we travel together one day?',
  'What is something new you want to learn?',
  'Which song matches your mood today?',
  'What small thing do I do that you like?',
  'What was your dream job as a child?',
  'What are you proud of this week?',
  'Which movie could you watch again and again?',
  'What is one thing you want us to try this month?',
  'Who or what are you thankful for today?',
  'What is your idea of a perfect Sunday?',
  'What is a funny thing that happened to you?',
];

const answers = new Map<string, { mine: string; theirs: string }>();

export function DailyQuestion() {
  const { user } = useAuth();
  const [friend, setFriend] = useState<Friend | null>(null);
  const [answer, setAnswer] = useState('');
  const [status, setStatus] = useState('');
  // Same question on both phones, changes at midnight
  const now = new Date();
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  const question = QUESTIONS[day % QUESTIONS.length];

  const date = new Date(day * 86400000).toISOString().slice(0, 10);
  const key = `${user?.id}|${date}|${friend?.user_id}`;
  const [mine, setMine] = useState(() => answers.get(key)?.mine || '');
  const [theirs, setTheirs] = useState(() => answers.get(key)?.theirs || '');

  const load = useCallback(async () => {
    if (!supabase || !user || user.isDemo) return;
    const { data } = await supabase.from('daily_answers').select('user_id,answer').eq('day', date);
    if (!data) return;
    const next = {
      mine: data.find((r) => r.user_id === user.id)?.answer || '',
      theirs: data.find((r) => r.user_id === friend?.user_id)?.answer || '',
    };
    answers.set(key, next);
    setMine(next.mine);
    setTheirs(next.theirs);
  }, [user?.id, friend?.user_id, date]);

  useEffect(() => {
    const saved = answers.get(key);
    if (saved) { setMine(saved.mine); setTheirs(saved.theirs); }
    load();
  }, [load]);

  const [memories, setMemories] = useState<{ day: string; user_id: string; answer: string }[]>([]);
  const showMemories = async () => {
    if (!supabase || !user) return;
    const ids = friend ? [user.id, friend.user_id] : [user.id];
    const { data } = await supabase.from('daily_answers').select('day,user_id,answer')
      .in('user_id', ids).order('day', { ascending: false }).limit(20);
    setMemories(data || []);
    if (!data?.length) setStatus('No memories yet');
  };

  const send = async () => {
    if (!supabase || !user || !answer.trim()) return;
    const { error } = await supabase.from('daily_answers')
      .insert({ user_id: user.id, day: date, answer: answer.trim().slice(0, 500) });
    setStatus(error ? error.message : 'Answer locked in');
    if (!error) load();
  };

  return (
    <div className="glass-card rounded-[24px] p-4 space-y-3">
      <b>Today's Question</b>
      <p className="text-sm">{question}</p>
      <Friends friend={friend} onSelect={setFriend} onNotify={(m) => setStatus(m)} />
      {!mine ? (
        <div className="flex gap-2">
          <input className="velvet-input min-w-0 flex-1 rounded-xl px-3 py-2 text-sm" placeholder="Answer to see theirs..." value={answer} onChange={(e) => setAnswer(e.target.value)} />
          <button type="button" className="rounded-xl rg-gradient px-4 py-2 text-xs font-bold text-[#1A0E16]" onClick={send}>Lock in</button>
        </div>
      ) : (
        <div className="space-y-1 text-sm">
          <p>You: {mine}</p>
          {friend && <p>{friend.name}: {theirs || 'not answered yet'}</p>}
          <button type="button" className="text-xs underline opacity-70" onClick={load}>Refresh</button>
        </div>
      )}
      <button type="button" className="text-xs underline opacity-70" onClick={showMemories}>Our memories</button>
      {memories.map((m) => (
        <div key={m.day + m.user_id} className={`rounded-3xl p-3 text-sm ${m.user_id === user?.id ? 'ml-6 rg-gradient text-[#1A0E16]' : 'mr-6 bg-white/10'}`}>
          <p className="text-[10px] font-bold uppercase opacity-60">{m.day} · {m.user_id === user?.id ? 'You' : friend?.name}</p>
          <p className="text-xs opacity-70">{QUESTIONS[(Date.parse(m.day) / 86400000) % QUESTIONS.length]}</p>
          <p className="font-bold">{m.answer}</p>
          {m.user_id === user?.id && <button type="button" className="text-[10px] underline" onClick={async () => { await supabase!.from('daily_answers').delete().eq('user_id', m.user_id).eq('day', m.day); showMemories(); load(); }}>Delete</button>}
        </div>
      ))}
      {status && <p className="text-xs opacity-70">{status}</p>}
    </div>
  );
}
