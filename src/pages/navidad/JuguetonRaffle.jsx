import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../../hooks/usePageMeta';
import { EVENT_NAME } from './jugueton';
import { AdminGate } from './JuguetonAdmin';
import { TICKET_STATUS, subscribeTickets } from './juguetonAdminService';
import {
  SPIN_DURATION_MS,
  SUSPENSE_FROM,
  createSound,
  drawWheel,
  easeOutQuart,
  indexAtRotation,
  rotationForWinner,
  secureRandomInt,
} from './raffle';
import './JuguetonRaffle.css';

/** Pausa entre mostrar el número ganador y revelar el nombre. */
const NAME_REVEAL_DELAY_MS = 3200;

const STATUS_TEXT = {
  idle: 'Listo para girar',
  spinning: 'Girando…',
  number: '¡Tenemos boleto ganador!',
  name: '¡Felicidades!',
};

const CONFETTI_COLORS = ['#dc143c', '#f5c542', '#22c55e', '#ffffff', '#38bdf8'];
const CONFETTI = Array.from({ length: 80 }, (_, i) => ({
  id: i,
  left: (i * 37) % 100,
  delay: (i % 10) * 0.09,
  duration: 2.8 + (i % 5) * 0.45,
  drift: ((i * 53) % 220) - 110,
  rotate: 360 + ((i * 67) % 540),
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  size: 8 + (i % 4) * 3,
}));

function Confetti({ burstKey }) {
  return (
    <div className="jr-confetti" aria-hidden="true" key={burstKey}>
      {CONFETTI.map((piece) => (
        <span
          key={piece.id}
          className="jr-confetti__piece"
          style={{
            left: `${piece.left}%`,
            width: piece.size,
            height: piece.size * 1.6,
            background: piece.color,
            animationDelay: `${piece.delay}s`,
            animationDuration: `${piece.duration}s`,
            '--jr-drift': `${piece.drift}px`,
            '--jr-rotate': `${piece.rotate}deg`,
          }}
        />
      ))}
    </div>
  );
}

/** Boletos en tiempo real (la lista de participantes se actualiza sola si recepción cambia algo). */
function useLiveTickets() {
  const [tickets, setTickets] = useState(null);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let stop = null;

    subscribeTickets(
      (list) => {
        if (cancelled) return;
        setTickets(list);
        setLoadError(false);
      },
      () => {
        if (!cancelled) setLoadError(true);
      },
    )
      .then((unsubscribe) => {
        if (cancelled) unsubscribe();
        else stop = unsubscribe;
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      if (stop) stop();
    };
  }, []);

  return { tickets, loadError };
}

function RaffleScreen() {
  const { tickets, loadError } = useLiveTickets();

  const [phase, setPhase] = useState('idle'); // idle | spinning | number | name
  const [winner, setWinner] = useState(null);
  const [locked, setLocked] = useState(null); // participantes congelados durante el sorteo
  const [winners, setWinners] = useState([]); // ganadores de esta sesión (no vuelven a participar)
  const [burst, setBurst] = useState(0);
  const [slowing, setSlowing] = useState(false); // tramo final lento, para el suspenso
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const stageRef = useRef(null);
  const canvasRef = useRef(null);
  const wheelRef = useRef(null);
  const flapRef = useRef(null);
  const readoutRef = useRef(null);
  const angleRef = useRef(0);
  const frameRef = useRef(0);
  const timerRef = useRef(0);
  const [sound] = useState(createSound);

  const wonNumbers = useMemo(() => new Set(winners.map((item) => item.number)), [winners]);

  // Participan quienes asistieron y todavía no reciben regalo (y no han ganado ya en esta sesión).
  const livePool = useMemo(
    () => (tickets ?? [])
      .filter((t) => t.status === TICKET_STATUS.ACTIVE && t.attended && !t.giftReceived && !wonNumbers.has(t.number))
      .sort((a, b) => a.number - b.number),
    [tickets, wonNumbers],
  );
  const pool = locked ?? livePool;

  useEffect(() => {
    if (canvasRef.current) drawWheel(canvasRef.current, pool);
  }, [pool]);

  useEffect(() => {
    sound.setMuted(muted);
  }, [muted, sound]);

  useEffect(() => {
    const onChange = () => setFullscreen(document.fullscreenElement === stageRef.current);
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => () => {
    cancelAnimationFrame(frameRef.current);
    clearTimeout(timerRef.current);
    sound.stopWhoosh();
  }, [sound]);

  function flapPointer() {
    flapRef.current?.animate?.(
      [{ transform: 'rotate(-22deg)' }, { transform: 'rotate(0deg)' }],
      { duration: 110, easing: 'ease-out' },
    );
  }

  function spin() {
    if (phase !== 'idle' || livePool.length === 0) return;

    const participants = livePool;
    const count = participants.length;
    const winnerIndex = secureRandomInt(count); // el ganador se decide aquí, con azar criptográfico
    const startAngle = angleRef.current;
    const endAngle = rotationForWinner(startAngle, winnerIndex, count);
    const startedAt = performance.now();
    let lastIndex = -1;
    let suspenseShown = false;

    setLocked(participants);
    setWinner(null);
    setBurst(0);
    setSlowing(false);
    setPhase('spinning');
    sound.prepare();
    sound.startWhoosh();

    const finish = (won) => {
      sound.stopWhoosh();
      setSlowing(false);
      setWinner(won);
      setPhase('number');
      setBurst(Date.now());
      sound.win();
      timerRef.current = setTimeout(() => {
        setPhase('name');
        setWinners((previous) => [...previous, { number: won.number, name: won.name }]);
      }, NAME_REVEAL_DELAY_MS);
    };

    const step = (now) => {
      const progress = Math.min(1, (now - startedAt) / SPIN_DURATION_MS);
      const angle = startAngle + (endAngle - startAngle) * easeOutQuart(progress);
      angleRef.current = angle;
      if (wheelRef.current) wheelRef.current.style.transform = `rotate(${angle}deg)`;

      sound.setWhoosh((1 - progress) ** 2.5); // el zumbido sigue la velocidad de la ruleta

      if (!suspenseShown && progress >= SUSPENSE_FROM) {
        suspenseShown = true;
        setSlowing(true);
      }

      const index = indexAtRotation(angle, count);
      if (index !== lastIndex) {
        if (lastIndex !== -1) {
          sound.tick();
          flapPointer();
        }
        lastIndex = index;
        if (readoutRef.current) readoutRef.current.textContent = `#${participants[index].number}`;
      }

      if (progress < 1) frameRef.current = requestAnimationFrame(step);
      else finish(participants[winnerIndex]);
    };

    frameRef.current = requestAnimationFrame(step);
  }

  function nextRound() {
    setPhase('idle');
    setWinner(null);
    setLocked(null);
    setBurst(0);
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else stageRef.current?.requestFullscreen?.();
  }

  const numberText = phase === 'spinning' ? null : winner ? `#${winner.number}` : '?';
  const canSpin = phase === 'idle' && livePool.length > 0;

  return (
    <div className={`jr-stage${fullscreen ? ' is-fullscreen' : ''}`} ref={stageRef}>
      <header className="jr-top">
        <div>
          <p className="jr-eyebrow">{EVENT_NAME}</p>
          <h1 className="jr-title">Gran rifa</h1>
        </div>
        <div className="jr-top__actions">
          <Link className="jr-tool" to="/navidad/admin">Volver al panel</Link>
          <button type="button" className="jr-tool" onClick={() => setMuted((value) => !value)} aria-pressed={muted}>
            {muted ? 'Sonido apagado' : 'Sonido activo'}
          </button>
          <button type="button" className="jr-tool" onClick={toggleFullscreen}>
            {fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
          </button>
        </div>
      </header>

      <main className="jr-main">
        <section className="jr-wheel-area" aria-label="Ruleta">
          <div className="jr-wheel-wrap">
            <div className="jr-pointer" aria-hidden="true">
              <span className="jr-pointer__flap" ref={flapRef} />
            </div>
            <div className={`jr-wheel${slowing ? ' is-slowing' : ''}`} ref={wheelRef}>
              <canvas ref={canvasRef} className="jr-canvas" width={1200} height={1200} aria-hidden="true" />
            </div>
            <button type="button" className="jr-hub" onClick={spin} disabled={!canSpin}>
              {phase === 'spinning' ? '…' : 'GIRAR'}
            </button>
          </div>
        </section>

        <section className="jr-panel" aria-live="polite">
          <p className="jr-status">{phase === 'spinning' && slowing ? '¡Ya casi…!' : STATUS_TEXT[phase]}</p>

          <div className={`jr-number${phase === 'number' || phase === 'name' ? ' is-winner' : ''}`}>
            <span className="jr-number__label">{phase === 'spinning' ? 'Pasando por la flecha' : 'Boleto'}</span>
            <span className="jr-number__value" ref={readoutRef}>{numberText}</span>
          </div>

          {phase === 'name' && winner && (
            <div className="jr-name">
              <span className="jr-name__label">Ganador</span>
              <span className="jr-name__value">{winner.name}</span>
            </div>
          )}

          {phase === 'name' && (
            <button type="button" className="jr-next" onClick={nextRound}>Siguiente sorteo</button>
          )}

          {tickets === null && !loadError && <p className="jr-note">Cargando boletos…</p>}
          {loadError && (
            <p className="jr-note jr-note--error" role="alert">
              No se pudo cargar la lista. Revisa la conexión. Si ya pasó el 28 de diciembre, el acceso venció.
            </p>
          )}
          {tickets !== null && pool.length === 0 && phase === 'idle' && (
            <p className="jr-note">
              No hay boletos participantes. Participan los que ya asistieron y todavía no reciben regalo.
            </p>
          )}
          {tickets !== null && pool.length > 0 && (
            <p className="jr-note">
              Participan <strong>{pool.length}</strong> {pool.length === 1 ? 'boleto' : 'boletos'}: asistieron y aún sin regalo.
            </p>
          )}

          {winners.length > 0 && (
            <div className="jr-winners">
              <h2 className="jr-winners__title">Ganadores de hoy</h2>
              <ol className="jr-winners__list">
                {winners.map((item, i) => (
                  <li key={item.number}>
                    <span className="jr-winners__index">{i + 1}</span>
                    <span className="jr-winners__ticket">#{item.number}</span>
                    <span className="jr-winners__name">{item.name}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </section>
      </main>

      {burst > 0 && <Confetti burstKey={burst} />}
    </div>
  );
}

export default function JuguetonRaffle() {
  usePageMeta({ title: `Rifa ${EVENT_NAME}`, robots: 'noindex, nofollow' });
  return <AdminGate>{() => <RaffleScreen />}</AdminGate>;
}
