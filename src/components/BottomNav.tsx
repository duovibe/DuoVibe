import { Home, Gamepad2, Send, Users } from 'lucide-react';
import { haptics } from '../lib/haptics';
import { useAuth } from '../context/AuthContext';
import { Photo } from './Extras';
import type { TabId } from '../types';

interface BottomNavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
  hasActiveRoom?: boolean;
}

const ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'questions', label: 'Ask', icon: Send },
  { id: 'room', label: 'Room', icon: Users },
  { id: 'profile', label: 'You', icon: null },
] as const;

// Floating icon bar, like the newest social apps
export function BottomNav({ active, onChange, hasActiveRoom }: BottomNavProps) {
  const { user } = useAuth();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 px-4 pb-3 safe-pb">
      <div className="mx-auto flex max-w-md items-center justify-around rounded-full border border-white/10 bg-[#1b1622] p-1.5 shadow-2xl">
        {ITEMS.map(({ id, label, icon: Icon }) => {
          const on = active === id;
          return (
            <button key={id} type="button" aria-label={label}
              onClick={() => { haptics.light(); onChange(id); }}
              className={`relative flex h-12 flex-1 items-center justify-center rounded-full ${on ? 'bg-white/12 text-white' : 'text-[#c9bfd0]'}`}>
              {Icon ? (
                <Icon className="h-6 w-6" strokeWidth={on ? 2.6 : 1.8} />
              ) : (
                <span className={`rounded-full border-2 ${on ? 'border-white' : 'border-transparent'}`}>
                  <Photo id={user?.id || ''} fallback={user?.name?.slice(0, 1) || '🙂'} size="h-7 w-7" />
                </span>
              )}
              {id === 'room' && hasActiveRoom && <span className="absolute right-4 top-2 h-2 w-2 rounded-full bg-[#F5CDB8]" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
