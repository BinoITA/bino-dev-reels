// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Ravenna, versione 3: una lunetta di mosaico come nel mausoleo di Galla Placidia. Cielo blu notte con stelle d'oro a
// otto punte in cerchi concentrici, una fascia a rombi che fa da arco, Bino fatto di tessere di vetro e d'oro in rilievo.
// Sotto: cornice e zoccolo di marmo verde scuro, due candele accese. Tutto calcolato dal tempo (niente animazioni a loop).
//
// Il drop (colpo 8): sul colpo il letto d'oro di Bino si accende, una raffica di tessere passa davanti all'obiettivo
// (verso i bordi, mai sulla faccia) e le tessere di Bino arrivano lungo la linea di vista, così la faccia si legge
// già nei primi fotogrammi; quelle verdi della cornice arrivano da vicino, in meno di 0,4 s.
// Dopo: a ogni colpo succede qualcosa (riflesso che attraversa l'oro, stelle che si accendono a cerchi, mosaico
// che salta sui colpi forti, fiamme che si alzano).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { colpo, inColpi } from "../../ancora";
import { generatore, texturaMacchia } from "../../caso";
import { celle } from "../../forma";
import { CAM3 } from "../Palco";
import { clamp, liscio, type Momento } from "../tipi";

const SRGB = THREE.SRGBColorSpace;
const hsl = (h: number, s: number, l: number) => new THREE.Color().setHSL((((h % 360) + 360) % 360) / 360, s / 100, l / 100, SRGB);
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const uscita = (x: number) => 1 - (1 - cl(x)) ** 3;

/** Lato di una tessera di Bino (un pixel = 3×3 tessere). */
const T = 1 / 3;
/** Bino sporge dal muro (rilievo, unità). */
export const RILIEVO = 0.32;
/** Base della lunetta (sopra la cornice) e geometria dell'arco. */
export const Y_BASE = -9.3;
const ARCO = { a: 9.7, w: 1.3, yc: 5.4 }; // raggio interno, larghezza della fascia, centro del semicerchio
/** Centro dei cerchi di stelle. */
const CENTRO_STELLE = new THREE.Vector2(0, 11.7);
/** Centro della faccia (per le onde). */
const FACCIA = new THREE.Vector2(0, 1.5);

type Tipo = "vetro" | "oro" | "scuro" | "cielo";

export type TesseraFissa = {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  colore: THREE.Color;
  tipo: Tipo;
  stella: number; // indice della stella (-1 se no)
  anello: number; // distanza dal centro dei cerchi (per l'onda delle stelle)
  letto: boolean; // letto d'oro sotto Bino
  parte: string; // per il letto: la parte di Bino sopra
  u: number; // per la fascia: 0 alla base sinistra, 1 alla base destra (per la luce che la percorre); -1 altrimenti
  fase: number;
};

export type TesseraBino = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rz: number;
  s: number;
  colore: THREE.Color;
  tipo: Tipo;
  parte: string;
  partenza: THREE.Vector3; // spostamento di partenza rispetto al posto finale
  arrivo: number; // s dopo il colpo del drop in cui si posa
  volo: number; // durata del volo (s)
  giro: THREE.Vector3;
  dist: number; // distanza dal centro della faccia
  fase: number;
};

export type TesseraRaffica = {
  dir: THREE.Vector2; // direzione sullo schermo (dal centro della faccia)
  r0: number; // distanza dal centro della faccia quando parte (sul muro)
  r1: number; // distanza dall'asse della camera quando le passa accanto
  k0: number; // quanta strada ha già fatto sul colpo (0-1)
  v: number; // strada per secondo
  s: number;
  colore: THREE.Color;
  oro: boolean;
  giro: THREE.Vector3;
};

type Stella = { x: number; y: number; R: number; anello: number };

/** Le celle di Bino, per sapere se un punto è dentro la sagoma o vicino. */
const pieno = new Set(celle().map(({ r, c }) => `${r},${c}`));
const dentroBino = (x: number, y: number) => pieno.has(`${Math.floor(8.5 - y)},${Math.floor(x + 8)}`);
/** Distanza dal bordo della sagoma di Bino (0 dentro). */
const distBino = (x: number, y: number) => {
  const c0 = Math.floor(x + 8);
  const r0 = Math.floor(8.5 - y);
  let best = 9;
  for (let r = r0 - 2; r <= r0 + 2; r++)
    for (let c = c0 - 2; c <= c0 + 2; c++) {
      if (!pieno.has(`${r},${c}`)) continue;
      const cx = c - 7.5;
      const cy = 8 - r;
      const dx = Math.max(Math.abs(x - cx) - 0.5, 0);
      const dy = Math.max(Math.abs(y - cy) - 0.5, 0);
      best = Math.min(best, Math.hypot(dx, dy));
    }
  return best;
};

/** Distanza (con segno) dal bordo interno dell'arco: < 0 dentro la lunetta, 0..w nella fascia, > w fuori. */
export const distArco = (x: number, y: number) => (y <= ARCO.yc ? Math.abs(x) - ARCO.a : Math.hypot(x, y - ARCO.yc) - ARCO.a);

/** Una stella a otto punte: dentro se la distanza è minore del raggio della punta in quella direzione. */
const inStella = (s: Stella, x: number, y: number, extra = 0) => {
  const dx = x - s.x;
  const dy = y - s.y;
  const d = Math.hypot(dx, dy);
  const ang = Math.atan2(dy, dx);
  return d < s.R * (0.34 + 0.66 * Math.abs(Math.cos(4 * ang)) ** 3) + extra;
};

let cache: { fisse: TesseraFissa[]; bino: TesseraBino[]; raffica: TesseraRaffica[]; stelle: Stella[] } | null = null;

export const datiRavenna = () => {
  if (cache) return cache;
  const rnd = generatore(1907);
  const j = (a: number) => (rnd() - 0.5) * a;
  const fisse: TesseraFissa[] = [];
  const fissa = (x: number, y: number, lato: number, colore: THREE.Color, tipo: Tipo, extra: Partial<TesseraFissa> = {}, storta = 0.07) =>
    fisse.push({
      x: x + j(0.025),
      y: y + j(0.025),
      z: j(0.03),
      rx: j(storta),
      ry: j(storta),
      rz: j(0.14),
      sx: lato * (0.88 + rnd() * 0.07),
      sy: lato * (0.88 + rnd() * 0.07),
      colore,
      tipo,
      stella: -1,
      anello: 0,
      letto: false,
      parte: "",
      u: -1,
      fase: rnd(),
      ...extra,
    });

  // ---------------------------------------------------------------- le stelle, in cerchi intorno a CENTRO_STELLE
  const stelle: Stella[] = [];
  const liberaPerStella = (x: number, y: number, R: number) => {
    if (y - R < Y_BASE + 0.4) return false;
    if (distBino(x, y) < R + 0.55) return false;
    const da = distArco(x, y);
    if (da > -R - 0.35 && da < ARCO.w + R + 0.35) return false; // tocca la fascia
    return stelle.every((s) => Math.hypot(s.x - x, s.y - y) > s.R + R + 0.7);
  };
  stelle.push({ x: CENTRO_STELLE.x, y: CENTRO_STELLE.y, R: 2.2, anello: 0 });
  for (let k = 1; k <= 8; k++) {
    const rho = 3.6 * k;
    const n = Math.max(6, Math.round((2 * Math.PI * rho) / 3.5));
    const R = k === 1 ? 1.1 : k === 2 ? 1.3 : 1.4;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + k * 0.37;
      const x = CENTRO_STELLE.x + Math.cos(ang) * rho;
      const y = CENTRO_STELLE.y + Math.sin(ang) * rho;
      if (Math.abs(x) > 15.5 || y > 25) continue;
      if (liberaPerStella(x, y, R)) stelle.push({ x, y, R, anello: rho });
    }
  }
  // stelline nei vuoti ai lati di Bino, dentro la lunetta
  for (let k = 0; k < 900; k++) {
    const x = j(2 * ARCO.a);
    const y = Y_BASE + rnd() * (ARCO.yc + ARCO.a - Y_BASE);
    const R = 0.62 + rnd() * 0.2;
    if (distArco(x, y) > -R - 0.35) continue;
    if (liberaPerStella(x, y, R)) stelle.push({ x, y, R, anello: Math.hypot(x - CENTRO_STELLE.x, y - CENTRO_STELLE.y) });
  }

  // tessere delle stelle: più piccole, su una griglia fitta, con una perla bianca o rossa al centro
  stelle.forEach((s, k) => {
    const passo = s.R > 1.5 ? 0.2 : 0.19;
    for (let y = s.y - s.R; y <= s.y + s.R; y += passo)
      for (let x = s.x - s.R; x <= s.x + s.R; x += passo) {
        if (!inStella(s, x, y)) continue;
        const d = Math.hypot(x - s.x, y - s.y);
        const perla = d < s.R * 0.17;
        const col = perla ? (k % 3 === 0 ? hsl(4, 70, 46) : hsl(40, 30, 94)) : hsl(42 + j(8), 75 + j(10), 58 + j(14));
        fissa(x, y, passo, col, perla ? "vetro" : "oro", { stella: k, anello: s.anello }, 0.2);
      }
  });

  // ---------------------------------------------------------------- la fascia dell'arco: rombi rossi e perla su blu, bordi d'oro
  const righe = 6;
  const passoF = ARCO.w / righe;
  for (let rr = 0; rr < righe; rr++) {
    const o = ARCO.a + (rr + 0.5) * passoF; // distanza dal centro / dall'asse
    const lunghezza = 2 * (ARCO.yc - Y_BASE) + Math.PI * o;
    const n = Math.round(lunghezza / (passoF * 1.04));
    for (let i = 0; i < n; i++) {
      let u = ((i + 0.5 + j(0.15)) / n) * lunghezza; // lungo la fascia
      let x: number;
      let y: number;
      let ang: number; // direzione della fascia
      const v1 = ARCO.yc - Y_BASE;
      if (u < v1) {
        x = -o;
        y = Y_BASE + u;
        ang = Math.PI / 2;
      } else if (u < v1 + Math.PI * o) {
        const th = Math.PI - (u - v1) / o;
        x = Math.cos(th) * o;
        y = ARCO.yc + Math.sin(th) * o;
        ang = th - Math.PI / 2;
      } else {
        x = o;
        y = ARCO.yc - (u - v1 - Math.PI * o);
        ang = -Math.PI / 2;
      }
      // il motivo usa la lunghezza sulla linea di mezzo, così i rombi restano allineati tra le righe
      const om = ARCO.a + ARCO.w / 2;
      u = (u / lunghezza) * (2 * v1 + Math.PI * om);
      const w = (rr + 0.5) / righe;
      let col: THREE.Color;
      let tipo: Tipo = "vetro";
      if (rr === 0 || rr === righe - 1) {
        col = hsl(43 + j(6), 78, 58 + j(12));
        tipo = "oro";
      } else {
        const P = 1.45;
        const k = Math.floor(u / P);
        const fu = (u / P - k) * 2 - 1; // -1..1
        const fw = (w - 0.5) / 0.34; // -1..1 dentro le righe centrali
        const rombo = Math.abs(fu) + Math.abs(fw);
        if (rombo < 0.38) col = hsl(40, 30, 93 + j(4));
        else if (rombo < 0.95) col = k % 2 ? hsl(2 + j(6), 72, 42 + j(8)) : hsl(43 + j(6), 78, 60 + j(10));
        else col = hsl(228 + j(6), 80, 14 + j(5));
        if (rombo >= 0.38 && rombo < 0.95 && !(k % 2)) tipo = "oro";
      }
      fisse.push({
        x: x + j(0.02),
        y: y + j(0.02),
        z: j(0.03),
        rx: j(0.12),
        ry: j(0.12),
        rz: ang + j(0.1),
        sx: passoF * 1.04 * (0.86 + rnd() * 0.08),
        sy: passoF * (0.86 + rnd() * 0.08),
        colore: col,
        tipo,
        stella: -1,
        anello: Math.hypot(x - CENTRO_STELLE.x, y - CENTRO_STELLE.y),
        letto: false,
        parte: "",
        u: u / (2 * v1 + Math.PI * om),
        fase: rnd(),
      });
    }
  }

  // ---------------------------------------------------------------- il cielo: file di tessere blu notte
  const passoC = 0.36;
  for (let y = Y_BASE + passoC / 2; y < 26; y += passoC * 1.02) {
    const off = j(passoC);
    for (let x = -16 + off; x < 16; x += passoC * (0.96 + rnd() * 0.1)) {
      if (dentroBino(x, y)) continue;
      const da = distArco(x, y);
      if (da > -0.06 && da < ARCO.w + 0.06 && y > Y_BASE) continue;
      if (stelle.some((s) => Math.abs(s.x - x) < s.R + 0.3 && Math.abs(s.y - y) < s.R + 0.3 && inStella(s, x, y, 0.12))) continue;
      const vicino = distBino(x, y) < 0.3;
      const fuori = da > ARCO.w;
      const q = rnd();
      let col: THREE.Color;
      if (vicino) col = hsl(230, 60, 5 + rnd() * 2);
      else if (q < 0.06) col = hsl(220 + j(8), 75, 22 + rnd() * 5); // tessere più chiare
      else if (q < 0.13) col = hsl(232, 70, 7 + rnd() * 2); // più scure
      else col = hsl(227 + j(10), 78 + rnd() * 16, 11 + rnd() * 6);
      if (fuori) col.multiplyScalar(0.7);
      fissa(x, y, passoC, col, vicino ? "scuro" : "cielo");
    }
  }

  // ---------------------------------------------------------------- il letto d'oro sotto Bino (si vede finché le tessere non arrivano)
  for (const { r, c, parte } of celle())
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 2; k++) fissa(c - 7.5 + (k - 0.5) * 0.5, 8 - r + (i - 0.5) * 0.5, 0.5, hsl(42 + j(8), 80, 52 + j(12)), "oro", { letto: true, anello: 0, parte }, 0.16);

  // ---------------------------------------------------------------- Bino: 3×3 tessere per pixel, in rilievo
  const bino: TesseraBino[] = [];
  for (const { r, c, parte } of celle()) {
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 3; k++) {
        const x = c - 7.5 - 0.5 + T * (k + 0.5);
        const y = 8 - r + 0.5 - T * (i + 0.5);
        // Ravenna è tutta oro e lapislazzuli: cornice d'oro chiaro, schermo (e braccia, gambe) di lapislazzuli con
        // qualche pagliuzza d'oro come la pirite nella pietra vera, faccia di madreperla, guance rosse,
        // corpo d'oro più scuro con le gemme (perle e rubini) come le vesti bizantine
        const gemma = parte === "Y" && r >= 11 && i === 1 && k === 1 && (r + c) % 2 === 0;
        let colore: THREE.Color;
        let tipo: Tipo;
        if (parte === "G") {
          colore = hsl(47 + j(6), 82, 66 + j(14));
          tipo = "oro";
        } else if (parte === "K") {
          const pagliuzza = rnd() < 0.045;
          colore = pagliuzza ? hsl(45, 80, 62) : hsl(226 + j(8), 88, 24 + rnd() * 8);
          tipo = pagliuzza ? "oro" : "scuro"; // pietra opaca: non riflette la luce davanti e la faccia resta leggibile
        } else if (parte === "W") {
          const q = rnd();
          colore = q < 0.2 ? hsl(330, 32, 92) : q < 0.4 ? hsl(175, 26, 91) : hsl(42, 22, 94 + rnd() * 4);
          tipo = "vetro";
        } else if (parte === "Y") {
          colore = gemma ? ((r + c) % 4 === 0 ? hsl(355, 82, 44) : hsl(40, 25, 95)) : hsl(40 + j(8), 85, 48 + j(14));
          tipo = gemma ? "vetro" : "oro";
        } else {
          colore = hsl(3 + j(6), 78, 46 + rnd() * 6);
          tipo = "vetro";
        }
        const dist = Math.hypot(x - FACCIA.x, y - FACCIA.y);
        const verso = new THREE.Vector2(x - FACCIA.x, y - FACCIA.y).normalize();
        // da dove arriva e quando si posa (s dopo il colpo)
        let partenza: THREE.Vector3;
        let arrivo: number;
        let volo: number;
        let giro: THREE.Vector3;
        if (parte === "W" || parte === "R") {
          // la faccia: lungo la linea di vista, quasi al suo posto già sul colpo
          const dz = 3 + rnd() * 5;
          partenza = new THREE.Vector3(x * (-dz / 64), (y - 3) * (-dz / 64), dz);
          arrivo = 0.03 + rnd() * 0.09;
          volo = 0.2;
          giro = new THREE.Vector3(j(1.2), j(1.2), j(0.8));
        } else if (parte === "K") {
          const dz = 3 + rnd() * 8;
          partenza = new THREE.Vector3(x * (-dz / 64) + j(0.3), (y - 3) * (-dz / 64) + j(0.3), dz);
          arrivo = 0.0 + rnd() * 0.07;
          volo = 0.2;
          giro = new THREE.Vector3(j(2.4), j(2.4), j(1.4));
        } else if (parte === "G") {
          // la cornice d'oro: da poco fuori, verso la camera, si chiude in meno di 0,3 s
          const fuori = 0.3 + rnd() * 0.9;
          partenza = new THREE.Vector3(verso.x * fuori, verso.y * fuori, 1.5 + rnd() * 4);
          arrivo = 0.03 + rnd() * 0.17;
          volo = 0.2;
          giro = new THREE.Vector3(j(4), j(4), j(2));
        } else {
          // il corpo d'oro: le tessere si girano e si posano, e girando prendono la luce
          partenza = new THREE.Vector3(j(0.5), j(0.5), 1.5 + rnd() * 4);
          arrivo = 0.02 + rnd() * 0.24;
          volo = 0.26;
          giro = new THREE.Vector3(j(Math.PI * 1.4), j(Math.PI * 1.4), j(1));
        }
        bino.push({
          x: x + j(0.02),
          y: y + j(0.02),
          rx: j(parte === "Y" ? 0.24 : 0.12),
          ry: j(parte === "Y" ? 0.24 : 0.12),
          rz: j(0.12),
          s: T * (0.9 + rnd() * 0.06),
          colore,
          tipo,
          parte,
          partenza,
          arrivo,
          volo,
          giro,
          dist,
          fase: rnd(),
        });
      }
  }

  // ---------------------------------------------------------------- la raffica del drop: tessere che passano davanti all'obiettivo
  const raffica: TesseraRaffica[] = [];
  for (let k = 0; k < 380; k++) {
    const ang = rnd() * Math.PI * 2;
    const oro = rnd() < 0.5;
    raffica.push({
      dir: new THREE.Vector2(Math.cos(ang), Math.sin(ang) * 1.2),
      r0: Math.sin(ang) > 0.3 ? 7.4 + rnd() * 2.5 : 8.5 + rnd() * 6, // fuori dalla testa di Bino (sopra: subito sopra l'antenna)
      r1: (2.2 + rnd() * 4) * (Math.sin(ang) > 0.3 ? 0.45 : 1),
      k0: rnd() * 0.55,
      v: 4.5 + rnd() * 4,
      s: 0.22 + rnd() * 0.3,
      colore: oro ? hsl(42 + j(8), 80, 60 + j(12)).multiplyScalar(1.7) : hsl(222 + j(12), 85, 24 + rnd() * 22),
      oro,
      giro: new THREE.Vector3(j(30), j(30), j(16)),
    });
  }

  cache = { fisse, bino, raffica, stelle };
  return cache;
};

// ======================================================================================== il mosaico

const geo = () => new THREE.BoxGeometry(1, 1, 0.12);

const materiali = () => ({
  cielo: new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0, envMapIntensity: 0.07 }),
  vetro: new THREE.MeshPhysicalMaterial({ roughness: 0.34, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.3 }),
  oro: new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.24, metalness: 1, envMapIntensity: 1.35 }),
  scuro: new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, envMapIntensity: 0.1, specularIntensity: 0.35 }),
});

const crea = (n: number, mat: THREE.Material) => {
  const m = new THREE.InstancedMesh(geo(), mat, Math.max(1, n));
  m.count = n;
  m.castShadow = true;
  m.receiveShadow = true;
  m.frustumCulled = false;
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
  return m;
};

/** Il colpo forte di Ravenna (la città dura dal colpo 8 all'11: sull'11 entra Napoli). */
export const COLPO_FORTE = 10;

/**
 * Dove guarda la camera in altezza perché i piedi di Bino restino sopra y 1280 dello schermo (la targhetta con il
 * nome finisce a y 1520), con un margine per il colpo di zoom del palco e per il salto delle tessere.
 */
export const centroY = (zoom: number) => 5.3 - 8.15 * zoom * 1.035;

/** Secondi dal colpo del drop (anche negativi; un filo di margine per gli arrotondamenti). */
export const dalDrop = (m: Momento) => (m.lampo ? 5 : m.t - m.inizio + 1e-4);

/**
 * La camera di Ravenna: sul drop parte vicina e si allarga in mezzo secondo; poi una spinta continua che si vede
 * (circa +9%), un giro e uno scivolamento di lato, più un piccolo colpo di camera su ogni colpo.
 */
export const vistaRavenna = (m: Momento) => {
  const b = Math.floor(inColpi(m.t));
  const dt = m.t - colpo(b);
  if (m.lampo) {
    // nei lampi e nel ricapitolo: il mosaico finito, una camera calma che si avvicina appena
    const zoom = 0.85 + 0.025 * clamp(m.avanti);
    return { zoom, giro: 0.04 - 0.05 * clamp(m.avanti), alto: 0.05, centro: [0, centroY(zoom), 0] as [number, number, number] };
  }
  const s = dalDrop(m);
  const ritorno = 1 - uscita(s / 0.45);
  const spinta = clamp((s - 0.2) / 1.0); // lineare: si muove sempre, non si ferma a metà
  const e = liscio(clamp(m.avanti));
  // un piccolo colpo di camera su ogni colpo dopo il drop, e uno grande sul colpo 10 (il colpo forte di Ravenna)
  const battito = s > 0.3 && dt >= 0 ? Math.exp(-dt / 0.09) * (b === COLPO_FORTE ? 2.2 : 1) : 0;
  const zoom = (0.83 + 0.075 * spinta + 0.16 * ritorno) * (1 + 0.025 * battito);
  return {
    zoom,
    giro: -0.1 + 0.18 * e - 0.03 * ritorno + 0.008 * battito * (b % 2 ? 1 : -1),
    alto: 0.07 - 0.04 * spinta + 0.03 * ritorno,
    centro: [0.7 - 1.4 * spinta, centroY(zoom), 0] as [number, number, number],
  };
};
const posCamera = (m: Momento) => {
  const { giro, alto, centro } = vistaRavenna(m);
  const D = CAM3.distanza;
  return new THREE.Vector3(centro[0] + Math.sin(giro) * Math.cos(alto) * D, centro[1] + Math.sin(alto) * D, Math.cos(giro) * Math.cos(alto) * D);
};

/** Quanto vale l'evento sul colpo b (s dal colpo): 1 sul colpo, poi scende. */
const sulColpo = (t: number, b: number, dec = 0.12) => {
  const dt = t - colpo(b);
  return dt < 0 ? 0 : Math.exp(-dt / dec);
};

export const MosaicoRavenna: React.FC<{ m: Momento }> = ({ m }) => {
  const dati = useMemo(() => datiRavenna(), []);
  const mesh = useMemo(() => {
    const mat = materiali();
    const fc = dati.fisse.filter((d) => d.tipo === "cielo");
    const fv = dati.fisse.filter((d) => d.tipo === "vetro");
    const fo = dati.fisse.filter((d) => d.tipo === "oro");
    const fs = dati.fisse.filter((d) => d.tipo === "scuro");
    const bv = dati.bino.filter((d) => d.tipo === "vetro");
    const bo = dati.bino.filter((d) => d.tipo === "oro");
    const bs = dati.bino.filter((d) => d.tipo === "scuro");
    const rv = dati.raffica.filter((d) => !d.oro);
    const ro = dati.raffica.filter((d) => d.oro);
    const out = {
      fc: { m: crea(fc.length, mat.cielo), d: fc },
      fv: { m: crea(fv.length, mat.vetro), d: fv },
      fo: { m: crea(fo.length, mat.oro), d: fo },
      fs: { m: crea(fs.length, mat.scuro), d: fs },
      bv: { m: crea(bv.length, mat.vetro), d: bv },
      bo: { m: crea(bo.length, mat.oro), d: bo },
      bs: { m: crea(bs.length, mat.scuro), d: bs },
      rv: { m: crea(rv.length, mat.vetro), d: rv },
      ro: { m: crea(ro.length, mat.oro), d: ro },
    };
    // le tessere ferme: matrice una volta sola
    const o = new THREE.Object3D();
    for (const g of [out.fc, out.fv, out.fo, out.fs]) {
      g.d.forEach((d, i) => {
        o.position.set(d.x, d.y, d.z);
        o.rotation.set(d.rx, d.ry, d.rz);
        o.scale.set(d.sx, d.sy, 1);
        o.updateMatrix();
        g.m.setMatrixAt(i, o.matrix);
        g.m.setColorAt(i, d.colore);
      });
      g.m.instanceMatrix.needsUpdate = true;
    }
    for (const g of [out.bv, out.bo, out.bs]) g.d.forEach((d, i) => g.m.setColorAt(i, d.colore));
    for (const g of [out.rv, out.ro]) g.d.forEach((d, i) => g.m.setColorAt(i, d.colore));
    for (const g of [out.rv, out.ro]) g.m.castShadow = false;
    return out;
  }, [dati]);

  const s = dalDrop(m); // secondi dal colpo del drop (anche negativi)
  const t = m.t;

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    const b = inColpi(t);
    const bi = Math.floor(b);
    const dt = t - colpo(bi);

    // --------------------------------------------- luci sull'oro: il drop, i colpi forti, il riflesso che passa
    const accensione = s < 0 ? 0.25 : 1; // prima del drop l'oro è spento
    const flashDrop = s >= 0 ? Math.exp(-s / 0.12) : 0;
    const d10f = t - colpo(COLPO_FORTE);
    const flashForte = s > 0.3 && d10f >= 0 ? Math.exp(-d10f / 0.14) : 0;
    // ogni colpo dopo il drop fa brillare tutto l'oro (più forte sui colpi 9 e 11)
    const lampoColpo = s > 0.3 && dt >= 0 ? (bi === 9 || bi === COLPO_FORTE ? 1.3 : 0.6) * Math.exp(-dt / 0.13) : 0;
    const flash = 1.1 * flashDrop + 0.8 * flashForte + lampoColpo;
    // riflesso diagonale: sul colpo 9 da sinistra, sul colpo 10,5 da destra (nei lampi: su ogni colpo)
    const riflesso = (x: number, y: number) => {
      let v = 0;
      const d9 = t - colpo(9);
      if (d9 > 0 && d9 < 0.6) v += 1.6 * Math.exp(-(((x * 0.8 + y * 0.6 + 24 - d9 * 95) / 3.2) ** 2));
      const d10 = t - colpo(10.5);
      if (d10 > 0 && d10 < 0.6) v += 1.6 * Math.exp(-(((-x * 0.8 + y * 0.6 + 24 - d10 * 95) / 3.2) ** 2));
      return v;
    };
    // stelle: onda a cerchi dal centro sul colpo 9,5, e un luccichio lento continuo
    const d10 = t - colpo(9.5);
    const d115 = t - colpo(10.5);
    const ondaStelle = (anello: number) =>
      (d10 > 0 && d10 < 0.8 ? 4.5 * Math.exp(-(((anello - d10 * 42) / 3.2) ** 2)) : 0) +
      (d115 > 0 && d115 < 0.4 ? 1.4 * Math.exp(-d115 / 0.12) : 0);
    // l'"ola" del mosaico sul colpo 10,5: le tessere di Bino si inclinano in un'onda da sinistra a destra
    const dOla = t - colpo(10.5);
    const ola = (x: number) => (dOla > 0 && dOla < 0.5 ? Math.exp(-(((x + 10 - dOla * 60) / 1.6) ** 2)) : 0);

    // la luce che corre sulla fascia dell'arco: sul colpo 9 sale dalle basi alla chiave, sul colpo 11,5 scende
    const corsa = (u: number) => {
      if (u < 0) return 0;
      const h = 1 - Math.abs(u - 0.5) * 2; // 0 alle basi, 1 in chiave
      let v = 0;
      const a = (t - colpo(9)) / 0.32;
      if (a > 0 && a < 1.4) v += Math.exp(-(((h - a) / 0.07) ** 2));
      const c = (t - colpo(10)) / 0.3;
      if (c > 0 && c < 1.4) v += Math.exp(-(((1 - h - c) / 0.07) ** 2));
      return v;
    };

    // --------------------------------------------- tessere ferme d'oro (stelle, fascia, letto): solo il colore
    mesh.fo.d.forEach((d, i) => {
      const lento = 0.82 + 0.18 * Math.sin(t * 2.1 + d.fase * 6.283) ** 2;
      let k = accensione * lento * (1 + flash * (d.letto ? 1.0 : 0.5) + 1.6 * riflesso(d.x, d.y) + 3.2 * corsa(d.u));
      // il letto d'oro sotto lo schermo e la faccia resta scuro: lo schermo di lapislazzuli e la faccia si leggono subito
      if (d.letto && d.parte !== "Y" && d.parte !== "G") k *= 0.05;
      if (d.stella >= 0) k *= 1 + ondaStelle(d.anello) + 0.45 * Math.max(0, Math.sin(t * 1.3 + d.stella * 2.1)) ** 12;
      mesh.fo.m.setColorAt(i, col.copy(d.colore).multiplyScalar(k));
    });
    mesh.fo.m.instanceColor!.needsUpdate = true;

    // --------------------------------------------- Bino
    // onda su ogni colpo (dal centro della faccia), più alta sui colpi forti
    const forteOra = bi === COLPO_FORTE;
    const ampOnda = s < 0.3 ? 0 : (forteOra ? 1.1 : 0.55) * Math.exp(-dt / 0.3);
    // sul colpo forte tutto il mosaico di Bino si stacca dal muro verso la camera e ricade
    const salto = s > 0.3 && forteOra && dt < 0.34 ? 2.4 * Math.sin((Math.PI * dt) / 0.34) * (1 - dt / 0.6) : 0;
    const metti = (g: { m: THREE.InstancedMesh; d: TesseraBino[] }, oro: boolean) => {
      g.d.forEach((d, i) => {
        const u = d.volo > 0 ? cl(1 - (d.arrivo - s) / d.volo) : 1;
        const e = uscita(u);
        const via = 1 - e;
        const onda = ampOnda * Math.exp(-(((d.dist - dt * 38) / 1.6) ** 2)) + salto * (0.75 + 0.25 * Math.sin(d.fase * 17));
        const ol = ola(d.x);
        o.position.set(d.x + d.partenza.x * via, d.y + d.partenza.y * via, RILIEVO + d.partenza.z * via + onda + 0.5 * ol);
        o.rotation.set(
          d.rx + d.giro.x * via + onda * 0.35 * Math.sin(d.fase * 40) + 1.2 * ol,
          d.ry + d.giro.y * via + onda * 0.35 * Math.cos(d.fase * 40) + 0.6 * ol,
          d.rz + d.giro.z * via,
        );
        o.scale.set(d.s, d.s, 1);
        o.updateMatrix();
        g.m.setMatrixAt(i, o.matrix);
        if (oro) {
          // l'oro si accende quando si posa, sul drop e sui colpi forti, e quando passa il riflesso
          const posa = u > 0.92 && u < 1 ? 1 : 0;
          const k = accensione * (1 + flash * 0.45 + 0.6 * posa + 1.5 * riflesso(d.x, d.y) + 0.7 * onda + 1.6 * ola(d.x));
          g.m.setColorAt(i, col.copy(d.colore).multiplyScalar(k));
        }
      });
      g.m.instanceMatrix.needsUpdate = true;
      if (oro) g.m.instanceColor!.needsUpdate = true;
    };
    metti(mesh.bv, false);
    metti(mesh.bo, true);
    metti(mesh.bs, false);

    // --------------------------------------------- la raffica: solo nei primi fotogrammi dopo il colpo
    // ogni tessera va in linea retta da un punto intorno alla testa a un punto accanto all'obiettivo, nella stessa
    // direzione: sullo schermo si allontana sempre dalla faccia e cresce, senza mai passarci sopra.
    const C = posCamera(m);
    const { giro } = vistaRavenna(m);
    const destra = new THREE.Vector3(Math.cos(giro), 0, -Math.sin(giro));
    const A = new THREE.Vector3();
    const B = new THREE.Vector3();
    const mettiR = (g: { m: THREE.InstancedMesh; d: TesseraRaffica[] }) => {
      g.d.forEach((d, i) => {
        // primo lancio sul drop; sul colpo forte 10 parte di nuovo una tessera su tre
        const s11 = t - colpo(COLPO_FORTE);
        const secondo = s >= 0.5 && s11 >= 0 && i % 3 === 0;
        const k = secondo ? d.k0 * 0.4 + d.v * 0.8 * s11 : d.k0 + d.v * s;
        const visibile = (s >= 0 && k < 0.94) || (secondo && k < 0.94);
        if (!visibile) {
          o.position.set(0, 0, -50);
          o.scale.setScalar(0.0001);
        } else {
          A.set(FACCIA.x + d.dir.x * d.r0 * 1.1, FACCIA.y + d.dir.y * d.r0, 0.6);
          B.copy(C).addScaledVector(destra, d.dir.x * d.r1).add(new THREE.Vector3(0, d.dir.y * d.r1, 0));
          o.position.lerpVectors(A, B, k);
          o.rotation.set(d.giro.x * s, d.giro.y * s, d.giro.z * s);
          o.scale.set(d.s, d.s, 1);
        }
        o.updateMatrix();
        g.m.setMatrixAt(i, o.matrix);
      });
      g.m.instanceMatrix.needsUpdate = true;
    };
    mettiR(mesh.rv);
    mettiR(mesh.ro);
  }, [t, s, mesh, m]);

  return (
    <group>
      <primitive object={mesh.fc.m} />
      <primitive object={mesh.fv.m} />
      <primitive object={mesh.fo.m} />
      <primitive object={mesh.fs.m} />
      <primitive object={mesh.bv.m} />
      <primitive object={mesh.bo.m} />
      <primitive object={mesh.bs.m} />
      <primitive object={mesh.rv.m} />
      <primitive object={mesh.ro.m} />
      {/* malta dietro le tessere */}
      <mesh position={[0, 8, -0.08]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0b0a09" roughness={1} />
      </mesh>
    </group>
  );
};

// ======================================================================================== zoccolo, cornice, candele, polvere d'oro

/** Marmo verde scuro (verde antico) a lastre accostate a libro, con le venature chiare. */
const materialeMarmo = () => {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.16, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.1, envMapIntensity: 0.35 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMondo;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMondo = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vMondo;
        float hm(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nm(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hm(i), hm(i + vec2(1.0, 0.0)), f.x), mix(hm(i + vec2(0.0, 1.0)), hm(i + vec2(1.0, 1.0)), f.x), f.y); }
        float fm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * nm(p); p = p * 2.07 + 3.1; a *= 0.5; } return s; }`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          // lastre larghe 7 accostate a specchio; sopra la cornice nessuna lastra
          float lx = vMondo.x / 7.0;
          float k = floor(lx);
          float fx = fract(lx);
          float sx = mod(k, 2.0) < 0.5 ? fx : 1.0 - fx;
          vec2 q0 = vec2(sx * 7.0 + k * 3.7, vMondo.y + vMondo.z * 2.0);
          vec2 q = vec2(q0.x * 0.8 + q0.y * 0.6, -q0.x * 0.25 + q0.y * 0.35) ;
          float w = fm(q * 0.7 + fm(q * 1.1) * 1.6);
          float vena = smoothstep(0.03, 0.0, abs(w - 0.52)) * 0.7 + smoothstep(0.01, 0.0, abs(fm(q * 1.3 + 7.0) - 0.5)) * 0.35;
          vec3 base = mix(vec3(0.006, 0.014, 0.011), vec3(0.018, 0.034, 0.026), fm(q * 2.0));
          vec3 c = base + vec3(0.16, 0.19, 0.16) * vena * 0.5;
          // giunto scuro tra le lastre
          float bordo = min(fx, 1.0 - fx) * 7.0;
          c *= mix(0.35, 1.0, smoothstep(0.02, 0.05, bordo));
          diffuseColor.rgb = c;
        }`,
      );
  };
  m.customProgramCacheKey = () => "ravenna-marmo-v3b";
  return m;
};

/** La fiamma: una goccia luminosa che si piega e trema (texture fatta qui). */
const texturaFiamma = () => {
  const L = 64;
  const H = 128;
  const dati = new Uint8Array(L * H * 4);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < L; x++) {
      const u = (x + 0.5) / L - 0.5;
      const v = (y + 0.5) / H; // 0 in basso
      const larg = 0.46 * Math.sin(Math.PI * Math.min(1, v ** 0.62)) * (1 - v * 0.35);
      const d = Math.abs(u) / Math.max(0.001, larg);
      const a = Math.max(0, 1 - d) ** 1.4 * Math.min(1, v * 8) * Math.max(0, 1 - Math.max(0, v - 0.75) * 4);
      const nucleo = Math.max(0, 1 - Math.hypot(u / 0.16, (v - 0.32) / 0.22));
      const k = (y * L + x) * 4;
      dati[k] = Math.round(255 * Math.min(1, 0.95 * a + nucleo));
      dati[k + 1] = Math.round(255 * Math.min(1, 0.62 * a + nucleo * 0.95));
      dati[k + 2] = Math.round(255 * Math.min(1, 0.22 * a + nucleo * 0.75 + (v < 0.18 ? 0.35 * a : 0)));
      dati[k + 3] = Math.round(255 * Math.min(1, a + nucleo));
    }
  const t = new THREE.DataTexture(dati, L, H, THREE.RGBAFormat);
  t.colorSpace = SRGB;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};

const Candela: React.FC<{ x: number; z: number; t: number; seme: number; spinta: number }> = ({ x, z, t, seme, spinta }) => {
  const r = useMemo(() => {
    const fiamma = new THREE.MeshBasicMaterial({ map: texturaFiamma(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true });
    const alone = new THREE.MeshBasicMaterial({ map: texturaMacchia(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: "#ff9a40" });
    return { fiamma, alone };
  }, []);
  // tremolio: somma di seni a frequenze diverse (deterministico)
  const tr = 0.5 + 0.22 * Math.sin(t * 17 + seme) + 0.16 * Math.sin(t * 29.7 + seme * 3) + 0.12 * Math.sin(t * 7.3 + seme * 5);
  const alta = 1 + 0.12 * tr + 0.45 * spinta;
  const piega = 0.1 * Math.sin(t * 5.1 + seme) + 0.05 * Math.sin(t * 13 + seme);
  r.fiamma.color.setScalar(3.2 + 0.8 * tr + 2.5 * spinta);
  r.alone.opacity = 0.5 + 0.15 * tr + 0.4 * spinta;
  const yTop = Y_BASE + 3.55;
  return (
    <group position={[x, 0, z]}>
      {/* candeliere di bronzo */}
      <mesh position={[0, Y_BASE + 0.14, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.7, 0.82, 0.28, 28]} />
        <meshStandardMaterial color="#b7862f" roughness={0.3} metalness={1} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, Y_BASE + 0.42, 0]} castShadow>
        <sphereGeometry args={[0.32, 20, 14]} />
        <meshStandardMaterial color="#c99a3c" roughness={0.25} metalness={1} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, Y_BASE + 0.74, 0]} castShadow>
        <cylinderGeometry args={[0.52, 0.2, 0.22, 24]} />
        <meshStandardMaterial color="#c99a3c" roughness={0.25} metalness={1} envMapIntensity={1.2} />
      </mesh>
      {/* cera */}
      <mesh position={[0, Y_BASE + 0.85 + 1.35, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.36, 0.38, 2.7, 28]} />
        <meshPhysicalMaterial color="#efe3c8" roughness={0.55} metalness={0} sheen={0.6} emissive="#ff9a55" emissiveIntensity={0.06 + 0.04 * tr} />
      </mesh>
      {/* stoppino */}
      <mesh position={[0, yTop + 0.02, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.18, 6]} />
        <meshBasicMaterial color="#1a120c" />
      </mesh>
      {/* fiamma e alone */}
      <mesh position={[piega * 0.5, yTop + 0.66 * alta, 0.05]} rotation={[0, 0, -piega]} scale={[0.74, 1.75 * alta, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={r.fiamma} attach="material" />
      </mesh>
      <mesh position={[0, yTop + 0.55, 0.1]} scale={[4.6 + 1.5 * spinta, 4.6 + 1.5 * spinta, 1]}>
        <planeGeometry args={[1, 1]} />
        <primitive object={r.alone} attach="material" />
      </mesh>
      <pointLight position={[piega * 0.3, yTop + 0.5, 0.3]} intensity={(26 + 9 * tr) * (1 + 1.2 * spinta)} distance={30} decay={1.6} color="#ffab5c" />
    </group>
  );
};

/** Polvere d'oro che sale nella luce delle candele. */
const Polvere: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, dati } = useMemo(() => {
    const rnd = generatore(77);
    const dati = Array.from({ length: 90 }, () => ({
      x: (rnd() - 0.5) * 24,
      y0: Y_BASE - 2 + rnd() * 30,
      z: 0.6 + rnd() * 9,
      v: 0.35 + rnd() * 0.7,
      ondeggia: rnd() * 6.28,
      s: 0.05 + rnd() * 0.08,
      fase: rnd() * 6.28,
    }));
    const mat = new THREE.MeshBasicMaterial({ map: texturaMacchia(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, dati.length);
    mesh.frustumCulled = false;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(dati.length * 3), 3);
    return { mesh, dati };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    dati.forEach((d, i) => {
      const y = ((d.y0 + t * d.v - (Y_BASE - 2)) % 30) + Y_BASE - 2;
      o.position.set(d.x + 0.4 * Math.sin(t * 0.9 + d.ondeggia), y, d.z);
      o.scale.setScalar(d.s * 4);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      const luce = 0.5 + 0.5 * Math.sin(t * 3 + d.fase);
      c.setRGB(1.0, 0.72, 0.32).multiplyScalar(0.35 + 0.9 * luce ** 3);
      mesh.setColorAt(i, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }, [t, mesh, dati]);
  return <primitive object={mesh} />;
};

/** Cornice di marmo con il filetto d'oro, lo zoccolo sotto e le due candele. */
export const ZoccoloECandele: React.FC<{ m: Momento }> = ({ m }) => {
  const marmo = useMemo(() => materialeMarmo(), []);
  const s = dalDrop(m);
  // le fiamme si alzano sul drop, sui colpi forti e sul colpo 10
  const spinta = (s >= 0 ? Math.exp(-s / 0.25) : 0) + 0.9 * sulColpo(m.t, 10, 0.2) + 0.5 * sulColpo(m.t, 9.5, 0.16) + 0.5 * sulColpo(m.t, 9, 0.16) + 0.3 * sulColpo(m.t, 10.5, 0.12);
  return (
    <group>
      {/* zoccolo */}
      <mesh position={[0, Y_BASE - 1.0 - 15, -0.05]} receiveShadow>
        <planeGeometry args={[44, 30]} />
        <primitive object={marmo} attach="material" />
      </mesh>
      {/* cornice sporgente */}
      <mesh position={[0, Y_BASE - 0.5, 0.75]} castShadow receiveShadow>
        <boxGeometry args={[44, 1.0, 1.5]} />
        <primitive object={marmo} attach="material" />
      </mesh>
      <mesh position={[0, Y_BASE - 0.06, 1.51]}>
        <boxGeometry args={[44, 0.1, 0.04]} />
        <meshStandardMaterial color="#d3a446" roughness={0.25} metalness={1} envMapIntensity={1.3} />
      </mesh>
      <Candela x={-8.6} z={0.9} t={m.t} seme={1.3} spinta={spinta} />
      <Candela x={8.6} z={0.9} t={m.t} seme={4.1} spinta={spinta} />
      <Polvere t={m.t} />
    </group>
  );
};
