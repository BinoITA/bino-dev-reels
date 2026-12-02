// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// L'ancora: Bino sta sempre nello stesso punto dello schermo, in tutti i mondi. Un pixel di Bino = 56 px.
// Nel mondo 3D un pixel di Bino è 1 unità e il centro di Bino è l'origine: la cella (riga r, colonna c)
// ha il centro in (c - 7.5, 8 - r, 0).
import musica from "./musica.json";

export const P = 56;
export const X0 = (1080 - 16 * P) / 2; // 92
export const Y0 = 470;
const CENTRO_Y = Y0 + 8.5 * P; // 946 px

/** Camera quasi ortogonale: fov 18°, a una distanza tale che sul piano z = 0 un'unità sia P px. */
export const CAM = {
  fov: 18,
  distanza: 1920 / P / (2 * Math.tan((9 * Math.PI) / 180)),
  guardaY: -(960 - CENTRO_Y) / P, // il centro di Bino resta a 946 px
};

export const FPS = 30;

// ------------------------------------------------------------------ i colpi del brano ("eye of ra", pezzo da 45,05 s)

export const BATTUTE: number[] = musica.battute;
export const PASSO = 60 / musica.bpm; // 0,406 s
/** Tempo (s) del colpo n, contato da 0 (il drop è il colpo 16). Oltre la fine si prosegue al passo medio. */
export const colpo = (n: number) => {
  if (n >= 0 && n < BATTUTE.length && Number.isInteger(n)) return BATTUTE[n];
  const i = Math.max(0, Math.min(BATTUTE.length - 2, Math.floor(n)));
  const t0 = BATTUTE[i];
  const t1 = BATTUTE[i + 1];
  return t0 + (n - i) * (t1 - t0);
};
export const DROP: number = (musica as { indiceDrop?: number }).indiceDrop ?? 16;
/** Colpi forti di basso (indici), per gli eventi grandi. */
export const FORTI: number[] = musica.bassi.map((b, i) => (b > 0.8 ? i : -1)).filter((i) => i >= 0);
/** Posizione continua in colpi al tempo t. */
export const inColpi = (t: number) => {
  if (t <= BATTUTE[0]) return (t - BATTUTE[0]) / PASSO;
  for (let i = 0; i < BATTUTE.length - 1; i++) if (t < BATTUTE[i + 1]) return i + (t - BATTUTE[i]) / (BATTUTE[i + 1] - BATTUTE[i]);
  return BATTUTE.length - 1 + (t - BATTUTE[BATTUTE.length - 1]) / PASSO;
};
/** 1 sul colpo, poi scende (per luci e pulsazioni). */
export const pulsazione = (t: number, decadimento = 0.12) => {
  const b = Math.floor(inColpi(t));
  if (b < 0) return 0;
  return Math.exp(-(t - colpo(b)) / decadimento);
};
