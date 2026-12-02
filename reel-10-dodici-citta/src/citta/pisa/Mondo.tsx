// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il mondo di Pisa all'ora d'oro: il prato dei Miracoli con le ombre lunghe dei cipressi fuori campo, la Torre vera
// (cilindro con l'arcata cieca, sei logge di colonnine e la cella campanaria) che pende come Bino, calda di sole, un pezzo
// del Duomo a sinistra all'ombra di una nuvola, le mura in fondo, il turista che regge Bino (Turista.tsx).
// Si muovono: le nuvole e le loro ombre, l'erba a ondate di vento, i piccioni che passano, i turisti ai piedi della Torre.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { colpo } from "../../ancora";
import { generatore } from "../../caso";
import type { Momento } from "../tipi";
import { PENDE } from "./coreografia";
import { GLSL_PI } from "./glsl";
import { Turista } from "./Turista";

export const SUOLO = -8.5;
/** Dove sta la Torre: base, raggio, altezze dei piani. */
export const TORRE = { x: 24, z: -96, r: 8, base: 11, piano: 6.1, logge: 6, cella: 5.6, rCella: 5.3 };

// tipi di faccia (aDati.x)
const FUSTO = 0;
const LOGGIA = 1;
const INTERNO = 2;
const CORNICE = 3;
const SOFFITTO = 4;
const CELLA = 5;
const DUOMO = 6;
const CUPOLA = 7;
const TETTO = 8;
const MURA = 9;

/** Aggiunge a una geometria l'attributo aDati (tipo, base del piano, numero di archi, raggio). */
const conDati = (g: THREE.BufferGeometry, dati: [number, number, number, number]) => {
  const n = g.getAttribute("position").count;
  const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) a.set(dati, i * 4);
  g.setAttribute("aDati", new THREE.BufferAttribute(a, 4));
  return g;
};
const tubo = (r: number, y0: number, h: number, segmenti: number, dati: [number, number, number, number]) =>
  conDati(new THREE.CylinderGeometry(r, r, h, segmenti, 1, true).translate(0, y0 + h / 2, 0), dati);
const anello = (r0: number, r1: number, y: number, giu: boolean, dati: [number, number, number, number]) =>
  conDati(
    new THREE.RingGeometry(r0, r1, 96, 1)
      .rotateX(giu ? Math.PI / 2 : -Math.PI / 2)
      .translate(0, y, 0),
    dati,
  );

/** La Torre (coordinate locali: base al centro, y in su). */
const creaTorre = () => {
  const T = TORRE;
  const parti: THREE.BufferGeometry[] = [];
  // fusto con le 15 arcate cieche
  parti.push(tubo(T.r, 0, T.base, 120, [FUSTO, 0, 15, T.r]));
  parti.push(tubo(T.r + 0.45, T.base, 0.5, 120, [CORNICE, T.base, 0, T.r + 0.45]));
  parti.push(anello(T.r, T.r + 0.45, T.base, true, [SOFFITTO, T.base, 0, T.r]));
  // sei logge di 30 colonnine
  for (let k = 0; k < T.logge; k++) {
    const yb = T.base + 0.5 + k * T.piano;
    const h = T.piano - 0.5;
    parti.push(tubo(T.r, yb, h, 180, [LOGGIA, yb, 30, T.r]));
    parti.push(tubo(T.r - 1.4, yb, h, 90, [INTERNO, yb, 30, T.r - 1.4]));
    parti.push(anello(T.r - 1.4, T.r, yb + h, true, [SOFFITTO, yb, 30, T.r]));
    parti.push(tubo(T.r + 0.45, yb + h, 0.5, 120, [CORNICE, yb + h, 0, T.r + 0.45]));
    parti.push(anello(T.r, T.r + 0.45, yb + h, true, [SOFFITTO, yb, 0, T.r]));
  }
  // la cella campanaria, più stretta, con 12 archi e le campane dentro
  const yc = T.base + 0.5 + T.logge * T.piano;
  parti.push(anello(T.rCella, T.r + 0.45, yc, false, [CORNICE, yc, 0, T.r]));
  parti.push(tubo(T.rCella, yc, T.cella, 96, [CELLA, yc, 12, T.rCella]));
  parti.push(tubo(T.rCella - 1.3, yc, T.cella, 64, [INTERNO, yc, 12, T.rCella - 1.3]));
  parti.push(tubo(T.rCella + 0.4, yc + T.cella, 0.55, 96, [CORNICE, yc + T.cella, 0, T.rCella + 0.4]));
  parti.push(anello(T.rCella - 1.3, T.rCella + 0.4, yc + T.cella, true, [SOFFITTO, yc, 0, T.rCella]));
  parti.push(anello(0, T.rCella + 0.4, yc + T.cella + 0.55, false, [CORNICE, yc, 0, T.rCella]));
  return mergeGeometries(parti.map((g) => g.toNonIndexed()));
};

/** Il Duomo (coordinate locali: la facciata guarda +z, base a y = 0). */
const creaDuomo = () => {
  const parti: THREE.BufferGeometry[] = [];
  const scatola = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tipo: number) =>
    parti.push(conDati(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), [tipo, 0, 0, 0]));
  scatola(-8, 0, -80, 8, 21, 0, DUOMO); // navata centrale
  scatola(-15, 0, -80, -8, 13, -1, DUOMO); // navate laterali
  scatola(8, 0, -80, 15, 13, -1, DUOMO);
  scatola(-28, 0, -54, 28, 17, -40, DUOMO); // transetto
  // tetti a capanna (prismi) sopra navata e transetto
  const prisma = (x0: number, x1: number, y: number, h: number, z0: number, z1: number) => {
    const g = new THREE.BufferGeometry();
    const xm = (x0 + x1) / 2;
    const v = [
      [x0, y, z1],
      [xm, y + h, z1],
      [x1, y, z1],
      [x0, y, z0],
      [xm, y + h, z0],
      [x1, y, z0],
    ];
    const tri = [0, 2, 1, 3, 4, 5, 0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4];
    g.setAttribute("position", new THREE.Float32BufferAttribute(tri.flatMap((i) => v[i]), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(new Array(tri.length * 2).fill(0), 2));
    g.computeVertexNormals();
    parti.push(conDati(g, [TETTO, 0, 0, 0]));
  };
  prisma(-8.3, 8.3, 21, 5, -80, 0.2);
  // il frontone della facciata (triangolo di marmo)
  const fr = new THREE.BufferGeometry();
  fr.setAttribute("position", new THREE.Float32BufferAttribute([-8, 21, 0.25, 8, 21, 0.25, 0, 26, 0.25], 3));
  fr.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
  fr.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2));
  parti.push(conDati(fr, [DUOMO, 0, 0, 0]));
  // la cupola ellittica sul tamburo all'incrocio
  parti.push(conDati(new THREE.CylinderGeometry(6.5, 6.5, 5, 48, 1, false).translate(0, 23.5, -47), [DUOMO, 0, 0, 0]));
  parti.push(conDati(new THREE.SphereGeometry(6.5, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.95, 1.25).translate(0, 26, -47), [CUPOLA, 0, 0, 0]));
  return mergeGeometries(parti.map((g) => (g.index ? g.toNonIndexed() : g)));
};

/** Le mura medievali in fondo al prato: una striscia lunga con i merli. */
const creaMura = () => conDati(new THREE.BoxGeometry(700, 11, 3).translate(0, SUOLO + 5.5, -330), [MURA, 0, 0, 0]).toNonIndexed();

const VERT = /* glsl */ `
attribute vec4 aDati;
varying vec3 vL; varying vec3 vW; varying vec3 vN; varying vec3 vT; varying vec4 vD; varying vec3 vNL;
void main() {
  vL = position; vD = aDati; vNL = normal;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  vN = normalize(mat3(modelMatrix) * normal);
  vT = normalize(mat3(modelMatrix) * vec3(-normal.z, 0.0, normal.x) + 1e-5);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
uniform float uT;
varying vec3 vL; varying vec3 vW; varying vec3 vN; varying vec3 vT; varying vec4 vD; varying vec3 vNL;
${GLSL_PI}
void main() {
  float tipo = vD.x, yb = vD.y, N = max(vD.z, 1.0), rr = vD.w;
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  float th = atan(vL.z, vL.x);
  float f = fract(th / 6.28318 * N) - 0.5;
  float passo = 6.28318 * rr / N;
  float c = f * passo; // distanza lungo il giro dal centro dell'arco
  float yl = vL.y - yb;
  vec3 col = marmoPi(vec2(th * rr, vL.y));
  float ao = 1.0;
  float sole = 1.0;

  if (tipo < 0.5) {
    // fusto: arcate cieche su lesene, con le losanghe di marmo scuro nelle lunette
    float semi = passo * 0.5 - 0.34;
    float imposta = 7.4;
    float arco = imposta + sqrt(max(semi * semi - c * c, 0.0));
    float dentro = step(abs(c), semi) * step(yl, arco) * step(0.7, yl);
    col *= mix(1.0, 0.8, dentro);
    // filo d'ombra sul bordo dell'arco (la luce viene da sinistra e dall'alto)
    float filo = smoothstep(0.22, 0.0, abs(yl - arco)) * step(imposta, yl) + smoothstep(0.2, 0.0, abs(abs(c) - semi)) * step(yl, imposta) * step(0.7, yl);
    col *= 1.0 - 0.35 * filo;
    vec2 q = vec2(c, yl - (imposta + 0.6));
    float los = step(abs(q.x) * 1.4 + abs(q.y), 0.5) * dentro;
    col = mix(col, lin(vec3(0.32, 0.36, 0.36)), los * 0.85);
    col *= 1.0 - 0.25 * step(yl, 0.7); // zoccolo
  } else if (tipo < 1.5 || (tipo > 4.5 && tipo < 5.5)) {
    // loggia: colonnine tonde e archi a tutto sesto, il resto è vuoto
    bool cella = tipo > 4.5;
    float colonna = cella ? 0.7 : 0.36;
    float semi = passo * 0.5 - colonna * 0.5;
    float imposta = cella ? 3.0 : 3.85;
    float arco = imposta + sqrt(max(semi * semi - c * c, 0.0));
    if (abs(c) < semi && yl > 0.42 && yl < arco) discard;
    // la colonnina è tonda: piego la normale di lato
    float dc = clamp((abs(c) - passo * 0.5) / (colonna * 0.5), -1.0, 1.0) * sign(c);
    if (yl > 0.42 && yl < imposta) n = normalize(n * cos(dc * 1.1) + normalize(vT) * sin(dc * 1.1));
    // capitello e base più chiari, filo d'ombra sotto la cornice e dentro l'arco
    col *= 1.0 + 0.12 * step(abs(yl - imposta + 0.1), 0.14);
    col *= 1.0 - 0.3 * smoothstep(0.3, 0.0, arco - yl) * step(imposta, yl);
    col *= 1.0 - 0.2 * step(yl, 0.42);
  } else if (tipo < 2.5) {
    // muro interno della loggia: in ombra, con le porticine
    float semi = passo * 0.5;
    float porta = step(abs(c), semi * 0.35) * step(yl, 2.9);
    col *= 0.62 - 0.25 * porta;
    sole = 0.18;
    ao = 0.62;
  } else if (tipo < 3.5) {
    // cornice tra i piani: marmo pieno, un filo più chiaro
    col *= 1.08;
  } else if (tipo < 4.5) {
    // soffitto delle logge (si vede da sotto): scuro
    col *= 0.5;
    sole = 0.0;
    ao = 0.55;
  } else if (tipo < 6.5) {
    // Duomo: fasce di marmo bianco e grigio, arcate cieche in basso, loggette in alto
    vec3 nl = normalize(vNL);
    float u = abs(nl.x) > 0.5 ? vL.z : vL.x;
    float y = vL.y;
    col = marmoPi(vec2(u, y) * 1.3);
    float fascia = step(0.72, fract(y / 1.1));
    col = mix(col, lin(vec3(0.42, 0.45, 0.45)), fascia * 0.8);
    float cu = mod(u, 3.4) - 1.7;
    float arcata = step(abs(cu), 1.25) * step(y, 8.0 + sqrt(max(1.25 * 1.25 - cu * cu, 0.0))) * step(1.0, y) * step(y, 9.3);
    col *= mix(1.0, 0.72, arcata);
    // quattro ordini di loggette: archetti su colonnine, il vano in ombra
    float lu = mod(u, 1.2) - 0.6;
    float ly = fract((y - 10.2) / 3.0) * 3.0;
    float archetto = step(abs(lu), 0.42) * step(0.35, ly) * step(ly, 1.9 + sqrt(max(0.42 * 0.42 - lu * lu, 0.0)));
    float loggetta = step(10.2, y) * step(y, 22.2) * archetto * (abs(nl.z) > 0.5 ? 1.0 : 0.0);
    col = mix(col, lin(vec3(0.2, 0.22, 0.27)), loggetta * 0.9);
  } else if (tipo < 7.5) {
    // cupola: piombo grigio con i costoloni
    col = lin(vec3(0.5, 0.52, 0.55)) * (0.85 + 0.2 * step(0.9, fract(th / 6.28318 * 16.0)));
  } else if (tipo < 8.5) {
    col = lin(vec3(0.55, 0.56, 0.58)) * 0.9; // tetti di piombo
  } else {
    // mura: pietra e mattoni color ocra, merli in cima
    float m = mod(vL.x, 3.0);
    if (vL.y > 4.0 && m > 1.7) discard;
    col = lin(vec3(0.66, 0.5, 0.34)) * (0.75 + 0.35 * pf(vL.xy * 0.6));
  }

  if (tipo < 5.5) col *= vec3(0.93, 0.89, 0.81); // il marmo della Torre è un po' ambrato dal tempo
  else sole *= 0.32; // il Duomo e le mura sono all'ombra di una nuvola: Bino bianco si stacca
  float nl = max(dot(n, SOLE), 0.0);
  vec3 amb = mix(coloreTerra(), coloreCielo(), 0.5 + 0.5 * n.y);
  vec3 c3 = col * (amb * ao + coloreSole() * nl * sole);
  c3 = foschia(c3, vW);
  gl_FragColor = vec4(c3, 1.0);
}`;

const VERT_SEMPLICE = /* glsl */ `
varying vec3 vW;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const CIELO_FRAG = /* glsl */ `
uniform float uT;
varying vec3 vW;
${GLSL_PI}
void main() {
  gl_FragColor = vec4(cieloPi(normalize(vW - cameraPosition), uT), 1.0);
}`;

const PRATO_FRAG = /* glsl */ `
uniform float uT;
varying vec3 vW;
${GLSL_PI}
void main() {
  vec2 q = vW.xz;
  // prato rasato (#5C8A3C) con le strisce leggere del tosaerba e il verde che cambia a chiazze
  float striscia = step(0.5, fract((q.x * 0.8 + q.y * 0.35) / 9.0));
  float chiazze = pf(q * 0.08);
  vec3 col = lin(vec3(0.36, 0.541, 0.235)) * (0.92 + 0.08 * striscia + 0.14 * (chiazze - 0.5));
  col *= 0.9 + 0.18 * pn(q * 3.0);
  // grana dell'erba vicina: fili corti appena accennati, che il vento piega a ondate
  float vento = 0.5 + 0.5 * sin(uT * 2.3 - q.x * 0.18 + q.y * 0.05);
  float fili = pn(vec2(q.x * 14.0 + q.y * (2.0 + 1.5 * vento), q.y * 3.0));
  col *= 1.0 + (fili - 0.5) * 0.22 * smoothstep(-40.0, -5.0, q.y);
  col *= 1.0 + 0.06 * vento * smoothstep(-40.0, -5.0, q.y);
  // il vialetto di ghiaia chiara che passa dietro Bino e va verso la Torre
  vec2 da = q - vec2(-34.0, 30.0);
  vec2 dir = normalize(vec2(56.0, -142.0));
  float viale = smoothstep(2.6, 2.1, abs(da.x * dir.y - da.y * dir.x)) * step(q.y, 30.0);
  col = mix(col, lin(vec3(0.78, 0.74, 0.66)) * (0.85 + 0.25 * pn(q * 6.0)), viale);
  // ombra di contatto sotto Bino
  float contatto = 1.0 - 0.5 * exp(-(pow(max(abs(q.x) - 5.0, 0.0), 2.0) * 0.3 + q.y * q.y * 0.6)) * smoothstep(9.0, 4.0, abs(q.x));
  float nuvola = ombraNuvole(q, uT) * smoothstep(-45.0, -80.0, q.y);
  // ombre lunghe dei cipressi fuori campo a sinistra: il sole basso le stende sul prato verso destra
  vec2 dirO = normalize(-SOLE.xz);
  float ombre = 0.0;
  for (int k = 0; k < 6; k++) {
    vec2 c0 = vec2(-42.0 + 5.0 * ph(vec2(float(k), 1.0)), 34.0 - float(k) * 17.0);
    vec2 v = q - c0;
    float u = dot(v, dirO);
    float w = abs(v.x * dirO.y - v.y * dirO.x);
    float L = 36.0 + 10.0 * ph(vec2(float(k), 2.0));
    float larg = 1.9 * pow(max(sin(3.14159 * clamp(u / L, 0.0, 1.0)), 0.0), 0.6) + 0.2;
    ombre = max(ombre, smoothstep(larg + 0.5, larg - 0.5, w) * step(0.0, u) * step(u, L));
  }
  vec3 c = col * (coloreCielo() * 0.9 + coloreSole() * SOLE.y * (1.0 - 0.7 * ombre) * (1.0 - 0.6 * nuvola)) * contatto;
  c = foschia(c, vW);
  gl_FragColor = vec4(c, 1.0);
}`;

// ------------------------------------------------------------------ cose che si muovono

/** Un poligono a ventaglio (dal punto c) nel piano xy. */
const ventaglio = (punti: [number, number][], c: [number, number]) => {
  const pos: number[] = [];
  punti.forEach((a, k) => {
    if (k === punti.length - 1) return;
    const b = punti[k + 1];
    pos.push(c[0], c[1], 0, a[0], a[1], 0, b[0], b[1], 0);
  });
  return pos;
};
/** Piccione visto di fronte, la sagoma "a M": corpo piccolo e due ali che battono (scala y da +1 a -0,6). */
const geometriaCorpo = () => {
  const g = new THREE.BufferGeometry();
  const corpo: [number, number][] = [];
  for (let k = 0; k <= 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    corpo.push([0.11 * Math.cos(a), 0.15 * Math.sin(a) - 0.02]);
  }
  const testa: [number, number][] = [];
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    testa.push([0.07 * Math.cos(a), 0.07 * Math.sin(a) + 0.15]);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute([...ventaglio(corpo, [0, -0.02]), ...ventaglio(testa, [0, 0.15])], 3));
  return g;
};
const geometriaAla = () => {
  // ala destra: bordo d'attacco con il gomito, punta, bordo d'uscita con le remiganti; poi la sinistra specchiata
  const ala: [number, number][] = [
    [0.06, 0.04],
    [0.26, 0.2],
    [0.46, 0.3],
    [0.72, 0.36],
    [0.9, 0.34],
    [0.74, 0.24],
    [0.6, 0.12],
    [0.42, 0.02],
    [0.22, -0.05],
    [0.06, -0.06],
  ];
  const pos = [...ventaglio(ala, [0.08, 0.0]), ...ventaglio(ala.map(([x, y]) => [-x, y] as [number, number]), [-0.08, 0.0])];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return g;
};

type Piccione = { x0: number; y: number; z: number; v: number; fase: number; batte: number; scala: number };
const creaPiccioni = (): Piccione[] => {
  const rnd = generatore(311);
  return Array.from({ length: 9 }, (_, k) => ({
    x0: 26 + k * 4.2 + rnd() * 4,
    y: 5 + rnd() * 8,
    z: -20 - rnd() * 18,
    v: 14 + rnd() * 4,
    fase: rnd() * 6.28,
    batte: 40 + rnd() * 10,
    scala: 0.95 + rnd() * 0.25,
  }));
};

type Turista = { x: number; z: number; v: number; fase: number; colore: string; spinge: boolean };
const creaTuristi = (): Turista[] => {
  const rnd = generatore(1173);
  const colori = ["#e8412c", "#2a62d8", "#f4c430", "#ffffff", "#1f9d55", "#f08a24", "#d63384", "#222222"];
  return Array.from({ length: 30 }, () => ({
    x: 2 + rnd() * 40,
    z: -88 - rnd() * 34,
    v: (rnd() - 0.5) * 2.4,
    fase: rnd() * 6.28,
    colore: colori[Math.floor(rnd() * colori.length)],
    spinge: rnd() < 0.3, // la foto che "regge" la Torre
  }));
};

// ------------------------------------------------------------------ il mondo

export const MondoPisa: React.FC<{ m: Momento }> = ({ m }) => {
  const s = useMemo(() => {
    const uT = { value: 0 };
    const gruppo = new THREE.Group();
    const materiale = new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });

    // cielo
    const cielo = new THREE.Mesh(
      new THREE.SphereGeometry(900, 48, 24),
      new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: VERT_SEMPLICE, fragmentShader: CIELO_FRAG, side: THREE.BackSide, depthWrite: false, depthTest: false }),
    );
    cielo.renderOrder = -100;
    cielo.frustumCulled = false;
    gruppo.add(cielo);

    // prato e ombra di Bino
    const prato = new THREE.Mesh(new THREE.PlaneGeometry(900, 700).rotateX(-Math.PI / 2).translate(0, SUOLO, -250), new THREE.ShaderMaterial({ uniforms: { uT }, vertexShader: VERT_SEMPLICE, fragmentShader: PRATO_FRAG }));
    gruppo.add(prato);
    const ombra = new THREE.Mesh(new THREE.PlaneGeometry(110, 80).rotateX(-Math.PI / 2).translate(25, SUOLO + 0.03, -20), new THREE.ShadowMaterial({ color: new THREE.Color("#1a2638"), opacity: 0.55 }));
    ombra.receiveShadow = true;
    gruppo.add(ombra);

    // la Torre, storta: perno alla base, pende verso sinistra (verso Bino)
    const torre = new THREE.Mesh(creaTorre(), materiale);
    torre.frustumCulled = false;
    const gTorre = new THREE.Group();
    gTorre.position.set(TORRE.x, SUOLO, TORRE.z);
    gTorre.rotation.set(0, 0, PENDE);
    gTorre.scale.setScalar(1.12);
    gTorre.add(torre);
    gruppo.add(gTorre);

    // un pezzo del Duomo a sinistra, di tre quarti
    const duomo = new THREE.Mesh(creaDuomo(), materiale);
    duomo.position.set(-33, SUOLO, -136);
    duomo.rotation.y = -0.3;
    duomo.frustumCulled = false;
    gruppo.add(duomo);

    // le mura e gli alberi dietro
    const mura = new THREE.Mesh(creaMura(), materiale);
    gruppo.add(mura);
    const rndA = generatore(808);
    const nC = 46;
    const cipressi = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 10).translate(0, 1, 0), new THREE.MeshLambertMaterial({ color: "#ffffff" }), nC);
    const o = new THREE.Object3D();
    for (let k = 0; k < nC; k++) {
      const h = 8 + rndA() * 7;
      o.position.set(-260 + k * 11.5 + rndA() * 6, SUOLO + 4, -342 - rndA() * 16);
      o.scale.set(1.3 + rndA() * 0.6, h / 2, 1.3 + rndA() * 0.6);
      o.updateMatrix();
      cipressi.setMatrixAt(k, o.matrix);
      cipressi.setColorAt(k, new THREE.Color().setHSL(0.3 + rndA() * 0.04, 0.4, 0.11 + rndA() * 0.05));
    }
    gruppo.add(cipressi);
    const nP = 14;
    const pini = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 8), new THREE.MeshLambertMaterial({ color: "#ffffff" }), nP);
    const tronchi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.35, 0.5, 1, 6).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: "#4a3426" }), nP);
    for (let k = 0; k < nP; k++) {
      const x = -230 + k * 34 + rndA() * 10;
      const z = -350 - rndA() * 12;
      const h = 13 + rndA() * 5;
      o.position.set(x, SUOLO, z);
      o.scale.set(1, h, 1);
      o.updateMatrix();
      tronchi.setMatrixAt(k, o.matrix);
      o.position.set(x, SUOLO + h, z);
      o.scale.set(6 + rndA() * 3, 2.2, 5);
      o.updateMatrix();
      pini.setMatrixAt(k, o.matrix);
      pini.setColorAt(k, new THREE.Color().setHSL(0.28, 0.35, 0.14 + rndA() * 0.05));
    }
    gruppo.add(pini, tronchi);

    // piccioni in volo
    const piccioni = creaPiccioni();
    const mPiccioni = new THREE.InstancedMesh(geometriaCorpo(), new THREE.MeshBasicMaterial({ color: "#2f2a2c", side: THREE.DoubleSide }), piccioni.length);
    const mAli = new THREE.InstancedMesh(geometriaAla(), new THREE.MeshBasicMaterial({ color: "#4a4243", side: THREE.DoubleSide }), piccioni.length);
    mPiccioni.frustumCulled = false;
    mAli.frustumCulled = false;
    gruppo.add(mPiccioni, mAli);

    // turisti piccolissimi ai piedi della Torre
    const turisti = creaTuristi();
    const mTuristi = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.38, 1, 8).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: "#ffffff" }), turisti.length);
    const mTeste = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshLambertMaterial({ color: "#e0b08a" }), turisti.length);
    const mBraccia = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1, 0.16).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: "#e0b08a" }), turisti.length);
    turisti.forEach((t, i) => mTuristi.setColorAt(i, new THREE.Color(t.colore)));
    for (const mm of [mTuristi, mTeste, mBraccia]) {
      mm.frustumCulled = false;
      gruppo.add(mm);
    }

    return { gruppo, uT, piccioni, mPiccioni, mAli, turisti, mTuristi, mTeste, mBraccia };
  }, []);

  useLayoutEffect(() => {
    const t = m.t;
    s.uT.value = t;
    const o = new THREE.Object3D();
    // piccioni: passano da destra a sinistra battendo le ali
    s.piccioni.forEach((p, i) => {
      const x = p.x0 - p.v * (t % 6);
      const y = p.y + 0.5 * Math.sin(t * 3 + p.fase);
      // volano verso sinistra, un po' inclinati; le ali battono su e giù
      o.position.set(x, y, p.z);
      o.rotation.set(0, 0, 0.12 + 0.06 * Math.sin(t * 3 + p.fase));
      o.scale.set(1.9 * p.scala, 1.9 * p.scala, 1);
      o.updateMatrix();
      s.mPiccioni.setMatrixAt(i, o.matrix);
      o.scale.set(1.9 * p.scala, 1.9 * p.scala * (0.2 + 0.8 * Math.sin(t * p.batte + p.fase)), 1);
      o.updateMatrix();
      s.mAli.setMatrixAt(i, o.matrix);
    });
    s.mPiccioni.instanceMatrix.needsUpdate = true;
    s.mAli.instanceMatrix.needsUpdate = true;
    // turisti: camminano piano; alcuni con il braccio alzato per la foto che "regge" la Torre
    s.turisti.forEach((p, i) => {
      const x = p.x + p.v * t * 0.3;
      const passo = Math.sin(t * 6 + p.fase);
      o.position.set(x, SUOLO + 0.04 * Math.abs(passo), p.z);
      o.rotation.set(0, 0, 0.05 * passo);
      o.scale.set(1, 1.25, 1);
      o.updateMatrix();
      s.mTuristi.setMatrixAt(i, o.matrix);
      o.position.set(x, SUOLO + 1.5, p.z);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      s.mTeste.setMatrixAt(i, o.matrix);
      o.position.set(x + 0.35, SUOLO + 1.05, p.z);
      o.rotation.set(0, 0, p.spinge ? -2.4 : 0.15 * passo + Math.PI);
      o.scale.set(1, 0.75, 1);
      o.updateMatrix();
      s.mBraccia.setMatrixAt(i, o.matrix);
    });
    for (const mm of [s.mTuristi, s.mTeste, s.mBraccia]) mm.instanceMatrix.needsUpdate = true;
  }, [m.t, s]);

  return (
    <>
      <primitive object={s.gruppo} />
      {/* il turista che regge Bino è la battuta: nei lampi prima del drop non c'è */}
      {m.lampo && m.t < colpo(8) ? null : <Turista m={m} />}
    </>
  );
};
