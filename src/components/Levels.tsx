import { useState } from 'react';

interface Stats { gamesPlayed: number; questionsSwiped: number; streakCount: number; matchesWon: number }

export function Levels({ stats }: { stats: Stats }) {
  const xp = stats.gamesPlayed * 20 + stats.questionsSwiped * 2 + stats.streakCount * 10 + stats.matchesWon * 15;
  const level = Math.floor(xp / 100) + 1;
  const badges = [
    { icon: '💬', name: 'Talker', done: stats.questionsSwiped >= 50 },
    { icon: '🎮', name: 'Player', done: stats.gamesPlayed >= 5 },
    { icon: '🔥', name: 'On fire', done: stats.streakCount >= 7 },
    { icon: '🏆', name: 'Winner', done: stats.matchesWon >= 3 },
  ];
  return (
    <div className="glass-card rounded-[24px] p-4 space-y-3 text-center">
      <b>Level {level}</b>
      <div className="h-3 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rg-gradient transition-all duration-700" style={{ width: `${xp % 100}%` }} />
      </div>
      <p className="text-xs opacity-70">{100 - (xp % 100)} XP to the next level</p>
      <div className="grid grid-cols-4 gap-2">
        {badges.map((b) => (
          <div key={b.name} className={`glass-soft rounded-xl py-2 ${b.done ? '' : 'opacity-30 grayscale'}`}>
            <div className="text-2xl">{b.icon}</div>
            <div className="text-[10px]">{b.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SpecialDay() {
  const [date, setDate] = useState(localStorage.getItem('duovibe_day') || '');
  let days: number | null = null;
  if (date) {
    const [, month, day] = date.split('-').map(Number);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let next = new Date(today.getFullYear(), month - 1, day);
    if (next < today) next = new Date(today.getFullYear() + 1, month - 1, day);
    days = Math.round((next.getTime() - today.getTime()) / 86400000);
  }
  return (
    <div className="glass-card rounded-[24px] p-4 space-y-2 text-center">
      <b>🎂 Our Special Day</b>
      <p className="text-3xl font-bold">{days === null ? 'Pick a date' : days === 0 ? 'Today! 🎉' : `${days} days to go`}</p>
      <input type="date" className="velvet-input rounded-xl px-3 py-2 text-sm" value={date}
        onChange={(e) => { setDate(e.target.value); localStorage.setItem('duovibe_day', e.target.value); }} />
    </div>
  );
}
