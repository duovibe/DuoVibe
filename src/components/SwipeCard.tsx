import { motion, useMotionValue, useTransform, type PanInfo } from 'framer-motion';
import { Heart, Sparkles, Flame, ArrowRight } from 'lucide-react';
import { haptics } from '../lib/haptics';
import type { QuestionItem } from '../types';

interface SwipeCardProps {
  question: QuestionItem;
  isTop: boolean;
  stackIndex: number;
  isFavorite: boolean;
  leftLabel?: string;
  rightLabel?: string;
  onSwipeLeft: () => void;
  onSwipeRight: () => void;
}

const AUDIENCE_LABEL: Record<QuestionItem['audience'], string> = {
  'female-bff': 'Female Bestie',
  'male-bff': 'Male Bestie',
  couple: 'Couple Vibe',
  deep: 'Late Night Deep',
};

export function SwipeCard({
  question,
  isTop,
  stackIndex,
  isFavorite,
  leftLabel = 'NEXT',
  rightLabel = 'SAVE',
  onSwipeLeft,
  onSwipeRight,
}: SwipeCardProps) {
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-220, 0, 220], [-14, 0, 14]);
  const saveOpacity = useTransform(x, [25, 110], [0, 1]);
  const nextOpacity = useTransform(x, [-110, -25], [1, 0]);
  const cardGlow = useTransform(
    x,
    [-160, 0, 160],
    [
      '0 22px 50px -18px rgba(155, 91, 130, 0.35)',
      '0 22px 55px -20px rgba(0, 0, 0, 0.78)',
      '0 22px 55px -16px rgba(245, 205, 184, 0.42)',
    ],
  );

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    if (offset > 95 || velocity > 480) {
      haptics.success();
      onSwipeRight();
    } else if (offset < -95 || velocity < -480) {
      haptics.light();
      onSwipeLeft();
    }
  };

  const scaleTarget = 1 - stackIndex * 0.045;
  const yTarget = stackIndex * 14;
  const opacityTarget = Math.max(0, 1 - stackIndex * 0.24);

  return (
    <motion.div
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        boxShadow: isTop ? cardGlow : undefined,
        zIndex: 20 - stackIndex,
      }}
      initial={{ scale: 0.92, y: 26, opacity: 0 }}
      animate={{ scale: scaleTarget, y: yTarget, opacity: opacityTarget }}
      exit={{
        x: x.get() >= 0 ? 360 : -360,
        rotate: x.get() >= 0 ? 18 : -18,
        opacity: 0,
        transition: { duration: 0.24, ease: 'easeIn' },
      }}
      transition={{ type: 'spring', stiffness: 320, damping: 28 }}
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={isTop ? handleDragEnd : undefined}
      whileDrag={{ scale: 1.02 }}
      className={`glass-card absolute inset-0 flex flex-col justify-between rounded-[30px] p-6 select-none ${
        isTop ? 'cursor-grab active:cursor-grabbing touch-pan-y' : 'pointer-events-none'
      }`}
    >
      {/* Top gradient rim */}
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#F5CDB8]/50 to-transparent" />

      {/* Swipe stamp overlays */}
      {isTop && (
        <>
          <motion.div
            style={{ opacity: saveOpacity }}
            className="pointer-events-none absolute left-5 top-5 flex items-center gap-1.5 rounded-full border border-[#F5CDB8] bg-[#F5CDB8]/20 px-3.5 py-1 text-xs font-bold tracking-widest text-[#FCE4D6]"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            {rightLabel}
          </motion.div>
          <motion.div
            style={{ opacity: nextOpacity }}
            className="pointer-events-none absolute right-5 top-5 flex items-center gap-1.5 rounded-full border border-[#A997AE] bg-[#A997AE]/20 px-3.5 py-1 text-xs font-bold tracking-widest text-[#F0E6F2]"
          >
            {leftLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.div>
        </>
      )}

      {/* Meta badges */}
      <div className="flex items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-[#D98C8E]/18 border border-[#F5CDB8]/25 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F5CDB8]">
            {AUDIENCE_LABEL[question.audience]}
          </span>
          <span className="rounded-full bg-white/6 border border-white/10 px-2.5 py-1 text-[11px] font-medium text-[#D6C6D8]">
            {question.category}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {question.intensity === 'spicy' && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E07A84]/20 text-[#F4A6AE]">
              <Flame className="h-3.5 w-3.5" />
            </span>
          )}
          {question.isGenerated && (
            <span
              title="Freshly generated unlimited question"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5CDB8]/15 text-[#F5CDB8]"
            >
              <Sparkles className="h-3.5 w-3.5" />
            </span>
          )}
          {isFavorite && (
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5CDB8]/25 text-[#F5CDB8]">
              <Heart className="h-3.5 w-3.5 fill-current" />
            </span>
          )}
        </div>
      </div>

      {/* Question text */}
      <div className="my-auto py-4">
        <p className="font-display text-[26px] leading-[1.28] font-semibold tracking-tight text-[#FAF2EE]">
          {question.text}
        </p>
      </div>

      {/* Bottom gesture hint */}
      <div className="flex items-center justify-between border-t border-[#F5CDB8]/10 pt-4 text-[11px] font-medium text-[#B9A8B8]">
        <span>← Swipe left for next</span>
        <span className="text-[#F5CDB8]/90">Swipe right to save →</span>
      </div>
    </motion.div>
  );
}
