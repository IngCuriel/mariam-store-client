import { useEffect, useState } from 'react';

const DAY_MS = 24 * 60 * 60 * 1000;
const pad = (n) => String(n).padStart(2, '0');

function getRemaining(diff) {
  const totalSeconds = Math.floor(diff / 1000);
  return {
    days: Math.floor(totalSeconds / 86400),
    hours: Math.floor((totalSeconds % 86400) / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
  };
}

/**
 * Cuenta regresiva hacia `target`.
 * Durante el día del evento muestra `todayMessage`; después, `doneMessage`.
 */
export default function Countdown({ target, title, todayMessage, doneMessage }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const diff = target.getTime() - now.getTime();

  if (diff <= 0) {
    const isEventDay = -diff < DAY_MS;
    return <p className="xmas-countdown__done">{isEventDay ? todayMessage : doneMessage}</p>;
  }

  const remaining = getRemaining(diff);
  const units = [
    { label: 'Días', value: remaining.days },
    { label: 'Horas', value: pad(remaining.hours) },
    { label: 'Min', value: pad(remaining.minutes) },
    { label: 'Seg', value: pad(remaining.seconds) },
  ];

  return (
    <div className="xmas-countdown" role="timer" aria-label={title}>
      <p className="xmas-countdown__title">{title}</p>
      <ul className="xmas-countdown__grid">
        {units.map((u) => (
          <li key={u.label} className="xmas-countdown__unit">
            <span className="xmas-countdown__value">{u.value}</span>
            <span className="xmas-countdown__label">{u.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
