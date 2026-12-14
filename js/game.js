// ============================================================
// game.js — Lógica de una ronda: vidas, escudos, puntos, nivel,
// temporizador (monstruo que se acerca). No toca el DOM: avisa
// a la interfaz mediante eventos (on / emit).
// ============================================================
import { TIPOS, generarPregunta } from "./generators.js";

// Reglas ajustables en un solo sitio.
export const CFG = {
  vidasIni: 5,
  vidasMax: 10,
  nivelMax: 8,
  aciertosPorNivel: 8, // sube de nivel cada 5 aciertos
  nivelMaxOpciones: 3, // hasta este nivel hay 3 opciones
  rachaParaEscudo: 3,
  rachaParaVida: 10,
  pasosMonstruo: 3, // pasos del monstruo hasta golpear
  puntosAcierto: 10,
};

export class Juego {
  constructor(stats) {
    this.stats = stats;
    this.oyentes = {};
    this.activo = false;
  }

  // Suscribe una función a un evento: pregunta, estado, acierto, golpe, escudo, paso, respuesta, fin.
  on(ev, fn) {
    (this.oyentes[ev] ||= []).push(fn);
  }
  emit(ev, d) {
    (this.oyentes[ev] || []).forEach((f) => f(d));
  }

  // Empieza una ronda nueva.
  iniciar() {
    Object.assign(this, {
      vidas: CFG.vidasIni,
      escudos: 0,
      puntos: 0,
      racha: 0,
      aciertos: 0,
      nivel: 1,
      activo: true,
    });
    this.siguiente();
  }

  // Elige tipo de operación. Peso mayor a los tipos con más proporción de fallos (adaptativo).
  elegirTipo() {
    const pesos = TIPOS.map((t) => {
      const s = this.stats[t];
      return 1 + (3 * s.fallo) / (s.ok + s.fallo + 1);
    });
    let r = Math.random() * pesos.reduce((a, b) => a + b, 0);
    for (let i = 0; i < TIPOS.length; i++) {
      r -= pesos[i];
      if (r <= 0) return TIPOS[i];
    }
    return TIPOS[0];
  }

  // Prepara la siguiente pregunta y reinicia el temporizador y el monstruo.
  siguiente() {
    this.pregunta = generarPregunta(
      this.elegirTipo(),
      this.nivel,
      CFG.nivelMaxOpciones
    );
    this.t = 0;
    this.pasos = 0;
    this.emit("pregunta", this.pregunta);
    this.emitEstado();
  }

  emitEstado() {
    this.emit("estado", {
      vidas: this.vidas,
      escudos: this.escudos,
      puntos: this.puntos,
      nivel: this.nivel,
      racha: this.racha,
    });
  }

  // El jugador responde con un número. Devuelve true si acierta.
  responder(valor) {
    if (!this.activo) return false;
    const ok = valor === this.pregunta.respuesta;
    this.emit("respuesta", { tipo: this.pregunta.tipo, ok });
    if (ok) this.acertar();
    else this.fallar(valor);
    return ok;
  }

  // Premios: puntos (con bonus de racha), escudo cada 3 aciertos, vida extra cada 10, sube de nivel.
  acertar() {
    this.racha++;
    this.aciertos++;
    this.puntos += CFG.puntosAcierto + Math.min(this.racha, 10);
    if (this.racha % CFG.rachaParaEscudo === 0) this.escudos++;
    if (this.racha % CFG.rachaParaVida === 0)
      this.vidas = Math.min(CFG.vidasMax, this.vidas + 1);
    this.nivel = Math.min(
      CFG.nivelMax,
      1 + Math.floor(this.aciertos / CFG.aciertosPorNivel)
    );
    this.emit("acierto", this.pregunta.respuesta); // la respuesta viaja en el proyectil
    this.siguiente();
  }

  // Castigo suave: primero gasta escudo; si no hay, pierde una vida. Los puntos NO se pierden.
  // `valor` es el número que lanzó el jugador (undefined si falló por tiempo: no hay lanzamiento).
  fallar(valor) {
    this.racha = 0;
    if (this.escudos > 0) {
      this.escudos--;
      this.emit("escudo", valor);
    } else {
      this.vidas--;
      this.emit("golpe", valor);
    }
    if (this.vidas <= 0) return this.terminar();
    this.siguiente();
  }

  terminar() {
    this.activo = false;
    this.emit("fin", { puntos: this.puntos, nivel: this.nivel });
  }

  // Se llama en cada frame con los segundos transcurridos. Al agotar el tiempo el monstruo
  // da un paso y el reloj se reinicia; al tercer paso golpea.
  tick(dt) {
    if (!this.activo) return;
    this.t += dt;
    if (this.t >= this.pregunta.tiempo) {
      this.t = 0;
      this.pasos++;
      this.emit("paso");
      if (this.pasos >= CFG.pasosMonstruo) {
        this.emit("respuesta", { tipo: this.pregunta.tipo, ok: false });
        this.fallar();
        return;
      }
    }
    // distancia 0..1 del monstruo al héroe, para la animación
    this.emit(
      "tick",
      (this.pasos + this.t / this.pregunta.tiempo) / CFG.pasosMonstruo
    );
  }
}
