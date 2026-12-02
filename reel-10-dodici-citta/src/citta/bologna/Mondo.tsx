// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il mondo di Bologna: una strada con i portici su tutti e due i lati che finisce sulle Due Torri (Asinelli altissima,
// Garisenda più bassa e storta), all'ora blu. Un raggio dell'ultimo sole entra da una via laterale e colpisce Bino,
// che lascia un'ombra lunga sul selciato. Si muovono: i rondoni intorno alle torri e sopra Bino, la gente sotto i
// portici, le lampade che tremolano, le nuvole; sul colpo 36 cade la fetta di mortadella (Fetta.tsx).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import type { Momento } from "../tipi";
import { Fetta } from "./Fetta";
import { GLSL_BO } from "./glsl";

type V3 = [number, number, number];

/** Misure della strada (unità di Bino; suolo a y = -8,5). */
export const STRADA = {
  suolo: -8.5,
  xP: 11, // filo dei pilastri e della facciata
  xF: 16.5, // muro di fondo del portico (negozi)
  campata: 5, // un arco ogni 5 unità
  hPil: 6.8, // altezza dei pilastri (dal suolo)
  hPort: 10, // altezza del portico (soffitto)
  zVicino: 46,
  zFine: -150, // dove finisce la strada e comincia la piazza delle torri
};

// ------------------------------------------------------------------ geometria statica (palazzi, portici, torri)

/** Costruisce una geometria unica: ogni faccia ha tipo, seme, altezza, lato e la posizione "locale" per i disegni. */
class Geo {
  p: number[] = [];
  n: number[] = [];
  d: number[] = [];
  l: number[] = [];
  nl: number[] = [];
  i: number[] = [];
  quad(v: V3[], nor: V3, dati: number[], loc: V3[] = v, norLoc: V3 = nor) {
    const k = this.p.length / 3;
    v.forEach((q, j) => {
      this.p.push(...q);
      this.n.push(...nor);
      this.d.push(...dati);
      this.l.push(...loc[j]);
      this.nl.push(...norLoc);
    });
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  /** Un parallelepipedo (senza la faccia di sotto), trasformato da m; loc = coordinate prima della trasformazione. */
  box(min: V3, max: V3, dati: number[], m?: THREE.Matrix4, offLoc: V3 = [0, 0, 0]) {
    const v = new THREE.Vector3();
    const nv = new THREE.Vector3();
    const nm = m ? new THREE.Matrix3().getNormalMatrix(m) : null;
    for (let a = 0; a < 3; a++)
      for (const s of [-1, 1]) {
        if (a === 1 && s === -1) continue;
        const b = (a + 1) % 3;
        const c = (a + 2) % 3;
        const angoli: V3[] = [];
        for (const [ub, uc] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ]) {
          const q: V3 = [0, 0, 0];
          q[a] = s < 0 ? min[a] : max[a];
          q[b] = ub ? max[b] : min[b];
          q[c] = uc ? max[c] : min[c];
          angoli.push(q);
        }
        const nor: V3 = [0, 0, 0];
        nor[a] = s;
        const mondo = angoli.map((q) => {
          v.set(...q);
          if (m) v.applyMatrix4(m);
          return [v.x, v.y, v.z] as V3;
        });
        nv.set(...nor);
        if (nm) nv.applyMatrix3(nm).normalize();
        this.quad(
          mondo,
          [nv.x, nv.y, nv.z],
          dati,
          angoli.map((q) => [q[0] - offLoc[0], q[1] - offLoc[1], q[2] - offLoc[2]] as V3),
          nor,
        );
      }
  }
  crea() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("aDati", new THREE.Float32BufferAttribute(this.d, 4));
    g.setAttribute("aLoc", new THREE.Float32BufferAttribute(this.l, 3));
    g.setAttribute("aNL", new THREE.Float32BufferAttribute(this.nl, 3));
    g.setIndex(this.i);
    return g;
  }
}

// tipi di faccia (aDati.x)
const FACCIATA = 0;
const ARCHI = 1;
const NEGOZI = 2;
const SOFFITTO = 3;
const GRONDA = 4;
const MATTONI = 5;
const PILASTRO = 6;
const SELENITE = 7;

/** Le Due Torri: posizione della base e misure. */
export const TORRI = {
  asinelli: { x: -4.6, z: -192, lato: 6.4, alto: 55, gira: 0.55 },
  garisenda: { x: 3.6, z: -180, lato: 5.8, alto: 34, pende: -0.085, gira: -0.8 },
};

const creaCitta = () => {
  const rnd = generatore(1088);
  const g = new Geo();
  const S = STRADA;
  const y0 = S.suolo;
  for (const lato of [-1, 1]) {
    const xP = lato * S.xP;
    const xP2 = lato * (S.xP + 1.3);
    const xF = lato * S.xF;
    const nVia: V3 = [-lato, 0, 0];
    // fascia degli archi (davanti e dietro: lo spessore del portico), soffitto, muro dei negozi
    for (const x of [xP, xP2])
      g.quad(
        [
          [x, y0, S.zVicino],
          [x, y0, S.zFine],
          [x, y0 + S.hPort, S.zFine],
          [x, y0 + S.hPort, S.zVicino],
        ],
        nVia,
        [ARCHI, 0, 0, lato],
      );
    g.quad(
      [
        [xP, y0 + S.hPort, S.zVicino],
        [xP, y0 + S.hPort, S.zFine],
        [xF, y0 + S.hPort, S.zFine],
        [xF, y0 + S.hPort, S.zVicino],
      ],
      [0, -1, 0],
      [SOFFITTO, 0, 0, lato],
    );
    g.quad(
      [
        [xF, y0, S.zVicino],
        [xF, y0, S.zFine],
        [xF, y0 + S.hPort, S.zFine],
        [xF, y0 + S.hPort, S.zVicino],
      ],
      nVia,
      [NEGOZI, 0, 0, lato],
    );
    // i fianchi dei pilastri (lo spessore tra le due fasce)
    for (let z = S.zFine; z < S.zVicino; z += S.campata) {
      for (const dz of [-0.65, 0.65])
        g.quad(
          [
            [xP, y0, z + dz],
            [xP2, y0, z + dz],
            [xP2, y0 + S.hPil + 0.3, z + dz],
            [xP, y0 + S.hPil + 0.3, z + dz],
          ],
          [0, 0, Math.sign(dz)],
          [PILASTRO, 0, 0, lato],
        );
    }
    // palazzi sopra i portici: lunghezze e altezze diverse
    let z = S.zVicino;
    while (z > S.zFine) {
      const lungo = S.campata * (3 + Math.floor(rnd() * 3));
      const z1 = Math.max(S.zFine, z - lungo);
      const H = 24 + rnd() * 8;
      const seme = rnd();
      g.quad(
        [
          [xP, y0 + S.hPort, z],
          [xP, y0 + S.hPort, z1],
          [xP, y0 + H, z1],
          [xP, y0 + H, z],
        ],
        nVia,
        [FACCIATA, seme, H, lato],
      );
      // la gronda: il cornicione che sporge sulla strada (si vede da sotto)
      const xs = lato * (S.xP - 1.4);
      g.quad(
        [
          [xP, y0 + H, z],
          [xP, y0 + H, z1],
          [xs, y0 + H, z1],
          [xs, y0 + H, z],
        ],
        [0, -1, 0],
        [GRONDA, seme, H, lato],
      );
      g.quad(
        [
          [xs, y0 + H, z],
          [xs, y0 + H, z1],
          [xs, y0 + H + 0.9, z1],
          [xs, y0 + H + 0.9, z],
        ],
        nVia,
        [GRONDA, seme, H, lato],
      );
      // la testata del palazzo verso la piazza
      if (z1 <= S.zFine + 0.01)
        g.quad(
          [
            [xP, y0, z1],
            [lato * (S.xF + 6), y0, z1],
            [lato * (S.xF + 6), y0 + H, z1],
            [xP, y0 + H, z1],
          ],
          [0, 0, 1],
          [FACCIATA, seme, H, lato],
        );
      z = z1;
    }
  }
  // fondale: palazzi bassi oltre la piazza, già nella foschia
  for (let k = -4; k <= 4; k++) {
    const H = 16 + rnd() * 9;
    const x0 = k * 14 - 7;
    g.quad(
      [
        [x0, y0, -245],
        [x0 + 14, y0, -245],
        [x0 + 14, y0 + H, -245],
        [x0, y0 + H, -245],
      ],
      [0, 0, 1],
      [FACCIATA, rnd(), H, 0],
    );
  }
  // (il fondale è in ombra: lo scurisce il tipo FACCIATA con lato 0, vedi lo shader)

  // ---------------------------------------------------------------- le Due Torri
  // tutte e due girate di traverso rispetto alla strada: si vedono due facce, una al sole e una in ombra
  const A = TORRI.asinelli;
  const mA = new THREE.Matrix4().makeTranslation(A.x, y0, A.z).multiply(new THREE.Matrix4().makeRotationY(A.gira));
  const mattA = [MATTONI, 0.2, A.alto, 0];
  // fusto leggermente rastremato: tre tronchi sempre più stretti
  (
    [
      [0, 18, 1.0],
      [18, 38, 0.95],
      [38, A.alto - 4, 0.9],
    ] as const
  ).forEach(([a, b, k]) => {
    const s = (A.lato * k) / 2;
    g.box([-s, a, -s], [s, b, s], mattA, mA);
  });
  // in cima: beccatelli, ballatoio merlato e il torrino con il tettuccio a piramide
  const cima = A.alto - 4;
  const sB = (A.lato * 0.9) / 2 + 0.5;
  g.box([-sB, cima, -sB], [sB, cima + 1.6, sB], [MATTONI, 0.7, A.alto, 0], mA);
  const sM = sB - 0.2;
  for (let k = 0; k < 4; k++)
    for (let j = 0; j < 5; j++) {
      const u = -sM + 0.4 + (j * (2 * sM - 0.8)) / 4;
      const lati: [number, number][] = [
        [u, -sM],
        [u, sM],
        [-sM, u],
        [sM, u],
      ];
      const [mx, mz] = lati[k];
      g.box([mx - 0.3, cima + 1.6, mz - 0.3], [mx + 0.3, cima + 2.6, mz + 0.3], [MATTONI, 0.7, A.alto, 0], mA);
    }
  const sT = 1.45;
  g.box([-sT, cima + 1.6, -sT], [sT, cima + 6.2, sT], [MATTONI, 0.9, A.alto, 0], mA);
  const tm = (q: V3): V3 => {
    const v = new THREE.Vector3(...q).applyMatrix4(mA);
    return [v.x, v.y, v.z];
  };
  const vertice = tm([0, cima + 8.6, 0]);
  const e = sT + 0.3;
  const base: V3[] = [
    [-e, cima + 6.2, -e],
    [e, cima + 6.2, -e],
    [e, cima + 6.2, e],
    [-e, cima + 6.2, e],
  ];
  for (let k = 0; k < 4; k++) {
    const a = base[k];
    const b = base[(k + 1) % 4];
    const mid = new THREE.Vector3((a[0] + b[0]) / 2, 0, (a[2] + b[2]) / 2).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), A.gira);
    g.quad([tm(a), tm(b), vertice, vertice], [mid.x * 0.6, 0.8, mid.z * 0.6], [GRONDA, 0.5, A.alto, 0]);
  }
  g.box([-0.1, cima + 8.4, -0.1], [0.1, cima + 11.2, 0.1], [GRONDA, 0.5, A.alto, 0], mA);
  // la Rocchetta ai piedi della Asinelli
  g.box([-6, 0, -2], [6, 7, 6], [MATTONI, 0.4, 7, 0], mA);

  // Garisenda: più bassa, più larga, storta (perno alla base), con il rivestimento di selenite in basso
  const Gs = TORRI.garisenda;
  const mG = new THREE.Matrix4()
    .makeTranslation(Gs.x, y0, Gs.z)
    .multiply(new THREE.Matrix4().makeRotationZ(Gs.pende))
    .multiply(new THREE.Matrix4().makeRotationX(-0.03))
    .multiply(new THREE.Matrix4().makeRotationY(Gs.gira));
  const sG = Gs.lato / 2;
  g.box([-sG - 0.15, 0, -sG - 0.15], [sG + 0.15, 9, sG + 0.15], [SELENITE, 0.3, Gs.alto, 0], mG);
  // mattoni più scuri dell'Asinelli (seme 0,33: lo shader li scurisce e ci mette le fasce di pietra)
  const mattG = [MATTONI, 0.33, Gs.alto, 0];
  g.box([-sG, 9, -sG], [sG, Gs.alto, sG], mattG, mG);
  // in cima: la fascia sporgente sui beccatelli e i merli, quattro per lato (si legge da lontano come torre)
  const sC = sG + 0.45;
  g.box([-sC, Gs.alto - 0.2, -sC], [sC, Gs.alto + 1.1, sC], mattG, mG);
  const sMG = sC - 0.3;
  for (let k = 0; k < 4; k++)
    for (let j = 0; j < 4; j++) {
      const u = -sMG + 0.35 + (j * (2 * sMG - 0.7)) / 3;
      const lati: [number, number][] = [
        [u, -sMG],
        [u, sMG],
        [-sMG, u],
        [sMG, u],
      ];
      const [mx, mz] = lati[k];
      g.box([mx - 0.38, Gs.alto + 1.1, mz - 0.38], [mx + 0.38, Gs.alto + 2.4, mz + 0.38], mattG, mG);
    }
  return g.crea();
};

const VERT = /* glsl */ `
attribute vec4 aDati; attribute vec3 aLoc; attribute vec3 aNL;
varying vec3 vW; varying vec3 vN; varying vec4 vD; varying vec3 vL; varying vec3 vNL;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz; vN = normal; vD = aDati; vL = aLoc; vNL = aNL;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform float uT;
varying vec3 vW; varying vec3 vN; varying vec4 vD; varying vec3 vL; varying vec3 vNL;
${GLSL_BO}

vec3 intonaco(float seme) {
  float k = floor(seme * 6.0);
  vec3 c = k < 1.0 ? vec3(0.66, 0.27, 0.17) : k < 2.0 ? vec3(0.8, 0.55, 0.26) : k < 3.0 ? vec3(0.75, 0.38, 0.19)
         : k < 4.0 ? vec3(0.86, 0.66, 0.36) : k < 5.0 ? vec3(0.62, 0.3, 0.24) : vec3(0.78, 0.47, 0.28);
  return lin(c);
}

void main() {
  float tipo = vD.x, seme = vD.y, H = vD.z, lato = vD.w;
  vec3 n = normalize(vN);
  float y = vW.y + 8.5; // altezza dal suolo
  float z = vW.z;
  vec3 col = vec3(0.5);
  vec3 emis = vec3(0.0);
  float ao = 1.0;
  float soleQui = 0.0; // quanto arriva il sole (0 in ombra)

  if (tipo < 0.5) {
    // facciata intonacata con finestre e persiane verdi; alcune finestre accese
    vec3 base = intonaco(seme) * (0.86 + 0.24 * bf(vec2(z, y) * 0.45 + seme * 30.0));
    float u = (abs(n.z) > 0.5 ? vW.x : z) / 4.4 + seme * 7.0;
    vec2 gq = vec2(u, (y - 12.0) / 5.0);
    vec2 id = floor(gq); vec2 f = fract(gq);
    float piano = step(0.0, id.y) * step(id.y, floor((H - 15.0) / 5.0));
    float fin = step(abs(f.x - 0.5), 0.15) * step(abs(f.y - 0.45), 0.27) * piano;
    float pers = step(abs(abs(f.x - 0.5) - 0.26), 0.1) * step(abs(f.y - 0.45), 0.27) * piano;
    float accesa = step(0.7, bh(id + seme * 17.0));
    float chiusa = step(0.62, bh(id + seme * 5.0 + 3.0));
    vec3 verde = lin(vec3(0.22, 0.32, 0.22));
    col = mix(base, verde * (0.8 + 0.3 * step(0.5, fract(f.y * 9.0))), pers);
    col = mix(col, chiusa > 0.5 ? verde * 0.8 : lin(vec3(0.07, 0.06, 0.08)), fin);
    emis += fin * accesa * (1.0 - chiusa) * lin(vec3(1.0, 0.7, 0.38)) * 1.6;
    // davanzale e marcapiano
    col *= 1.0 - 0.3 * step(abs(f.y - 0.16), 0.02) * step(abs(f.x - 0.5), 0.2) * piano;
    col *= 1.0 - 0.18 * step(abs(fract((y - 12.0) / 5.0) - 0.02), 0.025);
    // ombra sotto la gronda
    ao *= mix(1.0, 0.45, smoothstep(H - 2.2, H - 0.1, y));
    // il sole basso tocca solo i piani alti dei palazzi che guardano a sinistra
    soleQui = 0.75 * smoothstep(19.0, 24.0, y);
    if (abs(lato) < 0.5) { ao *= 0.55; soleQui = 0.0; } // fondale oltre la piazza, già in ombra
  } else if (tipo < 1.5) {
    // fascia degli archi: buchi tra i pilastri (scartati), cornice dell'arco
    float c = mod(z, 5.0) - 2.5;     // centro dell'arco a c = 0, pilastri a ±2,5
    float r = 1.85;
    float hA = 6.8;
    float dentro = abs(c) < r ? hA + sqrt(max(r * r - c * c, 0.0)) : -1.0;
    if (y < dentro) discard;
    col = intonaco(0.15 + 0.12 * step(0.5, bh(vec2(floor(z / 25.0), lato))));
    col *= 0.85 + 0.2 * bf(vec2(z, y) * 0.8);
    float ghiera = abs(length(vec2(c, max(y - hA, 0.0))) - r - 0.25) < 0.25 && y > hA ? 1.0 : 0.0;
    col = mix(col, col * 1.25, ghiera);
    col *= 1.0 - 0.25 * step(abs(y - 9.6), 0.25); // cornice
    // capitello e zoccolo del pilastro
    col *= 1.0 - 0.3 * step(abs(y - hA), 0.18) * step(abs(abs(c) - 2.5), 0.75);
    col *= 1.0 - 0.25 * step(y, 0.7);
    soleQui = 0.0;
  } else if (tipo < 2.5) {
    // muro di fondo: vetrine accese e porte
    float c = mod(z, 5.0) - 2.5;
    col = intonaco(0.5) * 0.7;
    float vetrina = step(abs(c), 1.3) * step(0.6, y) * step(y, 6.2);
    float acc = step(0.3, bh(vec2(floor(z / 5.0), lato)));
    col = mix(col, lin(vec3(0.08, 0.06, 0.05)), vetrina);
    emis += vetrina * acc * lin(vec3(1.0, 0.72, 0.42)) * (1.2 + 0.6 * bh(vec2(floor(z / 5.0), 9.0)));
    float insegna = step(abs(c), 1.0) * step(abs(y - 7.3), 0.35) * step(0.6, bh(vec2(floor(z / 5.0), lato + 4.0)));
    emis += insegna * lin(vec3(1.0, 0.85, 0.6)) * 1.4;
    ao = 0.8;
  } else if (tipo < 3.5) {
    // soffitto del portico: illuminato dalle lampade (una per campata)
    float c = mod(z, 5.0) - 2.5;
    col = intonaco(0.7) * 1.1;
    float xl = abs(vW.x) - 13.75;
    float pozza = exp(-(c * c + xl * xl) * 0.35);
    emis += col * lin(vec3(1.0, 0.7, 0.4)) * (0.35 + 1.6 * pozza);
    // costoloni delle volte
    col *= 1.0 - 0.3 * step(abs(abs(c) - 2.5), 0.18);
  } else if (tipo < 4.5) {
    // gronda e tetti: legno scuro
    col = lin(vec3(0.25, 0.14, 0.1)) * (0.7 + 0.3 * bn(vec2(z, vW.x) * 4.0));
    ao = 0.7;
  } else if (tipo < 6.5) {
    // mattoni delle torri (e pilastri, che sono intonaco)
    if (tipo < 5.5) {
      vec3 nl = normalize(vNL);
      float u = abs(nl.x) > 0.5 ? vL.z : vL.x;
      float v = vL.y;
      vec2 mq = vec2(u / 0.55 + step(0.5, fract(v / 0.22 * 0.5)) * 0.5, v / 0.22);
      float var = bh(floor(mq));
      col = lin(vec3(0.62, 0.28, 0.15)) * (0.78 + 0.3 * var) * (0.8 + 0.35 * bf(vec2(u, v) * 0.5 + seme * 10.0));
      // la Garisenda (seme 0,33): mattoni più scuri e bruniti, fasce di pietra chiara ogni 7 unità, spigoli in ombra
      float gari = step(abs(seme - 0.33), 0.01);
      col *= mix(vec3(1.0), vec3(0.62, 0.5, 0.48), gari);
      col = mix(col, lin(vec3(0.7, 0.62, 0.55)), gari * step(abs(fract(v / 7.0) - 0.5), 0.035) * step(9.5, v));
      ao *= 1.0 - gari * 0.35 * smoothstep(2.4, 2.9, abs(u));
      // macchie più scure dell'umido e dei restauri, a strisce verticali
      col *= 0.82 + 0.3 * bn(vec2(u * 0.7, v * 0.06) + seme * 5.0);
      // buche pontaie in file, qualche finestrella
      vec2 bq = vec2(u / 1.3, v / 1.8);
      vec2 bf2 = fract(bq) - 0.5;
      float buca = step(length(bf2 * vec2(1.3, 1.8)), 0.12) * step(4.0, v);
      col *= 1.0 - 0.75 * buca;
      vec2 fq = vec2(u / 2.4, v / 9.0);
      float fin = step(abs(fract(fq.x) - 0.5), 0.12) * step(abs(fract(fq.y) - 0.5), 0.09) * step(0.72, bh(floor(fq) + seme));
      col = mix(col, lin(vec3(0.05, 0.04, 0.04)), fin);
      soleQui = 1.45 * smoothstep(9.0, 24.0, y);
      ao *= 0.75 + 0.25 * smoothstep(0.0, 30.0, y);
    } else {
      col = intonaco(0.15) * 0.8;
      soleQui = 0.0;
    }
  } else {
    // selenite grigia alla base della Garisenda
    col = lin(vec3(0.62, 0.6, 0.56)) * (0.75 + 0.35 * bf(vL.xy * 0.9 + vL.zz * 0.7));
    soleQui = 0.0;
  }

  // luce dipinta: sole basso, cielo, rimbalzo caldo del selciato
  float nl = max(dot(n, SOLE), 0.0);
  vec3 amb = mix(coloreTerra(), coloreCielo(), 0.5 + 0.5 * n.y);
  vec3 c = col * (amb * ao + coloreSole() * nl * soleQui) + emis;
  // sotto i portici: luce calda delle lampade
  if (tipo > 0.5 && tipo < 3.5) c += col * lin(vec3(1.0, 0.66, 0.38)) * 0.5;
  c = foschia(c, vW);
  gl_FragColor = vec4(c, 1.0);
}`;

const STRADA_FRAG = /* glsl */ `
uniform float uT;
varying vec3 vW;
${GLSL_BO}
void main() {
  float x = vW.x, z = vW.z;
  float ax = abs(x);
  vec3 col;
  if (ax < 11.0) {
    // lastre di arenaria in file sfalsate
    float fila = floor(z / 1.4);
    float off = bh(vec2(fila, 3.0)) * 2.2;
    vec2 gq = vec2((x + off) / 2.2, z / 1.4);
    vec2 id = floor(gq); vec2 f = fract(gq);
    float giunto = smoothstep(0.0, 0.05, min(min(f.x, 1.0 - f.x) * 2.2, min(f.y, 1.0 - f.y) * 1.4));
    col = lin(vec3(0.5, 0.45, 0.4)) * (0.72 + 0.4 * bh(id)) * (0.82 + 0.3 * bf(vW.xz * 1.5));
    col *= mix(0.45, 1.0, giunto);
    // canaletta al centro
    col *= 1.0 - 0.35 * smoothstep(0.35, 0.0, abs(x)) ;
  } else {
    // pavimento del portico: seminato veneziano rosa e bianco
    col = lin(vec3(0.6, 0.38, 0.32)) * (0.7 + 0.5 * bh(floor(vW.xz * 22.0)));
  }
  vec3 amb = coloreCielo() * 0.75 + coloreTerra() * 0.3;
  // il raggio di sole che entra dalla via laterale e prende Bino
  float raggio = smoothstep(-36.0, -18.0, z) * smoothstep(46.0, 14.0, z) * smoothstep(-28.0, -9.0, x + 0.4 * z);
  // ombra di contatto sotto i piedi di Bino
  float contatto = 1.0 - 0.55 * exp(-(pow(max(abs(x) - 5.0, 0.0), 2.0) * 0.25 + z * z * 0.5)) * smoothstep(8.5, 4.0, abs(x));
  vec3 c = col * (amb * 1.3 + coloreSole() * 0.42 * raggio) * contatto;
  // pozze di luce delle lampade sotto i portici e davanti alle vetrine
  float cz = mod(z, 5.0) - 2.5;
  float pozza = exp(-(cz * cz) * 0.25) * smoothstep(9.0, 13.5, ax) * smoothstep(17.0, 14.0, ax);
  c += col * lin(vec3(1.0, 0.66, 0.36)) * (0.5 * smoothstep(10.0, 12.0, ax) + 1.2 * pozza);
  // riflesso morbido delle vetrine sul selciato vicino ai portici
  c += col * lin(vec3(1.0, 0.7, 0.4)) * 0.25 * smoothstep(7.0, 11.0, ax) * step(ax, 11.0);
  c = foschia(c, vW);
  gl_FragColor = vec4(c, 1.0);
}`;

const CIELO_FRAG = /* glsl */ `
uniform float uT;
varying vec3 vW;
${GLSL_BO}
void main() {
  vec3 d = normalize(vW - cameraPosition);
  gl_FragColor = vec4(cieloBo(d, uT), 1.0);
}`;

const VERT_SEMPLICE = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

// ------------------------------------------------------------------ cose che si muovono

/** Sagoma di un rondone (vola verso +x, ali lungo y): un ventaglio di triangoli. */
const geometriaRondone = () => {
  // ala a falce: bordo d'attacco curvo, punta tirata indietro, coda corta a forbice
  const ala: [number, number][] = [
    [0.12, 0.08],
    [0.1, 0.32],
    [0.0, 0.56],
    [-0.2, 0.8],
    [-0.5, 1.0],
    [-0.3, 0.66],
    [-0.16, 0.36],
    [-0.12, 0.1],
  ];
  const punti: [number, number][] = [[0.3, 0], ...ala, [-0.44, 0.09], [-0.3, 0], [-0.44, -0.09], ...ala.map(([x, y]) => [x, -y] as [number, number]).reverse()];
  const pos: number[] = [];
  punti.forEach((a, k) => {
    const b = punti[(k + 1) % punti.length];
    pos.push(0, 0, 0, a[0], a[1], 0, b[0], b[1], 0);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

type Rondone = { lontano: boolean; cx: number; cy: number; cz: number; rx: number; ry: number; w: number; fase: number; scala: number; batte: number };

const creaRondoni = (): Rondone[] => {
  const rnd = generatore(4242);
  const out: Rondone[] = [];
  // stormo che gira intorno alle torri
  for (let k = 0; k < 16; k++)
    out.push({
      lontano: true,
      cx: 2 + (rnd() - 0.5) * 10,
      cy: 22 + rnd() * 34,
      cz: -150 + (rnd() - 0.5) * 30,
      rx: 8 + rnd() * 18,
      ry: 2 + rnd() * 5,
      w: (0.7 + rnd() * 0.9) * (rnd() < 0.5 ? -1 : 1),
      fase: rnd() * 6.28,
      scala: 0.8 + rnd() * 0.4,
      batte: 9 + rnd() * 5,
    });
  // cinque rondoni vicini che sfrecciano sopra Bino, a distanza regolare: ce ne sono sempre un paio in quadro
  for (let k = 0; k < 5; k++)
    out.push({
      lontano: false,
      cx: 0,
      cy: 12.5 + ((k * 3) % 5) * 1.3,
      cz: -12 - ((k * 2) % 5) * 5,
      rx: 0,
      ry: 0.8,
      w: 0,
      fase: k * 13,
      scala: 0.6 + 0.07 * ((k * 3) % 5),
      batte: 10 + k,
    });
  return out;
};

type Persona = { x: number; z: number; v: number; h: number; fase: number };
const creaPersone = (): Persona[] => {
  const rnd = generatore(77);
  const out: Persona[] = [];
  for (const lato of [-1, 1])
    for (let k = 0; k < 9; k++)
      out.push({
        x: lato * (13.0 + rnd() * 1.8),
        z: -12 - k * 13 - rnd() * 8,
        v: (rnd() < 0.5 ? -1 : 1) * (1.1 + rnd() * 0.6),
        h: 1.65 + rnd() * 0.3,
        fase: rnd() * 6.28,
      });
  return out;
};

// ------------------------------------------------------------------ il mondo

export const MondoBologna: React.FC<{ m: Momento }> = ({ m }) => {
  const s = useMemo(() => {
    const uT = { value: 0 };
    const gruppo = new THREE.Group();

    // cielo
    const cielo = new THREE.Mesh(
      new THREE.SphereGeometry(900, 48, 24),
      new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: VERT_SEMPLICE, fragmentShader: CIELO_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false }),
    );
    cielo.renderOrder = -100;
    cielo.frustumCulled = false;
    gruppo.add(cielo);

    // selciato
    const strada = new THREE.Mesh(new THREE.PlaneGeometry(140, 660).rotateX(-Math.PI / 2).translate(0, STRADA.suolo, -190), new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: VERT_SEMPLICE, fragmentShader: STRADA_FRAG }));
    gruppo.add(strada);
    // l'ombra di Bino sul selciato
    const ombra = new THREE.Mesh(new THREE.PlaneGeometry(70, 70).rotateX(-Math.PI / 2).translate(10, STRADA.suolo + 0.02, -12), new THREE.ShadowMaterial({ color: new THREE.Color("#1a0f2a"), opacity: 0.62 }));
    ombra.receiveShadow = true;
    gruppo.add(ombra);

    // palazzi, portici e torri
    const citta = new THREE.Mesh(creaCitta(), new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }));
    citta.frustumCulled = false;
    gruppo.add(citta);

    // lampade appese sotto i portici
    const zLampade: number[] = [];
    for (let z = STRADA.zFine + 2.5; z < STRADA.zVicino; z += STRADA.campata) zLampade.push(z);
    const lampade = new THREE.InstancedMesh(new THREE.SphereGeometry(0.32, 12, 8), new THREE.MeshBasicMaterial({ color: "#ffffff", toneMapped: false }), zLampade.length * 2);
    const o = new THREE.Object3D();
    let k = 0;
    for (const lato of [-1, 1])
      for (const z of zLampade) {
        o.position.set(lato * 13.75, STRADA.suolo + STRADA.hPort - 1.1, z);
        o.updateMatrix();
        lampade.setMatrixAt(k, o.matrix);
        lampade.setColorAt(k, new THREE.Color(4, 2.6, 1.3));
        k++;
      }
    gruppo.add(lampade);

    // rondoni
    const rondoni = creaRondoni();
    const mRondoni = new THREE.InstancedMesh(geometriaRondone(), new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), rondoni.length);
    rondoni.forEach((r, i) => mRondoni.setColorAt(i, new THREE.Color(r.lontano ? "#3a2a3e" : "#120c12")));
    mRondoni.frustumCulled = false;
    gruppo.add(mRondoni);

    // gente sotto i portici (sagome)
    const persone = creaPersone();
    const corpo = new THREE.CylinderGeometry(0.28, 0.36, 1, 8).translate(0, 0.5, 0);
    const mPersone = new THREE.InstancedMesh(corpo, new THREE.MeshBasicMaterial({ color: "#1c120e" }), persone.length);
    const teste = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: "#1c120e" }), persone.length);
    mPersone.frustumCulled = false;
    teste.frustumCulled = false;
    gruppo.add(mPersone, teste);

    return { gruppo, uT, lampade, zLampade, rondoni, mRondoni, persone, mPersone, teste };
  }, []);

  useLayoutEffect(() => {
    const t = m.t;
    s.uT.value = t;
    const o = new THREE.Object3D();
    // lampade: una o due tremolano
    const n = s.zLampade.length;
    for (let i = 0; i < n * 2; i++) {
      const tremola = i % 7 === 3 ? 0.75 + 0.25 * Math.sin(t * 37 + i) * Math.sin(t * 13.3 + i * 2) : 1;
      s.lampade.setColorAt(i, new THREE.Color(4 * tremola, 2.6 * tremola, 1.3 * tremola));
    }
    if (s.lampade.instanceColor) s.lampade.instanceColor.needsUpdate = true;
    // rondoni: giri ellittici intorno alle torri, i tre vicini sfrecciano da un lato all'altro
    s.rondoni.forEach((r, i) => {
      let x: number;
      let y: number;
      let dx: number;
      let dy: number;
      if (r.lontano) {
        const a = r.fase + t * r.w;
        x = r.cx + r.rx * Math.cos(a);
        y = r.cy + r.ry * Math.sin(a * 2);
        dx = -r.rx * Math.sin(a) * r.w;
        dy = 2 * r.ry * Math.cos(a * 2) * r.w;
      } else {
        // da destra a sinistra a 40 unità al secondo, sul giro di 65 unità
        x = 32 - ((t * 40 + r.fase) % 65);
        y = r.cy + r.ry * Math.sin(t * 5 + r.fase);
        dx = -1;
        dy = 0.1 * Math.cos(t * 5 + r.fase);
      }
      o.position.set(x, y, r.cz);
      o.rotation.set(0, 0, Math.atan2(dy, dx));
      const ali = 0.6 + 0.4 * Math.sin(t * r.batte + r.fase);
      o.scale.set(r.scala * 1.6, r.scala * 1.6 * ali, 1);
      o.updateMatrix();
      s.mRondoni.setMatrixAt(i, o.matrix);
    });
    s.mRondoni.instanceMatrix.needsUpdate = true;
    // persone: camminano sotto i portici, con il passo che le fa ondeggiare
    s.persone.forEach((p, i) => {
      const z = p.z + p.v * t;
      const passo = Math.sin(t * 7 + p.fase);
      o.position.set(p.x, STRADA.suolo + 0.05 * Math.abs(passo), z);
      o.rotation.set(0, 0, 0.04 * passo);
      o.scale.set(1, p.h * 0.86, 1);
      o.updateMatrix();
      s.mPersone.setMatrixAt(i, o.matrix);
      o.position.set(p.x + 0.04 * passo, STRADA.suolo + p.h * 0.86 + 0.22, z);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      s.teste.setMatrixAt(i, o.matrix);
    });
    s.mPersone.instanceMatrix.needsUpdate = true;
    s.teste.instanceMatrix.needsUpdate = true;
  }, [m.t, s]);

  return (
    <>
      <primitive object={s.gruppo} />
      <Fetta m={m} />
    </>
  );
};
