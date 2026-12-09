import { Link } from 'react-router-dom';
import { usePageMeta } from '../../hooks/usePageMeta';
import { BRAND_NAME, imageProps } from './corporateContent';
import { PAST_EVENTS, UPCOMING_EVENT, groupEventsByYear } from './eventsContent';
import EventGallery from './EventGallery';
import Icon from './icons';
import './Eventos.css';

const EVENT_IMAGE_SIZES = '(min-width: 720px) 30vw, 92vw';

/** Foto del evento o, mientras no exista, un recuadro con el ícono del evento. */
function EventMedia({ event, sizes = EVENT_IMAGE_SIZES }) {
  const image = event.images?.length ? imageProps(event.images[0], sizes) : null;
  if (image) {
    return (
      <div className="ev-media">
        <img {...image} alt={`Foto de ${event.title}`} loading="lazy" decoding="async" />
      </div>
    );
  }
  return (
    <div className="ev-media ev-media--empty" aria-hidden="true">
      <Icon name={event.icon} size={44} />
    </div>
  );
}

function UpcomingEvent({ event }) {
  return (
    <section className="ev-section" aria-labelledby="ev-upcoming-title">
      <div className="corp-container">
        <div className="ev-upcoming">
          <div className="ev-upcoming__copy">
            <span className="ev-badge ev-badge--gold">Próximo evento</span>
            <h2 id="ev-upcoming-title">{event.title}</h2>
            <p className="ev-upcoming__lead">{event.description}</p>
            <ul className="ev-facts">
              <li>
                <Icon name="clock" size={18} />
                <span>{event.dateLabel}</span>
              </li>
              {event.time && <li><Icon name="clock" size={18} /><span>{event.time}</span></li>}
              {event.place && <li><Icon name="pin" size={18} /><span>{event.place}</span></li>}
            </ul>
            {event.cta && (
              <Link to={event.cta.to} className="corp-btn corp-btn--gold">
                {event.cta.label} <Icon name="arrow" size={18} />
              </Link>
            )}
          </div>
          <EventMedia event={event} />
        </div>
      </div>
    </section>
  );
}

function EventCard({ event }) {
  return (
    <li className="ev-card">
      <EventGallery title={event.title} icon={event.icon} photoNames={event.images} />
      <div className="ev-card__body">
        <span className="ev-badge">{event.tag}</span>
        <h4>{event.title}</h4>
        {event.dateLabel && <p className="ev-card__date">{event.dateLabel}</p>}
        {event.description && <p className="ev-card__text">{event.description}</p>}
      </div>
    </li>
  );
}

/** Página de eventos: el próximo arriba y el historial agrupado por año. */
export default function Eventos() {
  usePageMeta({
    title: `Eventos de la comunidad | ${BRAND_NAME}`,
    description: `Conoce el próximo evento de ${BRAND_NAME} y revisa los que hemos celebrado con la comunidad: Juguetón, Día de Muertos y fiesta patronal.`,
    path: '/eventos',
  });

  const years = groupEventsByYear(PAST_EVENTS);

  return (
    <>
      <section className="ev-hero" aria-labelledby="ev-title">
        <div className="corp-container">
          <span className="corp-eyebrow">Comunidad</span>
          <h1 id="ev-title">Eventos</h1>
          <p>Celebramos con nuestra gente. Aquí está lo que viene y lo que ya hemos vivido juntos.</p>
        </div>
      </section>

      {UPCOMING_EVENT && <UpcomingEvent event={UPCOMING_EVENT} />}

      <section className="ev-section ev-history" aria-labelledby="ev-history-title">
        <div className="corp-container">
          <header className="corp-head">
            <span className="corp-eyebrow">Nuestra historia</span>
            <h2 id="ev-history-title">Eventos anteriores</h2>
            <p>Gracias a quienes nos han acompañado año con año.</p>
          </header>

          <ol className="ev-timeline">
            {years.map(({ year, items }) => (
              <li key={year} className="ev-year">
                <h3 className="ev-year__label">{year}</h3>
                <ul className="ev-grid">
                  {items.map((event) => (
                    <EventCard key={event.id} event={event} />
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
