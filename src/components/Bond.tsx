import { createPortal } from 'react-dom';
const BONDS = [
  { id: 'female-bff', label: '👭 Girl bestie' },
  { id: 'male-bff', label: '👬 Boy bestie' },
  { id: 'mixed-bff', label: '🤝 Girl & boy besties' },
  { id: 'couple', label: '💞 Partner' },
  { id: 'deep', label: '🌙 Deep talks' },
] as const;
export type BondId = (typeof BONDS)[number]['id'];

// The bond stays on this phone only. The other person cannot see it.
export const getBond = (friendId?: string) =>
  (localStorage.getItem(`duovibe_bond_${friendId || 'me'}`) || localStorage.getItem('duovibe_bond_me')) as BondId | null;

export function BondPicker({ full, friendId, value, onPick }: { full?: boolean; friendId?: string; value: BondId | null; onPick: (b: BondId) => void }) {
  const box = (
    <div className="glass-card rounded-[24px] p-4 space-y-2">
      <b>Choose your bond</b>
      <div className="grid grid-cols-2 gap-2">
        {BONDS.map((b) => (
          <button key={b.id} type="button" className={`rounded-xl px-2 py-3 text-sm font-bold ${value === b.id ? 'rg-gradient text-[#1A0E16]' : 'glass-soft'}`}
            onClick={() => { localStorage.setItem(`duovibe_bond_${friendId || 'me'}`, b.id); onPick(b.id); }}>
            {b.label}
          </button>
        ))}
      </div>
    </div>
  );
  // On the Ask tab the choice gets its own screen, so nothing overlaps
  return full
    ? createPortal(<div className="fixed inset-0 z-50 flex flex-col justify-center bg-[#07060d] p-5">{box}</div>, document.body)
    : box;
}
