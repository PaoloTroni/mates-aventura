// ============================================================
// main.js — Conecta juego, interfaz, sonido y almacenamiento.
// ============================================================
import { Juego } from './game.js';
import * as UI from './ui.js';
import * as S from './storage.js';
import * as Snd from './sonidos.js';
import { MONSTRUOS, BIOMAS, PRECARGA } from './assets.js';

const al = arr => arr[Math.floor(Math.random() * arr.length)];
let bioma = null;      // escenario actual
let nivelPrev = 0;     // para detectar la subida de nivel

const datos = S.cargar();
const juego = new Juego(datos.stats);

// --- Eventos del juego → interfaz / sonido / guardado ---
juego.on('pregunta', p => {
  const b = BIOMAS[(p.nivel - 1) % BIOMAS.length];                  // un escenario por nivel (se repiten en 5-8)
  if (b !== bioma) { bioma = b; UI.ponerEscena(b); }
  if (nivelPrev && p.nivel > nivelPrev) UI.ponerHeroe('correr', 1200);   // sube de nivel
  nivelPrev = p.nivel;
  UI.ponerAura(p.nivel);
  UI.descongelar();
  UI.ponerMonstruo(bioma, 1 + Math.floor(Math.random() * MONSTRUOS[bioma]));   // monstruo distinto en cada pregunta
  UI.pintarMonstruo(0);
  UI.pintarPregunta(p, valor => juego.responder(valor));
});
juego.on('estado', UI.pintarHud);
juego.on('tick', UI.pintarMonstruo);
// La interfaz anima el golpe (acierto o fallo) y, al terminar, el juego continúa.
juego.on('acierto', d => UI.lanzar({ ...d, ok: true }, () => juego.continuar()));
juego.on('golpe', d => UI.lanzar({ ...d, ok: false }, () => juego.continuar()));
juego.on('escudo', UI.efectoEscudo);
juego.on('descongelado', UI.descongelar);
juego.on('companero', UI.companero);
juego.on('respuesta', ({ tipo, ok }) => { S.registrarRespuesta(datos, tipo, ok); S.guardar(datos); });
juego.on('fin', r => {
  S.registrarPartida(datos, r.puntos); S.guardar(datos);
  if (r.victoria) { UI.pintarVictoria(r); UI.mostrarPantalla('pantalla-victoria'); }
  else { UI.pintarFin(r); UI.mostrarPantalla('pantalla-fin'); }
});

// --- Bucle de animación: avisa al juego del tiempo transcurrido ---
let ultimo = performance.now();
function bucle(ahora) {
  juego.tick(Math.min(0.1, (ahora - ultimo) / 1000));   // limita dt si la pestaña estuvo en segundo plano
  ultimo = ahora;
  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);

// --- Pantallas y botones ---
const jugar = () => {
  Snd.musicaOff();
  bioma = null; nivelPrev = 0;
  UI.reiniciarHud(); UI.ponerHeroe('normal');
  UI.mostrarPantalla('pantalla-juego');
  ultimo = performance.now();
  juego.iniciar();
};
const inicio = () => { UI.pintarResumen(datos); UI.mostrarPantalla('pantalla-inicio'); Snd.musicaOn(); };
const etiquetaSonido = () => { document.getElementById('btn-sonido').textContent = Snd.estaEnSilencio() ? '🔇 Sonido' : '🔊 Sonido'; };

document.getElementById('pantalla-portada').onclick = () => { inicio(); };   // el toque permite reproducir audio
document.getElementById('btn-jugar').onclick = jugar;
document.querySelectorAll('.btn-otra').forEach(b => { b.onclick = jugar; });
document.querySelectorAll('.btn-inicio').forEach(b => { b.onclick = inicio; });
document.getElementById('btn-sonido').onclick = () => { Snd.alternarSilencio(); etiquetaSonido(); };
document.getElementById('btn-exportar').onclick = () => S.exportarJSON(datos);
document.getElementById('file-importar').onchange = async e => {
  try {
    const nuevos = await S.importarJSON(e.target.files[0]);
    Object.assign(datos, nuevos); juego.stats = datos.stats; S.guardar(datos);
    UI.pintarResumen(datos); UI.aviso('Copia cargada.');
  } catch { UI.aviso('Ese archivo no es una copia válida.'); }
  e.target.value = '';
};

// --- Arranque ---
UI.crearTeclado();
UI.alUsarEscudo(() => juego.usarEscudo());
UI.precargar(PRECARGA);
UI.pintarResumen(datos);
etiquetaSonido();
