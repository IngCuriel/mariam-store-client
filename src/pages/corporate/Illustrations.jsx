// Ilustraciones de la marca, usadas mientras no haya fotos reales.
// Son decorativas: el texto alternativo lo pone el contenedor.

const AWNING_STRIPES = Array.from({ length: 8 }, (_, i) => i);
const SHELF_COLORS = ['#DC143C', '#F5C542', '#2E7D32', '#1565C0', '#FF8A65', '#8E24AA'];

function Shelf({ x }) {
  return (
    <g>
      <rect x={x} y="248" width="112" height="116" rx="10" fill="url(#corp-glass)" stroke="#EADFD6" strokeWidth="2" />
      {[290, 336].map((y, row) => (
        <g key={y}>
          <rect x={x + 8} y={y} width="96" height="4" rx="2" fill="#EADFD6" />
          {[0, 1, 2, 3].map((col) => {
            const color = SHELF_COLORS[(row * 3 + col + (x > 100 ? 2 : 0)) % SHELF_COLORS.length];
            const height = 18 + ((col + row) % 3) * 6;
            return (
              <rect key={col} x={x + 12 + col * 22} y={y - height} width="16" height={height} rx="3" fill={color} />
            );
          })}
        </g>
      ))}
    </g>
  );
}

/** Fachada del minisúper: se usa como imagen principal hasta tener una foto real. */
export function StorefrontArt() {
  return (
    <svg viewBox="0 0 420 480" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="corp-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE0D6" />
          <stop offset="1" stopColor="#FFF4EE" />
        </linearGradient>
        <linearGradient id="corp-glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#FDE9E1" />
        </linearGradient>
      </defs>
      <rect width="420" height="480" fill="url(#corp-sky)" />
      <circle cx="338" cy="88" r="48" fill="#FFD3C2" />
      <circle cx="76" cy="132" r="24" fill="#FFE6DC" />
      <circle cx="372" cy="196" r="12" fill="#FFE6DC" />

      <rect x="50" y="170" width="320" height="270" rx="12" fill="#FFFFFF" stroke="#EADFD6" strokeWidth="2" />

      <rect x="74" y="122" width="272" height="52" rx="14" fill="#171717" />
      <text
        x="210"
        y="156"
        textAnchor="middle"
        fontFamily="Inter, system-ui, sans-serif"
        fontSize="23"
        fontWeight="800"
        fill="#FFFFFF"
      >
        MiniSuper Curiel
      </text>

      {AWNING_STRIPES.map((i) => {
        const fill = i % 2 === 0 ? '#DC143C' : '#FFFFFF';
        return (
          <g key={i}>
            <rect x={50 + i * 40} y="178" width="40" height="42" fill={fill} stroke="#F0D5CB" strokeWidth="1" />
            <circle cx={70 + i * 40} cy="220" r="20" fill={fill} stroke="#F0D5CB" strokeWidth="1" />
          </g>
        );
      })}

      <Shelf x={76} />
      <Shelf x={232} />

      <rect x="186" y="262" width="48" height="178" rx="8" fill="#171717" />
      <rect x="194" y="272" width="32" height="96" rx="5" fill="#FFFFFF" opacity="0.16" />
      <circle cx="224" cy="372" r="3.5" fill="#F5C542" />

      <rect x="24" y="438" width="372" height="10" rx="5" fill="#EADFD6" />
    </svg>
  );
}

/** Canasta con productos: imagen de apoyo para la sección "Nosotros". */
export function BasketArt() {
  return (
    <svg viewBox="0 0 420 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="corp-basket-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#DC143C" />
          <stop offset="1" stopColor="#A80F2C" />
        </linearGradient>
      </defs>
      <rect width="420" height="340" fill="url(#corp-basket-bg)" />
      <circle cx="350" cy="60" r="90" fill="#FFFFFF" opacity="0.08" />
      <circle cx="40" cy="300" r="110" fill="#FFFFFF" opacity="0.06" />

      <rect x="150" y="70" width="34" height="96" rx="9" fill="#F5C542" />
      <rect x="196" y="48" width="38" height="118" rx="10" fill="#FFFFFF" />
      <rect x="246" y="82" width="32" height="84" rx="9" fill="#2E7D32" />
      <circle cx="132" cy="150" r="22" fill="#FF8A65" />
      <circle cx="298" cy="146" r="20" fill="#F5C542" />

      <path d="M108 150h204l-22 118a14 14 0 0 1-14 11.5H144a14 14 0 0 1-14-11.5L108 150z" fill="#FFF4EE" />
      <path d="M130 188h160M136 224h148" stroke="#EAD3C7" strokeWidth="5" strokeLinecap="round" />
      <path d="M148 150c0-52 28-84 62-84s62 32 62 84" fill="none" stroke="#FFF4EE" strokeWidth="9" strokeLinecap="round" />
    </svg>
  );
}

