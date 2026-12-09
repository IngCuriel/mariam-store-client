import { useCallback, useEffect, useRef, useState } from 'react';
import { imageProps } from './corporateContent';
import Icon from './icons';

const COVER_SIZES = '(min-width: 960px) 360px, (min-width: 720px) 45vw, 92vw';
const THUMB_SIZES = '(min-width: 720px) 110px, 24vw';
const LIGHTBOX_SIZES = '(min-width: 960px) 900px, 96vw';
const MAX_THUMBS = 3;

/** Fotos de un evento: portada, miniaturas y visor a pantalla completa (<dialog> nativo). */
export default function EventGallery({ title, icon, photoNames }) {
  const photos = photoNames
    .map((name) => ({ name, cover: imageProps(name, COVER_SIZES) }))
    .filter((photo) => photo.cover);

  const dialogRef = useRef(null);
  const [current, setCurrent] = useState(null); // índice de la foto abierta; null = visor cerrado

  const total = photos.length;
  const isOpen = current !== null;

  // Abre el diálogo modal (maneja foco, Esc y fondo inerte) cuando se elige una foto.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
  }, [isOpen]);

  const show = useCallback((delta) => {
    setCurrent((index) => (index === null ? index : (index + delta + total) % total));
  }, [total]);

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') show(1);
    else if (event.key === 'ArrowLeft') show(-1);
  };

  // Clic en el fondo oscuro (fuera del contenido) cierra el visor.
  const handleBackdropClick = (event) => {
    if (event.target === dialogRef.current) dialogRef.current.close();
  };

  if (total === 0) {
    return (
      <div className="ev-media ev-media--empty" aria-hidden="true">
        <Icon name={icon} size={44} />
      </div>
    );
  }

  const thumbs = photos.slice(1, 1 + MAX_THUMBS);
  const hidden = total - 1 - thumbs.length;
  const open = current !== null ? photos[current] : null;
  const full = open ? imageProps(open.name, LIGHTBOX_SIZES) : null;

  return (
    <div className="ev-gallery">
      <button
        type="button"
        className="ev-media ev-gallery__cover"
        onClick={() => setCurrent(0)}
        aria-label={`Ver las ${total} fotos de ${title}`}
      >
        <img {...photos[0].cover} alt="" loading="lazy" decoding="async" />
        {total > 1 && (
          <span className="ev-gallery__count">
            {total} fotos
          </span>
        )}
      </button>

      {thumbs.length > 0 && (
        <ul className="ev-gallery__thumbs">
          {thumbs.map((photo, i) => {
            const isLast = i === thumbs.length - 1 && hidden > 0;
            return (
              <li key={photo.name}>
                <button
                  type="button"
                  onClick={() => setCurrent(i + 1)}
                  aria-label={isLast ? `Ver todas las fotos de ${title}` : `Ver foto ${i + 2} de ${title}`}
                >
                  <img {...imageProps(photo.name, THUMB_SIZES)} alt="" loading="lazy" decoding="async" />
                  {isLast && <span className="ev-gallery__more">+{hidden}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <dialog
        ref={dialogRef}
        className="ev-lightbox"
        aria-label={`Fotos de ${title}`}
        onClose={() => setCurrent(null)}
        onClick={handleBackdropClick}
        onKeyDown={handleKeyDown}
      >
        {full && (
          <div className="ev-lightbox__body">
            <button
              type="button"
              className="ev-lightbox__close"
              onClick={() => dialogRef.current?.close()}
              aria-label="Cerrar"
            >
              <Icon name="close" size={22} />
            </button>
            <img {...full} alt={`${title}, foto ${current + 1} de ${total}`} />
            <p className="ev-lightbox__caption" aria-live="polite">
              {title} · {current + 1} / {total}
            </p>
            {total > 1 && (
              <>
                <button
                  type="button"
                  className="ev-lightbox__nav ev-lightbox__nav--prev"
                  onClick={() => show(-1)}
                  aria-label="Foto anterior"
                >
                  <Icon name="arrow" size={22} />
                </button>
                <button
                  type="button"
                  className="ev-lightbox__nav ev-lightbox__nav--next"
                  onClick={() => show(1)}
                  aria-label="Foto siguiente"
                >
                  <Icon name="arrow" size={22} />
                </button>
              </>
            )}
          </div>
        )}
      </dialog>
    </div>
  );
}
