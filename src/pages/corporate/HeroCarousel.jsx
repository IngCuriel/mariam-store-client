import { useRef, useState } from 'react';
import Icon from './icons';

const SWIPE_THRESHOLD_PX = 40;
const PROGRESS_ANIMATION = 'corp-dot-fill';

/**
 * Carrusel de fotos de la portada.
 *
 * - Avanza solo: el tiempo lo marca la barra de progreso del punto activo (animación CSS, ver
 *   Corporate.css); al terminar, el punto avisa con `animationend`. Así el reloj y la pausa
 *   (`animation-play-state`) nunca se desfasan.
 * - Se pausa con el mouse encima, con el foco del teclado dentro o con el botón de pausa.
 * - Con "reducir movimiento" el CSS apaga las animaciones y no avanza solo.
 * - Se puede pasar con flechas, puntos, deslizando el dedo o con las flechas del teclado.
 * - Solo se descarga la foto visible y la siguiente.
 */
export default function HeroCarousel({ slides, label }) {
  const [index, setIndex] = useState(0);
  const [visited, setVisited] = useState([0]);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const swipeStart = useRef(null);

  const count = slides.length;
  const hasMany = count > 1;
  const paused = !playing || hovered || focused;

  const goTo = (target) => {
    const nextIndex = (target + count) % count;
    setIndex(nextIndex);
    setVisited((current) => (current.includes(nextIndex) ? current : [...current, nextIndex]));
  };
  const goNext = () => goTo(index + 1);
  const goPrev = () => goTo(index - 1);

  const isMounted = (i) => i === index || visited.includes(i) || i === (index + 1) % count;

  const handleKeyDown = (event) => {
    if (!hasMany) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  const handlePointerDown = (event) => {
    swipeStart.current = { x: event.clientX, y: event.clientY };
  };

  const handlePointerUp = (event) => {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start || !hasMany) return;

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  return (
    <section
      className="corp-carousel"
      aria-roledescription="carrusel"
      aria-label={label}
      data-paused={paused}
      data-playing={playing}
      onKeyDown={handleKeyDown}
      // Solo el mouse pausa por "hover": un toque en el celular no debe dejarlo detenido.
      onPointerEnter={(event) => event.pointerType === 'mouse' && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      // Solo el foco de teclado pausa; hacer clic en un botón no debe detener el carrusel.
      onFocus={(event) => setFocused(event.target.matches(':focus-visible'))}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div
        className="corp-carousel__viewport"
        aria-live={paused ? 'polite' : 'off'}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          swipeStart.current = null;
        }}
      >
        {slides.map(({ name, alt, image }, i) => {
          const active = i === index;
          return (
            <div
              key={name}
              className={`corp-carousel__slide ${active ? 'is-active' : ''}`}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${count}`}
              aria-hidden={!active}
            >
              {isMounted(i) && (
                <img
                  {...image}
                  alt={alt}
                  draggable="false"
                  decoding="async"
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="corp-carousel__shade" aria-hidden="true" />

      {hasMany && (
        <>
          <button
            type="button"
            className="corp-carousel__nav corp-carousel__nav--prev"
            aria-label="Foto anterior"
            onClick={goPrev}
          >
            <Icon name="chevronLeft" size={22} />
          </button>
          <button
            type="button"
            className="corp-carousel__nav corp-carousel__nav--next"
            aria-label="Foto siguiente"
            onClick={goNext}
          >
            <Icon name="chevronRight" size={22} />
          </button>
          <button
            type="button"
            className="corp-carousel__toggle"
            aria-label={playing ? 'Pausar el carrusel' : 'Reanudar el carrusel'}
            onClick={() => setPlaying((value) => !value)}
          >
            <Icon name={playing ? 'pause' : 'play'} size={16} />
          </button>

          <div className="corp-carousel__dots" role="group" aria-label="Elegir foto">
            {slides.map((slide, i) => {
              const active = i === index;
              return (
                <button
                  key={slide.name}
                  type="button"
                  className={`corp-dot ${active ? 'is-active' : ''}`}
                  aria-label={`Foto ${i + 1} de ${count}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => goTo(i)}
                  onAnimationEnd={
                    active
                      ? (event) => {
                          if (event.animationName === PROGRESS_ANIMATION) goNext();
                        }
                      : undefined
                  }
                />
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
