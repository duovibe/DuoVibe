import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastProps {
  toast: ToastMessage | null;
}

export function Toast({ toast }: ToastProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100] flex justify-center px-4 safe-pt">
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -18, scale: 0.94 }}
            animate={{ opacity: 1, y: 8, scale: 1 }}
            exit={{ opacity: 0, y: -14, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28 }}
            className="glass-card flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-medium text-[#FAF2EE] shadow-2xl"
          >
            {toast.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-[#F5CDB8] shrink-0" />
            ) : toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 text-[#F28482] shrink-0" />
            ) : (
              <Sparkles className="h-4 w-4 text-[#E2A198] shrink-0" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
