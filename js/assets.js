// ============================================================
// assets.js — Catálogo de imágenes. Si añades o quitas monstruos
// en img/monsters/<bioma>_<n>.png, actualiza los números.
// ============================================================
export const MONSTRUOS = { bosque: 5, hielo: 3, mar: 3, volcan: 3 };
export const BIOMAS = Object.keys(MONSTRUOS);
export const POSES_ACIERTO = ['acierto', 'ataque'];   // img/hero/<pose>.png
