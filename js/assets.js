// ============================================================
// assets.js — Catálogo de imágenes. Si añades o quitas monstruos
// en img/monsters/<bioma>_<n>.png, actualiza los números.
// ============================================================
export const MONSTRUOS = { bosque: 1, hielo: 1, mar: 1, volcan: 1 };
export const BIOMAS = Object.keys(MONSTRUOS);
export const POSES_ACIERTO = ['acierto', 'ataque'];   // img/hero/<pose>.png
