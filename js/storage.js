// ============================================================
// storage.js — Guardado en localStorage + exportar/importar JSON
// ============================================================

const CLAVE = 'mates-aventura-v1';

// Estructura de datos por defecto (versionada por si cambia en el futuro).
function datosIniciales() {
  return {
    version: 1,
    partidas: 0,
    puntosTotales: 0,        // puntos acumulados de todas las rondas (no se pierden nunca)
    mejorPuntuacion: 0,
    stats: {                 // aciertos/fallos por tipo; alimenta la dificultad adaptativa
      expresion: { ok: 0, fallo: 0 }, suma: { ok: 0, fallo: 0 },
      resta: { ok: 0, fallo: 0 },     tabla: { ok: 0, fallo: 0 },
    },
    coleccion: [],           // reservado para armas/mascotas desbloqueadas (fase posterior)
  };
}

// Lee los datos guardados; si no hay o están corruptos, empieza de cero.
export function cargar() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    return crudo ? { ...datosIniciales(), ...JSON.parse(crudo) } : datosIniciales();
  } catch { return datosIniciales(); }
}

export function guardar(datos) {
  try { localStorage.setItem(CLAVE, JSON.stringify(datos)); } catch { /* almacenamiento lleno o bloqueado */ }
}

// Suma un acierto o un fallo al tipo de operación.
export function registrarRespuesta(datos, tipo, ok) {
  datos.stats[tipo][ok ? 'ok' : 'fallo']++;
}

// Al acabar una ronda: acumula puntos y actualiza el récord.
export function registrarPartida(datos, puntos) {
  datos.partidas++;
  datos.puntosTotales += puntos;
  datos.mejorPuntuacion = Math.max(datos.mejorPuntuacion, puntos);
}

// Descarga un .json con todos los datos (para pasarlos al otro dispositivo).
export function exportarJSON(datos) {
  const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mates-aventura-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// Lee un .json elegido por el usuario y devuelve los datos validados (Promise).
export function importarJSON(archivo) {
  return archivo.text().then(texto => {
    const d = JSON.parse(texto);
    if (d.version !== 1 || typeof d.puntosTotales !== 'number' || !d.stats) throw new Error('Archivo no válido');
    return { ...datosIniciales(), ...d };
  });
}
