import { useEffect, useRef, useState } from 'react';
import QRCode from 'react-qr-code';
import { useAnalytics } from '../../hooks/useAnalytics';
import Confetti from './Confetti';
import {
  EVENT_NAME,
  MAX_CHILD_AGE,
  NAME_MAX_LENGTH,
  REGISTRATION_DEADLINE,
  formatAge,
  sanitizeChildName,
} from './jugueton';
import { REGISTRATION_IS_LIVE, registerChild } from './juguetonService';
import {
  buildTicketFilename,
  canShareFiles,
  downloadTicket,
  renderTicketBlob,
  shareTicket,
} from './ticketImage';

const AGE_OPTIONS = Array.from({ length: MAX_CHILD_AGE + 1 }, (_, i) => i);
const EMPTY_FORM = { name: '', age: '', isGuardian: false };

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

/**
 * Registro de niños para el Juguetón: pide solo nombre y edad, genera el boleto
 * como imagen (PNG) y permite descargarlo o compartirlo.
 * Los datos del menor viven únicamente en el estado de este componente; a analítica
 * solo se envían eventos sin datos personales.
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

  const qrBoxRef = useRef(null);
  const newestTicketRef = useRef(null);
  const ticketsRef = useRef([]);

  // Generar la imagen cuando hay un registro pendiente y su QR ya está en el DOM.
  useEffect(() => {
    if (!pending) return undefined;
    let cancelled = false;

    (async () => {
      try {
        const qrSvg = qrBoxRef.current?.querySelector('svg');
        const blob = await renderTicketBlob({ ...pending, qrSvg, isTest: !REGISTRATION_IS_LIVE });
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
        if (!cancelled) setError('No pudimos generar el boleto. Intenta de nuevo.');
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
      setError('Escribe el nombre del niño o la niña.');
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
      setPending(registration);
    } catch {
      setError('No pudimos completar el registro. Intenta de nuevo.');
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

  if (!registrationOpen) {
    return (
      <div className="xmas-card jt-closed">
        <h3>El registro ha cerrado</h3>
        <p>Gracias por tu interés. ¡Nos vemos en el {EVENT_NAME}!</p>
      </div>
    );
  }

  return (
    <div className="jt-grid">
      <form className="xmas-card jt-form" onSubmit={handleSubmit} noValidate>
        <h3 className="jt-form__title">Datos del peque</h3>

        <div className="xmas-field">
          <label className="xmas-field__label" htmlFor="jt-name">Nombre</label>
          <input
            id="jt-name"
            type="text"
            className="xmas-input"
            maxLength={NAME_MAX_LENGTH}
            autoComplete="off"
            placeholder="Ej: Sofía"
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
          Solo pedimos nombre y edad. Los usamos únicamente para organizar el {EVENT_NAME}.
        </p>

        {!REGISTRATION_IS_LIVE && (
          <p className="jt-notice" role="note">
            Modo de prueba: el registro todavía no se guarda y los boletos no tienen validez.
          </p>
        )}
      </form>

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
            <button type="button" className="xmas-btn xmas-btn--outline xmas-btn--block" onClick={focusNameField}>
              Registrar a otro peque
            </button>
            {tickets.map((ticket, index) => (
              <figure
                key={ticket.folio}
                className="jt-ticket"
                tabIndex={-1}
                ref={index === 0 ? newestTicketRef : undefined}
              >
                <img
                  src={ticket.url}
                  width="1080"
                  height="1560"
                  alt={`Boleto de entrada del ${EVENT_NAME} para ${ticket.name}, folio ${ticket.folio}`}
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
      </div>

      {/* QR oculto: su SVG se dibuja dentro de la imagen del boleto. */}
      <div ref={qrBoxRef} hidden aria-hidden="true">
        {pending && <QRCode value={pending.folio} size={512} />}
      </div>

      <Confetti burstKey={burstKey} />
    </div>
  );
}
