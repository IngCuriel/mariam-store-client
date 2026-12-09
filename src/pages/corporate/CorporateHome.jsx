import { Link } from 'react-router-dom';
import { usePageMeta } from '../../hooks/usePageMeta';
import { EVENT_NAME } from '../navidad/jugueton';
import {
  ABOUT,
  ADDRESS,
  BRAND_NAME,
  CONTACT,
  GALLERY,
  HERO_SIZES,
  HERO_SLIDES,
  IMAGES,
  OFFERINGS,
  SITE_DESCRIPTION,
  SITE_TITLE,
  TRUST_ITEMS,
  VALUES,
  formatAddress,
  imageProps,
  mapsEmbedUrl,
  mapsUrl,
  phoneUrl,
  whatsappDisplay,
  whatsappUrl,
} from './corporateContent';
import HeroCarousel from './HeroCarousel';
import { useActionBarVisibility } from './useActionBarVisibility';
import Icon from './icons';
import { NewTabHint, OpenNowBadge, PendingChip, PhotoSlot, ScheduleText } from './parts';

function SectionHead({ id, eyebrow, title, children, light = false }) {
  return (
    <header className={`corp-head ${light ? 'corp-head--light' : ''}`}>
      <span className="corp-eyebrow">{eyebrow}</span>
      <h2 id={id}>{title}</h2>
      {children && <p>{children}</p>}
    </header>
  );
}

/** Home corporativa de MiniSuper Curiel. No menciona ni enlaza la tienda en línea. */
export default function CorporateHome() {
  usePageMeta({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: '/' });

  const showActionBar = useActionBarVisibility();
  const directionsUrl = mapsUrl();
  const whatsapp = whatsappUrl(`Hola, quiero más información de ${BRAND_NAME}.`);
  const phone = phoneUrl();
  const contactHref = whatsapp || `mailto:${CONTACT.email}`;
  const contactExternal = Boolean(whatsapp);

  const heroSlides = HERO_SLIDES.map((slide) => ({
    ...slide,
    image: imageProps(slide.name, HERO_SIZES),
  })).filter((slide) => slide.image);

  const galleryItems = GALLERY.map((item) => ({
    item,
    image: imageProps(item.name, '(min-width: 720px) 30vw, 46vw'),
  })).filter(({ image }) => image);

  // Se pinta dos veces: debajo de las fotos en celular y junto al texto en pantallas anchas.
  // El CSS oculta una de las dos según el ancho, así que nunca se ven repetidas.
  const heroActions = (variant) => (
    <div className={`corp-actions ${variant}`} data-hides-actionbar>
      <a className="corp-btn corp-btn--primary" href={directionsUrl} target="_blank" rel="noopener noreferrer">
        Cómo llegar <Icon name="external" size={18} /><NewTabHint />
      </a>
      <a
        className="corp-btn corp-btn--ghost"
        href={contactHref}
        {...(contactExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      >
        {contactExternal && <Icon name="chat" size={18} />}
        {contactExternal ? 'Escribir por WhatsApp' : 'Contáctanos'}
        {contactExternal && <NewTabHint />}
      </a>
    </div>
  );

  return (
    <>
      <section id="inicio" className="corp-hero" aria-labelledby="corp-hero-title">
        <div className="corp-container corp-hero__grid">
          <div className="corp-hero__copy">
            <h1 id="corp-hero-title">
              Tu minisúper de confianza, <span>siempre cerca de ti</span>
            </h1>
            <p className="corp-hero__lead">
              Abarrotes, frutas y verduras, ropa, papelería, recargas y mucho más. Todo lo que
              necesitas en un solo lugar.
            </p>
            {heroActions('corp-actions--side')}
            <div className="corp-hero__hours">
              <OpenNowBadge />
              <p className="corp-hero__schedule"><ScheduleText /></p>
            </div>
          </div>

          <div className="corp-hero__figure">
            <div className={`corp-hero__media ${heroSlides.length > 0 ? 'corp-hero__media--framed' : ''}`}>
              {heroSlides.length > 0 ? (
                <HeroCarousel slides={heroSlides} label={`Fotos de la fachada de ${BRAND_NAME}`} />
              ) : (
                <PhotoSlot variant="hero" alt={`Fachada de ${BRAND_NAME}`} pendingLabel="fotos de la fachada" />
              )}
            </div>
            <p className="corp-hero__place">
              <Icon name="pin" size={18} />
              {ADDRESS.city}, {ADDRESS.state}
            </p>
            {heroActions('corp-actions--below')}
          </div>
        </div>
      </section>

      <section className="corp-trust" aria-label="Por qué elegirnos">
        <ul className="corp-container corp-trust__grid">
          {TRUST_ITEMS.map((item) => (
            <li key={item.title}>
              <span className="corp-trust__icon"><Icon name={item.icon} size={22} /></span>
              <div>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="nosotros" className="corp-section" aria-labelledby="corp-about-title">
        <div className="corp-container corp-about">
          <PhotoSlot
            variant="about"
            image={IMAGES.about}
            alt={`Frutas y verduras a la venta en ${BRAND_NAME}`}
            pendingLabel="foto del interior o del equipo"
          />
          <div className="corp-about__copy">
            <span className="corp-eyebrow">Nosotros</span>
            <h2 id="corp-about-title">{ABOUT.title}</h2>
            {ABOUT.paragraphs.map((text) => (
              <p key={text}>{text}</p>
            ))}
            <ul className="corp-checks">
              {ABOUT.highlights.map((text) => (
                <li key={text}>
                  <Icon name="shield" size={18} />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="ofrecemos" className="corp-section corp-section--tint" aria-labelledby="corp-offer-title">
        <div className="corp-container">
          <SectionHead id="corp-offer-title" eyebrow="Qué ofrecemos" title="Lo que necesitas, en un solo lugar">
            Una gran variedad para tu casa y tu familia. Y si no lo ves, pregúntanos.
          </SectionHead>
          <ul className="corp-cards">
            {OFFERINGS.map((item) => (
              <li key={item.title} className="corp-card">
                <span className="corp-card__icon"><Icon name={item.icon} size={26} /></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {galleryItems.length > 0 && (
        <section id="galeria" className="corp-section" aria-labelledby="corp-gallery-title">
          <div className="corp-container">
            <SectionHead id="corp-gallery-title" eyebrow="Galería" title="Conoce nuestra tienda">
              Un recorrido por lo que te espera cuando nos visitas.
            </SectionHead>
            <ul className="corp-gallery">
              {galleryItems.map(({ item, image }) => (
                <li key={item.name}>
                  <figure>
                    <img {...image} alt={item.alt} loading="lazy" decoding="async" />
                    <figcaption>{item.caption}</figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section id="evento" className="corp-section corp-section--tight" aria-labelledby="corp-event-title">
        <div className="corp-container">
          <div className="corp-event">
            <span className="corp-event__icon"><Icon name="gift" size={32} /></span>
            <div className="corp-event__copy">
              <span className="corp-event__eyebrow">Evento de la comunidad</span>
              <h2 id="corp-event-title">{EVENT_NAME}</h2>
              <p>Registra a tus peques y descarga su boleto de entrada.</p>
            </div>
            <Link to="/navidad" className="corp-btn corp-btn--gold">
              Registrar a mi peque <Icon name="arrow" size={18} />
            </Link>
          </div>
        </div>
      </section>

      <section className="corp-section corp-section--dark" aria-labelledby="corp-values-title">
        <div className="corp-container">
          <SectionHead id="corp-values-title" eyebrow="Nuestro compromiso" title="Lo que nos mueve" light>
            Tres ideas que guían nuestro trabajo todos los días.
          </SectionHead>
          <ul className="corp-values">
            {VALUES.map((item) => (
              <li key={item.title} className="corp-card corp-card--dark">
                <span className="corp-card__icon"><Icon name={item.icon} size={26} /></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="visitanos" className="corp-section" aria-labelledby="corp-visit-title">
        <div className="corp-container">
          <SectionHead id="corp-visit-title" eyebrow="Visítanos" title="Aquí estamos">
            Pasa a vernos o escríbenos. Con gusto te atendemos.
          </SectionHead>
          <div className="corp-visit">
            <ul className="corp-info">
              <li>
                <span className="corp-info__icon"><Icon name="pin" size={20} /></span>
                <div>
                  <strong>Dirección</strong>
                  <span>{formatAddress()}</span>
                </div>
              </li>
              <li>
                <span className="corp-info__icon"><Icon name="clock" size={20} /></span>
                <div>
                  <strong>Horario</strong>
                  <span><ScheduleText /></span>
                </div>
              </li>
              <li>
                <span className="corp-info__icon"><Icon name="mail" size={20} /></span>
                <div>
                  <strong>Correo</strong>
                  <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                </div>
              </li>
              <li>
                <span className="corp-info__icon"><Icon name="facebook" size={20} /></span>
                <div>
                  <strong>Facebook</strong>
                  <a href={CONTACT.facebookUrl} target="_blank" rel="noopener noreferrer">
                    facebook.com/minisuper.curiel
                  </a>
                </div>
              </li>
              {whatsapp ? (
                <li>
                  <span className="corp-info__icon"><Icon name="chat" size={20} /></span>
                  <div>
                    <strong>WhatsApp</strong>
                    <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                      {whatsappDisplay()}<NewTabHint />
                    </a>
                  </div>
                </li>
              ) : null}
              {phone ? (
                <li>
                  <span className="corp-info__icon"><Icon name="phone" size={20} /></span>
                  <div>
                    <strong>Teléfono</strong>
                    <a href={phone}>{CONTACT.phone}</a>
                  </div>
                </li>
              ) : null}
              {!whatsapp && !phone && (
                <li className="corp-info__pending">
                  <PendingChip>WhatsApp o teléfono (CONTACT.whatsapp / CONTACT.phone)</PendingChip>
                </li>
              )}
            </ul>

            <div className="corp-map">
              <div className="corp-map__frame">
                <iframe
                  title={`Mapa con la ubicación de ${BRAND_NAME}`}
                  src={mapsEmbedUrl()}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                />
              </div>
              <div className="corp-map__bar" data-hides-actionbar>
                <div>
                  <strong>{BRAND_NAME}</strong>
                  <span>{formatAddress({ withArea: false })}</span>
                </div>
                <a className="corp-btn corp-btn--primary" href={directionsUrl} target="_blank" rel="noopener noreferrer">
                  Cómo llegar <Icon name="external" size={18} /><NewTabHint />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div
        className="corp-actionbar"
        role="region"
        aria-label="Acciones rápidas"
        data-visible={showActionBar}
      >
        <a className="corp-btn corp-btn--primary" href={directionsUrl} target="_blank" rel="noopener noreferrer">
          <Icon name="pin" size={18} /> Cómo llegar<NewTabHint />
        </a>
        <a
          className="corp-btn corp-btn--ghost"
          href={contactHref}
          {...(contactExternal ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
        >
          <Icon name={contactExternal ? 'chat' : 'mail'} size={18} /> Escríbenos
          {contactExternal && <NewTabHint />}
        </a>
      </div>
    </>
  );
}
