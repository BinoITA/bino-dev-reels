// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Bino in pixel art: la "forma" che resta uguale in tutti i mondi. Ogni lettera è una parte del corpo.
//   G = cornice della TV, mani e piedi (verde)   K = schermo, braccia, gambe (nero)
//   W = occhi e sorriso (bianco)                 Y = lampadina e corpo (giallo)    R = guance (rosso)

export const GRIGLIA = [
  "       YY       ",
  "       YY       ",
  "       KK       ",
  " GGGGGGGGGGGGGG ",
  " GKKKKKKKKKKKKG ",
  " GKKWWKKKKWWKKG ",
  " GKWKKWKKWKKWKG ",
  " GKRKKKKKKKKRKG ",
  " GKKKWKKKKWKKKG ",
  " GKKKKWWWWKKKKG ",
  " GGGGGGGGGGGGGG ",
  "  KYYYYYYYYYYK  ",
  " KKYYYYGWYYYYKK ",
  " GGYYYYYYYYYYGG ",
  "   YYYYYYYYYY   ",
  "     KK  KK     ",
  "    GGG  GGG    ",
];
export const COLONNE = 16;
export const RIGHE = GRIGLIA.length;

/** Misure sullo schermo 1080×1920: un pixel di Bino è un quadrato di P px. */
export const P = 56;
export const X0 = (1080 - COLONNE * P) / 2;
export const Y0 = 400;

export const COLORI_PIXEL: Record<string, string> = {
  G: "#3FE08F",
  K: "#101010",
  W: "#FFFFFF",
  Y: "#FFD93D",
  R: "#FF6B6B",
};

/** La parte del corpo in un punto dello schermo (" " se è fuori da Bino). */
export const parteIn = (x: number, y: number) => {
  const c = Math.floor((x - X0) / P);
  const r = Math.floor((y - Y0) / P);
  if (r < 0 || r >= RIGHE || c < 0 || c >= COLONNE) return " ";
  return GRIGLIA[r][c];
};

/** Quanto un punto è lontano dalla sagoma (0 dentro), in px: serve per il bordo scuro dei mosaici. */
export const distanzaSagoma = (x: number, y: number) => {
  let best = Infinity;
  const c0 = Math.floor((x - X0) / P);
  const r0 = Math.floor((y - Y0) / P);
  for (let r = r0 - 1; r <= r0 + 1; r++)
    for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (r < 0 || r >= RIGHE || c < 0 || c >= COLONNE || GRIGLIA[r][c] === " ") continue;
      const dx = Math.max(X0 + c * P - x, 0, x - (X0 + (c + 1) * P));
      const dy = Math.max(Y0 + r * P - y, 0, y - (Y0 + (r + 1) * P));
      best = Math.min(best, Math.hypot(dx, dy));
    }
  return best;
};

/** Tutte le celle piene, con riga, colonna e parte. */
export const celle = () => {
  const out: { r: number; c: number; parte: string }[] = [];
  GRIGLIA.forEach((riga, r) => [...riga].forEach((p, c) => p !== " " && out.push({ r, c, parte: p })));
  return out;
};
