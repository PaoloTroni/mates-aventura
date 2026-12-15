// ============================================================
// game.js — Lógica de una ronda: vidas, escudos, puntos, nivel,
// temporizador (monstruo que se acerca). No toca el DOM: avisa
// a la interfaz mediante eventos (on / emit).
// ============================================================
import { TIPOS, generarPregunta } from './generators.js';

// Reglas ajustables en un solo sitio.
export const CFG = {
  vidasIni: 5,                // vidas al empezar
  vidasMax: 10,               // tope de vidas acumulables
  nivelMax: 8,                // al completar este nivel se gana el juego
  aciertosPorNivel: 8,        // aciertos para subir de nivel
  nivelMaxOpciones: 3,        // hasta este nivel hay 3 opciones; después se teclea
  rachaParaEscudo: 3,         // aciertos seguidos para ganar 1 escudo
  rachaParaVida: 10,          // aciertos seguidos para ganar 1 vida
  pasosMonstruo: 3,           // pasos del monstruo hasta golpear (el tiempo de cada paso: generators.js)
  puntosAcierto: 10,          // puntos base por acierto (+ bonus de racha, hasta 10)
  segundosCongelado: 10,      // duración del escudo "congelar"
  puntosParaCompanero: 100,   // cada tantos puntos aparece un compañero
  fallosParaCompanero: 3,     // o tras tantos fallos seguidos
};
// Efecto que da un escudo al usarlo (se elige al azar).
const EFECTOS_ESCUDO = ['congelar', 'pista', 'retroceder'];

export class Juego {
  constructor(stats) { this.stats = stats; this.oyentes = {}; this.activo = false; }

  // Suscribe una función a un evento: pregunta, estado, acierto, golpe, escudo, descongelado,
  // companero, respuesta, tick, fin.
  on(ev, fn) { (this.oyentes[ev] ||= []).push(fn); }
  emit(ev, d) { (this.oyentes[ev] || []).forEach(f => f(d)); }

  // Empieza una ronda nueva.
  iniciar() {
    Object.assign(this, {
      vidas: CFG.vidasIni, escudos: 0, puntos: 0, racha: 0, rachaFallos: 0, aciertos: 0, nivel: 1,
      activo: true,
      esperando: false,   // true mientras la interfaz anima un golpe: el reloj se para y se ignoran respuestas
      congelado: 0,       // segundos que le quedan al monstruo congelado
      ganada: false,
    });
    this.siguiente();
  }

  // Elige tipo de operación. Peso mayor a los tipos con más proporción de fallos (adaptativo).
  elegirTipo() {
    const pesos = TIPOS.map(t => { const s = this.stats[t]; return 1 + (3 * s.fallo) / (s.ok + s.fallo + 1); });
    let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
    for (let i = 0; i < TIPOS.length; i++) { r -= pesos[i]; if (r <= 0) return TIPOS[i]; }
    return TIPOS[0];
  }

  // Prepara la siguiente pregunta y reinicia el temporizador y el monstruo.
  siguiente() {
    this.pregunta = generarPregunta(this.elegirTipo(), this.nivel, CFG.nivelMaxOpciones);
    this.t = 0; this.pasos = 0; this.congelado = 0; this.quitadas = [];
    this.emit('pregunta', this.pregunta);
    this.emitEstado();
  }

  emitEstado() {
    this.emit('estado', { vidas: this.vidas, escudos: this.escudos, puntos: this.puntos, nivel: this.nivel, racha: this.racha });
  }

  // El jugador responde con un número. Devuelve true si acierta.
  responder(valor) {
    if (!this.activo || this.esperando) return false;
    const ok = valor === this.pregunta.respuesta;
    const especial = this.escudos > 0;   // con escudos, la heroína usa su ataque especial
    this.emit('respuesta', { tipo: this.pregunta.tipo, ok });
    if (ok) this.acertar(valor, especial); else this.fallar(valor, especial);
    return ok;
  }

  // Premios: puntos (con bonus de racha), escudo cada 3 aciertos, vida extra cada 10, sube de nivel.
  // Después la interfaz anima el golpe y llama a continuar().
  acertar(numero, especial) {
    const antes = this.puntos;
    this.racha++; this.aciertos++; this.rachaFallos = 0;
    this.puntos += CFG.puntosAcierto + Math.min(this.racha, 10);
    if (this.racha % CFG.rachaParaEscudo === 0) this.escudos++;
    if (this.racha % CFG.rachaParaVida === 0) this.vidas = Math.min(CFG.vidasMax, this.vidas + 1);
    this.nivel = Math.min(CFG.nivelMax, 1 + Math.floor(this.aciertos / CFG.aciertosPorNivel));
    this.ganada = this.aciertos >= CFG.aciertosPorNivel * CFG.nivelMax;
    this.esperando = true;
    this.emit('acierto', { numero, especial });
    this.emitEstado();
    if (Math.floor(this.puntos / CFG.puntosParaCompanero) > Math.floor(antes / CFG.puntosParaCompanero)) this.emit('companero', 'puntos');
  }

  // Un fallo (o agotar el tiempo) siempre cuesta una vida: los escudos ya no absorben golpes,
  // ahora se usan a mano (usarEscudo). Los puntos NO se pierden.
  // `numero` es lo que lanzó el jugador (undefined si falló por tiempo: no hay lanzamiento).
  fallar(numero, especial = false) {
    this.racha = 0; this.rachaFallos++; this.vidas--;
    this.esperando = true;
    this.emit('golpe', { numero, especial });
    this.emitEstado();
    if (this.rachaFallos % CFG.fallosParaCompanero === 0) this.emit('companero', 'animo');
  }

  // La interfaz avisa de que terminó de animar el golpe: fin de ronda, victoria o siguiente pregunta.
  continuar() {
    if (!this.esperando) return;
    this.esperando = false;
    if (this.ganada || this.vidas <= 0) this.terminar(); else this.siguiente();
  }

  terminar() {
    this.activo = false;
    this.emit('fin', { puntos: this.puntos, nivel: this.nivel, victoria: this.ganada });
  }

  // Gasta un escudo y aplica un efecto al azar: congelar al monstruo, dar una pista o hacerlo retroceder.
  usarEscudo() {
    if (!this.activo || this.esperando || this.escudos < 1) return;
    this.escudos--;
    const efecto = EFECTOS_ESCUDO[Math.floor(Math.random() * EFECTOS_ESCUDO.length)];
    if (efecto === 'congelar') this.congelado = CFG.segundosCongelado;
    if (efecto === 'retroceder') { this.t = 0; this.pasos = 0; }
    this.emit('escudo', { efecto, pista: efecto === 'pista' ? this.pista() : null });
    this.emitEstado();
  }

  // Con opciones: quita una respuesta mala. Sin opciones: da la primera cifra, o un rango si es de una cifra.
  pista() {
    const r = this.pregunta.respuesta, ops = this.pregunta.opciones;
    if (ops) {
      const malas = ops.filter(o => o !== r && !this.quitadas.includes(o));
      if (!malas.length) return { texto: '¡Es la que queda!' };
      const q = malas[Math.floor(Math.random() * malas.length)];
      this.quitadas.push(q);
      return { quitar: q };
    }
    const s = String(r);
    return { texto: s.length > 1 ? `Empieza por ${s[0]}` : `Está entre ${Math.max(0, r - 1)} y ${r + 1}` };
  }

  // Se llama en cada frame con los segundos transcurridos. Al agotar el tiempo el monstruo
  // da un paso y el reloj se reinicia; al tercer paso golpea. Parado mientras se anima un golpe.
  tick(dt) {
    if (!this.activo || this.esperando) return;
    if (this.congelado > 0) {
      this.congelado -= dt;
      if (this.congelado <= 0) { this.congelado = 0; this.emit('descongelado'); }
      return;
    }
    this.t += dt;
    if (this.t >= this.pregunta.tiempo) {
      this.t = 0; this.pasos++;
      if (this.pasos >= CFG.pasosMonstruo) {
        this.emit('respuesta', { tipo: this.pregunta.tipo, ok: false });
        this.fallar();
        return;
      }
    }
    // distancia 0..1 del monstruo a la heroína, para la animación
    this.emit('tick', (this.pasos + this.t / this.pregunta.tiempo) / CFG.pasosMonstruo);
  }
}
