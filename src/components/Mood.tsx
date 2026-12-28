import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { Friends, type Friend } from './Friends';

const MOODS = ['Happy', 'Calm', 'Excited', 'Tired', 'Sad', 'Stressed', 'Missing you'];

export function MoodCheck() {
  const { user } = useAuth();
  const [friend, setFriend] = useState<Friend | null>(null);
  const [mine, setMine] = useState('');
  const [theirs, setTheirs] = useState('');
  const [status, setStatus] = useState('');

  const load = useCallback(async () => {
    if (!supabase || !user || !friend) return;
    const since = new Date(Date.now() - 86400000).toISOString();
    const { data } = await supabase.from('together').select('owner,friend,body').eq('kind', 'mood').gte('created_at', since)
      .or(`owner.eq.${friend.user_id},friend.eq.${friend.user_id}`).order('created_at', { ascending: false });
    setMine(data?.find((r) => r.owner === user.id)?.body || '');
    setTheirs(data?.find((r) => r.owner === friend.user_id)?.body || '');
  }, [user?.id, friend?.user_id]);
  useEffect(() => { load(); }, [load]);

  const share = async (mood: string) => {
    if (!supabase || !user || !friend) return;
    const { error } = await supabase.from('together').insert({ owner: user.id, friend: friend.user_id, kind: 'mood', body: mood });
    setStatus(error ? error.message : '');
    if (!error) setMine(mood);
  };

  return (
    <div className="glass-card rounded-3xl p-4 space-y-2">
      <b>How are you feeling?</b>
      <Friends friend={friend} onSelect={setFriend} onNotify={setStatus} />
      {friend && (
        <>
          <p className="text-sm">{friend.name}: <b>{theirs || 'not shared today'}</b></p>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button key={m} type="button" className={`rounded-full px-3 py-1.5 text-xs font-bold ${mine === m ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`} onClick={() => share(m)}>{m}</button>
            ))}
          </div>
        </>
      )}
      {status && <p className="text-xs opacity-70">{status}</p>}
    </div>
  );
}
