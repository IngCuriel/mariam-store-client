import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePageMeta } from '../../hooks/usePageMeta';
import { EVENT_NAME, EVENT_TIMEZONE, MAX_CHILD_AGE, formatAge } from './jugueton';
import {
  GiftAlreadyGivenError,
  TICKET_STATUS,
  TicketNotActiveError,
  findDuplicateGroups,
  normalizeText,
  setAttended,
  setGiftReceived,
  setTicketStatus,
  signInAdmin,
  signOutAdmin,
  subscribeTickets,
  watchAdminSession,
} from './juguetonAdminService';
import './JuguetonAdmin.css';

const FILTERS = [
  { id: 'all', label: 'Todos', test: (t) => t.status !== TICKET_STATUS.DELETED },
  { id: 'pending', label: 'Pendientes', test: (t) => t.status === TICKET_STATUS.ACTIVE && !t.giftReceived },
  { id: 'attended', label: 'Asistieron', test: (t) => t.status === TICKET_STATUS.ACTIVE && t.attended },
  { id: 'gift', label: 'Con regalo', test: (t) => t.status === TICKET_STATUS.ACTIVE && t.giftReceived },
  { id: 'duplicates', label: 'Duplicados', test: (t, duplicates) => duplicates.has(t.number) },
  { id: 'inactive', label: 'Inactivos', test: (t) => t.status === TICKET_STATUS.INACTIVE },
  { id: 'deleted', label: 'Eliminados', test: (t) => t.status === TICKET_STATUS.DELETED },
];

/** Acciones que piden confirmación antes de ejecutarse. */
const CONFIRM_COPY = {
  gift: {
    question: (name) => `¿Entregar el regalo a ${name}?`,
    yes: 'Sí, entregar regalo',
    tone: 'success',
  },
  undoGift: {
    question: () => '¿Quitar la marca de regalo entregado?',
    yes: 'Sí, quitar marca',
    tone: 'neutral',
  },
  deactivate: {
    question: () => '¿Desactivar este boleto? Deja de ser válido, pero lo puedes reactivar.',
    yes: 'Sí, desactivar',
    tone: 'warn',
  },
  delete: {
    question: () => '¿Eliminar este boleto? Lo puedes restaurar desde "Eliminados".',
    yes: 'Sí, eliminar',
    tone: 'danger',
  },
};

const ACTIONS = {
  attend: (number) => setAttended(number, true),
  unattend: (number) => setAttended(number, false),
  gift: (number) => setGiftReceived(number, true),
  undoGift: (number) => setGiftReceived(number, false),
  deactivate: (number) => setTicketStatus(number, TICKET_STATUS.INACTIVE),
  delete: (number) => setTicketStatus(number, TICKET_STATUS.DELETED),
  reactivate: (number) => setTicketStatus(number, TICKET_STATUS.ACTIVE),
  restore: (number) => setTicketStatus(number, TICKET_STATUS.ACTIVE),
};

const stampFormatter = new Intl.DateTimeFormat('es-MX', {
  timeZone: EVENT_TIMEZONE,
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
});

/** "<1" para los menores de un año, o el número. */
function formatStamp(millis) {
  return millis ? stampFormatter.format(new Date(millis)) : '';
}

function describeActionError(error) {
  if (error instanceof GiftAlreadyGivenError) return 'Este boleto ya tiene el regalo entregado.';
  if (error instanceof TicketNotActiveError) return 'Este boleto ya no está activo, no se puede entregar el regalo.';
  if (error?.code === 'permission-denied') return 'Sin permiso para hacer este cambio. Cierra sesión y vuelve a entrar.';
  return 'No se pudo completar. Revisa la conexión e intenta de nuevo.';
}

function describeSignInError(error) {
  switch (error?.code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Correo o contraseña incorrectos.';
    case 'auth/too-many-requests':
      return 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';
    case 'auth/network-request-failed':
      return 'Sin conexión. Revisa tu internet e intenta de nuevo.';
    case 'auth/operation-not-allowed':
      return 'El inicio de sesión con correo no está habilitado en Firebase.';
    default:
      return 'No se pudo iniciar sesión. Intenta de nuevo.';
  }
}

function useAdminSession() {
  const [session, setSession] = useState({ state: 'loading' });

  useEffect(() => {
    let cancelled = false;
    let stop = null;

    watchAdminSession((next) => {
      if (!cancelled) setSession(next);
    })
      .then((unsubscribe) => {
        if (cancelled) unsubscribe();
        else stop = unsubscribe;
      })
      .catch(() => {
        if (!cancelled) setSession({ state: 'error' });
      });

    return () => {
      cancelled = true;
      if (stop) stop();
    };
  }, []);

  return session;
}

function Shell({ children }) {
  return (
    <div className="ja-page">
      <div className="ja-shell">{children}</div>
    </div>
  );
}

function LoginCard({ title, children }) {
  return (
    <Shell>
      <section className="ja-card ja-login" aria-labelledby="ja-login-title">
        <p className="ja-eyebrow">{EVENT_NAME}</p>
        <h1 id="ja-login-title" className="ja-login__title">{title}</h1>
        {children}
      </section>
    </Shell>
  );
}

function SignInForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await signInAdmin(email, password);
    } catch (err) {
      setError(describeSignInError(err));
      setBusy(false);
    }
  }

  return (
    <form className="ja-form" onSubmit={handleSubmit}>
      <label className="ja-label" htmlFor="ja-email">Correo</label>
      <input
        id="ja-email"
        className="ja-input"
        type="email"
        autoComplete="username"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <label className="ja-label" htmlFor="ja-password">Contraseña</label>
      <input
        id="ja-password"
        className="ja-input"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      {error && <p className="ja-error" role="alert">{error}</p>}
      <button type="submit" className="ja-btn ja-btn--primary ja-btn--block" disabled={busy}>
        {busy ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  );
}

function StatusChips({ ticket, duplicateOf }) {
  return (
    <ul className="ja-chips">
      {ticket.status === TICKET_STATUS.INACTIVE && <li className="ja-chip ja-chip--muted">Inactivo</li>}
      {ticket.status === TICKET_STATUS.DELETED && <li className="ja-chip ja-chip--danger">Eliminado</li>}
      {ticket.attended && <li className="ja-chip ja-chip--info">Asistió</li>}
      {ticket.giftReceived && <li className="ja-chip ja-chip--success">Regalo entregado</li>}
      {duplicateOf && (
        <li className="ja-chip ja-chip--warn">
          Posible duplicado de {duplicateOf.map((n) => `#${n}`).join(', ')}
        </li>
      )}
    </ul>
  );
}

function TicketCard({ ticket, duplicateOf, busy, confirming, onRequest, onConfirm, onCancel }) {
  const { number, name, age, status, attended, giftReceived } = ticket;
  const isActive = status === TICKET_STATUS.ACTIVE;
  const copy = confirming ? CONFIRM_COPY[confirming] : null;

  const details = [
    formatAge(age),
    ticket.giftReceivedAt && `Regalo ${formatStamp(ticket.giftReceivedAt)}`,
    !ticket.giftReceivedAt && ticket.attendedAt && `Asistencia ${formatStamp(ticket.attendedAt)}`,
    ticket.createdAt && `Registro ${formatStamp(ticket.createdAt)}`,
  ].filter(Boolean);

  return (
    <li className={`ja-row ja-row--${status}${giftReceived ? ' ja-row--gift' : ''}`}>
      <span className="ja-row__number" aria-label={`Boleto ${number}`}>#{number}</span>
      <div className="ja-row__who">
        <h3 className="ja-row__name">{name}</h3>
        <p className="ja-row__details">{details.join(' · ')}</p>
      </div>
      <StatusChips ticket={ticket} duplicateOf={duplicateOf} />

      {copy ? (
        <div className={`ja-confirm ja-confirm--${copy.tone}`} role="alert">
          <p className="ja-confirm__text">{copy.question(name)}</p>
          <div className="ja-actions">
            <button type="button" className="ja-btn ja-btn--confirm" onClick={onConfirm} disabled={busy}>
              {busy ? 'Guardando…' : copy.yes}
            </button>
            <button type="button" className="ja-btn ja-btn--ghost" onClick={onCancel} disabled={busy}>
              Cancelar
            </button>
          </div>
        </div>
      ) : (
        <div className="ja-actions">
          {isActive && !giftReceived && (
            <button type="button" className="ja-btn ja-btn--gift" onClick={() => onRequest('gift')} disabled={busy}>
              Entregar regalo
            </button>
          )}
          {isActive && giftReceived && (
            <button type="button" className="ja-btn ja-btn--ghost" onClick={() => onRequest('undoGift')} disabled={busy}>
              Deshacer regalo
            </button>
          )}
          {isActive && !giftReceived && (
            <button
              type="button"
              className="ja-btn ja-btn--secondary"
              onClick={() => onRequest(attended ? 'unattend' : 'attend')}
              disabled={busy}
            >
              {attended ? 'Quitar asistencia' : 'Confirmar asistencia'}
            </button>
          )}
          {isActive && !giftReceived && (
            <button type="button" className="ja-btn ja-btn--ghost" onClick={() => onRequest('deactivate')} disabled={busy}>
              Desactivar
            </button>
          )}
          {status === TICKET_STATUS.INACTIVE && (
            <button type="button" className="ja-btn ja-btn--secondary" onClick={() => onRequest('reactivate')} disabled={busy}>
              Reactivar
            </button>
          )}
          {status === TICKET_STATUS.DELETED && (
            <button type="button" className="ja-btn ja-btn--secondary" onClick={() => onRequest('restore')} disabled={busy}>
              Restaurar
            </button>
          )}
          {status !== TICKET_STATUS.DELETED && !giftReceived && (
            <button type="button" className="ja-btn ja-btn--danger" onClick={() => onRequest('delete')} disabled={busy}>
              Eliminar
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Cuántos peques hay de cada edad y cuántos ya recibieron regalo. Tocar una edad filtra la lista.
 * El fondo de cada tarjeta sube según la cantidad, así se ve de un vistazo qué edades pesan más.
 */
function AgeBreakdown({ groups }) {
  const max = Math.max(1, ...groups.map((group) => group.total));

  return (
    <section className="ja-ages" aria-labelledby="ja-ages-title">
      <div className="ja-ages__head">
        <h2 id="ja-ages-title" className="ja-ages__title">Por edad</h2>
        <p className="ja-ages__hint">Boletos activos y regalos entregados de cada edad.</p>
      </div>
      <ul className="ja-ages__grid">
        {groups.map(({ age, total, gifts }) => (
          <li
            key={age}
            className={`ja-age${total === 0 ? ' is-empty' : ''}`}
            style={{ '--share': `${Math.round((total / max) * 100)}%`, '--done': `${total ? Math.round((gifts / total) * 100) : 0}%` }}
            aria-label={`${formatAge(age)}: ${total} registrados, ${gifts} con regalo entregado`}
          >
            <span className="ja-age__label">{age === 0 ? '<1 año' : `${age} ${age === 1 ? 'año' : 'años'}`}</span>
            <span className="ja-age__total">{total}</span>
            <span className="ja-age__bar" aria-hidden="true"><span className="ja-age__bar-fill" /></span>
            <span className="ja-age__gifts">{gifts} de {total}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stat({ label, value, tone }) {
  return (
    <div className={`ja-stat ja-stat--${tone}`}>
      <p className="ja-stat__value">{value}</p>
      <p className="ja-stat__label">{label}</p>
    </div>
  );
}

function AdminPanel({ email }) {
  const [tickets, setTickets] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [online, setOnline] = useState(() => navigator.onLine);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [confirming, setConfirming] = useState(null); // { number, action }
  const [busyNumber, setBusyNumber] = useState(null);
  const [actionError, setActionError] = useState('');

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

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);

  const duplicates = useMemo(() => findDuplicateGroups(tickets ?? []), [tickets]);

  const stats = useMemo(() => {
    const active = (tickets ?? []).filter((t) => t.status === TICKET_STATUS.ACTIVE);
    const gifts = active.filter((t) => t.giftReceived).length;
    return {
      registered: active.length,
      attended: active.filter((t) => t.attended).length,
      gifts,
      pending: active.length - gifts,
    };
  }, [tickets]);

  // Boletos activos por edad (de 0 a la edad máxima del formulario, más cualquier otra que exista).
  const ageGroups = useMemo(() => {
    const byAge = new Map(Array.from({ length: MAX_CHILD_AGE + 1 }, (_, age) => [age, { age, total: 0, gifts: 0 }]));
    for (const ticket of tickets ?? []) {
      if (ticket.status !== TICKET_STATUS.ACTIVE) continue;
      const group = byAge.get(ticket.age) ?? { age: ticket.age, total: 0, gifts: 0 };
      group.total += 1;
      if (ticket.giftReceived) group.gifts += 1;
      byAge.set(ticket.age, group);
    }
    return [...byAge.values()].sort((a, b) => a.age - b.age);
  }, [tickets]);

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.id, (tickets ?? []).filter((t) => f.test(t, duplicates)).length])),
    [tickets, duplicates],
  );

  const visible = useMemo(() => {
    const selected = FILTERS.find((f) => f.id === filter) ?? FILTERS[0];
    const term = normalizeText(search);
    const byNumber = /^#?\d+$/.test(term) ? term.replace('#', '') : null;

    const list = (tickets ?? [])
      .filter((t) => selected.test(t, duplicates))
      .filter((t) => {
        if (!term) return true;
        return byNumber ? String(t.number).startsWith(byNumber) : normalizeText(t.name).includes(term);
      });

    if (filter === 'duplicates') {
      // Los parecidos quedan juntos para compararlos.
      return list.sort((a, b) => {
        const keyA = `${normalizeText(a.name)}|${a.age}`;
        const keyB = `${normalizeText(b.name)}|${b.age}`;
        return keyA.localeCompare(keyB) || a.number - b.number;
      });
    }
    return list.sort((a, b) => a.number - b.number);
  }, [tickets, duplicates, filter, search]);

  async function run(number, action) {
    setBusyNumber(number);
    setActionError('');
    try {
      await ACTIONS[action](number);
    } catch (error) {
      setActionError(describeActionError(error));
    } finally {
      setBusyNumber(null);
      setConfirming(null);
    }
  }

  function handleRequest(number, action) {
    setActionError('');
    if (CONFIRM_COPY[action]) setConfirming({ number, action });
    else run(number, action);
  }

  const giftProgress = stats.registered > 0 ? Math.round((stats.gifts / stats.registered) * 100) : 0;

  return (
    <div className="ja-page">
      <header className="ja-header">
        <div className="ja-header__inner">
          <div>
            <p className="ja-eyebrow ja-eyebrow--light">{EVENT_NAME}</p>
            <h1 className="ja-header__title">Panel de recepción</h1>
          </div>
          <div className="ja-header__side">
            <span className={`ja-pill ${online ? 'ja-pill--ok' : 'ja-pill--off'}`}>
              {online ? 'En línea' : 'Sin conexión'}
            </span>
            <span className="ja-header__email">{email}</span>
            <Link className="ja-btn ja-btn--light ja-link" to="/navidad/admin/rifa">Rifa</Link>
            <button type="button" className="ja-btn ja-btn--light" onClick={() => signOutAdmin()}>
              Salir
            </button>
          </div>
        </div>
      </header>

      <main className="ja-shell">
        <section className="ja-summary" aria-label="Resumen">
          <div className="ja-stats">
            <Stat label="Registrados" value={stats.registered} tone="neutral" />
            <Stat label="Asistieron" value={stats.attended} tone="info" />
            <Stat label="Regalos entregados" value={stats.gifts} tone="success" />
            <Stat label="Pendientes" value={stats.pending} tone="warn" />
          </div>
          <div className="ja-progress" role="img" aria-label={`${giftProgress}% de regalos entregados`}>
            <div className="ja-progress__bar" style={{ width: `${giftProgress}%` }} />
          </div>
        </section>

        <div className="ja-toolbar">
          <input
            className="ja-input ja-search"
            type="search"
            inputMode="search"
            placeholder="Buscar por número de boleto o nombre"
            aria-label="Buscar por número de boleto o nombre"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <div className="ja-filters" role="tablist" aria-label="Filtros">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                className={`ja-filter${filter === f.id ? ' is-active' : ''}`}
                onClick={() => setFilter(f.id)}
              >
                {f.label} <span className="ja-filter__count">{counts[f.id]}</span>
              </button>
            ))}
          </div>
        </div>

        {actionError && <p className="ja-error ja-error--banner" role="alert">{actionError}</p>}
        {loadError && (
          <p className="ja-error ja-error--banner" role="alert">
            No se pudo cargar la lista. Revisa la conexión. Si ya pasó el 28 de diciembre, el acceso venció.
          </p>
        )}

        <div className="ja-table">
          <div className="ja-table__head" aria-hidden="true">
            <span>Boleto</span>
            <span>Niño o niña</span>
            <span>Estado</span>
            <span>Acciones</span>
          </div>

          {tickets === null && !loadError && <p className="ja-empty" aria-live="polite">Cargando boletos…</p>}
          {tickets !== null && visible.length === 0 && (
            <p className="ja-empty">No hay boletos que coincidan.</p>
          )}

          <ul className="ja-list">
          {visible.map((ticket) => (
            <TicketCard
              key={ticket.number}
              ticket={ticket}
              duplicateOf={duplicates.get(ticket.number)}
              busy={busyNumber === ticket.number}
              confirming={confirming?.number === ticket.number ? confirming.action : null}
              onRequest={(action) => handleRequest(ticket.number, action)}
              onConfirm={() => run(ticket.number, confirming.action)}
              onCancel={() => setConfirming(null)}
            />
          ))}
          </ul>
        </div>

        <AgeBreakdown groups={ageGroups} />
      </main>
    </div>
  );
}

/**
 * Pide la sesión de recepción (login, cuenta sin permiso, errores) y, cuando es válida,
 * muestra `children(session)`. Lo usan el panel y la página de rifa.
 */
export function AdminGate({ children }) {
  const session = useAdminSession();

  if (session.state === 'loading') {
    return (
      <Shell>
        <p className="ja-empty" aria-live="polite">Cargando…</p>
      </Shell>
    );
  }

  if (session.state === 'admin') return children(session);

  if (session.state === 'denied') {
    return (
      <LoginCard title="Sin acceso">
        <p className="ja-text">La cuenta {session.email} no tiene permiso para usar este panel.</p>
        <p className="ja-text">
          Para darle acceso, crea en Firestore el documento <code>admins/{session.uid}</code>.
        </p>
        <button type="button" className="ja-btn ja-btn--primary ja-btn--block" onClick={() => signOutAdmin()}>
          Usar otra cuenta
        </button>
      </LoginCard>
    );
  }

  if (session.state === 'error') {
    return (
      <LoginCard title="No se pudo verificar la cuenta">
        <p className="ja-text">Revisa la conexión e intenta de nuevo.</p>
        <button type="button" className="ja-btn ja-btn--primary ja-btn--block" onClick={() => window.location.reload()}>
          Reintentar
        </button>
      </LoginCard>
    );
  }

  return (
    <LoginCard title="Panel de recepción">
      <SignInForm />
    </LoginCard>
  );
}

export default function JuguetonAdmin() {
  usePageMeta({ title: `Recepción ${EVENT_NAME}`, robots: 'noindex, nofollow' });
  return <AdminGate>{(session) => <AdminPanel email={session.email} />}</AdminGate>;
}
