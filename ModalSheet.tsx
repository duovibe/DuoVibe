import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

interface ModalSheetProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ModalSheet({ open, title, subtitle, onClose, children }: ModalSheetProps) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/68 backdrop-blur-sm"
          />
          <motion.div
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.4 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 w-full max-w-md max-h-[88vh] flex flex-col rounded-t-[30px] sm:rounded-[30px] border border-[#F5CDB8]/18 bg-[#171120]/96 backdrop-blur-2xl shadow-2xl overflow-hidden"
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
            <div className="flex items-start justify-between px-5 pt-4 pb-3 border-b border-white/8">
              <div>
                <h3 className="font-display text-lg font-bold text-[#FAF2EE]">{title}</h3>
                {subtitle && <p className="mt-0.5 text-xs text-[#B9A8B8]">{subtitle}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/8 text-[#D7C7D8] hover:bg-white/14 active:scale-95 transition"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="scroll-y-smooth px-5 py-4 safe-pb">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
