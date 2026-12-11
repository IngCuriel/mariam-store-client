// Lógica de la rifa del Juguetón: sorteo, geometría de la ruleta, dibujo y sonido.
// No toca Firebase ni el DOM de React: todo es local en el navegador.

export const SPIN_DURATION_MS = 14000;
/** Vueltas completas extra antes de frenar en el boleto ganador. */
export const EXTRA_TURNS = 10;
/** A partir de este avance (0 a 1) del giro empieza el tramo final lento y de suspenso. */
export const SUSPENSE_FROM = 0.8;

/* ---------- Azar ---------- */

/** Número en [0, 1) con el generador criptográfico del navegador (no Math.random). */
export function secureRandomFloat() {
  const buffer = new Uint32Array(1);
  crypto.getRandomValues(buffer);
  return buffer[0] / 0x100000000;
}

/** Entero uniforme en [0, max). Descarta los valores que sesgarían el reparto. */
export function secureRandomInt(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const buffer = new Uint32Array(1);
  do {
    crypto.getRandomValues(buffer);
  } while (buffer[0] >= limit);
  return buffer[0] % max;
}

/* ---------- Geometría ---------- */

/**
 * La ruleta se dibuja con la rebanada 0 empezando arriba y avanzando en sentido horario. La
 * flecha está arriba. Si la ruleta gira `rotationDeg` grados en sentido horario, bajo la
 * flecha queda el punto de la ruleta que está a (-rotationDeg) grados desde su inicio.
 */
export function indexAtRotation(rotationDeg, count) {
  const sliceDeg = 360 / count;
  const local = (((-rotationDeg) % 360) + 360) % 360;
  return Math.min(count - 1, Math.floor(local / sliceDeg));
}

/**
 * Ángulo final para que la ruleta frene con la flecha dentro de la rebanada ganadora (sin
 * pegarse a los bordes). Siempre avanza `EXTRA_TURNS` vueltas más lo que falte.
 */
export function rotationForWinner(currentDeg, winnerIndex, count) {
  const sliceDeg = 360 / count;
  const offsetInSlice = 0.15 + secureRandomFloat() * 0.7;
  const targetLocal = (winnerIndex + offsetInSlice) * sliceDeg;
  const missing = ((((-targetLocal - currentDeg) % 360) + 360) % 360);
  return currentDeg + EXTRA_TURNS * 360 + missing;
}

/**
 * Arranca rápido y frena poco a poco: el último tramo se arrastra, con las rebanadas pasando
 * de una en una por la flecha, como una ruleta real que "no se decide".
 */
export function easeOutQuart(t) {
  return 1 - (1 - t) ** 3.5;
}

/* ---------- Dibujo ---------- */

const PALETTE = ['#0f4c3a', '#dc143c', '#f5c542', '#fff8ec'];
const TEXT_ON = {
  '#0f4c3a': '#fff8ec',
  '#dc143c': '#ffffff',
  '#f5c542': '#0f4c3a',
  '#fff8ec': '#0f4c3a',
};
const FONT_FAMILY = '"Inter Variable", Inter, system-ui, sans-serif';
const MIN_LABEL_PX = 12;

/** Colores alternados; la última rebanada nunca queda del mismo color que la primera. */
function sliceColors(count) {
  const colors = Array.from({ length: count }, (_, i) => PALETTE[i % PALETTE.length]);
  if (count > 1 && colors[count - 1] === colors[0]) {
    const previous = colors[count - 2];
    colors[count - 1] = PALETTE.find((color) => color !== previous && color !== colors[0]);
  }
  return colors;
}

/**
 * Dibuja la ruleta completa en el canvas: aro dorado con focos, una rebanada por boleto
 * (con su número, si caben) y nada en el centro (ahí va el botón de girar).
 * @param {HTMLCanvasElement} canvas  cuadrado
 * @param {Array<{ number: number }>} tickets  boletos participantes, en el orden de las rebanadas
 */
export function drawWheel(canvas, tickets) {
  const size = canvas.width;
  const center = size / 2;
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, size, size);

  const outerRadius = center - 6;
  const rimWidth = size * 0.055;
  const sliceRadius = outerRadius - rimWidth;

  // Aro dorado.
  const rim = context.createLinearGradient(0, 0, size, size);
  rim.addColorStop(0, '#fde68a');
  rim.addColorStop(0.5, '#d9a520');
  rim.addColorStop(1, '#f5c542');
  context.beginPath();
  context.arc(center, center, outerRadius, 0, Math.PI * 2);
  context.fillStyle = rim;
  context.fill();

  // Focos del aro.
  const bulbs = 36;
  for (let i = 0; i < bulbs; i += 1) {
    const angle = (i / bulbs) * Math.PI * 2;
    const x = center + Math.cos(angle) * (outerRadius - rimWidth / 2);
    const y = center + Math.sin(angle) * (outerRadius - rimWidth / 2);
    context.beginPath();
    context.arc(x, y, rimWidth * 0.22, 0, Math.PI * 2);
    context.fillStyle = '#fffbeb';
    context.shadowColor = 'rgba(255, 251, 235, 0.9)';
    context.shadowBlur = rimWidth * 0.5;
    context.fill();
  }
  context.shadowBlur = 0;

  const count = tickets.length;
  if (count === 0) {
    context.beginPath();
    context.arc(center, center, sliceRadius, 0, Math.PI * 2);
    context.fillStyle = '#e5e7eb';
    context.fill();
    return;
  }

  // Rebanadas.
  const sliceAngle = (Math.PI * 2) / count;
  const colors = sliceColors(count);
  for (let i = 0; i < count; i += 1) {
    const start = -Math.PI / 2 + i * sliceAngle;
    context.beginPath();
    context.moveTo(center, center);
    context.arc(center, center, sliceRadius, start, start + sliceAngle);
    context.closePath();
    context.fillStyle = colors[i];
    context.fill();
    if (count > 1) {
      context.strokeStyle = 'rgba(0, 0, 0, 0.22)';
      context.lineWidth = 1;
      context.stroke();
    }
  }

  // Números, leídos del centro hacia afuera. Solo si caben con tamaño legible.
  const arcAtLabel = sliceRadius * 0.82 * sliceAngle;
  const fontPx = Math.min(size * 0.05, arcAtLabel * 0.62);
  if (fontPx >= MIN_LABEL_PX) {
    context.font = `700 ${fontPx}px ${FONT_FAMILY}`;
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    for (let i = 0; i < count; i += 1) {
      context.save();
      context.translate(center, center);
      context.rotate(-Math.PI / 2 + (i + 0.5) * sliceAngle);
      context.fillStyle = TEXT_ON[colors[i]];
      context.fillText(String(tickets[i].number), sliceRadius - size * 0.03, 0);
      context.restore();
    }
  }

  // Sombra interior para dar volumen.
  const shade = context.createRadialGradient(center, center, sliceRadius * 0.55, center, center, sliceRadius);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0.28)');
  context.beginPath();
  context.arc(center, center, sliceRadius, 0, Math.PI * 2);
  context.fillStyle = shade;
  context.fill();
}

/* ---------- Sonido ---------- */

/**
 * Efectos con Web Audio (sin archivos de audio ni servicios externos): un "clic" por cada
 * rebanada que pasa por la flecha y una fanfarria corta al ganar.
 * El audio solo puede arrancar tras un clic de la persona, por eso `prepare()` se llama al girar.
 */
export function createSound() {
  let audio = null;
  let muted = false;
  let lastTick = 0;
  let whoosh = null; // zumbido continuo del giro: { source, filter, gain }

  function context() {
    if (!audio) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      audio = new AudioContextClass();
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }

  function beep({ frequency, start, length, type = 'sine', volume = 0.12 }) {
    const ctx = context();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  /** Ruido blanco de 2 s para el zumbido de la ruleta (el azar de la rifa no depende de esto). */
  function noiseBuffer(ctx) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  return {
    prepare() {
      context();
    },
    setMuted(value) {
      muted = value;
      if (whoosh && audio) whoosh.gain.gain.setTargetAtTime(0, audio.currentTime, 0.03);
    },
    /** Empieza el zumbido de la ruleta girando. Su volumen y tono se ajustan con `setWhoosh`. */
    startWhoosh() {
      const ctx = context();
      if (!ctx || whoosh) return;
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer(ctx);
      source.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 400;
      const gain = ctx.createGain();
      gain.gain.value = 0;
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start();
      whoosh = { source, filter, gain };
    },
    /** @param {number} level velocidad de la ruleta, de 0 (parada) a 1 (a toda velocidad) */
    setWhoosh(level) {
      if (!whoosh || !audio) return;
      const now = audio.currentTime;
      whoosh.gain.gain.setTargetAtTime(muted ? 0 : 0.22 * level, now, 0.06);
      whoosh.filter.frequency.setTargetAtTime(300 + 2200 * level, now, 0.06);
    },
    stopWhoosh() {
      if (!whoosh || !audio) return;
      const { source, gain } = whoosh;
      whoosh = null;
      gain.gain.setTargetAtTime(0, audio.currentTime, 0.12);
      source.stop(audio.currentTime + 0.6);
    },
    tick() {
      if (muted) return;
      const now = performance.now();
      if (now - lastTick < 35) return; // a toda velocidad, un clic cada 35 ms como máximo
      lastTick = now;
      const ctx = context();
      if (!ctx) return;
      beep({ frequency: 1500, start: ctx.currentTime, length: 0.05, type: 'triangle', volume: 0.3 });
      beep({ frequency: 700, start: ctx.currentTime, length: 0.07, type: 'sine', volume: 0.2 });
    },
    win() {
      if (muted) return;
      const ctx = context();
      if (!ctx) return;
      [523.25, 659.25, 783.99, 1046.5].forEach((frequency, i) => {
        beep({ frequency, start: ctx.currentTime + i * 0.13, length: 0.5, volume: 0.14 });
      });
    },
  };
}
