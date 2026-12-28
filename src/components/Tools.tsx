import { useEffect, useState } from 'react';

const btn = 'rounded-xl rg-gradient px-6 py-3 text-sm font-bold text-[#1A0E16]';
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

const chooser = (label: string, options: string[]) =>
  function Chooser() {
    const [result, setResult] = useState('?');
    const [n, setN] = useState(0);
    return (
      <div className="space-y-6">
        <p key={n} className="pop text-4xl font-bold">{result}</p>
        <button type="button" className={btn} onClick={() => { setResult(pick(options)); setN(n + 1); }}>{label}</button>
      </div>
    );
  };

function Timer() {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!left) return;
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="space-y-6">
      <p className="text-5xl font-bold">{left}s</p>
      <div className="flex justify-center gap-2">
        {[10, 30, 60].map((s) => <button key={s} type="button" className={btn} onClick={() => setLeft(s)}>{s}s</button>)}
      </div>
    </div>
  );
}

export const TOOLS = {
  '🪙 Coin Toss': chooser('Toss', ['Heads', 'Tails']),
  '🎲 Dice Roll': chooser('Roll', ['1', '2', '3', '4', '5', '6']),
  '🤔 Yes Or No': chooser('Decide', ['Yes', 'No', 'Ask again later', 'Definitely', 'Not today']),
  '👆 Who Goes First': chooser('Choose', ['Me', 'You']),
  '🍽️ What To Eat': chooser('Pick food', ['Dosa', 'Biryani', 'Pizza', 'Noodles', 'Idli', 'Sandwich', 'Fried rice', 'Ice cream']),
  '⏱️ Speed Timer': Timer,
};
