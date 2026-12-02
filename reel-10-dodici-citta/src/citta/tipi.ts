// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Versione 3: ogni città è un file in src/citta/ che esporta un oggetto Citta. Il palco (Palco.tsx) mette insieme
// camera, luci, effetti, il mondo della città e Bino fatto di cubetti con il materiale della città.
//
// Misure (valgono per tutte le città):
// - un pixel di Bino = 1 unità; il centro di Bino è l'origine; la cella (riga r, colonna c) ha il centro in (c - 7,5; 8 - r; 0);
// - i piedi di Bino toccano il suolo a y = -8,5; Bino è largo 16 e alto 17 unità, spesso 0,94 (una fila di cubetti);
// - la camera guarda Bino da z positivo, campo visivo 30°, a circa 64 unità (vedi CAM3 in Palco.tsx);
// - le scritte stanno sopra la scena: la targhetta con il nome è sotto i piedi di Bino (y dello schermo 1350–1540).
import type React from "react";
import type * as THREE from "three";
import { colpo, inColpi } from "../ancora";

/** Il momento della città: tutto quello che serve per animarla. */
export type Momento = {
  f: number; // fotogramma del video
  t: number; // secondi dall'inizio del video (usalo per rumori e movimenti continui)
  b: number; // colpo del brano in cui siamo (con la virgola; il drop è il colpo 8)
  inizio: number; // secondi: quando la città è diventata piena (sul colpo)
  dentro: number; // secondi passati da inizio (0 durante il passaggio d'ingresso)
  durata: number; // secondi in cui la città resta sullo schermo
  avanti: number; // 0-1: dentro / durata
  lampo: boolean; // true nei lampi prima del drop (la città dura 6-12 fotogrammi: deve essere già bella e completa)
};

/** Come si muove Bino (tutto facoltativo; si somma al battito che fa il palco). */
export type Posa = {
  x?: number;
  y?: number; // unità verso l'alto
  z?: number;
  schiaccia?: number; // 1 normale, < 1 schiacciato (perno sui piedi)
  ruota?: number; // radianti intorno all'asse della camera, perno al centro di Bino (la pizza che gira)
  inclina?: number; // radianti intorno all'asse della camera, perno sui piedi (Pisa)
  avanti?: number; // radianti, Bino cade in avanti o indietro, perno sui piedi (inciampa)
  giraY?: number; // radianti, Bino si gira su sé stesso
  scala?: number;
  /** Per animare i singoli cubetti (sciogliersi, tremare, esplodere): o ha già posizione, rotazione e scala di base. */
  perCella?: (r: number, c: number, parte: number, o: THREE.Object3D) => void;
  battito?: boolean; // false: niente schiacciata e salti automatici sui colpi
};

export type Stile = {
  tono?: "agx" | "aces" | "neutro";
  esposizione?: number;
  bloom?: number;
  sogliaBloom?: number;
  vignetta?: number;
  grana?: number;
  bokeh?: number; // sfocatura dello sfondo (default 3,5)
  rangeFuoco?: number; // unità a fuoco intorno a Bino (default 14)
  luce?: number; // intensità della luce principale (default 2,4; 0 = spenta)
  coloreLuce?: string;
  posLuce?: [number, number, number]; // direzione della luce principale (default [-14, 18, 30])
  controluce?: number; // luce da dietro che disegna il bordo di Bino (default 1,6)
  coloreControluce?: string;
  ambiente?: number; // riflessi dell'ambiente (default 0,32)
  riempimento?: number; // luce di riempimento da destra in basso (default 0,3; 0 = spenta)
  vetro?: number; // 0-1: trasmissione dei cubetti (Venezia)
  sfondo?: string; // colore del fondo della scena (default nero)
  // camera
  giro?: number; // ampiezza della rotazione intorno a Bino, radianti (default 0,12)
  alto?: number; // camera più in alto, radianti (default 0,05)
  zoom?: [number, number]; // da, a: Bino al 100% con zoom 1 (default [0,8; 0,88])
  /** Camera tutta a mano (per le città con movimenti speciali). */
  camera?: (m: Momento) => { giro?: number; alto?: number; zoom?: number; centro?: [number, number, number] };
};

export type Citta = {
  id: number; // numero del materiale nello shader (unico)
  chiave: string; // "napoli"
  luogo: string; // "NAPOLI"
  /**
   * GLSL: deve definire
   *   vec3 faccia_<chiave>(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido)
   * uv 0-1 sulla faccia del cubetto; cella = (colonna, riga); parte 0 verde, 1 nero, 2 bianco, 3 giallo, 4 rosso.
   * Ritorna il colore; luce = luce propria (emissiva), lucido = 0 opaco … 1 specchio.
   * Può scrivere gAltezza (rilievo, in unità: 0,02-0,1 si vede) per dare volume al materiale.
   * Le funzioni comuni sono in comune.ts (h1, vrum, fbm2, voronoi, bordoCella, lettera, coloreParte; PRELUDIO).
   */
  glsl: string;
  /** Tutto il mondo 3D tranne Bino: suolo (a y = -8,5), sfondo, monumenti, luci in più, particelle, cose davanti. */
  Mondo: React.FC<{ m: Momento }>;
  stile?: Stile;
  posa?: (m: Momento) => Posa;
  /** true: la città disegna Bino da sola (Ravenna: tessere; Lecce: lampadine). */
  binoProprio?: boolean;
  /** Stile del nome nella targhetta (font, colore, ombre). */
  titolo?: React.CSSProperties;
  /** Un adesivo accanto al nome (es. "si dice arancinA"). */
  adesivo?: string;
  /** Dove sta l'adesivo (default: in basso a destra, sopra il numero). */
  adesivoStile?: React.CSSProperties;
};

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const liscio = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};

/** Il momento di una città che è piena dal colpo bInizio al colpo bFine. */
export const momento = (f: number, bInizio: number, bFine: number, lampo: boolean): Momento => {
  const t = f / 30;
  const inizio = colpo(bInizio);
  const fine = colpo(bFine);
  const dentro = Math.max(0, t - inizio);
  const durata = fine - inizio;
  return { f, t, b: inColpi(t), inizio, dentro, durata, avanti: clamp(dentro / durata), lampo };
};

/** Quanto è passato (s) dall'ultimo colpo intero; e quel colpo. Utile per le reazioni sui colpi. */
export const dalColpo = (t: number) => {
  const b = Math.floor(inColpi(t));
  return { b, dt: t - colpo(b) };
};
