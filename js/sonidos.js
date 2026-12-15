// ============================================================
// sonidos.js — Música de portada y efectos. Los navegadores solo dejan sonar
// el audio después de un toque del usuario: por eso existe "Toca para empezar".
// ============================================================
const CLAVE = 'mates-silencio';
let silencio = false;
try { silencio = localStorage.getItem(CLAVE) === '1'; } catch { /* sin almacenamiento */ }

const audio = nombre => { const a = new Audio(`sounds/${nombre}.mp3`); a.preload = 'auto'; return a; };
const musica = audio('Wearing_the_Crown');
musica.loop = true;
musica.volume = 0.5;
const efectos = { perdio: audio('perdio'), meow: audio('meow') };   // perdio: el monstruo gana · meow: muere un monstruo

// Reproduce un efecto desde el principio (si no está en silencio).
export function sonar(nombre) {
  if (silencio) return;
  const a = efectos[nombre];
  a.currentTime = 0;
  a.play().catch(() => {});
}
export function musicaOn() { if (!silencio) musica.play().catch(() => {}); }
export function musicaOff() { musica.pause(); }

export const estaEnSilencio = () => silencio;
// Activa o quita el sonido (se recuerda entre sesiones). Devuelve el nuevo estado.
export function alternarSilencio() {
  silencio = !silencio;
  try { localStorage.setItem(CLAVE, silencio ? '1' : '0'); } catch { /* sin almacenamiento */ }
  if (silencio) musica.pause(); else musicaOn();
  return silencio;
}
