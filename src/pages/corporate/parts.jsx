import { useEffect, useState } from 'react';
import { IS_DEV_ENV } from '../../config/siteFlags';
import { BRAND_NAME, IMAGES, SCHEDULE } from './corporateContent';
import { formatHoursRange, isOpenNow, to12h } from './hours';
import { BasketArt, StorefrontArt } from './Illustrations';

const OPEN_STATUS_REFRESH_MS = 60 * 1000;

/** Marca de contenido pendiente. Solo se ve en el ambiente dev, nunca en producción. */
export function PendingChip({ children }) {
  if (!IS_DEV_ENV) return null;
  return <span className="corp-pending">Pendiente: {children}</span>;
}

/** Foto real (atributos de `imageProps`) si existe; si no, una ilustración de la marca. */
export function PhotoSlot({ image, alt, variant, pendingLabel }) {
  if (image) {
    const isHero = variant === 'hero';
    return (
      <div className={`corp-photo corp-photo--${variant}`}>
        <img
          {...image}
          alt={alt}
          loading={isHero ? 'eager' : 'lazy'}
          fetchPriority={isHero ? 'high' : 'auto'}
          decoding="async"
        />
      </div>
    );
  }

  const Art = variant === 'hero' ? StorefrontArt : BasketArt;
  return (
    <div className={`corp-photo corp-photo--${variant} corp-photo--art`} role="img" aria-label={alt}>
      <Art />
      <PendingChip>{pendingLabel}</PendingChip>
    </div>
  );
}

/** Aviso para lectores de pantalla en los enlaces que abren otra pestaña. */
export function NewTabHint() {
  return <span className="corp-sr-only"> (se abre en una pestaña nueva)</span>;
}

/** Logo oficial recortado al área del texto. Si falta el archivo, muestra el ícono y el nombre. */
export function BrandLogo({ size = 'md' }) {
  if (!IMAGES.logo) {
    return (
      <>
        <img src="/favicon.svg" alt="" width="36" height="36" />
        <span>{BRAND_NAME}</span>
      </>
    );
  }
  return <img className={`corp-logo corp-logo--${size}`} {...IMAGES.logo} alt={BRAND_NAME} />;
}

/** "Abierto ahora" / "Cerrado ahora", calculado con la hora de la tienda. */
export function OpenNowBadge() {
  const [open, setOpen] = useState(() => isOpenNow(SCHEDULE));

  useEffect(() => {
    const timer = setInterval(() => setOpen(isOpenNow(SCHEDULE)), OPEN_STATUS_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <p className={`corp-open ${open ? 'corp-open--yes' : 'corp-open--no'}`}>
      <span className="corp-open__dot" aria-hidden="true" />
      <span>
        <strong>{open ? 'Abierto ahora' : 'Cerrado ahora'}</strong>
        {open ? ` · cierra a las ${to12h(SCHEDULE.close)}` : ` · abre a las ${to12h(SCHEDULE.open)}`}
      </span>
    </p>
  );
}

export function ScheduleText() {
  return (
    <>
      {SCHEDULE.daysLabel}, de {formatHoursRange(SCHEDULE)}
    </>
  );
}
