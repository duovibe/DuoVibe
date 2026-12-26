export function AmbientBackground() {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10"
      style={{
        background:
          'radial-gradient(circle at 12% 10%, rgba(169, 92, 113, 0.28) 0%, rgba(13, 10, 18, 0) 46%), ' +
          'radial-gradient(circle at 92% 38%, rgba(245, 205, 184, 0.14) 0%, rgba(13, 10, 18, 0) 42%), ' +
          'radial-gradient(circle at 35% 96%, rgba(105, 53, 107, 0.3) 0%, rgba(13, 10, 18, 0) 48%), ' +
          '#0D0A12',
      }}
    />
  );
}
