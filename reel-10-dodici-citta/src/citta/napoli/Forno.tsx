// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il forno a legna napoletano, acceso: cupola di tessere lucide, bocca ad arco di mattoni refrattari annerita
// dal fumo; dentro, a sinistra, i ceppi che bruciano sul letto di brace e le fiamme che leccano la volta.
// Scintille e un filo di fumo salgono dalla bocca. Tutto cade a destra dell'antenna di Bino, sopra lo schermo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aSchermo, luminoso, materiale, unitaPerPx } from "./attrezzi";
import { Polvere, Sbuffo } from "./Polvere";

export const ALTO_NAPOLI = 0.09; // la camera un po' più alta del solito: si vede la tovaglia e dentro il forno

// ---------------------------------------------------------------- misure (dallo schermo al mondo)
export const Z_FORNO = -22; // faccia davanti della bocca
const PROF = 3; // spessore della facciata della bocca
const CX_PX = 800; // centro della bocca sullo schermo
const pav = aSchermo(CX_PX, 705, Z_FORNO, 0.84, ALTO_NAPOLI); // piano del forno (la soglia)
const cima = aSchermo(CX_PX, 455, Z_FORNO, 0.84, ALTO_NAPOLI);
export const BOCCA = {
  x: pav.x,
  y: pav.y, // la soglia
  larga: 350 * unitaPerPx(Z_FORNO, 0.84, ALTO_NAPOLI),
  alta: cima.y - pav.y,
};
const LATI = BOCCA.alta * 0.5; // fin dove salgono i lati dritti, poi l'arco
const Z_CUPOLA = Z_FORNO - PROF - 12;
const cimaCupola = aSchermo(CX_PX - 20, 130, Z_CUPOLA, 0.84, ALTO_NAPOLI);
const CUPOLA = { rx: 330 * unitaPerPx(Z_CUPOLA, 0.84, ALTO_NAPOLI), ry: cimaCupola.y - (BOCCA.y - 1), rz: 14 };
const PROF_DENTRO = 10; // quanto è profondo l'interno

/** Il contorno di un arco ribassato: lati dritti alti hs, poi un arco che sale di f. */
const contornoArco = (w: number, hs: number, f: number, y0: number, passi = 28) => {
  const pts: THREE.Vector2[] = [];
  const r = (w * w) / 4 / (2 * f) + f / 2;
  const cy = hs + f - r;
  const a1 = Math.atan2(hs - cy, -w / 2);
  const a2 = Math.atan2(hs - cy, w / 2);
  pts.push(new THREE.Vector2(-w / 2, y0));
  for (let i = 0; i <= passi; i++) {
    const a = a1 + (a2 - a1) * (i / passi);
    pts.push(new THREE.Vector2(Math.cos(a) * r, cy + Math.sin(a) * r));
  }
  pts.push(new THREE.Vector2(w / 2, y0));
  return pts;
};

// ---------------------------------------------------------------- materiali
const GLSL_FACCIATA = /* glsl */ `
uniform vec2 uBocca; // larghezza, altezza
uniform float uLati;
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec2 q = pl.xy; // 0, 0 = centro della soglia
  float w = uBocca.x * 0.5;
  float f = uBocca.y - uLati;
  float r = (uBocca.x * uBocca.x) / 4.0 / (2.0 * f) + f / 2.0;
  vec2 c = vec2(0.0, uBocca.y - r);
  float dArco = q.y > uLati ? length(q - c) - r : abs(q.x) - w;
  float anello = 2.0;
  vec3 col;
  if (dArco < anello && q.y > -0.7) {
    // conci di refrattario a raggiera nell'arco, file sui lati
    vec2 g;
    if (q.y > uLati) { float an = atan(q.y - c.y, q.x - c.x); g = vec2(an * r * 1.3, dArco * 1.0); }
    else g = vec2(dArco * 1.0, q.y * 1.3);
    vec2 id = floor(g); vec2 fr = fract(g);
    float giunto = smoothstep(0.0, 0.07, min(min(fr.x, 1.0 - fr.x), min(fr.y, 1.0 - fr.y)));
    float k = n_h(id);
    col = mix(vec3(0.36, 0.17, 0.07), vec3(0.58, 0.33, 0.15), k) * (0.75 + 0.35 * n_v(q * 4.0));
    col = mix(vec3(0.04, 0.03, 0.025), col, giunto);
    gAlt = 0.06 * giunto;
    gRuvido = 0.82;
  } else {
    // tessere lucide come sulla cupola
    vec2 g = q * 1.7; g.x += 0.5 * mod(floor(g.y), 2.0);
    vec2 id = floor(g); vec2 fr = fract(g);
    float giunto = smoothstep(0.0, 0.08, min(min(fr.x, 1.0 - fr.x), min(fr.y, 1.0 - fr.y)));
    float k = n_h(id + 3.0);
    col = mix(vec3(0.13, 0.018, 0.013), vec3(0.26, 0.045, 0.028), k);
    col = mix(vec3(0.05, 0.045, 0.04), col, giunto);
    gAlt = 0.02 * giunto + 0.012 * (k - 0.5);
    gRuvido = mix(0.6, 0.14, giunto);
  }
  // fuliggine: annerisce sopra la bocca, a lingue
  float sopra = smoothstep(4.0, -0.5, dArco - 0.25 * max(q.y - uLati, 0.0)) * smoothstep(-0.5, uBocca.y * 0.7, q.y);
  float fumo = sopra * (0.5 + 0.6 * n_f(vec2(q.x * 0.7, q.y * 0.3 - 3.0)));
  col *= 1.0 - 0.9 * clamp(fumo, 0.0, 1.0);
  // il bordo della bocca e lo spessore prendono il fuoco
  float dentro = smoothstep(0.5, -0.25, dArco) * step(-0.7, q.y);
  float vivo = 0.75 + 0.25 * sin(t * 13.0 + q.x) * sin(t * 7.1);
  float daSinistra = smoothstep(w, -w, q.x) * 0.6 + 0.4;
  gEmiss = vec3(1.0, 0.33, 0.07) * dentro * 1.4 * vivo * daSinistra * smoothstep(-0.5, uBocca.y, q.y + 1.0);
  // la soglia di pietra sotto la bocca
  if (q.y < -0.7 && q.y > -1.7 && abs(q.x) < w + anello + 0.3) { col = vec3(0.3, 0.27, 0.23) * (0.8 + 0.3 * n_v(q * 3.0)); gRuvido = 0.45; gEmiss = vec3(0.0); }
  return col;
}`;

const GLSL_CUPOLA = /* glsl */ `
uniform float uFascia; // 1: fascia d'oro alla base (fotogramma 0); 0: tolta dopo il drop
uniform vec4 uBuco; // centro x, mezza larghezza, quota della volta, z del fondo della volta
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // dentro la bocca non c'è cupola: si vede la volta accesa
  if (abs(pm.x - uBuco.x) < uBuco.y && pm.y < uBuco.z && pm.z > uBuco.w) discard;
  vec3 d = normalize(pl);
  float lat = asin(clamp(d.y, -1.0, 1.0));
  float lon = atan(d.x, d.z);
  float K = 30.0;
  float v = lat * K;
  float fila = floor(v);
  float u = lon * cos((fila + 0.5) / K) * K + 0.5 * mod(fila, 2.0) + n_h(vec2(fila, 1.0)) * 3.0;
  vec2 id = vec2(floor(u), fila);
  vec2 fr = vec2(fract(u), fract(v));
  float giunto = smoothstep(0.0, 0.09, min(min(fr.x, 1.0 - fr.x), min(fr.y, 1.0 - fr.y)));
  float k = n_h(id);
  vec3 col = mix(vec3(0.12, 0.016, 0.011), vec3(0.27, 0.045, 0.026), k);
  // una fascia d'oro alla base e una più in alto
  float oro = step(fila, 1.5) * step(-0.5, fila) * uFascia + step(abs(fila - 8.0), 0.5);
  col = mix(col, vec3(0.5, 0.33, 0.06) * (0.75 + 0.5 * k), clamp(oro, 0.0, 1.0));
  col = mix(vec3(0.05, 0.045, 0.04), col, giunto);
  // fumo sulla cupola sopra la bocca
  float fumo = smoothstep(0.5, 0.0, length(vec2(d.x * 1.2, (d.y - 0.1) * 0.7))) * smoothstep(0.0, 0.5, d.z);
  col *= 1.0 - 0.65 * fumo * (0.5 + 0.5 * n_f(vec2(lon * 4.0, lat * 3.0)));
  gAlt = 0.03 * giunto + 0.015 * (k - 0.5);
  gRuvido = mix(0.75, 0.28, giunto);
  return col;
}`;

const GLSL_BASE = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec2 q = pm.xy;
  vec3 col = vec3(0.12, 0.085, 0.06) * (0.7 + 0.5 * n_f(q * 0.5));
  vec2 g = q * vec2(0.9, 1.8); g.x += 0.5 * mod(floor(g.y), 2.0);
  vec2 fr = fract(g);
  float giunto = smoothstep(0.0, 0.06, min(min(fr.x, 1.0 - fr.x), min(fr.y, 1.0 - fr.y)));
  col *= (0.6 + 0.4 * giunto) * (0.8 + 0.4 * n_h(floor(g)));
  gAlt = 0.04 * giunto;
  gRuvido = 0.85;
  return col;
}`;

// l'interno: la volta, accesa dal fuoco che sta a sinistra in fondo
const GLSL_VOLTA = /* glsl */ `
uniform vec3 uCentro; uniform vec3 uScala;
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec3 d = (pm - uCentro) / uScala;
  vec3 fuoco = vec3(-0.55, 0.0, -0.55);
  float vicino = exp(-length(d - fuoco) * 1.6);
  float an = atan(d.z, d.x);
  vec2 q = vec2(an * 2.0 + t * 1.6, d.y * 4.0 - t * 0.8);
  float n = n_f(q) + 0.5 * n_f(q * 2.3 + vec2(-t * 2.4, 0.0));
  float lingue = smoothstep(0.95, 1.3, n + vicino * 0.9) * smoothstep(0.05, 0.4, d.y + 0.2);
  vec3 base = vec3(0.3, 0.05, 0.012) * (0.25 + 1.8 * vicino) * (0.6 + 0.6 * n_v(vec2(an * 8.0, d.y * 10.0)));
  vec3 fiamma = mix(vec3(1.6, 0.42, 0.07), vec3(3.0, 1.6, 0.5), smoothstep(1.2, 1.6, n + vicino));
  vec3 c = mix(base, fiamma, lingue);
  c *= 1.0 - 0.7 * smoothstep(0.5, 0.95, d.y) * (1.0 - lingue); // fuliggine in cima
  return vec4(c, 1.0);
}`;

// il piano del forno: brace accesa vicino al fuoco, cenere e pietra scura verso destra
const GLSL_PLATEA = /* glsl */ `
uniform vec3 uCentro; uniform vec3 uScala;
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 q = (pm.xz - uCentro.xz) / uScala.xz;
  float vicino = exp(-length(q - vec2(-0.5, -0.45)) * 2.2);
  vec3 v = n_vor(pm.xz * 3.0);
  float brace = smoothstep(0.35, 0.05, v.x) * (0.5 + 0.5 * sin(t * (3.0 + 4.0 * v.z) + v.z * 30.0));
  vec3 c = vec3(0.05, 0.03, 0.025) * (0.6 + 0.5 * n_v(pm.xz * 2.0));
  c += vec3(2.6, 0.7, 0.1) * brace * vicino * 1.6 + vec3(0.6, 0.12, 0.02) * vicino;
  return vec4(c, 1.0);
}`;

// i ceppi: legno carbonizzato con le crepe accese
const GLSL_CEPPO = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec2 g = vec2(uv.x * 9.0, uv.y * 3.0);
  vec3 v = n_vor(g);
  float crepa = smoothstep(0.1, 0.0, v.y);
  float vivo = 0.7 + 0.3 * sin(t * 5.0 + v.z * 20.0);
  vec3 col = vec3(0.025, 0.02, 0.018) * (0.6 + 0.6 * v.z);
  gEmiss = vec3(3.0, 0.8, 0.12) * crepa * vivo * (0.5 + 0.5 * smoothstep(-0.2, 0.6, nm.y));
  gAlt = -0.05 * crepa;
  gRuvido = 0.95;
  return col;
}`;

// una fiamma: tre lingue che salgono e piegano verso destra (piano verticale, si somma alla luce)
const GLSL_FIAMMA = /* glsl */ `
uniform float uSeme;
float lingua(vec2 p, float x0, float alta, float sale, float s) {
  float y = p.y / alta;
  float n = n_f(vec2(p.x * 4.0 + s * 3.0, p.y * 2.6 - sale));
  float cx = x0 + 0.12 * sin(p.y * 5.0 - sale * 1.3 + s) + 0.25 * y * y;
  float lar = 0.16 * pow(max(1.0 - y, 0.0), 0.7) * (0.7 + 0.8 * n);
  float dx = abs(p.x - cx) - lar;
  return smoothstep(0.03, -0.04, dx) * smoothstep(1.0, 0.5, y + 0.45 * (n - 0.5)) * step(0.0, p.y);
}
vec4 colore(vec3 pm, vec2 uv, float t) {
  float sale = t * 3.2 + uSeme * 5.0;
  vec2 p = uv;
  float f = 0.0;
  f = max(f, lingua(p, 0.3, 0.95, sale, uSeme));
  f = max(f, lingua(p, 0.5, 0.75, sale * 1.13 + 2.0, uSeme + 1.0) * 0.9);
  f = max(f, lingua(p, 0.18, 0.6, sale * 0.92 + 4.0, uSeme + 2.0) * 0.85);
  float cuore = f * smoothstep(0.55, 0.0, p.y);
  vec3 c = mix(vec3(1.4, 0.22, 0.03), vec3(3.4, 1.5, 0.35), smoothstep(0.2, 0.7, f * (1.2 - p.y)));
  c = mix(c, vec3(4.2, 3.4, 2.0), smoothstep(0.55, 0.95, cuore));
  float a = f * smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x);
  return vec4(c * a, a);
}`;

const GLSL_FUMO = /* glsl */ `
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 p = uv;
  float n = n_f(vec2(p.x * 2.5, p.y * 1.6 - t * 0.55)) + 0.4 * n_f(vec2(p.x * 5.0 + t * 0.2, p.y * 3.0 - t * 0.9));
  float a = smoothstep(0.65, 1.15, n) * smoothstep(0.0, 0.25, p.y) * smoothstep(1.0, 0.45, p.y) * smoothstep(0.5, 0.15, abs(p.x - 0.5 - 0.1 * p.y));
  return vec4(vec3(0.14, 0.12, 0.11), a * 0.4);
}`;

// ---------------------------------------------------------------- il forno
/**
 * vampata 0-1: il fuoco si ravviva (fiamme più alte, una lingua che esce dalla bocca, più luce);
 * scintille: l'istante di uno spruzzo di scintille dalla bocca (o null).
 */
export const Forno: React.FC<{ t: number; vampata?: number; scintille?: number | null; dopo?: boolean }> = ({ t, vampata = 0, scintille = null, dopo = false }) => {
  const parti = useMemo(() => {
    const w = BOCCA.larga;
    const h = BOCCA.alta;
    const fuori = new THREE.Shape(contornoArco(w + 2 * 4.0, LATI + 0.6, h - LATI + 3.2, -3.4, 36));
    fuori.holes.push(new THREE.Path(contornoArco(w, LATI, h - LATI, -0.7, 36).reverse()));
    const gFacciata = new THREE.ExtrudeGeometry(fuori, { depth: PROF, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 3, curveSegments: 24 });
    const facciata = materiale("napoli-facciata", GLSL_FACCIATA, { roughness: 0.6 }, { uBocca: { value: new THREE.Vector2(w, h) }, uLati: { value: LATI } });
    const gCupola = new THREE.SphereGeometry(1, 96, 48, 0, Math.PI * 2, 0, Math.PI / 2);
    const cupola = materiale("napoli-cupola", GLSL_CUPOLA, { roughness: 0.3, envMapIntensity: 0.35 }, {
      uBuco: { value: new THREE.Vector4(BOCCA.x, w * 0.76, BOCCA.y + h * 1.2, Z_FORNO - PROF - PROF_DENTRO * 1.15) },
      uFascia: { value: 1 },
    });
    const gBase = new THREE.BoxGeometry(CUPOLA.rx * 2.1, 40, 4);
    const base = materiale("napoli-base", GLSL_BASE);
    // dentro
    const centro = new THREE.Vector3(BOCCA.x, BOCCA.y - 0.7, Z_FORNO - PROF - PROF_DENTRO * 0.55);
    const scala = new THREE.Vector3(w * 0.75, h * 1.15, PROF_DENTRO * 0.55);
    const gVolta = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const volta = luminoso(GLSL_VOLTA, { lato: THREE.BackSide }, { uCentro: { value: centro }, uScala: { value: scala } });
    const platea = luminoso(GLSL_PLATEA, {}, { uCentro: { value: centro }, uScala: { value: scala } });
    const ceppo = materiale("napoli-ceppo", GLSL_CEPPO, { roughness: 0.95 });
    const gCeppo = new THREE.CylinderGeometry(0.42, 0.5, 5.2, 14, 1);
    const fiamme = [0, 1, 2, 3].map((i) => luminoso(GLSL_FIAMMA, { additivo: true, lato: THREE.DoubleSide }, { uSeme: { value: i * 1.7 + 0.3 } }));
    const fumo = luminoso(GLSL_FUMO, { trasparente: true, lato: THREE.DoubleSide });
    return { gFacciata, facciata, gCupola, cupola, gBase, base, gVolta, volta, platea, centro, scala, ceppo, gCeppo, fiamme, fumo };
  }, []);

  for (const m of [parti.facciata, parti.cupola, parti.base, parti.volta, parti.platea, parti.ceppo, parti.fumo, ...parti.fiamme]) m.u.uT.value = t;
  parti.cupola.u.uFascia.value = dopo ? 0 : 1;
  const fl = 0.8 + 0.2 * Math.sin(t * 17.3) * Math.sin(t * 5.1 + 1.0) + 0.08 * Math.sin(t * 31.0);
  const w = BOCCA.larga;
  const h = BOCCA.alta;
  const { centro, scala } = parti;
  const fx = centro.x - w * 0.24; // dove brucia la legna
  const fz = centro.z - scala.z * 0.35;

  return (
    <group>
      <mesh geometry={parti.gFacciata} material={parti.facciata.mat} position={[BOCCA.x, BOCCA.y, Z_FORNO - PROF]} castShadow receiveShadow />
      <mesh geometry={parti.gCupola} material={parti.cupola.mat} position={[BOCCA.x - 0.5, BOCCA.y - 1, Z_CUPOLA]} scale={[CUPOLA.rx, CUPOLA.ry, CUPOLA.rz]} receiveShadow />
      <mesh geometry={parti.gBase} material={parti.base.mat} position={[BOCCA.x - 0.5, BOCCA.y - 3.4 - 20, Z_FORNO - PROF - 2.2]} receiveShadow />
      {/* dentro: volta, piano con la brace, ceppi, fiamme */}
      <mesh geometry={parti.gVolta} material={parti.volta.mat} position={centro} scale={scala} />
      <mesh material={parti.platea.mat} position={[centro.x, BOCCA.y - 0.45, centro.z]} rotation={[-Math.PI / 2 + 0.22, 0, 0]} scale={[scala.x, scala.z, 1]}>
        <circleGeometry args={[1, 40]} />
      </mesh>
      {[
        [-0.3, 0.1, 0.35],
        [0.25, -0.35, -0.5],
        [0.0, 0.4, 1.2],
      ].map(([dx, dz, rot], i) => (
        <mesh key={i} geometry={parti.gCeppo} material={parti.ceppo.mat} position={[fx + dx * 2.2, BOCCA.y - 0.2 + (i === 2 ? 0.75 : 0), fz + dz * 2.5]} rotation={[Math.PI / 2, 0, rot + Math.PI / 2]} />
      ))}
      {parti.fiamme.slice(0, 3).map((f, i) => {
        const alta0 = h * (1.05 - i * 0.15);
        const alta = alta0 * (1 + 0.55 * vampata);
        return (
          <mesh key={i} material={f.mat} position={[fx + w * (0.04 + 0.12 * i), BOCCA.y - 0.5 + h * (0.5 - i * 0.07) + (alta - alta0) / 2, fz + 1.4 + i * 0.9]} scale={[w * (0.62 - i * 0.12) * (1 + 0.2 * vampata), alta, 1]}>
            <planeGeometry args={[1, 1]} />
          </mesh>
        );
      })}
      {/* nella vampata una lingua di fuoco esce dalla bocca e lecca la facciata */}
      {vampata > 0.02 ? (
        <mesh material={parti.fiamme[3].mat} position={[BOCCA.x - w * 0.12, BOCCA.y + h * 0.7 + (h * 1.2 * vampata) / 2, Z_FORNO + 0.4]} scale={[w * 0.7, h * 1.2 * vampata, 1]}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ) : null}
      <mesh material={parti.fumo.mat} position={[BOCCA.x, BOCCA.y + h + 6, Z_FORNO + 0.6]} scale={[w * 0.9, 16, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      {/* la luce del fuoco che esce dalla bocca */}
      <pointLight position={[BOCCA.x - w * 0.2, BOCCA.y + h * 0.4, Z_FORNO - 1.2]} intensity={900 * fl * (1 + 0.9 * vampata)} distance={70} decay={2} color="#ff8a3c" />
      <pointLight position={[fx + 1, BOCCA.y + 2, fz + 2]} intensity={120 * fl} distance={22} decay={1.2} color="#ffb060" />
      {/* scintille che escono dalla bocca e salgono davanti alla facciata */}
      {scintille !== null ? (
        <Sbuffo n={90} seme={33} centro={[BOCCA.x - w * 0.1, BOCCA.y + h * 0.8, Z_FORNO + 1]} raggio={[w * 0.8, h * 1.6, 4]} su={1.2} t={t} t0={scintille} vita={0.9} dim={3.2} colore="#ffb347" alfa={1} luce={4} additivo />
      ) : null}
      <Polvere n={36} seme={31} scatola={[BOCCA.x - w * 0.45, BOCCA.x + w * 0.4, BOCCA.y + h * 0.3, BOCCA.y + h + 9, Z_FORNO + 1, Z_FORNO + 5]} vento={[0.8, 4.5, 0.4]} dim={2.6} colore="#ffb347" alfa={0.9} t={t} additivo luccica={0.85} luce={3.2} morbido={0.5} />
    </group>
  );
};
