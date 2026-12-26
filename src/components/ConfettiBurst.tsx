import { AnimatePresence, motion } from 'framer-motion';

const PARTICLES = Array.from({ length: 20 }, (_, i) => {
  const angle = (i / 20) * Math.PI * 2;
  const distance = 90 + (i % 4) * 38;
  return {
    id: i,
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance - 20,
    rotate: i * 32,
    color: i % 3 === 0 ? '#F5CDB8' : i % 3 === 1 ? '#D98C8E' : '#FCE4D6',
    size: i % 2 === 0 ? 8 : 6,
  };
});

export function ConfettiBurst({ active }: { active: boolean }) {
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] flex items-center justify-center overflow-hidden">
      <AnimatePresence>
        {active &&
          PARTICLES.map((p) => (
            <motion.span
              key={p.id}
              initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
              animate={{
                x: p.x,
                y: p.y,
                scale: [0, 1.2, 0.8],
                opacity: [1, 1, 0],
                rotate: p.rotate,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.95, ease: 'easeOut' }}
              style={{
                width: p.size,
                height: p.size,
                backgroundColor: p.color,
              }}
              className="absolute rounded-full shadow-lg"
            />
          ))}
      </AnimatePresence>
    </div>
  );
}
