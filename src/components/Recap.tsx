import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Friend } from './Friends';

const CHALLENGES = 'Send one old photo and tell its story.|Call and talk for 15 minutes with no other apps.|Each share three things you like about the other.|Teach each other something new.|Cook or order the same food and compare.|Write a time capsule letter for next year.|Play three games and keep score.|Ask five deep questions, one a day.|Make a list of places to visit.|Say thank you for something small every day.'.split('|');

export function Recap({ friend }: { friend: Friend }) {
  const [counts, setCounts] = useState<number[] | null>(null);
  const week = Math.floor((Date.now() / 86400000 + 3) / 7);
  useEffect(() => {
    const id = friend.user_id;
    const both = `sender.eq.${id},receiver.eq.${id}`;
    const count = (table: string) => supabase!.from(table).select('*', { count: 'exact', head: true });
    Promise.all([
      count('messages').or(both),
      count('messages').or(both).not('image', 'is', null),
      count('messages').or(both).eq('is_question', true),
      count('together').or(`owner.eq.${id},friend.eq.${id}`).neq('kind', 'mood'),
    ]).then((all) => setCounts(all.map((r) => r.count || 0)));
  }, [friend.user_id]);
  return (
    <div className="space-y-3">
      <div className="glass-card rounded-3xl p-4">
        <p className="text-xs opacity-60">This week's challenge</p>
        <b>{CHALLENGES[week % CHALLENGES.length]}</b>
      </div>
      <div className="grid grid-cols-2 gap-3 text-center">
        {['Messages', 'Photos', 'Questions shared', 'Things saved together'].map((label, i) => (
          <div key={label} className="glass-card rounded-3xl py-5">
            <p className="text-3xl font-bold">{counts ? counts[i] : '…'}</p>
            <p className="text-xs opacity-60">{label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
