import { motion } from 'framer-motion';
import { Home, Gamepad2, MessageCircleHeart, Users, UserRound } from 'lucide-react';
import { haptics } from '../lib/haptics';
import type { TabId } from '../types';

interface BottomNavProps {
  active: TabId;
  onChange: (tab: TabId) => void;
  hasActiveRoom?: boolean;
}

const ITEMS: Array<{ id: TabId; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'questions', label: 'Ask', icon: MessageCircleHeart },
  { id: 'room', label: 'Room', icon: Users },
  { id: 'profile', label: 'You', icon: UserRound },
];

export function BottomNav({ active, onChange, hasActiveRoom }: BottomNavProps) {
  return (
    <nav className="glass-nav fixed inset-x-0 bottom-0 z-40 safe-pb">
      <div className="mx-auto flex max-w-md items-center justify-around px-2 pt-2">
        {ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                haptics.light();
                onChange(item.id);
              }}
              className="relative flex flex-1 flex-col items-center gap-1 py-1.5 text-[11px] font-medium transition-colors"
            >
              {isActive && (
                <motion.div
                  layoutId="nav-active-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute -top-0.5 h-8 w-14 rounded-full bg-[#D98C8E]/18 border border-[#F5CDB8]/25"
                />
              )}
              <div className="relative flex items-center justify-center">
                <Icon
                  className={`h-5 w-5 transition-colors duration-200 ${
                    isActive ? 'text-[#F5CDB8]' : 'text-[#A997AE]'
                  }`}
                  strokeWidth={isActive ? 2.3 : 1.8}
                />
                {item.id === 'room' && hasActiveRoom && (
                  <span className="absolute -right-1 -top-0.5 h-2 w-2 rounded-full bg-[#F5CDB8] shadow-[0_0_8px_#F5CDB8]" />
                )}
              </div>
              <span
                className={`relative transition-colors ${
                  isActive ? 'text-[#FAF2EE]' : 'text-[#A997AE]'
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
