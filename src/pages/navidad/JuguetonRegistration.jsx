import { useEffect, useRef, useState } from 'react';
import { useAnalytics } from '../../hooks/useAnalytics';
import Confetti from './Confetti';
import {
  EVENT_NAME,
  MAX_CHILD_AGE,
  MAX_CHILDREN_PER_USER,
  NAME_MAX_LENGTH,
  REGISTRATION_DEADLINE,
  formatAge,
  formatRegistrationLastDay,
  sanitizeChildName,
} from './jugueton';
import {
  REGISTRATION_IS_LIVE,
  RegistrationLimitError,
  deleteChild,
  listMyChildren,
  registerChild,
} from './juguetonService';
import {
  buildTicketFilename,
  canShareFiles,
  downloadTicket,
  renderTicketBlob,
  shareTicket,
} from './ticketImage';

const AGE_OPTIONS = Array.from({ length: MAX_CHILD_AGE + 1 }, (_, i) => i);
const EMPTY_FORM = { name: '', age: '', isGuardian: false };
const REVOKE_URL_DELAY_MS = 10 * 1000;

function DownloadIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12m0 0-4-4m4 4 4-4M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
    </svg>
  );
}

/** Agrega un peque a la lista (sin repetir el número de boleto) y la deja ordenada. */
function withChild(list, child) {
  const rest = (list ?? []).filter((item) => item.number !== child.number);
  return [...rest, child].sort((a, b) => a.number - b.number);
}

/**
 * Lista de los peques que esta persona ya registró: permite bajar de nuevo el boleto y
 * eliminar un registro por si se equivocaron. Se carga desde la base de datos, así que sigue
 * ahí si cierra la página y regresa.
 */
function RegisteredChildren({
  items,
  loadError,
  canDelete,
  downloadingNumber,
  confirmNumber,
  deletingNumber,
  onDownload,
  onAskDelete,
  onCancelDelete,
  onDelete,
}) {
  if (items.length === 0 && !loadError) return null;

  return (
    <section className="xmas-card jt-saved" aria-labelledby="jt-saved-title">
      <h3 id="jt-saved-title" className="jt-saved__title">
        Peques registrados
        {items.length > 0 && ` (${items.length} de ${MAX_CHILDREN_PER_USER})`}
      </h3>

      {loadError && (
        <p className="xmas-error" role="alert">
          No pudimos cargar tu lista de peques registrados. Recarga la página para intentarlo de nuevo.
        </p>
      )}

      {items.length > 0 && (
        <ul className="jt-saved__list">
          {items.map((child) => {
            const confirming = confirmNumber === child.number;
            const deleting = deletingNumber === child.number;
            return (
              <li key={child.number} className="jt-saved__item">
                <div className="jt-saved__row">
                  <span className="jt-saved__number">
                    <span className="xmas-visually-hidden">Boleto </span>
                    {child.number}
                  </span>
                  <span className="jt-saved__info">
                    <strong>{child.name}</strong>
                    <span>{formatAge(child.age)}</span>
                  </span>
                </div>

                {confirming ? (
                  <div className="jt-saved__confirm" role="group" aria-label={`Eliminar a ${child.name}`}>
                    <p>
                      ¿Eliminar a <strong>{child.name}</strong>? Su boleto {child.number} dejará de ser
                      válido y podrás registrar a otro peque.
                    </p>
                    <div className="jt-saved__actions">
                      <button
                        type="button"
                        className="jt-saved__btn jt-saved__btn--danger"
                        onClick={() => onDelete(child)}
                        disabled={deletingNumber !== null}
                      >
                        {deleting ? 'Eliminando…' : 'Sí, eliminar'}
                      </button>
                      <button
                        type="button"
                        className="jt-saved__btn jt-saved__btn--ghost"
                        onClick={onCancelDelete}
                        disabled={deleting}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="jt-saved__actions">
                    <button
                      type="button"
                      className="jt-saved__btn jt-saved__btn--primary"
                      onClick={() => onDownload(child)}
                      disabled={downloadingNumber !== null}
                      aria-label={`Descargar el boleto de ${child.name}`}
                    >
                      <DownloadIcon /> {downloadingNumber === child.number ? 'Preparando…' : 'Descargar boleto'}
                    </button>
                    {canDelete && (
                      <button
                        type="button"
                        className="jt-saved__btn jt-saved__btn--ghost"
                        onClick={() => onAskDelete(child.number)}
                        aria-label={`Eliminar el registro de ${child.name}`}
                      >
                        Eliminar
                      </button>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="jt-saved__hint">
        Tu lista se guarda en este celular y navegador. Para verla de nuevo, entra desde el mismo.
      </p>
    </section>
  );
}

/**
 * Registro de niños para el Juguetón: pide solo nombre y edad, genera el boleto
 * como imagen (PNG) y permite descargarlo o compartirlo. Cada persona puede registrar
 * hasta MAX_CHILDREN_PER_USER peques y volver a ver y descargar sus boletos.
 * A analítica solo se envían eventos sin datos personales.
 */
export default function JuguetonRegistration() {
  const { logAnalyticsEvent } = useAnalytics();
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [burstKey, setBurstKey] = useState(0);
  const [registrationOpen, setRegistrationOpen] = useState(() => new Date() < REGISTRATION_DEADLINE);
  const [shareSupported] = useState(() => canShareFiles());
  const [saved, setSaved] = useState([]); // peques ya registrados por esta persona
  const [savedLoaded, setSavedLoaded] = useState(false);
  const [savedLoadError, setSavedLoadError] = useState(false);
  const [limitReached, setLimitReached] = useState(false);
  const [busySavedNumber, setBusySavedNumber] = useState(null);
  const [confirmNumber, setConfirmNumber] = useState(null);
  const [deletingNumber, setDeletingNumber] = useState(null);

  const newestTicketRef = useRef(null);
  const ticketsRef = useRef([]);

  // Cargar los peques que esta persona ya registró (si regresa o recarga la página).
  useEffect(() => {
    let cancelled = false;
    listMyChildren()
      .then((children) => {
        if (cancelled) return;
        setSaved((current) => children.reduce(withChild, current));
        setSavedLoaded(true);
      })
      .catch(() => {
        if (!cancelled) setSavedLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Generar la imagen cuando hay un registro pendiente.
  useEffect(() => {
    if (!pending) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const blob = await renderTicketBlob({ ...pending, isTest: !REGISTRATION_IS_LIVE });
        if (cancelled) return;

        const ticket = {
          ...pending,
          blob,
          url: URL.createObjectURL(blob),
          filename: buildTicketFilename(pending.name),
        };
        setTickets((current) => [ticket, ...current]);
        // Cada niño necesita su propia autorización: se limpia también la casilla de tutor.
        setForm(EMPTY_FORM);
        setStatus(`Boleto generado para ${pending.name}.`);
        setBurstKey((k) => k + 1);
        logAnalyticsEvent('jugueton_ticket_created');
      } catch {
        // El peque ya quedó registrado: su boleto se puede bajar desde "Peques registrados".
        if (!cancelled) {
          setForm(EMPTY_FORM);
          setError('Registramos a tu peque, pero no pudimos generar la imagen. Descarga el boleto desde la lista de peques registrados.');
        }
      } finally {
        if (!cancelled) {
          setPending(null);
          setBusy(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
    // logAnalyticsEvent cambia en cada render; el efecto solo debe reaccionar a `pending`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending]);

  // Llevar el foco (y el scroll) al boleto recién generado.
  useEffect(() => {
    if (tickets.length > 0) newestTicketRef.current?.focus();
  }, [tickets.length]);

  // Liberar las URLs de las imágenes al salir de la página.
  useEffect(() => {
    ticketsRef.current = tickets;
  }, [tickets]);
  useEffect(
    () => () => {
      ticketsRef.current.forEach((t) => URL.revokeObjectURL(t.url));
    },
    [],
  );

  const atLimit = limitReached || saved.length >= MAX_CHILDREN_PER_USER;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;

    // El registro puede haber cerrado mientras la página seguía abierta.
    if (new Date() >= REGISTRATION_DEADLINE) {
      setRegistrationOpen(false);
      return;
    }

    const name = sanitizeChildName(form.name);
    if (!name) {
      setError('Escribe el nombre completo del niño o la niña.');
      return;
    }
    if (form.age === '') {
      setError('Selecciona la edad.');
      return;
    }
    if (!form.isGuardian) {
      setError('Confirma que eres madre, padre o tutor.');
      return;
    }

    setError('');
    setStatus('');
    setActionError('');
    setBusy(true);
    try {
      const registration = await registerChild({ name, age: Number(form.age) });
      setSaved((current) => withChild(current, registration));
      setPending(registration);
    } catch (registerError) {
      if (registerError instanceof RegistrationLimitError) {
        setLimitReached(true);
        setError(`Ya registraste el máximo de ${MAX_CHILDREN_PER_USER} peques.`);
      } else {
        setError('No pudimos completar el registro. Revisa tu lista de peques registrados antes de intentar de nuevo.');
        // Con mala conexión el registro pudo guardarse aunque llegue el error: se vuelve a consultar la lista.
        listMyChildren()
          .then((children) => setSaved((current) => children.reduce(withChild, current)))
          .catch(() => {});
      }
      setBusy(false);
    }
  };

  const handleDownload = (ticket) => {
    setActionError('');
    try {
      downloadTicket(ticket.url, ticket.filename);
      logAnalyticsEvent('jugueton_ticket_download');
    } catch {
      setActionError('No pudimos descargar la imagen. Mantén presionado el boleto para guardarlo.');
    }
  };

  // Vuelve a dibujar el boleto de un peque ya registrado y lo descarga.
  const handleSavedDownload = async (child) => {
    if (busySavedNumber !== null) return;
    setActionError('');
    setBusySavedNumber(child.number);
    try {
      const blob = await renderTicketBlob({ ...child, isTest: !REGISTRATION_IS_LIVE });
      const url = URL.createObjectURL(blob);
      downloadTicket(url, buildTicketFilename(child.name));
      setTimeout(() => URL.revokeObjectURL(url), REVOKE_URL_DELAY_MS);
      logAnalyticsEvent('jugueton_ticket_download');
    } catch {
      setActionError('No pudimos generar el boleto. Intenta de nuevo.');
    } finally {
      setBusySavedNumber(null);
    }
  };

  // Elimina el registro de un peque (por si se equivocaron). Su número de boleto no se reutiliza.
  const handleDelete = async (child) => {
    if (deletingNumber !== null) return;
    setActionError('');
    setDeletingNumber(child.number);
    try {
      await deleteChild(child.number);
      const shownTicket = tickets.find((t) => t.number === child.number);
      if (shownTicket) URL.revokeObjectURL(shownTicket.url);
      setTickets((current) => current.filter((t) => t.number !== child.number));
      setSaved((current) => current.filter((item) => item.number !== child.number));
      setLimitReached(false);
      setConfirmNumber(null);
      setStatus(`Se eliminó el registro de ${child.name}.`);
      logAnalyticsEvent('jugueton_child_deleted');
    } catch {
      setActionError('No pudimos eliminar el registro. Intenta de nuevo.');
    } finally {
      setDeletingNumber(null);
    }
  };

  const handleShare = async (ticket) => {
    setActionError('');
    try {
      const shared = await shareTicket(
        ticket.blob,
        ticket.filename,
        `Boleto de entrada del ${EVENT_NAME} para ${ticket.name}`,
      );
      if (shared) logAnalyticsEvent('jugueton_ticket_share');
    } catch {
      setActionError('No pudimos abrir el menú de compartir. Descarga la imagen y compártela desde tu galería.');
    }
  };

  const focusNameField = () => document.getElementById('jt-name')?.focus();

  const registeredList = (
    <RegisteredChildren
      items={saved}
      loadError={savedLoadError}
      canDelete={registrationOpen}
      downloadingNumber={busySavedNumber}
      confirmNumber={confirmNumber}
      deletingNumber={deletingNumber}
      onDownload={handleSavedDownload}
      onAskDelete={setConfirmNumber}
      onCancelDelete={() => setConfirmNumber(null)}
      onDelete={handleDelete}
    />
  );

  if (!registrationOpen) {
    return (
      <div className="jt-closed-wrap">
        <div className="xmas-card jt-closed">
          <h3>El registro ha cerrado</h3>
          <p>Gracias por tu interés. ¡Nos vemos en el {EVENT_NAME}!</p>
        </div>
        {actionError && <p className="xmas-error" role="alert">{actionError}</p>}
        {registeredList}
      </div>
    );
  }

  return (
    <div className="jt-grid">
      {atLimit ? (
        <div className="xmas-card jt-closed jt-limit">
          <h3>Ya registraste a tus {MAX_CHILDREN_PER_USER} peques</h3>
          <p>
            Es el máximo por persona. Tus boletos están en la lista de peques registrados:
            puedes descargarlos de nuevo cuando quieras.
          </p>
          {error && <p className="xmas-error" role="alert">{error}</p>}
        </div>
      ) : (
        <form className="xmas-card jt-form" onSubmit={handleSubmit} noValidate>
          <h3 className="jt-form__title">Datos del peque</h3>

          <div className="xmas-field">
            <label className="xmas-field__label" htmlFor="jt-name">Nombre completo</label>
            <input
              id="jt-name"
              type="text"
              className="xmas-input"
              maxLength={NAME_MAX_LENGTH}
              autoComplete="off"
              placeholder="Ej: Sofía Pérez López"
              value={form.name}
              onChange={(e) => {
                const { value } = e.target;
                setForm((current) => ({ ...current, name: value }));
              }}
            />
          </div>

          <div className="xmas-field">
            <label className="xmas-field__label" htmlFor="jt-age">Edad</label>
            <select
              id="jt-age"
              className="xmas-input"
              value={form.age}
              onChange={(e) => {
                const { value } = e.target;
                setForm((current) => ({ ...current, age: value }));
              }}
            >
              <option value="">Selecciona la edad</option>
              {AGE_OPTIONS.map((age) => (
                <option key={age} value={age}>{formatAge(age)}</option>
              ))}
            </select>
          </div>

          <label className="xmas-check">
            <input
              type="checkbox"
              checked={form.isGuardian}
              onChange={(e) => {
                const { checked } = e.target;
                setForm((current) => ({ ...current, isGuardian: checked }));
              }}
            />
            <span>Soy madre, padre o tutor y autorizo este registro.</span>
          </label>

          {error && <p className="xmas-error" role="alert">{error}</p>}

          <button type="submit" className="xmas-btn xmas-btn--primary xmas-btn--block" disabled={busy}>
            {busy ? 'Generando boleto…' : 'Generar boleto'}
          </button>

          <p className="xmas-note">
            Solo pedimos nombre y edad. Los guardamos únicamente para organizar el {EVENT_NAME} y controlar los boletos.
          </p>
          <p className="xmas-note">
            Puedes registrar hasta {MAX_CHILDREN_PER_USER} peques
            {savedLoaded && saved.length > 0 ? ` (llevas ${saved.length})` : ''}
            {' '}y registrarte hasta el {formatRegistrationLastDay()}.
          </p>

          {!REGISTRATION_IS_LIVE && (
            <p className="jt-notice" role="note">
              Ambiente de pruebas: los boletos que se generen aquí no tienen validez.
            </p>
          )}
        </form>
      )}

      <div className="jt-tickets">
        <p className="xmas-visually-hidden" role="status" aria-live="polite">{status}</p>
        {actionError && <p className="xmas-error" role="alert">{actionError}</p>}

        {tickets.length === 0 ? (
          <div className="jt-placeholder">
            <span aria-hidden="true">🎟️</span>
            <p>Aquí aparecerá el boleto de tu peque, listo para descargar y compartir.</p>
          </div>
        ) : (
          <>
            {!atLimit && (
              <button type="button" className="xmas-btn xmas-btn--outline xmas-btn--block" onClick={focusNameField}>
                Registrar a otro peque
              </button>
            )}
            {tickets.map((ticket, index) => (
              <figure
                key={ticket.number}
                className="jt-ticket"
                tabIndex={-1}
                ref={index === 0 ? newestTicketRef : undefined}
              >
                <img
                  src={ticket.url}
                  width="1080"
                  height="1560"
                  alt={`Boleto de entrada del ${EVENT_NAME} para ${ticket.name}, número de boleto ${ticket.number}`}
                />
                <figcaption>
                  <div className="jt-ticket__actions">
                    <button type="button" className="xmas-btn xmas-btn--gold" onClick={() => handleDownload(ticket)}>
                      <DownloadIcon /> Descargar imagen
                    </button>
                    {shareSupported && (
                      <button type="button" className="xmas-btn xmas-btn--outline" onClick={() => handleShare(ticket)}>
                        <ShareIcon /> Compartir
                      </button>
                    )}
                  </div>
                  <p className="jt-ticket__hint">
                    También puedes mantener presionada la imagen para guardarla en tu celular.
                  </p>
                </figcaption>
              </figure>
            ))}
          </>
        )}

        {registeredList}
      </div>

      <Confetti burstKey={burstKey} />
    </div>
  );
}
