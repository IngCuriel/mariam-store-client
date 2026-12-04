const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: (i * 37) % 100,
  size: 4 + ((i * 7) % 7),
  duration: 9 + ((i * 5) % 9),
  delay: -((i * 3) % 12),
  opacity: 0.35 + ((i * 13) % 50) / 100,
  drift: ((i * 29) % 40) - 20,
}));

/** Nieve decorativa en CSS puro (valores deterministas, sin Math.random). */
export default function Snow() {
  return (
    <div className="xmas-snow" aria-hidden="true">
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="xmas-snow__flake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--xmas-drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
}
