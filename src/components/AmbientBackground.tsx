export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden -z-10">
      <div
        className="absolute -top-28 -left-24 h-80 w-80 rounded-full blur-[95px] animate-pulse-glow"
        style={{ background: 'radial-gradient(circle, rgba(169,92,113,0.42) 0%, rgba(13,10,18,0) 72%)' }}
      />
      <div
        className="absolute top-[28%] -right-28 h-96 w-96 rounded-full blur-[110px] animate-pulse-glow"
        style={{
          animationDelay: '2.5s',
          background: 'radial-gradient(circle, rgba(245,205,184,0.22) 0%, rgba(13,10,18,0) 70%)',
        }}
      />
      <div
        className="absolute -bottom-32 left-[18%] h-80 w-80 rounded-full blur-[100px] animate-pulse-glow"
        style={{
          animationDelay: '4.2s',
          background: 'radial-gradient(circle, rgba(105,53,107,0.4) 0%, rgba(13,10,18,0) 74%)',
        }}
      />
    </div>
  );
}
