// ============================================================
// generators.js — Generadores de operaciones (funciones puras,
// sin DOM). Se pueden probar desde la consola de Node.
// ============================================================

export const TIPOS = ["expresion", "suma", "resta", "tabla"];

// Segundos disponibles en el nivel 1 para cada tipo. AJUSTA AQUÍ tras probar con tu hija.
const TIEMPO_BASE = { expresion: 50, suma: 45, resta: 45, tabla: 20 };

// Entero aleatorio entre min y max, ambos incluidos.
const rnd = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const mezclar = (arr) => [...arr].sort(() => Math.random() - 0.5);

// Tiempo para una pregunta: baja un 7 % por nivel y nunca menos de 8 s.
// Niveles 1-4: un 50 % más de tiempo que el base; niveles 5-8: el tiempo base.
const NIVELES_CON_MAS_TIEMPO = 4;
const FACTOR_MAS_TIEMPO = 1.5;
export function tiempoPara(tipo, nivel) {
  return Math.round(TIEMPO_BASE[tipo] * (nivel <= NIVELES_CON_MAS_TIEMPO ? FACTOR_MAS_TIEMPO : 1));
}

// Expresión de sumas y restas con cifras de una unidad. Ej.: "2+2+3-1+0="
// Garantiza que el acumulado nunca sea negativo ni pase de 15.
function genExpresion(nivel) {
  const terminos = 3 + (nivel >= 3 ? 1 : 0) + (nivel >= 5 ? 1 : 0);
  let acc = rnd(0, 9);
  let texto = String(acc);
  for (let i = 1; i < terminos; i++) {
    if (Math.random() < 0.5 && acc < 9) {
      const d = rnd(0, Math.min(9, 15 - acc));
      acc += d;
      texto += "+" + d;
    } else {
      const d = rnd(0, Math.min(9, acc));
      acc -= d;
      texto += "-" + d;
    }
  }
  return {
    tipo: "expresion",
    texto: texto + "=",
    respuesta: acc,
    vertical: false,
    extras: [],
  };
}

// Suma vertical. Niveles 1-2: 2 cifras sin llevadas. Nivel 3: 3 cifras sin llevadas.
// Desde el nivel 4: con llevadas (el salto de dificultad real).
function genSuma(nivel) {
  const cifras = nivel < 3 ? 2 : 3;
  const conLlevada = nivel >= 4;
  let a = "",
    b = "";
  for (let i = 0; i < cifras; i++) {
    const min = i === 0 ? 1 : 0; // la primera cifra nunca es 0
    if (conLlevada) {
      a += rnd(min, 9);
      b += rnd(min, 9);
    } else {
      const da = rnd(min, i === 0 ? 8 : 9); // sin llevada: da + db <= 9
      a += da;
      b += rnd(min, 9 - da);
    }
  }
  const A = Number(a),
    B = Number(b);
  return {
    tipo: "suma",
    a: A,
    b: B,
    op: "+",
    respuesta: A + B,
    vertical: true,
    extras: [Math.abs(A - B)],
  };
}

// Resta vertical (máx. decenas) SIN pedir prestado: cada cifra de b <= cifra de a.
// Ej.: 99-21 vale; 50-4 no (0 < 4 obligaría a pedir prestado).
function genResta(nivel) {
  const at = rnd(1, 9);
  let au = rnd(0, 9);
  if (nivel < 3 && au === 0) au = rnd(1, 9); // niveles bajos: restamos solo unidades
  let bt, bu;
  do {
    bt = nivel < 3 ? 0 : rnd(0, at);
    bu = rnd(0, au);
  } while (bt === 0 && bu === 0); // evitamos restar 0
  const A = at * 10 + au,
    B = bt * 10 + bu;
  return {
    tipo: "resta",
    a: A,
    b: B,
    op: "-",
    respuesta: A - B,
    vertical: true,
    extras: [A + B],
  };
}

// Tablas del 0, 1 y 2 (factor de 0 a 10). Ej.: "2 × 7 ="
function genTabla() {
  const a = [0, 1, 2][rnd(0, 2)],
    b = rnd(0, 10);
  return {
    tipo: "tabla",
    texto: `${a} × ${b} =`,
    a,
    b,
    respuesta: a * b,
    vertical: false,
    extras: [a + b],
  };
}

// Tres opciones: la correcta + 2 distractores plausibles
// (resultado de la operación contraria, ±1, ±10, cifras invertidas...).
function genOpciones(correcta, extras) {
  const cand = [
    correcta + 1,
    correcta - 1,
    correcta + 10,
    correcta - 10,
    correcta + 2,
    correcta - 2,
  ];
  const s = String(correcta);
  if (s.length > 1) cand.push(Number(s.split("").reverse().join("")));
  const set = new Set([correcta]);
  for (const c of [...extras, ...mezclar(cand)]) {
    if (set.size >= 3) break;
    if (c >= 0) set.add(c);
  }
  let relleno = correcta + 3;
  while (set.size < 3) set.add(relleno++); // por si faltan (respuestas muy pequeñas)
  return mezclar([...set]);
}

// Punto de entrada: devuelve la pregunta completa lista para jugar.
// nivelMaxOpciones: hasta ese nivel se muestran 3 opciones; después hay que escribir.
export function generarPregunta(tipo, nivel, nivelMaxOpciones = 3) {
  const gen = {
    expresion: genExpresion,
    suma: genSuma,
    resta: genResta,
    tabla: genTabla,
  }[tipo];
  const p = gen(nivel);
  p.nivel = nivel;
  p.tiempo = tiempoPara(tipo, nivel);
  p.opciones =
    nivel <= nivelMaxOpciones ? genOpciones(p.respuesta, p.extras) : null;
  return p;
}
