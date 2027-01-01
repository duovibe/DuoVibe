import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import type { Friend } from './Friends';

// x, y, speed x, speed y, kind (0 first colour, 1 second, 2 queen, 3 striker), pocketed
interface C { x: number; y: number; vx: number; vy: number; k: number; out: boolean }
const SKINS: Record<string, string[]> = { Classic: ['#f7ead2', '#222', '#d32f4a', '#3b82f6'], Neon: ['#22d3ee', '#f472b6', '#facc15', '#a3e635'], Candy: ['#fda4af', '#86efac', '#c084fc', '#fbbf24'], Royal: ['#fbbf24', '#4c1d95', '#dc2626', '#f8fafc'] };
const POCKETS = [[22, 22], [378, 22], [22, 378], [378, 378]];
const coin = (x: number, y: number, k: number): C => ({ x, y, vx: 0, vy: 0, k, out: false });
const rack = () => [coin(200, 200, 2), ...Array.from({ length: 6 }, (_, i) => coin(200 + 21 * Math.cos((i * Math.PI) / 3), 200 + 21 * Math.sin((i * Math.PI) / 3), i % 2)), ...Array.from({ length: 12 }, (_, i) => coin(200 + 42 * Math.cos((i * Math.PI) / 6), 200 + 42 * Math.sin((i * Math.PI) / 6), (i + Math.floor(i / 2)) % 2))];
// side 0 bottom, 1 right, 2 top, 3 left
const base = (side: number, t: number) => (side === 0 ? [t, 320] : side === 2 ? [t, 80] : side === 1 ? [320, t] : [80, t]);
const NAMES = ['Bottom', 'Right', 'Top', 'Left'];

export function Carrom({ friend }: { friend?: Friend }) {
  const { user } = useAuth();
  const online = Boolean(friend);
  const mySide = online && user!.id > friend!.user_id ? 2 : 0;
  const [mode, setMode] = useState<'2' | '4' | 'robot'>(online ? '2' : 'robot');
  const [skin, setSkin] = useState(() => localStorage.getItem('duovibe_carrom') || 'Classic');
  const [slide, setSlide] = useState(200);
  const [note, setNote] = useState('Drag back on the board and release to shoot');
  const [, redraw] = useState(0);
  const canvas = useRef<HTMLCanvasElement>(null);
  const channel = useRef<any>(null);
  const game = useRef({ coins: rack(), striker: null as C | null, turn: 0, score: [0, 0], moving: false, got: [] as number[], aim: null as null | number[], from: null as null | number[] });
  const g = game.current;
  const team = (side: number) => (mode === '4' && !online ? side % 2 : side === 0 ? 0 : 1);

  const draw = () => {
    const x = canvas.current?.getContext('2d');
    if (!x) return;
    const colours = SKINS[skin];
    const dot = (cx: number, cy: number, r: number, fill: string) => { x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fillStyle = fill; x.fill(); };
    x.fillStyle = '#6b3f23'; x.fillRect(0, 0, 400, 400);
    x.fillStyle = '#e8c48f'; x.fillRect(12, 12, 376, 376);
    x.strokeStyle = '#8a5a32'; x.lineWidth = 2;
    [0, 1, 2, 3].forEach((s) => { const [a, b] = base(s, 100); const [c, d] = base(s, 300); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); });
    x.beginPath(); x.arc(200, 200, 55, 0, 7); x.stroke();
    POCKETS.forEach(([px, py]) => dot(px, py, 20, '#1d120c'));
    g.coins.forEach((c) => { if (!c.out) { dot(c.x, c.y, 10, colours[c.k]); x.strokeStyle = '#0006'; x.stroke(); } });
    const [sx, sy] = base(g.turn, slide);
    const s = g.striker || coin(sx, sy, 3);
    if (!s.out) { dot(s.x, s.y, 15, colours[3]); dot(s.x, s.y, 7, '#fff8'); }
    if (g.aim) { x.strokeStyle = '#fff'; x.setLineDash([6, 6]); x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx + g.aim[0] * 9, sy + g.aim[1] * 9); x.stroke(); x.setLineDash([]); }
  };

  const step = () => {
    const all = [...g.coins, g.striker!].filter((c) => !c.out);
    for (let n = 0; n < 4; n++) {
      all.forEach((c) => {
        if (c.out) return;
        c.x += c.vx / 4; c.y += c.vy / 4;
        if (POCKETS.some(([px, py]) => (c.x - px) ** 2 + (c.y - py) ** 2 < 500)) { c.out = true; c.vx = c.vy = 0; g.got.push(c.k); return; }
        const r = c.k === 3 ? 15 : 10;
        if (c.x < 12 + r || c.x > 388 - r) { c.vx *= -0.8; c.x = Math.max(12 + r, Math.min(388 - r, c.x)); }
        if (c.y < 12 + r || c.y > 388 - r) { c.vy *= -0.8; c.y = Math.max(12 + r, Math.min(388 - r, c.y)); }
      });
      for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j];
        if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy), min = (a.k === 3 ? 15 : 10) + (b.k === 3 ? 15 : 10);
        if (d >= min || d === 0) continue;
        const nx = dx / d, ny = dy / d, ma = a.k === 3 ? 1.6 : 1, mb = b.k === 3 ? 1.6 : 1, gap = (min - d) / 2;
        a.x -= nx * gap; a.y -= ny * gap; b.x += nx * gap; b.y += ny * gap;
        const v = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (v <= 0) continue;
        const p = (1.9 * v) / (ma + mb);
        a.vx -= p * mb * nx; a.vy -= p * mb * ny; b.vx += p * ma * nx; b.vy += p * ma * ny;
      }
    }
    all.forEach((c) => { c.vx *= 0.98; c.vy *= 0.98; if (c.vx * c.vx + c.vy * c.vy < 0.01) c.vx = c.vy = 0; });
    return all.some((c) => !c.out && (c.vx || c.vy));
  };

  const finish = () => {
    const mine = team(g.turn);
    const foul = g.got.includes(3);
    g.score[mine] += g.got.includes(2) && !foul ? 3 : 0;
    if (foul) { const back = g.coins.find((c) => c.out && c.k === mine); if (back) Object.assign(back, coin(200, 200, mine)); }
    const winner = [0, 1].find((t) => g.coins.every((c) => c.k !== t || c.out));
    const again = !foul && g.got.includes(mine);
    if (!again) g.turn = mode === '4' && !online ? (g.turn + 1) % 4 : g.turn === 0 ? 2 : 0;
    g.striker = null; g.moving = false; g.got = [];
    setNote(winner !== undefined ? `${winner === 0 ? 'First' : 'Second'} colour wins! 🎉` : foul ? 'Foul! One coin comes back' : again ? 'Nice! Shoot again' : `${NAMES[g.turn]} player's turn`);
    setSlide(200); redraw((n) => n + 1);
  };

  const shoot = (vx: number, vy: number, at: number, share = true) => {
    if (g.moving) return;
    if (online && share) channel.current?.send({ type: 'broadcast', event: 'shot', payload: { vx, vy, at, coins: g.coins, turn: g.turn, score: g.score } });
    const [sx, sy] = base(g.turn, at);
    g.striker = { ...coin(sx, sy, 3), vx, vy };
    g.moving = true;
    const run = () => { const more = step(); draw(); if (more) requestAnimationFrame(run); else finish(); };
    requestAnimationFrame(run);
  };
  const shootRef = useRef(shoot);
  shootRef.current = shoot;

  useEffect(draw);
  useEffect(() => {
    if (!online) return;
    const ch = supabase!.channel(`carrom-${[user!.id, friend!.user_id].sort().join('-')}`)
      .on('broadcast', { event: 'shot' }, ({ payload: p }) => { g.coins = p.coins; g.turn = p.turn; g.score = p.score; g.moving = false; shootRef.current(p.vx, p.vy, p.at, false); })
      .subscribe();
    channel.current = ch;
    return () => { supabase!.removeChannel(ch); };
  }, [friend?.user_id]);

  // the robot aims just behind one of its coins, towards a pocket, with a little error
  useEffect(() => {
    if (mode !== 'robot' || g.turn !== 2 || g.moving) return;
    const t = setTimeout(() => {
      let best = { score: -2, vx: 0, vy: 10, at: 200 };
      g.coins.filter((c) => !c.out && c.k === 1).forEach((c) => POCKETS.forEach(([px, py]) => {
        const len = Math.hypot(px - c.x, py - c.y), ux = (px - c.x) / len, uy = (py - c.y) / len;
        [100, 150, 200, 250, 300].forEach((at) => {
          const [sx, sy] = base(2, at), dx = c.x - ux * 24 - sx, dy = c.y - uy * 24 - sy, d = Math.hypot(dx, dy);
          const score = (dx * ux + dy * uy) / d - len / 2000;
          if (dy > 0 && score > best.score) best = { score, vx: (dx / d) * 12, vy: (dy / d) * 12, at };
        });
      }));
      shootRef.current(best.vx + Math.random() - 0.5, best.vy, best.at);
    }, 900);
    return () => clearTimeout(t);
  });

  const point = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = canvas.current!.getBoundingClientRect();
    return [((e.clientX - r.left) * 400) / r.width, ((e.clientY - r.top) * 400) / r.height];
  };
  const allowed = !g.moving && (!online || g.turn === mySide) && !(mode === 'robot' && g.turn === 2);
  const restart = (m = mode) => { Object.assign(g, { coins: rack(), striker: null, turn: 0, score: [0, 0], moving: false, got: [], aim: null }); setMode(m); setNote('New game'); redraw((n) => n + 1); };
  const left = (t: number) => g.coins.filter((c) => c.k === t && !c.out).length;
  const chip = (on: boolean) => `rounded-full px-3 py-2 text-xs font-bold ${on ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`;

  return (
    <div className="space-y-3 text-center" data-noswipe>
      {!online && <div className="flex justify-center gap-2">{([['robot', '🤖 Robot'], ['2', '2 players'], ['4', '4 players']] as const).map(([id, label]) => <button key={id} type="button" className={chip(mode === id)} onClick={() => restart(id)}>{label}</button>)}</div>}
      <p className="text-sm font-bold">{note}</p>
      <p className="text-xs">First: {left(0)} left (+{g.score[0]}) · Second: {left(1)} left (+{g.score[1]})</p>
      <canvas ref={canvas} width={400} height={400} className="w-full touch-none rounded-2xl" style={{ transform: mySide === 2 ? 'rotate(180deg)' : undefined }}
        onPointerDown={(e) => { if (allowed) { g.from = point(e); e.currentTarget.setPointerCapture(e.pointerId); } }}
        onPointerMove={(e) => {
          if (!g.from) return;
          const [x, y] = point(e);
          let vx = (g.from[0] - x) / 7, vy = (g.from[1] - y) / 7;
          const v = Math.hypot(vx, vy);
          if (v > 16) { vx *= 16 / v; vy *= 16 / v; }
          g.aim = [vx, vy]; draw();
        }}
        onPointerUp={() => { const aim = g.aim; g.aim = g.from = null; if (aim && Math.hypot(aim[0], aim[1]) > 1.5) shoot(aim[0], aim[1], slide); else draw(); }} />
      <input type="range" min={100} max={300} value={slide} disabled={!allowed} aria-label="Move striker" className="w-full" onChange={(e) => setSlide(Number(e.target.value))} />
      <div className="flex justify-center gap-2">{Object.keys(SKINS).map((s) => <button key={s} type="button" className={chip(skin === s)} onClick={() => { setSkin(s); localStorage.setItem('duovibe_carrom', s); }}>{s}</button>)}</div>
      <button type="button" className="text-xs underline" onClick={() => restart()}>New game</button>
    </div>
  );
}
