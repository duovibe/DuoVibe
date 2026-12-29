import { askPin, confirmBox } from '../lib/dialog';
import { useState } from 'react';
import { supabase } from '../lib/supabase';

const get = (k: string, d: string) => localStorage.getItem(`duovibe_${k}`) || d;
const apply = () => {
  document.documentElement.dataset.mode = get('mode', 'dusk');
  document.documentElement.dataset.accent = get('accent', 'neon');
  document.documentElement.dataset.motion = get('motion', 'on');
};
apply();

export function Settings({ onNotify }: { onNotify: (m: string, t?: 'success') => void }) {
  const [, redraw] = useState(0);
  const set = (k: string, v: string) => {
    localStorage.setItem(`duovibe_${k}`, v);
    apply();
    redraw((n) => n + 1);
  };
  const clear = async (table: string, column: string, what: string) => {
    if (!supabase || !(await confirmBox(`Delete ${what}? This cannot be undone.`))) return;
    const { data } = await supabase.auth.getUser();
    if (!data.user) return;
    const { error } = await supabase.from(table).delete().eq(column, data.user.id);
    onNotify(error ? error.message : 'Cleared', 'success');
  };
  const chip = (on: boolean) => `rounded-xl px-3 py-2 text-xs font-bold ${on ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`;
  return (
    <div className="glass-card rounded-[24px] p-4 space-y-3 text-sm">
      <b>⚙️ Settings</b>
      <details open>
        <summary className="py-2">🌗 Appearance</summary>
        <div className="flex gap-2">
          {[['dusk', 'Classic'], ['mocha', 'Mocha'], ['navy', 'Navy'], ['light', 'Light']].map(([id, name]) => (
            <button key={id} type="button" className={chip(get('mode', 'dusk') === id)} onClick={() => set('mode', id)}>{name}</button>
          ))}
        </div>
      </details>
      <details>
        <summary className="py-2">✨ Animations</summary>
        <div className="flex gap-2">
          {['on', 'off'].map((v) => (
            <button key={v} type="button" className={chip(get('motion', 'on') === v)} onClick={() => set('motion', v)}>{v.toUpperCase()}</button>
          ))}
        </div>
      </details>
      <details>
        <summary className="py-2">👀 Seen receipts</summary>
        <div className="flex gap-2">
          {['on', 'off'].map((v) => (
            <button key={v} type="button" className={chip(get('receipts', 'on') === v)} onClick={() => set('receipts', v)}>{v.toUpperCase()}</button>
          ))}
        </div>
      </details>
      <details>
        <summary className="py-2">📳 Message vibration</summary>
        <div className="flex gap-2">
          {['on', 'off'].map((v) => (
            <button key={v} type="button" className={chip(get('vibrate', 'on') === v)} onClick={() => set('vibrate', v)}>{v.toUpperCase()}</button>
          ))}
        </div>
      </details>
      <details>
        <summary className="py-2">❓ Questions</summary>
        <button type="button" className={chip(false)} onClick={() => { localStorage.removeItem('duovibe_seen'); onNotify('Question history cleared', 'success'); }}>Show old questions again</button>
      </details>
      <details>
        <summary className="py-2">🗑️ Clear saved data</summary>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={chip(false)} onClick={() => clear('special_days', 'owner', 'the special days you added')}>Special days</button>
          <button type="button" className={chip(false)} onClick={() => clear('messages', 'sender', 'the messages you sent')}>My sent messages</button>
        </div>
      </details>
      <details>
        <summary className="py-2">🔐 App lock</summary>
        <div className="flex gap-2">
          <button type="button" className={chip(false)} onClick={async () => {
            const pin = (await askPin('Choose a 4-digit PIN')) || '';
            if (/^\d{4}$/.test(pin)) { localStorage.setItem('app_pin', pin); onNotify('App lock is on', 'success'); }
            else if (pin) onNotify('Use exactly 4 numbers');
          }}>Set PIN</button>
          <button type="button" className={chip(false)} onClick={() => { localStorage.removeItem('app_pin'); onNotify('App lock is off', 'success'); }}>Turn off</button>
        </div>
      </details>
      <details>
        <summary className="py-2">🔒 Privacy</summary>
        <p className="text-xs opacity-70">Your bond choice stays on this phone. Your code is hidden until you tap it.</p>
      </details>
    </div>
  );
}
