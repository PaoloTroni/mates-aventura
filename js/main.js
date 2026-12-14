// ============================================================
// main.js — Conecta juego, interfaz y almacenamiento.
// ============================================================
import { Juego } from './game.js';
import * as UI from './ui.js';
import * as S from './storage.js';
import { MONSTRUOS, BIOMAS } from './assets.js';

const al = arr => arr[Math.floor(Math.random() * arr.length)];
let bioma = BIOMAS[0];   // escenario de la ronda actual

const datos = S.cargar();
const juego = new Juego(datos.stats);

// --- Eventos del juego → interfaz / guardado ---
juego.on('pregunta', p => {
  UI.ponerMonstruo(bioma, 1 + Math.floor(Math.random() * MONSTRUOS[bioma]));   // monstruo distinto en cada pregunta
  UI.pintarPregunta(p, valor => juego.responder(valor));
});
juego.on('estado', UI.pintarHud);
juego.on('tick', UI.pintarMonstruo);
// Siempre se lanza el número (acierte o falle). Si falla, el efecto llega cuando el monstruo alcanza a la heroína.
juego.on('acierto', n => UI.lanzar(n, true));
juego.on('golpe', n => UI.lanzar(n, false, () => { UI.efecto('golpe'); UI.ponerHeroe('golpe', 800); }));
juego.on('escudo', n => UI.lanzar(n, false, () => UI.efecto('golpe')));
juego.on('respuesta', ({ tipo, ok }) => { S.registrarRespuesta(datos, tipo, ok); S.guardar(datos); });
juego.on('fin', r => {
  S.registrarPartida(datos, r.puntos); S.guardar(datos);
  UI.pintarFin(r); UI.mostrarPantalla('pantalla-fin');
});

// --- Bucle de animación: avisa al juego del tiempo transcurrido ---
let ultimo = performance.now();
function bucle(ahora) {
  juego.tick(Math.min(0.1, (ahora - ultimo) / 1000));   // limita dt si la pestaña estuvo en segundo plano
  ultimo = ahora;
  requestAnimationFrame(bucle);
}
requestAnimationFrame(bucle);

// --- Botones ---
const jugar = () => { bioma = al(BIOMAS); UI.reiniciarHud(); UI.ponerEscena(bioma); UI.ponerHeroe('normal'); UI.mostrarPantalla('pantalla-juego'); ultimo = performance.now(); juego.iniciar(); };
const inicio = () => { UI.pintarResumen(datos); UI.mostrarPantalla('pantalla-inicio'); };
document.getElementById('btn-jugar').onclick = jugar;
document.getElementById('btn-otra').onclick = jugar;
document.getElementById('btn-inicio').onclick = inicio;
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
UI.pintarResumen(datos);
