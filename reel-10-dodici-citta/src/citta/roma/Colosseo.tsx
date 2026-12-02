// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il Colosseo fatto di codice: anello ellittico (188 × 156 m, alto 48 m) con 80 arcate per piano su tre ordini
// (tuscanico, ionico, corinzio) e l'attico con le finestrelle; semicolonne e cornici in rilievo nello shader.
// Dal lato rotto l'anello esterno manca: resta lo sperone di mattoni a gradini, e dietro si vedono il secondo anello
// e le arcate del lato lontano, piene della luce del tramonto. Misure in metri, poi scalato dal gruppo.
import React, { useMemo } from "react";
import * as THREE from "three";
import { materiale, vec3 } from "../firenze/procedurale";

export const COLOSSEO = { A: 94, B: 78, H: 48.4 };

// ------------------------------------------------------------------------------------------------ GLSL comune

// il muro esterno visto da un punto qualunque: altezza, aperture, e se il sole passa
const GLSL_ESTERNO = /* glsl */ `
const float PI_ = 3.14159265;
const vec3 TRAV = ${vec3("#e9c491")};
const vec3 TRAV_SCURO = ${vec3("#a8835b")};
const vec3 MATTONE = ${vec3("#8e5a43")};
const float NB = 80.0;
const float A0 = 94.0;
const float B0 = 78.0;
const float H0 = 48.4;
uniform float uFa0; uniform float uFb0; uniform vec3 uSole0;
// altezza del muro esterno all'angolo fi: pieno, rotto tra uFa0 e uFb0, a gradini nello sperone
float cimaEsterna(float fi, float bay) {
  float j = hh(vec2(bay, 0.0));
  if (fi > uFb0 + 0.04 || fi < uFa0 - 0.05) return H0;
  if (fi > uFb0 - 0.26) {
    float k = clamp((fi - (uFb0 - 0.26)) / 0.3, 0.0, 1.0);
    return H0 * (0.08 + 0.92 * floor(k * 5.0 + 0.5) / 5.0) - 2.0 * j;
  }
  if (fi < uFa0 + 0.1) return H0 * 0.5 * floor(clamp((uFa0 + 0.1 - fi) / 0.15, 0.0, 1.0) * 3.0) / 3.0;
  return 0.0;
}
// 1 se nel punto h del muro esterno c'è un'apertura (arco, finestrella, o il muro non c'è)
float apertoEsterno(vec3 h) {
  float fi = atan(h.z / B0, h.x / A0);
  float k = (fi / (2.0 * PI_) + 0.5) * NB;
  float bay = floor(k);
  float um = (fract(k) - 0.5) * 6.75;
  if (h.y > cimaEsterna(fi, bay) || h.y < 0.0) return 1.0;
  if (fi > uFb0 - 0.26 && fi < uFb0 + 0.04) return 0.0;
  float y = h.y;
  if (y >= 33.95) return step(0.5, mod(bay, 2.0)) * (1.0 - step(0.75, abs(um))) * step(39.3, y) * (1.0 - step(41.7, y));
  float l0 = y < 10.5 ? 0.0 : y < 22.35 ? 10.5 : 22.35;
  float ly = y - l0;
  float hw = l0 < 1.0 ? 2.15 : 2.0;
  float ped = l0 < 1.0 ? 0.0 : 1.5;
  float imp = l0 < 1.0 ? 5.0 : 5.6;
  float da = length(vec2(um, max(ly - imp, 0.0)));
  return step(ped, ly) * (1.0 - smoothstep(hw - 0.15, hw, abs(um))) * (1.0 - smoothstep(hw - 0.15, hw, da));
}
// da un punto dentro l'anello: segue il raggio verso il sole fino al muro esterno e guarda se passa da un'apertura
float luceDagliArchi(vec3 p) {
  vec2 q = p.xz / vec2(A0, B0);
  vec2 d = uSole0.xz / vec2(A0, B0);
  float a = dot(d, d);
  float b = 2.0 * dot(q, d);
  float c = dot(q, q) - 1.0;
  float disc = b * b - 4.0 * a * c;
  if (disc < 0.0) return 1.0;
  float t = (-b + sqrt(disc)) / (2.0 * a);
  if (t < 0.05) return 0.0;
  return apertoEsterno(p + uSole0 * t);
}
`;


const GLSL_ARCATE = /* glsl */ `
uniform float uA; uniform float uB; uniform float uH; uniform float uFa; uniform float uFb; uniform float uAnello; uniform vec3 uSole;
${GLSL_ESTERNO}

vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float fi = atan(po.z / uB, po.x / uA);
  float y = po.y;
  float k = (fi / (2.0 * PI_) + 0.5) * NB;
  float bay = floor(k);
  float um = (fract(k) - 0.5) * 6.75;          // metri dal centro dell'arcata
  float top = uAnello < 0.5 ? cimaEsterna(fi, bay) : (uAnello > 1.5 ? 20.0 : 31.0) - 3.5 * hh(vec2(bay, uAnello * 7.0)) - 2.0 * step(0.7, hh(vec2(bay * 1.7, 3.0)));
  if (y > top) { gAlfa = 0.0; return vec3(0.0); }

  bool sperone = uAnello < 0.5 && fi > uFb - 0.26 && fi < uFb + 0.04;
  bool dentro = !gl_FrontFacing;

  // livelli: 0-10,5 tuscanico, 10,5-22,35 ionico, 22,35-33,95 corinzio, poi l'attico
  float l0 = y < 10.5 ? 0.0 : y < 22.35 ? 10.5 : y < 33.95 ? 22.35 : 33.95;
  float l1 = y < 10.5 ? 10.5 : y < 22.35 ? 22.35 : y < 33.95 ? 33.95 : uH;
  float ly = y - l0;
  bool attico = y >= 33.95 && uAnello < 0.5;

  // apertura dell'arco
  float hw = l0 < 1.0 ? 2.15 : 2.0;
  float ped = l0 < 1.0 ? 0.0 : 1.5;
  float imp = l0 < 1.0 ? 5.0 : 5.6;
  float da = length(vec2(um, max(ly - imp, 0.0)));
  float buco = attico ? 0.0 : step(ped, ly) * (1.0 - step(hw, abs(um))) * (1.0 - step(hw, da));
  // finestrelle dell'attico, una arcata sì e una no
  float fin = attico ? step(0.5, mod(bay, 2.0)) * (1.0 - step(0.75, abs(um))) * step(39.3, y) * (1.0 - step(41.7, y)) : 0.0;
  buco = max(buco, fin);
  bool murato = sperone && buco > 0.5;          // archi murati di mattoni dallo sperone
  if (murato) buco = 0.0;
  if (buco > 0.5) { gAlfa = 0.0; return vec3(0.0); }

  // rilievi: semicolonne o lesene ai bordi dell'arcata, cornici in cima ai piani, ghiera degli archi
  float dc = abs(abs(um) - 3.375);
  float colonna = attico ? (1.0 - smoothstep(0.55, 0.62, dc)) * 0.18 : sqrt(max(0.0, 0.36 - dc * dc)) * 1.1;
  float corn = smoothstep(l1 - 1.9, l1 - 1.75, y) * (0.35 + 0.25 * step(l1 - 0.6, y)) + smoothstep(l1 - 1.0, l1 - 0.9, y) * 0.2;
  float zoccolo = l0 > 1.0 && !attico ? (1.0 - step(ped, ly)) * 0.18 : 0.0;
  float ghiera = attico ? 0.0 : (1.0 - smoothstep(0.0, 0.5, abs(da - hw - 0.35))) * step(imp - 0.5, ly) * 0.15;
  float mensole = attico ? step(44.6, y) * (1.0 - step(45.8, y)) * (1.0 - step(0.35, abs(fract(k * 3.0) - 0.5))) * 0.25 : 0.0;
  gAlt = (colonna + corn + zoccolo + ghiera + mensole) * 1.6;
  if (murato) gAlt -= 0.25;

  // colore: travertino a chiazze, colature scure di pioggia, filari dei blocchi
  vec2 w = vec2(fi * uA, y);
  float chiazze = fbm(w * vec2(0.05, 0.08));
  float colature = smoothstep(0.45, 0.8, fbm(vec2(w.x * 0.9, w.y * 0.035 + 3.0)));
  vec3 c = mix(TRAV, TRAV_SCURO, chiazze * 0.75);
  c = mix(c, c * 0.62, colature * 0.6);
  float filare = linea(fract(y / 0.62) - 0.5, 0.02) * 0.25 + linea(fract(w.x / 1.4 + floor(y / 0.62) * 0.5) - 0.5, 0.015) * 0.18;
  c *= 1.0 - filare;
  // ombre finte: sotto le cornici, negli stipiti, in basso
  c *= 1.0 - 0.5 * smoothstep(l1 - 2.9, l1 - 2.6, y) * (1.0 - smoothstep(l1 - 1.9, l1 - 1.75, y));
  c *= 0.82 + 0.18 * smoothstep(0.0, 3.0, y);
  if (!dentro && uAnello < 0.5) {
    float dx = 3.375 - 0.6 - um;                 // a destra della semicolonna (verso fi che cala)
    c *= 1.0 - 0.45 * step(0.0, dx) * (1.0 - smoothstep(0.7, 1.3, dx)) * (attico ? 0.4 : 1.0);
  }
  if (!attico) c *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.35, abs(abs(um) - hw))) * step(ped, ly) * step(da, hw + 0.4);
  float cotto = murato ? 1.0 : (uAnello > 0.5 ? smoothstep(0.35, 0.6, fbm(w * 0.07 + 9.0)) * 0.7 : 0.0);
  c = mix(c, MATTONE * (0.75 + 0.4 * fbm(w * vec2(1.6, 4.0))), cotto);
  gRuv = 0.92;
  // dentro (anelli interni e faccia interna del muro): il sole entra solo dagli archi
  if (uAnello > 0.5 || dentro) {
    float sole = luceDagliArchi(po);
    c *= mix(0.5, 0.9, sole);
    gLuce = 0.16 + 0.1 * sole;
  }
  return c;
}
`;

// pavimenti dei corridoi e volte (visti attraverso gli archi): caldi e un po' luminosi
const GLSL_CORRIDOI = /* glsl */ `
${GLSL_ESTERNO}
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm(po.xz * 0.15);
  gRuv = 0.95;
  float sole = gl_FrontFacing ? luceDagliArchi(po + vec3(0.0, 0.05, 0.0)) : 0.0;
  gLuce = 0.15 + 0.1 * sole;
  return mix(${vec3("#7a5a44")}, ${vec3("#b48a66")}, n) * mix(0.5, 0.9, sole);
}
`;

/** Cilindro ellittico aperto, base a y = 0. */
const geometriaAnello = (A: number, B: number, H: number) => {
  const g = new THREE.CylinderGeometry(1, 1, 1, 400, 1, true);
  g.translate(0, 0.5, 0);
  g.scale(A, H, B);
  return g;
};

/** Corona ellittica piana (pavimento di un corridoio) tra due ellissi. */
const geometriaCorona = (A: number, B: number, d: number) => {
  const n = 400;
  const pos: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    pos.push(A * Math.cos(a), 0, B * Math.sin(a), (A - d) * Math.cos(a), 0, (B - d) * Math.sin(a));
  }
  for (let i = 0; i < n; i++) {
    const k = i * 2;
    idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Il Colosseo. fa, fb: angoli (radianti, 0 = +x, π/2 = verso la camera) tra cui manca l'anello esterno. */
export const Colosseo: React.FC<{ fa: number; fb: number; sole: THREE.Vector3 }> = ({ fa, fb, sole }) => {
  const g = useMemo(() => {
    const { A, B, H } = COLOSSEO;
    const g = new THREE.Group();
    const comuni = { uFa0: { value: fa }, uFb0: { value: fb }, uSole0: { value: sole.clone().normalize() } };
    const anello = (a: number, b: number, h: number, quale: number) => {
      const m = materiale({
        nome: `ro-arcate-${quale}`,
        glsl: GLSL_ARCATE,
        uniforms: { ...comuni, uA: { value: a }, uB: { value: b }, uH: { value: h }, uFa: { value: fa }, uFb: { value: fb }, uAnello: { value: quale }, uSole: { value: sole } },
        ruvido: 0.92,
        env: 0.2,
        doppio: true,
      });
      const mesh = new THREE.Mesh(geometriaAnello(a, b, h), m);
      g.add(mesh);
    };
    anello(A, B, H, 0);
    anello(A - 7, B - 7, 34, 1);
    anello(A - 14, B - 14, 24, 2);
    // pavimenti dei corridoi tra il primo e il secondo anello, e tra il secondo e il terzo
    const mc = materiale({ nome: "ro-corridoi", glsl: GLSL_CORRIDOI, uniforms: comuni, ruvido: 0.95, doppio: true, env: 0.1 });
    for (const y of [10.5, 22.35]) {
      // l'altezza va nella geometria: lo shader ragiona in metri del Colosseo
      g.add(new THREE.Mesh(geometriaCorona(A, B, 7).translate(0, y, 0), mc));
      g.add(new THREE.Mesh(geometriaCorona(A - 7, B - 7, 7).translate(0, y, 0), mc));
    }
    // la cavea: un cono di gradinate rovinate, scuro, che chiude la vista dentro
    const cav = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 0.48, 1, 200, 1, true),
      materiale({
        nome: "ro-cavea",
        glsl: /* glsl */ `
${GLSL_ESTERNO}
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float g = linea(fract(po.y * 22.0) - 0.5, 0.12);
  float n = fbm(vec2(atan(po.z, po.x) * 30.0, po.y * 8.0));
  gRuv = 1.0;
  gLuce = 0.14;
  return mix(${vec3("#7a5a44")}, ${vec3("#b49272")}, n) * (1.0 - 0.35 * g) * 0.85;
}`,
        uniforms: comuni,
        ruvido: 1,
        doppio: true,
      }),
    );
    cav.scale.set(A - 15, 22, B - 15);
    cav.position.y = 11 + 2;
    g.add(cav);
    // l'arena
    const arena = new THREE.Mesh(new THREE.CircleGeometry(1, 80), new THREE.MeshStandardMaterial({ color: "#5a4535", roughness: 1 }));
    arena.rotation.x = -Math.PI / 2;
    arena.scale.set(43, 27, 1);
    arena.position.y = 1.5;
    g.add(arena);
    return g;
  }, [fa, fb, sole]);
  return <primitive object={g} />;
};
