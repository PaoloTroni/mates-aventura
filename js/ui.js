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
