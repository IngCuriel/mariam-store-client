import { Link } from 'react-router-dom';
import { EVENT_NAME } from '../navidad/jugueton';
// import { STORE_PATH, STORE_PUBLIC } from '../../config/siteFlags'; // al lanzar la tienda
import {
  BRAND_NAME,
  CONTACT,
  FOUNDED_YEAR,
  formatAddress,
  mapsUrl,
  phoneUrl,
  whatsappDisplay,
  whatsappUrl,
} from './corporateContent';
import Icon from './icons';
import { BrandLogo, NewTabHint, ScheduleText } from './parts';

export default function CorporateFooter() {
  const year = new Date().getFullYear();
  const whatsapp = whatsappUrl();
  const phone = phoneUrl();

  return (
    <footer className="corp-footer">
      <div className="corp-container corp-footer__grid">
        <div className="corp-footer__brand">
          <span className="corp-brand corp-brand--light">
            <BrandLogo size="lg" />
          </span>
          <p>Desde {FOUNDED_YEAR}, tu minisúper de confianza en el centro de Yutanduchi de Guerrero. Hecho con dedicación para nuestra comunidad.</p>
          <a
            className="corp-social"
            href={CONTACT.facebookUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Síguenos en Facebook"
          >
            <Icon name="facebook" size={20} />
          </a>
        </div>

        <div>
          <h2 className="corp-footer__title">Explora</h2>
          <ul className="corp-footer__list">
            <li><Link to={{ pathname: '/', hash: '#nosotros' }}>Nosotros</Link></li>
            <li><Link to={{ pathname: '/', hash: '#ofrecemos' }}>Qué ofrecemos</Link></li>
            <li><Link to={{ pathname: '/', hash: '#galeria' }}>Galería</Link></li>
            <li><Link to="/eventos">Eventos</Link></li>
            <li><Link to="/navidad">{EVENT_NAME}</Link></li>
            <li><Link to={{ pathname: '/', hash: '#visitanos' }}>Visítanos</Link></li>
            {/* {STORE_PUBLIC && <li><Link to={STORE_PATH}>Tienda en línea</Link></li>}*/}
          </ul>
        </div>

        <div>
          <h2 className="corp-footer__title">Contacto</h2>
          <ul className="corp-footer__list corp-footer__list--icons">
            <li>
              <Icon name="pin" size={18} />
              <a href={mapsUrl()} target="_blank" rel="noopener noreferrer">{formatAddress()}</a>
            </li>
            <li>
              <Icon name="clock" size={18} />
              <span><ScheduleText /></span>
            </li>
            <li>
              <Icon name="mail" size={18} />
              <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
            </li>
            {whatsapp && (
              <li>
                <Icon name="chat" size={18} />
                <a href={whatsapp} target="_blank" rel="noopener noreferrer">
                  WhatsApp {whatsappDisplay()}<NewTabHint />
                </a>
              </li>
            )}
            {phone && (
              <li>
                <Icon name="phone" size={18} />
                <a href={phone}>{CONTACT.phone}</a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="corp-container corp-footer__bottom">
        <p>© {year} {BRAND_NAME}. Todos los derechos reservados.</p>
      </div>
    </footer>
  );
}
