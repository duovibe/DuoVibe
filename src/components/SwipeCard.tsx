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
  'mixed-bff': 'Girl & Boy Besties',
};

const CATEGORY_BORDER: Record<QuestionItem['category'], string> = {
  Fun: 'rgba(245, 205, 184, 0.28)',
  Deep: 'rgba(196, 165, 224, 0.30)',
  Flirty: 'rgba(232, 132, 152, 0.36)',
  Memories: 'rgba(245, 218, 178, 0.30)',
  'Hot Takes': 'rgba(235, 148, 132, 0.32)',
  Dreams: 'rgba(186, 198, 240, 0.28)',
  Childhood: 'rgba(242, 196, 174, 0.28)',
  Secret: 'rgba(218, 128, 156, 0.36)',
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
  const rotate = useTransform(x, [-220, 0, 220], [-13, 0, 13]);
  const saveOpacity = useTransform(x, [25, 110], [0, 1]);
  const nextOpacity = useTransform(x, [-110, -25], [1, 0]);

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const offset = info.offset.x;
    const velocity = info.velocity.x;
    if (offset > 90 || velocity > 460) {
      haptics.success();
      onSwipeRight();
    } else if (offset < -90 || velocity < -460) {
      haptics.light();
      onSwipeLeft();
    }
  };

  const scaleTarget = 1 - stackIndex * 0.045;
  const yTarget = stackIndex * 14;
  const opacityTarget = isTop ? 1 : Math.max(0.5, 0.85 - stackIndex * 0.2);

  return (
    <motion.div
      style={{
        x: isTop ? x : 0,
        rotate: isTop ? rotate : 0,
        zIndex: 20 - stackIndex,
        borderColor: isTop ? CATEGORY_BORDER[question.category] : 'rgba(245, 205, 184, 0.14)',
        background: isTop
          ? 'linear-gradient(155deg, #24182E 0%, #191121 55%, #120C18 100%)'
          : 'linear-gradient(155deg, #1D1325 0%, #130D1A 100%)',
        willChange: isTop ? 'transform' : 'auto',
      }}
      initial={{ scale: 0.94, y: 20, opacity: 0 }}
      animate={{ scale: scaleTarget, y: yTarget, opacity: opacityTarget }}
      exit={{
        x: x.get() >= 0 ? 360 : -360,
        rotate: x.get() >= 0 ? 16 : -16,
        opacity: 0,
        transition: { duration: 0.2, ease: 'easeIn' },
      }}
      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
      data-noswipe
      drag={isTop ? 'x' : false}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.85}
      onDragEnd={isTop ? handleDragEnd : undefined}
      whileDrag={{ scale: 1.015 }}
      className={`absolute inset-0 flex flex-col justify-between rounded-[30px] border p-6 select-none shadow-[0_18px_40px_-18px_rgba(0,0,0,0.88)] ${
        isTop ? 'cursor-grab active:cursor-grabbing touch-pan-y' : 'pointer-events-none'
      }`}
    >
      {/* Top rose-gold rim */}
      <div className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-[#F5CDB8]/55 to-transparent" />

      {/* Render text & controls ONLY on the top card so cards never bleed through */}
      {isTop && (
        <>
          <motion.div
            style={{ opacity: saveOpacity }}
            className="pointer-events-none absolute left-5 top-5 flex items-center gap-1.5 rounded-full border border-[#F5CDB8] bg-[#F5CDB8]/22 px-3.5 py-1 text-xs font-bold tracking-widest text-[#FCE4D6]"
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            {rightLabel}
          </motion.div>
          <motion.div
            style={{ opacity: nextOpacity }}
            className="pointer-events-none absolute right-5 top-5 flex items-center gap-1.5 rounded-full border border-[#A997AE] bg-[#A997AE]/22 px-3.5 py-1 text-xs font-bold tracking-widest text-[#F0E6F2]"
          >
            {leftLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </motion.div>

          {/* Meta badges */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[#D98C8E]/20 border border-[#F5CDB8]/28 px-3 py-1 text-[11px] font-semibold tracking-wide text-[#F5CDB8]">
                {AUDIENCE_LABEL[question.audience]}
              </span>
              <span className="rounded-full bg-white/8 border border-white/12 px-2.5 py-1 text-[11px] font-medium text-[#D6C6D8]">
                {question.category}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {question.intensity === 'spicy' && (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E07A84]/22 text-[#F4A6AE]">
                  <Flame className="h-3.5 w-3.5" />
                </span>
              )}
              {question.isGenerated && (
                <span
                  title="Freshly generated unlimited question"
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5CDB8]/18 text-[#F5CDB8]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              )}
              {isFavorite && (
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5CDB8]/28 text-[#F5CDB8]">
                  <Heart className="h-3.5 w-3.5 fill-current" />
                </span>
              )}
            </div>
          </div>

          {/* Question text */}
          <div className="my-auto py-4">
            <p className="font-display text-[26px] leading-[1.28] font-semibold tracking-tight text-[#FAF2EE]">
              {question.text.split(' · ')[0]}
            {question.text.includes(' · ') && (
              <span className="mt-4 block w-max max-w-full rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold">✨ {question.text.split(' · ')[1]}</span>
            )}
            </p>
          </div>

          {/* Bottom gesture hint */}
          <div className="flex items-center justify-between border-t border-[#F5CDB8]/12 pt-4 text-[11px] font-medium text-[#B9A8B8]">
            <span>← Swipe left for next</span>
            <span className="text-[#F5CDB8]/95">Swipe right to save ♥</span>
          </div>
        </>
      )}
    </motion.div>
  );
}
