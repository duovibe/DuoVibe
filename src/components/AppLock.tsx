import { confirmBox } from '../lib/dialog';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../lib/supabase';

export function AppLock() {
  const [locked, setLocked] = useState(() => Boolean(localStorage.getItem('app_pin')));
  const [pin, setPin] = useState('');
  useEffect(() => {
    let left = 0;
    // lock again after 30 seconds away from the app
    const check = () => {
      if (document.hidden) left = Date.now();
      else if (left && Date.now() - left > 30000 && localStorage.getItem('app_pin')) setLocked(true);
    };
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, []);
  if (!locked) return null;
  const type = (v: string) => {
    if (v === localStorage.getItem('app_pin')) { setLocked(false); setPin(''); } else setPin(v);
  };
  const forgot = async () => {
    if (!(await confirmBox('Sign out and remove the PIN?'))) return;
    localStorage.removeItem('app_pin');
    await supabase?.auth.signOut();
    window.location.reload();
  };
  return createPortal(
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-4 bg-[#07060d] p-8">
      <b className="text-2xl">Enter your PIN</b>
      <p className="text-3xl tracking-[12px]">{'●'.repeat(pin.length) + '○'.repeat(4 - pin.length)}</p>
      <div className="grid w-64 grid-cols-3 gap-3">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((k, i) => (
          <button key={i} type="button" disabled={!k} className={`h-16 rounded-full text-2xl font-bold ${k ? 'glass-soft' : ''}`}
            onClick={() => type(k === '⌫' ? pin.slice(0, -1) : (pin.length === 4 ? k : pin + k))}>{k}</button>
        ))}
      </div>
      <p className="text-sm">{pin.length === 4 ? 'Wrong PIN' : ' '}</p>
      <button type="button" className="text-xs underline opacity-60" onClick={forgot}>Forgot PIN?</button>
    </div>,
    document.body,
  );
}
