// ============================================================
// assets.js — Catálogo de imágenes. Si añades o quitas archivos, actualiza aquí.
// Las versiones ligeras (web/) se generan con: python3 tools/optimizar_imagenes.py
// ============================================================
// Monstruos: img/monsters/<bioma>_<n>.png (n = 1..número indicado)
export const MONSTRUOS = { bosque: 1, hielo: 1, mar: 1, volcan: 1 };
export const BIOMAS = Object.keys(MONSTRUOS);   // el orden marca el escenario de cada nivel
export const COMPANEROS = ['buho', 'dragon', 'gato', 'hada', 'unicornio', 'zorro'];   // img/companions/<nombre>.png
export const POSES = ['normal', 'ataque', 'ataque_especial', 'magia', 'acierto', 'golpe', 'correr'];   // img/hero/web/<pose>.webp

// Todo lo que conviene tener ya en caché antes de jugar (evita parpadeos al cambiar de pose o de escenario).
export const PRECARGA = [
  ...POSES.map(p => `img/hero/web/${p}.webp`),
  ...BIOMAS.map(b => `img/backgrounds/web/${b}.jpg`),
  ...BIOMAS.flatMap(b => Array.from({ length: MONSTRUOS[b] }, (_, i) => `img/monsters/${b}_${i + 1}.png`)),
  ...COMPANEROS.map(c => `img/companions/${c}.png`),
  'img/hero/web/ganadora.webp',
];
