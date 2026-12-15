// ============================================================
// ui.js — Todo lo que toca el DOM: pantallas, pregunta, teclado,
// casillas de respuesta y efectos. No contiene reglas del juego.
// ============================================================
import { sonar } from './sonidos.js';
import { COMPANEROS } from './assets.js';

const $ = id => document.getElementById(id);

let entrada = '';        // dígitos tecleados
let pregActual = null;   // pregunta mostrada
let alEnviar = null;     // función a llamar con el número final

// Muestra una pantalla y oculta las demás.
export function mostrarPantalla(id) {
  document.querySelectorAll('.pantalla').forEach(p => { p.hidden = p.id !== id; });
}

// Barra superior: vidas, escudos, puntos y nivel.
let hudPrev = null;   // estado anterior, para detectar qué ha cambiado
const GRUPOS = [['vidas', 'corazon'], ['escudos', 'escudo'], ['puntos', 'estrella']];

// Al empezar una ronda: evita que el salto de valores se anime como si fuera un premio.
export function reiniciarHud() { hudPrev = null; }

// Dibuja el HUD (se crea una sola vez) y anima lo que cambia respecto al estado anterior.
export function pintarHud(e) {
  const hud = $('hud');
  if (!hud.firstChild) {
    hud.innerHTML = GRUPOS.map(([k, i]) => {
      const t = k === 'escudos' ? 'button' : 'span';   // los escudos se pulsan para usarlos
      return `<${t} class="hud-${k}"><img class="ico" src="img/ui/${i}.png" alt=""><b></b></${t}>`;
    }).join('') +
      '<span class="hud-nivel"></span>';
  }
  for (const [k] of GRUPOS) hud.querySelector(`.hud-${k} b`).textContent = e[k];
  hud.querySelector('.hud-nivel').textContent = `Nivel ${e.nivel}`;
  hud.querySelector('.hud-escudos').classList.toggle('lista', e.escudos > 0);   // late si hay escudos
  if (hudPrev) {
    for (const k of ['vidas', 'escudos', 'puntos']) {
      const d = e[k] - hudPrev[k];
      if (d < 0) animarHud(k, 'perder', `${d}`);          // se rompe y se agranda
      else if (d > 0) animarHud(k, 'ganar', k === 'puntos' ? `+${d}` : null);   // brilla
    }
    if (e.nivel > hudPrev.nivel) animarHud('nivel', 'ganar', null);
  }
  hudPrev = { ...e };
}

// Lanza la animación 'perder' o 'ganar' en un grupo del HUD y, si hay texto, un número flotante.
function animarHud(grupo, clase, texto) {
  const el = $('hud').querySelector(`.hud-${grupo}`);
  el.classList.remove('perder', 'ganar');
  void el.offsetWidth;                                     // reinicia la animación CSS
  el.classList.add(clase);
  if (texto) {
    const f = document.createElement('i');
    f.className = `flota ${clase === 'perder' ? 'mal' : 'bien'}`;
    f.textContent = texto;
    el.appendChild(f);
    setTimeout(() => f.remove(), 900);
  }
}

// Mueve el monstruo (dist entre 0 y 1) cambiando una variable CSS.
export function pintarMonstruo(dist) {
  const esc = $('escena'), h = $('heroe'), m = $('monstruo');
  // Recorrido total hasta tocar a la heroína (se recalcula por si cambia el tamaño de los sprites)
  const recorrido = esc.clientWidth * 0.92 - h.offsetWidth * 0.8 - m.offsetWidth;
  m.style.transform = `translateX(${-Math.min(1, dist) * Math.max(0, recorrido)}px)`;
  // Ritmo de los pasos: más rápidos cuanto más cerca está (solo se toca la variable al cambiar de tramo)
  const ritmo = dist < 1 / 3 ? 0.8 : dist < 2 / 3 ? 0.65 : 0.5;
  if (m.dataset.ritmo !== String(ritmo)) { m.dataset.ritmo = ritmo; m.style.setProperty('--ritmo', ritmo + 's'); }
}

// Efecto visual temporal: 'acierto' o 'golpe'.
export function efecto(clase) {
  const el = $('escena');
  el.classList.remove('acierto', 'golpe');
  void el.offsetWidth;                       // reinicia la animación CSS
  el.classList.add(clase);
  setTimeout(() => el.classList.remove(clase), 500);
}

// Dibuja la pregunta. Las operaciones verticales se alinean a la derecha con una raya.
export function pintarPregunta(p, enviar) {
  pregActual = p; alEnviar = enviar; entrada = '';
  const cont = $('pregunta');
  if (p.vertical) {
    const w = Math.max(String(p.a).length, String(p.b).length) + 1;
    cont.className = '';
    // Un único hijo (.op) con las filas dentro: así #pregunta (flex) no las pone en línea.
    cont.innerHTML = `<div class="op"><div>${' ' + String(p.a).padStart(w)}</div>` +
                     `<div>${p.op + String(p.b).padStart(w)}</div><div class="raya"></div></div>`;
  } else { cont.className = ''; cont.textContent = p.texto; }

  const conOpciones = !!p.opciones;
  $('opciones').hidden = !conOpciones;
  $('teclado').hidden = conOpciones;
  $('respuesta').hidden = conOpciones;
  if (conOpciones) {
    $('opciones').replaceChildren(...p.opciones.map(n => {
      const b = document.createElement('button');
      b.textContent = n; b.onclick = () => alEnviar(n);
      return b;
    }));
  } else pintarRespuesta();
}

// Dibuja las casillas de respuesta. En operaciones verticales se rellenan de derecha a
// izquierda (primero unidades, luego decenas...), como se calcula en papel.
function pintarRespuesta() {
  const r = $('respuesta');
  r.className = pregActual.vertical ? 'inversa' : '';
  if (pregActual.vertical) {
    const n = String(pregActual.respuesta).length;
    r.replaceChildren(...Array.from({ length: n }, (_, i) => {
      const c = document.createElement('div');
      c.className = 'casilla'; c.textContent = entrada[i] ?? '';
      return c;
    }));
  } else {
    const c = document.createElement('div');
    c.className = 'casilla libre'; c.textContent = entrada;
    r.replaceChildren(c);
  }
}

// Valor numérico tecleado (en vertical hay que invertir el orden de las cifras).
function valorEntrada() {
  return Number(pregActual.vertical ? [...entrada].reverse().join('') : entrada);
}

// Crea el teclado numérico propio (evita el teclado del sistema, que tapa la pantalla).
export function crearTeclado() {
  const t = $('teclado');
  const tecla = (txt, fn, cls = '') => {
    const b = document.createElement('button');
    b.textContent = txt; b.className = cls; b.onclick = fn; return b;
  };
  const maxCifras = () => pregActual.vertical ? String(pregActual.respuesta).length : 3;
  const botones = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => tecla(n, () => {
    if (entrada.length < maxCifras()) { entrada += n; pintarRespuesta(); }
  }));
  botones.push(
    tecla('⌫', () => { entrada = entrada.slice(0, -1); pintarRespuesta(); }),
    tecla(0, () => { if (entrada.length < maxCifras()) { entrada += '0'; pintarRespuesta(); } }),
    tecla('OK', () => { if (entrada) alEnviar(valorEntrada()); }, 'ok'));
  t.replaceChildren(...botones);
}

// Pantalla final: resumen de la ronda.
export function pintarFin(r) {
  $('fin-texto').textContent = `¡Has conseguido ${r.puntos} puntos y llegado al nivel ${r.nivel}!`;
}

// Texto de la pantalla de inicio.
export function pintarResumen(d) {
  $('resumen').textContent = d.partidas
    ? `Rondas: ${d.partidas} · Récord: ${d.mejorPuntuacion} · Total: ${d.puntosTotales}`
    : 'Derrota monstruos resolviendo operaciones.';
}

export function aviso(txt) { $('aviso').textContent = txt; }

// ---------- Imágenes ----------
let temporizadorHeroe;

// Fondo de la escena según el bioma (bosque, hielo, volcan, mar).
export function ponerEscena(bioma) {
  $('escena').querySelectorAll('.fantasma, .proyectil, .chispa').forEach(e => e.remove());   // restos de un lanzamiento
  $('escena').style.backgroundImage = `url(img/backgrounds/web/${bioma}.jpg)`;
}

// Muestra el sprite número n del monstruo de ese bioma.
export function ponerMonstruo(bioma, n) {
  $('monstruo').src = `img/monsters/${bioma}_${n}.png`;
}

// Cambia la pose de la heroína; si se indica ms, vuelve a 'normal' pasado ese tiempo.
export function ponerHeroe(pose, ms = 0) {
  clearTimeout(temporizadorHeroe);
  $('heroe').src = `img/hero/web/${pose}.webp`;
  if (ms) temporizadorHeroe = setTimeout(() => { $('heroe').src = 'img/hero/web/normal.webp'; }, ms);
}

// ---------- Lanzamiento ----------
// La heroína lanza una bola con el número respondido y el propio monstruo recibe el golpe.
// Se usa la Web Animations API porque necesitamos las posiciones reales de cada elemento.
//  · ok = true : el monstruo destella y sale despedido, con chispas (suena el maullido).
//  · ok = false: la bola rebota, el monstruo se sacude y embiste a la heroína (suena "perdio").
//  · Sin número (se acabó el tiempo): no hay lanzamiento, el monstruo ya está sobre la heroína.
// `alTerminar` se llama al acabar toda la animación: entonces el juego pasa a la siguiente pregunta.
// Con "reducir movimiento" activado en el sistema la bola va en línea recta y sin sacudidas.
const al = arr => arr[Math.floor(Math.random() * arr.length)];
const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function lanzar({ numero, ok, especial }, alTerminar) {
  const esc = $('escena'), h = $('heroe'), m = $('monstruo');
  const golpeHeroe = () => { efecto('golpe'); ponerHeroe('golpe', 800); sonar('perdio'); };
  m.classList.add('quieto');                                  // deja de andar mientras recibe o da el golpe
  const terminar = () => { m.classList.remove('quieto'); alTerminar(); };
  if (numero == null) { golpeHeroe(); setTimeout(terminar, 900); return; }

  const reducido = sinMovimiento();
  const e = esc.getBoundingClientRect(), hr = h.getBoundingClientRect(), mr = m.getBoundingClientRect();
  const x0 = hr.left - e.left + hr.width * 0.75, y0 = hr.top - e.top + hr.height * 0.35;   // mano de la heroína
  const x1 = mr.left - e.left + mr.width * 0.5, y1 = mr.top - e.top + mr.height * 0.45;    // centro del monstruo

  const p = document.createElement('div');
  p.className = 'proyectil'; p.textContent = numero;
  esc.appendChild(p);
  ponerHeroe(especial ? 'ataque_especial' : al(['ataque', 'magia']));   // con escudos: ataque especial

  const dur = Math.max(450, Math.min(800, Math.hypot(x1 - x0, y1 - y0) * 1.1));
  p.animate([                                                   // trayectoria en arco
    { transform: `translate(${x0}px, ${y0}px) scale(.5)` },
    { transform: `translate(${(x0 + x1) / 2}px, ${reducido ? (y0 + y1) / 2 : Math.min(y0, y1) - 70}px) scale(1)`, offset: 0.5 },
    { transform: `translate(${x1}px, ${y1}px) scale(1.1)` },
  ], { duration: dur, easing: 'ease-in' }).onfinish = () => {
    if (ok) { p.remove(); acierto(m, esc, x1, y1, reducido, terminar); }
    else fallo(p, m, x1, y1, hr, mr, reducido, golpeHeroe, terminar);
  };
}

function acierto(m, esc, x1, y1, reducido, terminar) {
  ponerHeroe('acierto', 800);
  sonar('meow');
  // El monstruo destella y sale despedido (propiedades individuales para no pisar su transform)
  m.animate(reducido ? [{ opacity: 1 }, { opacity: 0 }] : [
    { filter: 'brightness(1)', opacity: 1, translate: '0 0', rotate: '0deg', scale: '1' },
    { filter: 'brightness(3)', opacity: 1, offset: 0.2 },
    { filter: 'brightness(1)', opacity: 0, translate: '90px -60px', rotate: '40deg', scale: '.6' },
  ], { duration: 650, easing: 'ease-out' }).onfinish = terminar;
  // Chispas con la estrella del HUD
  for (let i = 0; i < 7; i++) {
    const c = document.createElement('img');
    c.src = 'img/ui/estrella.png'; c.className = 'chispa'; esc.appendChild(c);
    const ang = (i / 7) * 2 * Math.PI + Math.random() * 0.5, d = 50 + Math.random() * 40;
    c.animate([
      { transform: `translate(${x1}px, ${y1}px) scale(.4)`, opacity: 1 },
      { transform: `translate(${x1 + Math.cos(ang) * d}px, ${y1 + Math.sin(ang) * d}px) scale(1)`, opacity: 0 },
    ], { duration: 500, easing: 'ease-out' }).onfinish = () => c.remove();
  }
}

function fallo(p, m, x1, y1, hr, mr, reducido, golpeHeroe, terminar) {
  // La bola rebota hacia atrás y cae al suelo
  p.animate([
    { transform: `translate(${x1}px, ${y1}px) scale(1.1) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${x1 + 40}px, ${y1 - 60}px) scale(.9) rotate(180deg)`, opacity: 1, offset: 0.4 },
    { transform: `translate(${x1 + 90}px, ${y1 + 50}px) scale(.7) rotate(400deg)`, opacity: 0 },
  ], { duration: 550, easing: 'ease-out' }).onfinish = () => p.remove();
  // El monstruo ni se inmuta: se sacude, embiste a la heroína y se desvanece
  const dx = (hr.left + hr.width * 0.8) - mr.left;
  if (reducido) {
    m.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 700 }).onfinish = terminar;
    setTimeout(golpeHeroe, 500);
    return;
  }
  m.animate([
    { translate: '0 0', rotate: '0deg' },
    { translate: '6px 0', rotate: '3deg', offset: 0.25 },
    { translate: '-6px 0', rotate: '-3deg', offset: 0.5 },
    { translate: '0 0', rotate: '0deg', offset: 0.7 },
    { translate: `${dx}px 0`, rotate: '-8deg', opacity: 1, offset: 0.9 },
    { translate: `${dx}px 0`, rotate: '-8deg', opacity: 0 },
  ], { duration: 1000, easing: 'ease-in-out' }).onfinish = terminar;
  setTimeout(golpeHeroe, 900);   // justo cuando el monstruo la alcanza
}

// ---------- Escudos activos ----------
let temporizadorToast;
// Mensaje breve sobre la escena.
export function toast(txt, ms = 2500) {
  const t = $('toast');
  t.textContent = txt; t.classList.add('ver');
  clearTimeout(temporizadorToast);
  temporizadorToast = setTimeout(() => t.classList.remove('ver'), ms);
}

// Pulsar el icono de escudos del HUD llama a `fn` (el juego decide si se puede usar).
export function alUsarEscudo(fn) {
  $('hud').addEventListener('click', e => { if (e.target.closest('.hud-escudos')) fn(); });
}

// Muestra el efecto del escudo: congelar, retroceder o pista.
export function efectoEscudo({ efecto, pista }) {
  const m = $('monstruo');
  ponerHeroe('magia', 700);
  if (efecto === 'congelar') { m.classList.add('congelado'); toast('❄️ ¡Monstruo congelado!'); }
  else if (efecto === 'retroceder') {
    m.classList.add('retrocede'); setTimeout(() => m.classList.remove('retrocede'), 700);
    toast('💨 ¡El monstruo retrocede!');
  } else if (pista.quitar != null) {
    [...$('opciones').children].find(b => b.textContent === String(pista.quitar))?.classList.add('tachada');
    toast('💡 Te quito una respuesta');
  } else toast(`💡 ${pista.texto}`, 5000);
}
export function descongelar() { $('monstruo').classList.remove('congelado'); }

// ---------- Extras: compañeros, aura, precarga, victoria ----------
// Un compañero cruza la escena unos segundos (solo decoración). Uno a la vez.
export function companero() {
  const esc = $('escena');
  if (esc.querySelector('.companero')) return;
  const c = document.createElement('img');
  c.className = 'companero'; c.alt = ''; c.src = `img/companions/${al(COMPANEROS)}.png`;
  esc.appendChild(c);
  c.animate(sinMovimiento()
    ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
    : [{ translate: '-120px 0', opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.15 },
       { translate: '0 -16px', offset: 0.35 }, { translate: '0 0', offset: 0.55 },
       { translate: '0 -16px', offset: 0.75 }, { translate: '0 0', opacity: 0 }],
    { duration: 4500 }).onfinish = () => c.remove();
}

// Aura dorada alrededor de la heroína que crece con el nivel.
export function ponerAura(nivel) {
  $('heroe').style.filter = nivel > 1 ? `drop-shadow(0 0 ${(nivel - 1) * 3}px rgba(255, 200, 87, .9))` : '';
}

// Carga las imágenes en segundo plano para que no haya parpadeos al cambiar de pose o de escenario.
export function precargar(urls) { urls.forEach(u => { new Image().src = u; }); }

// Pantalla de victoria: texto y confeti.
export function pintarVictoria(r) {
  $('victoria-texto').textContent = `¡Has completado los ${r.nivel} niveles con ${r.puntos} puntos!`;
  const cont = $('confeti'), colores = ['#ffc857', '#3fe0a5', '#ff6b6b', '#5ad2ff', '#c792ff'];
  cont.replaceChildren(...Array.from({ length: 90 }, () => {
    const i = document.createElement('i');
    i.style.cssText = `left:${Math.random() * 100}%;background:${al(colores)};` +
      `animation-duration:${2.5 + Math.random() * 2.5}s;animation-delay:${Math.random() * 2.5}s;rotate:${Math.random() * 360}deg`;
    return i;
  }));
}
