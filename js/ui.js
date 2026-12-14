// ============================================================
// ui.js — Todo lo que toca el DOM: pantallas, pregunta, teclado,
// casillas de respuesta y efectos. No contiene reglas del juego.
// ============================================================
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
    hud.innerHTML = GRUPOS.map(([k, i]) =>
      `<span class="hud-${k}"><img class="ico" src="img/ui/${i}.png" alt=""><b></b></span>`).join('') +
      '<span class="hud-nivel"></span>';
  }
  for (const [k] of GRUPOS) hud.querySelector(`.hud-${k} b`).textContent = e[k];
  hud.querySelector('.hud-nivel').textContent = `Nivel ${e.nivel}`;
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
  $('escena').style.backgroundImage = `url(img/backgrounds/${bioma}.png)`;
}

// Muestra el sprite número n del monstruo de ese bioma.
export function ponerMonstruo(bioma, n) {
  $('monstruo').src = `img/monsters/${bioma}_${n}.png`;
}

// Cambia la pose de la heroína; si se indica ms, vuelve a 'normal' pasado ese tiempo.
export function ponerHeroe(pose, ms = 0) {
  clearTimeout(temporizadorHeroe);
  $('heroe').src = `img/hero/${pose}.png`;
  if (ms) temporizadorHeroe = setTimeout(() => { $('heroe').src = 'img/hero/normal.png'; }, ms);
}

// ---------- Lanzamiento ----------
// La heroína lanza una bola con el número respondido (acierte o falle). Se usa la Web Animations API
// porque necesitamos las posiciones reales de cada elemento.
//  · ok = true : el monstruo recibe el golpe, destella y sale despedido, con chispas.
//  · ok = false: la bola rebota, el monstruo se sacude y embiste a la heroína; `alImpacto` se llama
//                cuando la alcanza (es donde main.js pone el sacudón y la pose de golpe).
// Si no hay número (se acabó el tiempo) no hay lanzamiento. Con "reducir movimiento" activado en el
// sistema, la bola va en línea recta y sin giros ni sacudidas, pero se sigue viendo.
export function lanzar(numero, ok, alImpacto = () => {}) {
  const esc = $('escena'), h = $('heroe'), m = $('monstruo');
  if (numero == null) { if (ok) ponerHeroe('acierto', 800); alImpacto(); return; }
  const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const e = esc.getBoundingClientRect(), hr = h.getBoundingClientRect(), mr = m.getBoundingClientRect();
  const x0 = hr.left - e.left + hr.width * 0.75, y0 = hr.top - e.top + hr.height * 0.35;   // mano de la heroína
  const x1 = mr.left - e.left + mr.width * 0.5, y1 = mr.top - e.top + mr.height * 0.45;    // centro del monstruo

  // El monstruo actual queda como "fantasma" para recibir el golpe; el juego ya prepara el siguiente.
  const cs = getComputedStyle(m);
  const f = m.cloneNode();
  f.removeAttribute('id'); f.className = 'fantasma';
  Object.assign(f.style, { position: 'absolute', bottom: cs.bottom, right: cs.right, height: cs.height,
    width: cs.width, maxWidth: 'none', zIndex: 1, pointerEvents: 'none' });   // mismo tamaño que el real
  esc.appendChild(f);

  const p = document.createElement('div');
  p.className = 'proyectil'; p.textContent = numero;
  esc.appendChild(p);
  ponerHeroe('magia');

  const dur = Math.max(450, Math.min(800, Math.hypot(x1 - x0, y1 - y0) * 1.1));
  p.animate([                                                   // trayectoria en arco
    { transform: `translate(${x0}px, ${y0}px) scale(.5)` },
    { transform: `translate(${(x0 + x1) / 2}px, ${reducido ? (y0 + y1) / 2 : Math.min(y0, y1) - 70}px) scale(1)`, offset: 0.5 },
    { transform: `translate(${x1}px, ${y1}px) scale(1.1)` },
  ], { duration: dur, easing: 'ease-in' }).onfinish = () => ok ? acierto(p, f, esc, x1, y1) : fallo(p, f, esc, x1, y1, hr, mr, alImpacto, reducido);
}

function acierto(p, f, esc, x1, y1) {
  p.remove();
  ponerHeroe('acierto', 800);
  // Impacto: el monstruo destella y sale despedido (propiedades individuales para no pisar su transform)
  f.animate([
    { filter: 'brightness(1)', opacity: 1, translate: '0 0', rotate: '0deg', scale: '1' },
    { filter: 'brightness(3)', opacity: 1, offset: 0.2 },
    { filter: 'brightness(1)', opacity: 0, translate: '90px -60px', rotate: '40deg', scale: '.6' },
  ], { duration: 650, easing: 'ease-out' }).onfinish = () => f.remove();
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

function fallo(p, f, esc, x1, y1, hr, mr, alImpacto, reducido) {
  // La bola rebota hacia atrás y cae al suelo
  p.animate([
    { transform: `translate(${x1}px, ${y1}px) scale(1.1) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${x1 + 40}px, ${y1 - 60}px) scale(.9) rotate(180deg)`, opacity: 1, offset: 0.4 },
    { transform: `translate(${x1 + 90}px, ${y1 + 50}px) scale(.7) rotate(400deg)`, opacity: 0 },
  ], { duration: 550, easing: 'ease-out' }).onfinish = () => p.remove();
  // El monstruo ni se inmuta: se sacude, embiste a la heroína y se desvanece
  const dx = (hr.left + hr.width * 0.8) - mr.left;
  if (reducido) {
    f.animate([{ opacity: 1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: 700 }).onfinish = () => f.remove();
    setTimeout(alImpacto, 500);
    return;
  }
  f.animate([
    { translate: '0 0', rotate: '0deg' },
    { translate: '6px 0', rotate: '3deg', offset: 0.25 },
    { translate: '-6px 0', rotate: '-3deg', offset: 0.5 },
    { translate: '0 0', rotate: '0deg', offset: 0.7 },
    { translate: `${dx}px 0`, rotate: '-8deg', opacity: 1, offset: 0.9 },
    { translate: `${dx}px 0`, rotate: '-8deg', opacity: 0 },
  ], { duration: 1000, easing: 'ease-in-out' }).onfinish = () => f.remove();
  setTimeout(alImpacto, 900);   // justo cuando el monstruo la alcanza
}
