import Countdown from './navidad/Countdown';
import JuguetonRegistration from './navidad/JuguetonRegistration';
import Snow from './navidad/Snow';
import {
  EVENT_DATE,
  EVENT_NAME,
  EVENT_PLACE,
  EVENT_TIME,
  EVENT_TITLE,
  EVENT_YEAR,
  formatEventDate,
} from './navidad/jugueton';
import { usePageMeta } from '../hooks/usePageMeta';
import './Navidad.css';

const BULB_COUNT = 16;

const STEPS = [
  {
    title: 'Registra a tu peque',
    text: 'Escribe su nombre y su edad. Solo te tomará un minuto.',
  },
  {
    title: 'Descarga su boleto',
    text: 'Se genera al instante como imagen, listo para guardar o compartir.',
  },
  {
    title: 'Preséntalo el día del evento',
    text: 'Muéstralo impreso o desde tu celular y disfruten juntos.',
  },
];

/** Landing /navidad: registro de niños para el Juguetón. */
export default function Navidad() {
  usePageMeta({
    title: `${EVENT_NAME} | MiniSuper Curiel`,
    description: `Registra a tus peques en el ${EVENT_NAME} de MiniSuper Curiel y descarga su boleto de entrada.`,
    path: '/navidad',
  });

  return (
    <div className="xmas-page">
      <header className="xmas-hero">
        <ul className="xmas-lights" aria-hidden="true">
          {Array.from({ length: BULB_COUNT }, (_, i) => (
            <li key={i} />
          ))}
        </ul>
        <Snow />

        <div className="xmas-hero__content">
          <span className="xmas-hero__badge">🎁 Mini Super Curiel presenta</span>
          <h1>
            {EVENT_TITLE} <span>{EVENT_YEAR}</span>
          </h1>
          <p className="xmas-hero__lead">
            Registra a tus peques y descarga su boleto de entrada. Un día lleno de sorpresas y
            juguetes para los más pequeños de la casa.
          </p>

          <ul className="xmas-hero__facts">
            <li><span aria-hidden="true">📅</span> {formatEventDate()}</li>
            <li><span aria-hidden="true">🕒</span> {EVENT_TIME || '3:00 p.m'}</li>
            <li><span aria-hidden="true">📍</span> {EVENT_PLACE || 'Calle progreso 10, Yutanduchi de Guerrero'}</li>
          </ul>

          <Countdown
            target={EVENT_DATE}
            title={`Faltan para el ${EVENT_TITLE}`}
            todayMessage={`🎉 ¡Hoy es el ${EVENT_TITLE}! Te esperamos.`}
            doneMessage={`Gracias por acompañarnos en el ${EVENT_NAME}.`}
          />

          <div className="xmas-hero__actions">
            <a href="#registro" className="xmas-btn xmas-btn--gold">Registrar a mi peque</a>
          </div>
        </div>
      </header>

      <section className="xmas-container xmas-section" aria-labelledby="xmas-steps-title">
        <header className="xmas-section__head">
          <span className="xmas-section__eyebrow">Así de fácil</span>
          <h2 id="xmas-steps-title">¿Cómo funciona?</h2>
        </header>
        <ol className="xmas-steps">
          {STEPS.map((step, index) => (
            <li key={step.title} className="xmas-step">
              <span className="xmas-step__number" aria-hidden="true">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="xmas-register-wrap">
        <section
          id="registro"
          className="xmas-container xmas-section"
          aria-labelledby="xmas-register-title"
        >
          <header className="xmas-section__head xmas-section__head--light">
            <span className="xmas-section__eyebrow">🧸 Registro</span>
            <h2 id="xmas-register-title">Genera el boleto de tu peque</h2>
            <p>Puedes registrar a más de un niño. Cada uno recibe su propio boleto.</p>
          </header>
          <JuguetonRegistration />
        </section>
      </div>
    </div>
  );
}
