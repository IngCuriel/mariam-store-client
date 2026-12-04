import { useEffect, useState } from 'react';

const COLORS = ['#dc143c', '#f5c542', '#16a34a', '#ffffff', '#38bdf8'];
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  id: i,
  left: 8 + ((i * 53) % 85),
  delay: (i % 9) * 0.04,
  drift: ((i * 47) % 160) - 80,
  rotate: (i * 71) % 360,
  color: COLORS[i % COLORS.length],
  size: 6 + (i % 4) * 2,
}));

const DURATION_MS = 1800;

/**
 * Ráfaga de confeti. Se dispara cada vez que cambia `burstKey` (> 0).
 * Se oculta sola al terminar la animación.
 */
export default function Confetti({ burstKey }) {
  const [visibleKey, setVisibleKey] = useState(0);

  useEffect(() => {
    if (!burstKey) return undefined;
    setVisibleKey(burstKey);
    const timer = setTimeout(() => setVisibleKey(0), DURATION_MS);
    return () => clearTimeout(timer);
  }, [burstKey]);

  if (!visibleKey) return null;

  return (
    <div className="xmas-confetti" aria-hidden="true" key={visibleKey}>
      {PIECES.map((p) => (
        <span
          key={p.id}
          className="xmas-confetti__piece"
          style={{
            left: `${p.left}%`,
            width: p.size,
            height: p.size * 1.6,
            background: p.color,
            animationDelay: `${p.delay}s`,
            '--xmas-drift': `${p.drift}px`,
            '--xmas-rotate': `${p.rotate}deg`,
          }}
        />
      ))}
    </div>
  );
}
