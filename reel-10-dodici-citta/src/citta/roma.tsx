// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Roma (06/12, colpi 25-27). Bino è di travertino vero (caldo, poroso, a strati, con i buchi) e ha "S·P·Q·R" inciso
// sul corpo come un'epigrafe (lettere capitali disegnate in GLSL, solco a V con un filo di rosso antico); lo schermo
// è di basalto lucido come i sampietrini, gli occhi di marmo bianco, le guance di mattone. Dietro il Colosseo al
// tramonto, con il sole che entra dalle arcate; per terra i sampietrini veri; in cielo gli storni; in primo piano un
// nasone e un blocco di cornicione. Il sampietrino sporge già dal colpo 22; sul colpo forte 24 Bino ci inciampa, cade
// di schiena (polverone, la camera trema e si inclina sulla sua faccia "> <" con le stelline) e si rialza stordito
// entro il 25,5 (roma/Caduta.tsx).
import { loadFont as carica } from "@remotion/google-fonts/Cinzel";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../caso";
import { PRELUDIO } from "./comune";
import { Pulviscolo } from "./firenze/Uccelli";
import { texturaPunto } from "./firenze/procedurale";
import { cameraCaduta, Polverone, posaCaduta, Stelline, T_IMPATTO, T_INCIAMPO } from "./roma/Caduta";
import { Colosseo } from "./roma/Colosseo";
import { Storni } from "./roma/Storni";
import { PrimoPiano } from "./roma/PrimoPiano";
import { Rovine } from "./roma/Rovine";
import { CieloRoma, Sampietrini, SOLE, StradaLontana, SUOLO } from "./roma/Strada";
import type { Citta } from "./tipi";

const { fontFamily: cinzel } = carica("normal", { weights: ["700"], subsets: ["latin"] });

const SASSO: [number, number, number] = [2.7, SUOLO + 0.3, 1.45];

/** Dove girano gli storni: nel cielo sopra il lato rotto del Colosseo. */
const CENTRO_STORNI: [number, number, number] = [14, 44, -130];

// ------------------------------------------------------------------------------------------------ lo sbuffo di polvere

const SBUFFO_VERT = /* glsl */ `
uniform float uTT; uniform float uPx;
attribute vec4 aSeme;
varying float vA;
void main() {
  float t = max(uTT, 0.0);
  vec3 v = vec3((aSeme.x - 0.5) * 3.2, 1.2 + aSeme.y * 2.2, (aSeme.z - 0.2) * 2.6);
  vec3 p = position + v * (1.0 - exp(-t * 4.0)) * 0.9 + vec3(0.0, -0.4 * t * t, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (0.25 + 0.5 * aSeme.w) * (1.0 + 2.0 * t) * uPx / -mv.z;
  vA = uTT > 0.0 ? (1.0 - smoothstep(0.1, 0.5, t)) * 0.55 : 0.0;
}`;
const SBUFFO_FRAG = /* glsl */ `
uniform sampler2D uMacchia; varying float vA;
void main() { float a = texture2D(uMacchia, gl_PointCoord).a * vA; gl_FragColor = vec4(vec3(1.0, 0.82, 0.6) * a, a); }`;

const Sbuffo: React.FC<{ tt: number }> = ({ tt }) => {
  const { punti, u } = useMemo(() => {
    const rnd = generatore(9);
    const n = 46;
    const pos = new Float32Array(n * 3);
    const semi = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos.set([SASSO[0] + (rnd() - 0.5) * 0.6, SASSO[1] + 0.1, SASSO[2] + (rnd() - 0.5) * 0.6], i * 3);
      semi.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeme", new THREE.BufferAttribute(semi, 4));
    const u = { uTT: { value: -1 }, uPx: { value: 1920 / (2 * Math.tan((17.5 * Math.PI) / 180)) }, uMacchia: { value: texturaPunto() } };
    const punti = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: SBUFFO_VERT, fragmentShader: SBUFFO_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    punti.frustumCulled = false;
    return { punti, u };
  }, []);
  useLayoutEffect(() => {
    u.uTT.value = tt;
  }, [u, tt]);
  return <primitive object={punti} />;
};

// ------------------------------------------------------------------------------------------------ il mondo

const MondoRoma: Citta["Mondo"] = ({ m }) => {
  const urto = m.lampo ? -1 : m.t - T_INCIAMPO;
  return (
    <>
      <fog attach="fog" args={["#e8a99a", 320, 1900]} />
      <hemisphereLight args={["#cfc2b8", "#5a3a28", 0.5]} />
      {/* luce vicina, morbida, che apre le ombre su Bino e sulle lettere incise (non arriva al Colosseo) */}
      <pointLight position={[10, 10, 30]} intensity={110} distance={80} decay={1.6} color="#ffe6d6" />
      <CieloRoma t={m.t} />
      <group position={[-25, SUOLO, -400]} scale={1.5}>
        <Colosseo fa={0.25} fb={1.22} sole={SOLE} />
      </group>
      <StradaLontana />
      <Rovine />
      <PrimoPiano t={m.t} />
      <Sampietrini urto={urto} />
      <Sbuffo tt={urto} />
      <Polverone t={m.lampo ? -1 : m.t} />
      <Stelline t={m.t} lampo={m.lampo} />
      <Storni t={m.t} centro={CENTRO_STORNI} />
      <Pulviscolo t={m.t} n={180} min={[-28, -8.6, -12]} max={[28, 10, 18]} colore="#ffc27a" forza={1.4} seme={77} />
    </>
  );
};

export const ROMA: Citta = {
  id: 7,
  chiave: "roma",
  luogo: "ROMA",
  glsl: /* glsl */ `
// travertino, basalto, marmo e mattone (prefisso ro_ per non scontrarsi con le altre città)
vec3 ro_trav(vec2 q, out float buchi) {
  float strati = fbm2(vec2(q.x * 0.35, q.y * 3.2));
  float n = fbm2(q * 1.7 + 4.0);
  vec3 c = mix(vec3(0.6, 0.47, 0.29), vec3(0.8, 0.68, 0.47), strati);
  c *= 0.9 + 0.14 * n;
  float pori = smoothstep(0.62, 0.76, fbm2(vec2(q.x * 2.4, q.y * 8.0) + 11.0)) * smoothstep(0.3, 0.55, strati);
  vec2 vv = voronoi(vec2(q.x * 7.0, q.y * 13.0) + n * 2.0);
  float puntini = (1.0 - smoothstep(0.08, 0.16, vv.x)) * step(0.72, h1(floor(vec2(q.x * 7.0, q.y * 13.0) + n * 2.0)));
  buchi = clamp(pori + puntini * 0.8, 0.0, 1.0);
  return mix(c, c * vec3(0.34, 0.29, 0.24), buchi);
}
vec3 ro_basalto(vec2 q) {
  float n = fbm2(q * 6.0);
  float g = step(0.9, h1(floor(q * 30.0)));
  return vec3(0.025, 0.025, 0.028) * (0.8 + 0.5 * n) + vec3(0.018) * g;
}
float ro_seg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
// arco di ellisse (centro c, raggi r) da a0 ad a1 in senso antiorario
float ro_arco(vec2 p, vec2 c, vec2 r, float a0, float a1) {
  vec2 q = (p - c) / r;
  float t = mod(atan(q.y, q.x) - a0, 6.2831853);
  if (t <= a1 - a0) return abs(length(q) - 1.0) * min(r.x, r.y);
  vec2 e0 = c + r * vec2(cos(a0), sin(a0));
  vec2 e1 = c + r * vec2(cos(a1), sin(a1));
  return min(length(p - e0), length(p - e1));
}
void ro_tratto(float d, float w, inout float ink, inout float v) {
  ink = max(ink, 1.0 - smoothstep(w - 0.012, w + 0.012, d));
  v = max(v, clamp(1.0 - d / w, 0.0, 1.0));
}
// le quattro capitali (alte 1, centrate): 0 S, 1 P, 2 Q, 3 R
void ro_lettera(vec2 q, float k, inout float ink, inout float v) {
  if (k < 0.5) {
    vec2 c1 = vec2(0.0, 0.245); vec2 r1 = vec2(0.25, 0.245);
    vec2 c2 = vec2(0.0, -0.245); vec2 r2 = vec2(0.28, 0.255);
    // la spina dell'S è più grossa delle due code
    ro_tratto(ro_arco(q, c1, r1, 0.4, 4.712), 0.05 + 0.035 * smoothstep(0.0, -0.25, q.y - 0.2) , ink, v);
    ro_tratto(ro_arco(q, c2, r2, -2.75, 1.571), 0.05 + 0.035 * smoothstep(0.0, 0.25, q.y + 0.2), ink, v);
    vec2 e1 = c1 + r1 * vec2(cos(0.4), sin(0.4));
    vec2 e2 = c2 + r2 * vec2(cos(-2.75), sin(-2.75));
    ro_tratto(ro_seg(q, e1, e1 + vec2(0.0, -0.1)), 0.03, ink, v);
    ro_tratto(ro_seg(q, e2, e2 + vec2(0.0, 0.1)), 0.03, ink, v);
    return;
  }
  if (k < 1.5 || k > 2.5) {
    // P e R: asta, occhiello, grazie
    ro_tratto(ro_seg(q, vec2(-0.2, -0.5), vec2(-0.2, 0.5)), 0.085, ink, v);
    ro_tratto(ro_seg(q, vec2(-0.2, 0.47), vec2(0.04, 0.47)), 0.035, ink, v);
    ro_tratto(ro_seg(q, vec2(-0.2, 0.03), vec2(0.04, 0.03)), 0.035, ink, v);
    ro_tratto(ro_arco(q, vec2(0.04, 0.25), vec2(0.21, 0.22), -1.5708, 1.5708), 0.06, ink, v);
    ro_tratto(ro_seg(q, vec2(-0.33, -0.49), vec2(-0.07, -0.49)), 0.028, ink, v);
    ro_tratto(ro_seg(q, vec2(-0.33, 0.49), vec2(-0.12, 0.49)), 0.028, ink, v);
    if (k > 2.5) {
      ro_tratto(ro_seg(q, vec2(0.0, 0.03), vec2(0.3, -0.49)), 0.07, ink, v);
      ro_tratto(ro_seg(q, vec2(0.2, -0.49), vec2(0.4, -0.49)), 0.028, ink, v);
    }
    return;
  }
  // Q: anello più grosso ai lati, e la coda lunga sotto la riga
  float an = atan(q.y, q.x);
  ro_tratto(ro_arco(q, vec2(0.0), vec2(0.38, 0.48), -3.1416, 3.1416), 0.035 + 0.05 * abs(cos(an)), ink, v);
  ro_tratto(ro_seg(q, vec2(0.02, -0.4), vec2(0.5, -0.62)), 0.04, ink, v);
}

// sul colpo 26, mentre inciampa: occhi a > < e bocca a O
bool ro_uguale(float a, float b) { return abs(a - b) < 0.4; }
bool ro_ahi(vec2 c) {
  float x = c.x, y = c.y;
  bool o = ((ro_uguale(y, 5.0) || ro_uguale(y, 7.0)) && (ro_uguale(x, 4.0) || ro_uguale(x, 11.0))) || (ro_uguale(y, 6.0) && (ro_uguale(x, 5.0) || ro_uguale(x, 10.0)));
  bool b = (ro_uguale(y, 8.0) || ro_uguale(y, 9.0)) && (ro_uguale(x, 7.0) || ro_uguale(x, 8.0));
  return o || b;
}

vec3 faccia_roma(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  if ((K || W) && cella.y > 3.5 && cella.y < 9.5 && cella.x > 1.5 && cella.x < 13.5 && t > ${T_IMPATTO.toFixed(3)} && t < ${(T_INCIAMPO + 0.86).toFixed(3)}) {
    if (ro_ahi(cella)) { lucido = 0.55; return vec3(0.9, 0.88, 0.83); }
    lucido = 0.55;
    return ro_basalto(p);
  }
  float buchi = 0.0;
  vec3 trav = ro_trav(p, buchi);
  lucido = 0.18;
  gAltezza = -0.035 * buchi;
  // corpo: l'epigrafe S·P·Q·R dentro una cornice incisa
  if (cella.y > 10.5 && cella.y < 14.5 && cella.x > 2.5 && cella.x < 12.5) {
    float ink = 0.0, v = 0.0;
    for (int i = 0; i < 4; i++) {
      float xc = 4.5 + 2.33 * float(i);
      ro_lettera((p - vec2(xc, -12.0)) / 2.45, float(i), ink, v);
    }
    // i punti triangolari tra le lettere
    for (int i = 0; i < 3; i++) {
      vec2 dq = (p - vec2(5.66 + 2.33 * float(i), -12.05)) / 2.45;
      float tri = max(abs(dq.x) * 1.2 + dq.y * 0.7, -dq.y) - 0.03;
      ink = max(ink, 1.0 - smoothstep(-0.008, 0.008, tri));
      v = max(v, clamp(-tri / 0.03, 0.0, 1.0));
    }
    // cornice incisa
    vec2 dd = abs(p - vec2(8.0, -12.0)) - vec2(4.72, 1.72);
    float sd = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
    float corn = 1.0 - smoothstep(0.025, 0.045, abs(sd));
    ink = max(ink, corn);
    v = max(v, corn * 0.7);
    gAltezza = -0.035 * buchi * (1.0 - ink) - 0.07 * v;
    vec3 solco = trav * vec3(0.42, 0.36, 0.31);
    solco = mix(solco, vec3(0.36, 0.07, 0.04), 0.28);
    return mix(trav, solco, ink);
  }
  if (K) { lucido = 0.55; gAltezza = 0.0; return ro_basalto(p); }
  if (W) { lucido = 0.55; gAltezza = 0.0; return vec3(0.9, 0.88, 0.83) * (0.94 + 0.08 * fbm2(p * 3.0)); }
  if (R(parte)) {
    lucido = 0.15;
    vec2 m = vec2(p.x * 3.0, p.y * 6.0);
    float fuga = 1.0 - smoothstep(0.04, 0.08, min(fract(m.y), fract(m.x + 0.5 * floor(m.y))));
    return mix(vec3(0.5, 0.13, 0.06) * (0.85 + 0.3 * fbm2(p * 4.0)), vec3(0.35, 0.3, 0.25), fuga * 0.7);
  }
  // cornice della TV: una modanatura incisa lungo il bordo interno
  if (G && cella.y > 2.5 && cella.y < 10.5) {
    vec2 dd = abs(p - vec2(8.0, -6.0)) - vec2(6.2, 3.2);
    float sd = length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0);
    float mod1 = 1.0 - smoothstep(0.03, 0.05, abs(sd));
    gAltezza -= 0.05 * mod1;
    return mix(trav, trav * 0.5, mod1);
  }
  return trav;
}
`,
  Mondo: MondoRoma,
  posa: posaCaduta,
  stile: {
    tono: "aces",
    esposizione: 0.92,
    bloom: 0.75,
    sogliaBloom: 0.9,
    vignetta: 0.42,
    grana: 0.016,
    bokeh: 2.2,
    rangeFuoco: 18,
    luce: 4.2,
    coloreLuce: "#ffa45c",
    posLuce: [-44, 22, 16],
    controluce: 1.2,
    coloreControluce: "#ffd8b4",
    ambiente: 0.22,
    sfondo: "#e8a99a",
    giro: 0.05,
    alto: 0.1,
    riempimento: 0.7,
    camera: cameraCaduta,
  },
  titolo: { fontFamily: cinzel, fontSize: 126, color: "#f2eee3", letterSpacing: 14, textShadow: "0 5px 0 #6b1414" },
};
