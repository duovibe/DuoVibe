// Original DuoVibe artwork: one drawing for each kind of game
const ART: [RegExp, string][] = [
  [/tic/i, 'M24 10v44M40 10v44M10 24h44M10 40h44'],
  [/memory|lucky|odd one/i, 'M12 18h24v34H12zM26 12h26v34H40'],
  [/tap|balance/i, 'M32 10v10M16 18l8 8M48 18l-8 8M26 54V32a6 6 0 0112 0v10l10 4v8'],
  [/reaction|rapid|speed|blitz/i, 'M36 6L16 36h14l-4 22 22-32H34z'],
  [/math|count|rank/i, 'M12 52V34h10v18M27 52V18h10v34M42 52V26h10v26'],
  [/word|alphabet|rhyme|backwards|finish/i, 'M10 50L22 14l12 36M15 38h14M40 30h14M47 30v22'],
  [/rock|silent|act|mimic/i, 'M20 34V18a4 4 0 018 0v12-18a4 4 0 018 0v18-15a4 4 0 018 0v23c0 24-28 22-32 6l-6-12c4-4 8-2 12 4'],
  [/wheel|dice|dare/i, 'M32 8a24 24 0 100 48 24 24 0 000-48zM32 8v48M8 32h48M15 15l34 34M49 15L15 49'],
  [/hum|emoji|movie|rhythm/i, 'M24 46V14l26-6v32M24 46a7 6 0 11-7-6 7 6 0 017 6zM50 40a7 6 0 11-7-6 7 6 0 017 6z'],
  [/draw|invent|chef/i, 'M10 54l4-14 30-30 10 10-30 30zM38 16l10 10'],
  [/story|news|memory lane|who said/i, 'M32 16C24 9 14 10 8 13v38c8-3 17-2 24 4 7-6 16-7 24-4V13c-6-3-16-4-24 3zv39'],
  [/truth|riddle|would|guess|interview|hot/i, 'M22 22c0-16 24-14 22 0-1 9-12 8-12 20M32 52v2'],
];
const STAR = 'M32 8l7 16 17 2-13 12 4 17-15-9-15 9 4-17L8 26l17-2z';
const HUES = [345, 18, 265, 195, 158, 35, 225, 300];

export function GameArt({ name }: { name: string }) {
  const hash = [...name].reduce((n, c) => n + c.charCodeAt(0), 0);
  const hue = HUES[hash % HUES.length];
  const path = ART.find(([match]) => match.test(name))?.[1] || STAR;
  return (
    <span className="mx-auto block h-16 w-16 rounded-[22px]" style={{ background: `linear-gradient(140deg, hsl(${hue} 65% 62%), hsl(${hue + 40} 55% 32%))` }}>
      <svg viewBox="0 0 64 64" className="h-full w-full p-1.5" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx={10 + (hash % 44)} cy="6" r="14" fill="#fff" opacity="0.14" stroke="none" />
        <path d={path} />
      </svg>
    </span>
  );
}
