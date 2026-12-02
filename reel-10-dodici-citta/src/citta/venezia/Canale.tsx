// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Venezia (versione 3): il Canal Grande all'ora blu, tutto codice.
// - palazzi gotici veneziani su una riva in diagonale: finestre ad arco acuto accese (con il lampadario e i vetri a rui),
//   cornici di pietra d'Istria, polifore con il balcone, merli, camini a imbuto;
// - il campanile di San Marco in fondo, illuminato, con l'angelo d'oro;
// - l'acqua è uno specchio vero (Reflector di three.js) mosso dalle onde: i riflessi delle finestre tremano;
// - una riva di pietra d'Istria sotto Bino, pali da ormeggio di legno storti, gondole ormeggiate che dondolano, gabbiani;
// - un colpo dopo l'ingresso arriva l'acqua alta (l'acqua sale fino ai piedi di Bino, Bino salta, spruzzo);
// - una gondola con il gondoliere scivola dietro Bino (il gondoliere passa nell'ultimo colpo).
// I colpi vengono dalla scaletta (scaletta.ts), così se la scaletta cambia la città si sposta da sola.
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { CAM, colpo } from "../../ancora";
import { generatore, texturaRumore } from "../../caso";
import { GRIGLIA } from "../../forma";
import { SCALETTA } from "../scaletta";
import { clamp, liscio, type Momento } from "../tipi";

/** I colpi di Venezia: entra sul colpo B0 (l'acqua sale), acqua alta su B0 + 1, la città finisce su B0 + 3. */
const B0 = SCALETTA.find((s) => s.chiave === "venezia")?.b ?? 16;
export const T_ALTA = colpo(B0 + 1);
export const GIRA_VENEZIA = -0.33; // Bino di tre quarti (19°), guarda verso i palazzi
/** Il saltello di Bino quando arriva l'acqua alta (ricade nell'acqua dopo 0,34 s, con lo spruzzo). */
export const saltoVenezia = (m: Momento) => {
  const dt = m.t - T_ALTA;
  return !m.lampo && dt > 0 && dt < 0.34 ? 1.3 * Math.sin((Math.PI * dt) / 0.34) : 0;
};
// direzione della luce principale di Venezia (stile.posLuce in venezia.tsx): serve per le caustiche
export const POS_LUCE_VENEZIA: [number, number, number] = [-20, 26, -30];

/**
 * Caustiche: la luce principale (da dietro) attraversa il vetro di Bino e colora la pietra (e l'acqua alta) davanti a lui.
 * Le ombre di three.js sono nere anche per il vetro: qui per ogni punto del suolo si segue il raggio verso la luce, si
 * trova il cubetto di Bino che attraversa (Bino è girato di tre quarti) e si aggiunge la luce colorata di quel vetro,
 * con il disegno a reticolo delle caustiche che si muove piano.
 */
const CODICE_PARTE: Record<string, number> = { " ": 0, G: 1, K: 2, W: 3, Y: 4, R: 5 };
const CAUSTICA = /* glsl */ `
const int BINO_P[${GRIGLIA.length * 16}] = int[${GRIGLIA.length * 16}](${GRIGLIA.flatMap((riga) => [...riga.padEnd(16)].map((ch) => CODICE_PARTE[ch] ?? 0)).join(", ")});
vec3 causticaBino(vec3 G, float gira, float binoY, float t) {
  vec3 L = normalize(vec3(${POS_LUCE_VENEZIA.map((v) => v.toFixed(1)).join(", ")}));
  vec3 n = vec3(sin(gira), 0.0, cos(gira));
  float den = dot(L, n);
  if (abs(den) < 0.001) return vec3(0.0);
  vec3 O = vec3(0.0, binoY, 0.0);
  float s = -dot(G - O, n) / den;
  if (s < 0.0) return vec3(0.0);
  vec3 P = G + s * L - O;
  float u = dot(P, vec3(cos(gira), 0.0, -sin(gira))) + 8.0;
  float v = 8.5 - P.y;
  if (u < 0.0 || u >= 16.0 || v < 0.0 || v >= ${GRIGLIA.length.toFixed(1)}) return vec3(0.0);
  int k = BINO_P[int(v) * 16 + int(u)];
  vec2 f = fract(vec2(u, v));
  float dentro = smoothstep(0.0, 0.1, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
  vec3 tinta = k == 1 ? vec3(1.0, 0.6, 0.18) : k == 4 ? (v < 2.0 ? vec3(1.0, 0.18, 0.2) : vec3(0.25, 1.0, 0.85)) : k == 3 ? vec3(0.35) : k == 5 ? vec3(1.0, 0.45, 0.6) : vec3(0.0);
  // il reticolo delle caustiche: linee luminose che si intrecciano e scorrono
  vec2 q = G.xz * 1.6;
  float r1 = pow(1.0 - abs(vn(q + vec2(t * 0.7, t * 0.4)) * 2.0 - 1.0), 7.0);
  float r2 = pow(1.0 - abs(vn(q * 1.7 - vec2(t * 0.5, -t * 0.6) + 4.0) * 2.0 - 1.0), 7.0);
  return tinta * dentro * (0.22 + 1.6 * max(r1, r2));
}
`;

export const ACQUA = -9.75; // livello normale dell'acqua
export const ACQUA_ALTA = -8.43; // l'acqua alta: appena sopra il piano della riva (-8,5), ai piedi di Bino
const FOSCHIA = new THREE.Color(0.03, 0.05, 0.115);

// la riva dei palazzi: una retta che va da sinistra-vicino a destra-lontano
const RIVA = { x0: -44, z0: -92, dx: 0.5, dz: -0.866 };
const NX = -RIVA.dz; // normale della facciata (verso la camera e il canale)
const NZ = RIVA.dx;
const suRiva = (s: number): [number, number] => [RIVA.x0 + RIVA.dx * s, RIVA.z0 + RIVA.dz * s];

/** Livello dell'acqua: normale, poi sul colpo dell'acqua alta sale in 4 fotogrammi e resta, con un'onda lenta. */
export const livelloAcqua = (m: Momento) => {
  if (m.lampo) return ACQUA;
  const k = m.t - T_ALTA;
  if (k <= 0) return ACQUA;
  const sale = liscio(k / 0.13);
  return ACQUA + (ACQUA_ALTA - ACQUA) * sale + 0.025 * Math.sin(m.t * 4.1) * sale;
};

// ------------------------------------------------------------------------------------------------ GLSL in comune

const RUMORE = /* glsl */ `
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++) { s += a * vn(p); p = p * 2.07 + 1.3; a *= 0.5; } return s; }
`;

// ------------------------------------------------------------------------------------------------ ambiente per i riflessi

/**
 * L'ambiente che si specchia nel vetro, nella gondola laccata e nella pietra bagnata: la sera di Venezia (cielo blu,
 * fila di finestre calde all'orizzonte, il bagliore del tramonto in fondo al canale) invece della stanza bianca del palco.
 * Il palco mette la sua stanza quando nasce la scena; questo effetto viene dopo e la sostituisce solo in questa città.
 */
const AmbienteSera: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vD;
        ${RUMORE}
        void main() {
          vec3 d = normalize(vD);
          float h = d.y;
          float az = atan(d.x, d.z);
          vec3 c = mix(vec3(0.09, 0.12, 0.26), vec3(0.015, 0.035, 0.12), smoothstep(0.0, 0.5, h));
          c = mix(vec3(0.02, 0.03, 0.06), c, smoothstep(-0.12, 0.0, h)); // sotto: l'acqua scura
          // la fila di finestre accese tutt'intorno, appena sopra l'orizzonte
          vec2 g = vec2(az * 9.0, h * 30.0);
          vec2 gi = floor(g);
          float fin = step(0.55, hh(gi)) * step(abs(fract(g.x) - 0.5), 0.22) * step(abs(fract(g.y) - 0.5), 0.3);
          c += vec3(3.2, 1.7, 0.7) * fin * step(0.02, h) * step(h, 0.22);
          // il riflesso delle finestre nell'acqua
          c += vec3(1.2, 0.65, 0.3) * fin * step(-0.2, h) * step(h, -0.02) * 0.5;
          // tramonto in fondo al canale
          float verso = max(0.0, dot(normalize(d.xz + 1e-4), normalize(vec2(0.42, -1.0))));
          c += vec3(1.6, 0.6, 0.25) * pow(verso, 6.0) * exp(-abs(h) * 9.0);
          // un lampione vicino, a destra
          c += vec3(6.0, 3.6, 1.6) * exp(-pow(length(d - normalize(vec3(0.7, 0.15, 0.25))) * 9.0, 2.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), mat));
    const tex = pm.fromScene(s, 0.01).texture;
    pm.dispose();
    const prima = scene.environment;
    scene.environment = tex;
    return () => {
      scene.environment = prima;
      tex.dispose();
    };
  }, [gl, scene]);
  return null;
};

// ------------------------------------------------------------------------------------------------ cielo

const Cielo: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uT;
        varying vec3 vDir;
        ${RUMORE}
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          // ora blu: blu profondo in alto, più chiaro verso l'orizzonte, un filo di tramonto in fondo al canale
          vec3 c = mix(vec3(0.07, 0.11, 0.24), vec3(0.016, 0.04, 0.13), smoothstep(-0.02, 0.2, h));
          c = mix(c, vec3(0.003, 0.009, 0.04), smoothstep(0.2, 0.62, h));
          float verso = max(0.0, dot(normalize(d.xz + 1e-4), normalize(vec2(0.42, -1.0))));
          c += vec3(0.85, 0.36, 0.16) * pow(verso, 5.0) * exp(-max(h, 0.0) * 11.0) * 0.5;
          c += vec3(0.5, 0.2, 0.25) * pow(verso, 2.0) * exp(-max(h, 0.0) * 5.0) * 0.08;
          // nuvole sottili, accese di rosa dal basso
          vec2 q = d.xz / max(h + 0.12, 0.05);
          float nu = smoothstep(0.55, 0.85, fbm(q * vec2(0.6, 2.2) + vec2(uT * 0.01, 0.0)));
          c = mix(c, c * 0.65 + vec3(0.22, 0.14, 0.2) * pow(verso, 1.5) * 0.6, nu * smoothstep(0.03, 0.12, h) * (1.0 - smoothstep(0.35, 0.5, h)) * 0.7);
          // stelle che brillano
          vec2 g = vec2(atan(d.x, d.z) * 260.0, h * 260.0);
          vec2 gi = floor(g);
          float s = hh(gi);
          float st = step(0.9965, s) * smoothstep(0.42, 0.12, length(fract(g) - 0.5));
          st *= 0.5 + 0.5 * sin(uT * (3.0 + 9.0 * hh(gi + 3.1)) + s * 50.0);
          c += vec3(0.8, 0.85, 1.0) * st * smoothstep(0.16, 0.4, h) * 1.3;
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), mat);
    mesh.frustumCulled = false;
    return { mesh, u };
  }, []);
  u.uT.value = t;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------------------------------------ palazzi

type Palazzo = { s0: number; W: number; H: number; seme: number; tinta: number; merli: boolean };

const creaPalazzi = (): Palazzo[] => {
  const r = generatore(41);
  const out: Palazzo[] = [];
  let s = -64;
  while (s < 330) {
    const W = 14 + r() * 12;
    const H = 30 + r() * 16;
    out.push({ s0: s, W, H, seme: r(), tinta: Math.floor(r() * 5), merli: r() < 0.4 });
    s += W + (r() < 0.16 ? 5 + r() * 3 : 0);
  }
  return out;
};

const PALAZZI = creaPalazzi();

const FACCIATA_FRAG = /* glsl */ `
uniform float uT;
varying vec2 vF;
varying vec4 vInfo;
varying vec2 vInfo2;
varying vec3 vMondo;
${RUMORE}
float sdArco(vec2 q, float w, float h) {
  float hs = h - 0.866 * w;
  if (q.y < hs) return max(abs(q.x) - 0.5 * w, -q.y);
  return max(length(q - vec2(-0.5 * w, hs)), length(q - vec2(0.5 * w, hs))) - w;
}
vec3 intonaco(float k) {
  if (k < 0.5) return vec3(0.56, 0.21, 0.14);
  if (k < 1.5) return vec3(0.74, 0.5, 0.26);
  if (k < 2.5) return vec3(0.78, 0.52, 0.47);
  if (k < 3.5) return vec3(0.82, 0.73, 0.58);
  return vec3(0.8, 0.78, 0.72);
}
void main() {
  float W = vInfo.x, H = vInfo.y, seme = vInfo.z, tipo = vInfo.w;
  float u = vF.x, v = vF.y;
  vec3 alb = intonaco(vInfo2.x);
  float n = fbm(vec2(u, v) * 0.3 + seme * 31.0);
  alb *= 0.78 + 0.38 * n;
  alb *= mix(0.55, 1.0, smoothstep(0.5, 5.0 + 5.0 * n, v)); // umido che sale dall'acqua
  vec3 amb = vec3(0.03, 0.045, 0.095) * (0.7 + 0.5 * smoothstep(0.0, H, v));
  amb += vec3(0.09, 0.05, 0.02) * exp(-max(v, 0.0) * 0.18); // luce calda riflessa dall'acqua
  vec3 calda = mix(vec3(1.0, 0.5, 0.2), vec3(1.0, 0.72, 0.42), hh(vec2(seme, 3.1)));
  vec3 pietraCol = vec3(0.85, 0.83, 0.78) * (0.85 + 0.2 * n);
  float pietra = 0.0;
  vec3 emiss = vec3(0.0);
  vec3 alone = vec3(0.0);
  float fondo = 1.0;

  if (tipo < 0.5) {
    float g = H * 0.25;
    float nP = seme > 0.5 ? 3.0 : 2.0;
    float fh = (H - g - 2.4) / nP;
    // cornice in alto, fasce marcapiano, cantonali, zoccolo di pietra d'Istria sull'acqua
    if (v > H - 2.4) pietra = 1.0 - 0.45 * step(0.5, fract(u * 1.6)) * step(v, H - 1.7) * step(H - 2.2, v);
    for (int k = 0; k <= 3; k++) {
      float vk = g + float(k) * fh;
      if (float(k) <= nP) pietra = max(pietra, 1.0 - smoothstep(0.18, 0.26, abs(v - vk)));
    }
    pietra = max(pietra, step(u, 0.55) + step(W - 0.55, u));
    pietra = max(pietra, step(v, 1.1) * step(0.0, v));
    if (v > g && v < H - 2.4) {
      float k = floor((v - g) / fh);
      float vb = g + k * fh;
      float sill = vb + fh * 0.17;
      float wh = fh * 0.62;
      float ww = clamp(fh * 0.2, 1.4, 2.3);
      bool nobile = k < 0.5;
      float nL = W > 19.0 ? 5.0 : 4.0;
      float lw = ww * 0.78;
      float colW = 0.34;
      float polW = nobile ? nL * lw + (nL - 1.0) * colW : 0.0;
      float sd = 1e3;
      float idw = 0.0;
      float cx = 0.0, larg = ww;
      if (nobile && abs(u - W * 0.5) < polW * 0.5 + 0.5) {
        float x = u - (W * 0.5 - polW * 0.5);
        float j = clamp(floor(x / (lw + colW)), 0.0, nL - 1.0);
        cx = W * 0.5 - polW * 0.5 + j * (lw + colW) + lw * 0.5;
        larg = lw;
        sd = sdArco(vec2(u - cx, v - sill), lw, wh);
        idw = 20.0 + j;
        // quadrilobi sopra la polifora
        float qy = sill + wh + lw * 0.55;
        float qx = mod(u - (W * 0.5 - polW * 0.5) + colW * 0.5, lw + colW) - (lw + colW) * 0.5;
        vec2 qq = vec2(qx, v - qy);
        float lobi = min(min(length(qq - vec2(0.17, 0.0)), length(qq + vec2(0.17, 0.0))), min(length(qq - vec2(0.0, 0.17)), length(qq + vec2(0.0, 0.17)))) - 0.17;
        if (abs(u - W * 0.5) < polW * 0.5) {
          pietra = max(pietra, (1.0 - smoothstep(0.0, 0.05, abs(lobi) - 0.04)) * step(sill + wh - 0.2, v) * step(v, qy + 0.6));
          emiss += calda * 0.6 * (1.0 - smoothstep(-0.02, 0.02, lobi + 0.04)) * step(0.33, hh(vec2(seme * 17.0 + k, 20.0)));
        }
        // balcone con le colonnine davanti alla polifora
        if (abs(u - W * 0.5) < polW * 0.5 + 0.5 && v > sill - 1.35 && v < sill) {
          float bal = step(v, sill - 1.15) + step(sill - 0.2, v);
          float colonnina = smoothstep(0.12, 0.05, abs(fract(u * 2.6) - 0.5) - 0.08 * sin((v - sill + 1.15) * 3.14 / 0.95));
          pietra = max(pietra, max(bal, colonnina));
          fondo = 0.35;
        }
      } else {
        float nw = max(2.0, floor(W / (ww * 2.7)));
        float sp = W / nw;
        float i = floor(u / sp);
        cx = (i + 0.5) * sp;
        bool salta = nobile && abs(cx - W * 0.5) < polW * 0.5 + ww * 0.9;
        if (!salta) {
          sd = sdArco(vec2(u - cx, v - sill), ww, wh);
          idw = i;
        }
      }
      float accesa = step(0.33, hh(vec2(seme * 17.0 + k, idw)));
      float aa = fwidth(sd) * 0.9 + 0.005;
      float vetro = 1.0 - smoothstep(-aa, aa, sd);
      float cornice = (1.0 - smoothstep(0.3 - aa, 0.3 + aa, sd)) * (1.0 - vetro);
      // la punta della cornice (arco inflesso veneziano)
      float apice = sill + wh;
      cornice = max(cornice, (1.0 - smoothstep(0.0, aa + 0.05, abs(u - cx) - 0.1 * (1.0 - clamp((v - apice) / 0.7, 0.0, 1.0)))) * step(apice, v) * step(v, apice + 0.7) * step(sd, 5.0));
      pietra = max(pietra, cornice);
      vec2 qi = vec2(u - cx, v - sill);
      float rui = length(fract(qi * vec2(2.6, 2.6)) - 0.5);
      float piombo = smoothstep(0.36, 0.48, rui) * (1.0 - smoothstep(0.02, 0.06, fwidth(qi.x) * 2.6));
      vec2 lp = qi - vec2(0.0, wh * 0.7);
      float lampadario = exp(-dot(lp, lp) * 1.1);
      float forza = 1.2 + 1.6 * hh(vec2(seme * 5.0 + k, idw + 0.5));
      vec3 dentro = calda * forza * (0.7 + 1.8 * lampadario) * (1.0 - 0.45 * piombo) * (0.8 + 0.2 * smoothstep(0.0, larg * 0.5, larg * 0.5 - abs(qi.x)));
      vec3 buio = vec3(0.008, 0.012, 0.03) + vec3(0.05, 0.07, 0.12) * smoothstep(0.0, wh, qi.y) * 0.4;
      emiss += mix(buio, dentro, accesa) * vetro;
      alone += calda * accesa * exp(-max(sd, 0.0) * 1.4) * 0.22 * (1.0 - vetro);
    }
    // piano terra: la porta d'acqua ad arco e due finestrelle con le inferriate
    if (v < g) {
      float pw = min(6.0, W * 0.3);
      float sdP = sdArco(vec2(u - W * 0.5, v - 0.0), pw, g * 0.82);
      float aa = fwidth(sdP) + 0.01;
      float porta = 1.0 - smoothstep(-aa, aa, sdP);
      pietra = max(pietra, (1.0 - smoothstep(0.45 - aa, 0.45 + aa, sdP)) * (1.0 - porta));
      vec2 lq = vec2(u - W * 0.5, v - g * 0.62);
      emiss += porta * (vec3(0.006, 0.006, 0.01) + vec3(1.0, 0.55, 0.22) * exp(-dot(lq, lq) * 0.9) * 2.5 * step(0.5, hh(vec2(seme, 9.0))));
      for (int s = -1; s <= 1; s += 2) {
        vec2 fq = vec2(u - W * 0.5 - float(s) * W * 0.32, v - g * 0.55);
        float f = step(abs(fq.x), 0.8) * step(abs(fq.y), 1.0);
        float ferro = step(0.75, fract(fq.x * 2.5 + 0.5)) * f;
        pietra = max(pietra, step(abs(fq.x), 1.1) * step(abs(fq.y), 1.3) * (1.0 - f));
        emiss += f * (1.0 - ferro) * mix(vec3(0.01), vec3(1.0, 0.6, 0.3) * 1.3, step(0.55, hh(vec2(seme, float(s)))));
      }
    }
  } else if (tipo < 1.5) {
    // muro laterale sul rio: intonaco più scuro e una colonna di finestrelle
    alb *= 0.6;
    float fq = mod(v, 7.0) - 3.5;
    float f = step(abs(u - 4.0), 0.55) * step(abs(fq), 1.2) * step(4.0, v);
    emiss += f * mix(vec3(0.01), vec3(1.0, 0.6, 0.3) * 1.5, step(0.6, hh(vec2(seme, floor(v / 7.0)))));
  } else if (tipo < 2.5) {
    // merli in cima alla facciata
    float m = mod(u, 1.7) - 0.85;
    float y = v - H;
    if (abs(m) > 0.42 || y > 0.9 + (0.42 - abs(m)) * 1.6) discard;
    pietra = 1.0;
  } else {
    // seconda fila, dietro: sagome scure con poche finestre piccole
    alb *= 0.45;
    vec2 c = vec2(floor(u / 3.2), floor(v / 5.5));
    vec2 f = vec2(fract(u / 3.2), fract(v / 5.5));
    float fin = step(abs(f.x - 0.5), 0.15) * step(abs(f.y - 0.5), 0.22) * step(0.72, hh(c + seme * 13.0));
    emiss += fin * vec3(1.0, 0.6, 0.3) * 1.4;
  }

  vec3 col = mix(alb * amb * fondo, pietraCol * amb * 1.25, clamp(pietra, 0.0, 1.0)) + alb * alone;
  col += emiss;
  // foschia della sera: le cose lontane sbiadiscono nel blu (le luci un po' meno)
  float dist = length(vMondo - cameraPosition);
  float f = 1.0 - exp(-dist * 0.0016);
  col = mix(col, FOSCHIA, clamp(f, 0.0, 1.0) * (0.85 - 0.35 * clamp(length(emiss), 0.0, 1.0)));
  gl_FragColor = vec4(col, 1.0);
}`;

/** Tutti i palazzi in una geometria sola: facciata (tipo 0), muri sui rii (1), merli (2), seconda fila (3). */
const creaGeometriaPalazzi = () => {
  const pos: number[] = [];
  const fac: number[] = [];
  const info: number[] = [];
  const info2: number[] = [];
  const idx: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], uvs: number[][], inf: number[], inf2: number[]) => {
    const k = pos.length / 3;
    for (const [p, uv] of [
      [a, uvs[0]],
      [b, uvs[1]],
      [c, uvs[2]],
      [d, uvs[3]],
    ] as [number[], number[]][]) {
      pos.push(p[0], p[1], p[2]);
      fac.push(uv[0], uv[1]);
      info.push(...inf);
      info2.push(...inf2);
    }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const BASSO = -14;
  const v0 = BASSO - ACQUA;
  PALAZZI.forEach((p, i) => {
    const [xa, za] = suRiva(p.s0);
    const [xb, zb] = suRiva(p.s0 + p.W);
    const top = ACQUA + p.H;
    const inf = [p.W, p.H, p.seme, 0];
    quad([xa, BASSO, za], [xb, BASSO, zb], [xb, top, zb], [xa, top, za], [[0, v0], [p.W, v0], [p.W, p.H], [0, p.H]], inf, [p.tinta, 0]);
    if (p.merli) quad([xa, top, za], [xb, top, zb], [xb, top + 2.4, zb], [xa, top + 2.4, za], [[0, p.H], [p.W, p.H], [p.W, p.H + 2.4], [0, p.H + 2.4]], [p.W, p.H, p.seme, 2], [p.tinta, 1]);
    // muri laterali (si vedono sui rii e sul primo palazzo)
    const D = 26;
    const prossimo = PALAZZI[i + 1];
    const precedente = PALAZZI[i - 1];
    if (!prossimo || prossimo.s0 > p.s0 + p.W + 0.5) {
      quad([xb, BASSO, zb], [xb - NX * D, BASSO, zb - NZ * D], [xb - NX * D, top, zb - NZ * D], [xb, top, zb], [[0, v0], [D, v0], [D, p.H], [0, p.H]], [D, p.H, p.seme, 1], [p.tinta, 0]);
    }
    if (!precedente || precedente.s0 + precedente.W < p.s0 - 0.5) {
      quad([xa - NX * D, BASSO, za - NZ * D], [xa, BASSO, za], [xa, top, za], [xa - NX * D, top, za - NZ * D], [[D, v0], [0, v0], [0, p.H], [D, p.H]], [D, p.H, p.seme, 1], [p.tinta, 0]);
    }
  });
  // seconda fila di case dietro, più alte e scure (fanno lo skyline)
  const r = generatore(77);
  for (let s = -60; s < 330; ) {
    const W = 16 + r() * 18;
    const H = 40 + r() * 22;
    const [xa, za] = suRiva(s);
    const [xb, zb] = suRiva(s + W);
    const k = 34 + r() * 10;
    quad(
      [xa - NX * k, BASSO, za - NZ * k],
      [xb - NX * k, BASSO, zb - NZ * k],
      [xb - NX * k, ACQUA + H, zb - NZ * k],
      [xa - NX * k, ACQUA + H, za - NZ * k],
      [[0, v0], [W, v0], [W, H], [0, H]],
      [W, H, r(), 3],
      [Math.floor(r() * 5), 0],
    );
    s += W;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aF", new THREE.Float32BufferAttribute(fac, 2));
  g.setAttribute("aInfo", new THREE.Float32BufferAttribute(info, 4));
  g.setAttribute("aInfo2", new THREE.Float32BufferAttribute(info2, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

const Palazzi: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        attribute vec2 aF; attribute vec4 aInfo; attribute vec2 aInfo2;
        varying vec2 vF; varying vec4 vInfo; varying vec2 vInfo2; varying vec3 vMondo;
        void main() {
          vF = aF; vInfo = aInfo; vInfo2 = aInfo2;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vMondo = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `const vec3 FOSCHIA = vec3(${FOSCHIA.r}, ${FOSCHIA.g}, ${FOSCHIA.b});\n${FACCIATA_FRAG}`,
    });
    const mesh = new THREE.Mesh(creaGeometriaPalazzi(), mat);
    mesh.frustumCulled = false;
    return { mesh, u };
  }, []);
  u.uT.value = t;
  return <primitive object={mesh} />;
};

/** Camini veneziani a imbuto sui tetti: sagome scure contro il cielo. */
const Camini: React.FC = () => {
  const mesh = useMemo(() => {
    const prof = [
      new THREE.Vector2(0.0, 0),
      new THREE.Vector2(0.55, 0),
      new THREE.Vector2(0.5, 3.2),
      new THREE.Vector2(0.45, 3.4),
      new THREE.Vector2(1.25, 4.8),
      new THREE.Vector2(1.3, 5.2),
      new THREE.Vector2(0.9, 5.25),
      new THREE.Vector2(0.0, 5.25),
    ];
    const g = new THREE.LatheGeometry(prof, 10);
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.035, 0.04, 0.07) });
    const r = generatore(5);
    const posti: THREE.Vector3[] = [];
    PALAZZI.forEach((p) => {
      const n = 1 + Math.floor(r() * 3);
      for (let k = 0; k < n; k++) {
        const s = p.s0 + 2 + r() * (p.W - 4);
        const [x, z] = suRiva(s);
        const dentro = 2 + r() * 14;
        posti.push(new THREE.Vector3(x - NX * dentro, ACQUA + p.H + (p.merli ? 0.4 : 0), z - NZ * dentro));
      }
    });
    const m = new THREE.InstancedMesh(g, mat, posti.length);
    const o = new THREE.Object3D();
    posti.forEach((pp, i) => {
      o.position.copy(pp);
      o.scale.setScalar(0.8 + r() * 0.5);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.frustumCulled = false;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------------------------------------ campanile di San Marco

const Campanile: React.FC<{ t: number }> = ({ t }) => {
  const { gruppo, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const parte = (tipo: number) =>
      new THREE.ShaderMaterial({
        uniforms: { ...u, uTipo: { value: tipo } },
        vertexShader: /* glsl */ `
          varying vec3 vL; varying vec3 vN; varying vec3 vMondo;
          void main() {
            vL = position; vN = normal;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vMondo = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uT; uniform float uTipo;
          varying vec3 vL; varying vec3 vN; varying vec3 vMondo;
          const vec3 FOSCHIA = vec3(${FOSCHIA.r}, ${FOSCHIA.g}, ${FOSCHIA.b});
          ${RUMORE}
          void main() {
            vec3 n = normalize(vN);
            float lato = abs(n.x) > 0.5 ? vL.z : vL.x; // coordinata orizzontale sulla faccia
            float faccia = n.x > 0.5 ? 0.85 : n.z > 0.5 ? 1.0 : 0.6; // luce dei fari diversa sui due lati
            vec3 c;
            if (uTipo < 0.5) {
              // fusto di mattoni con le lesene, illuminato dal basso
              float les = step(0.5, fract((lato + 9.0) / 18.0 * 5.0 + 0.5)) ;
              float bordo = step(7.6, abs(lato));
              vec3 mattone = vec3(0.5, 0.2, 0.13) * (0.85 + 0.3 * vn(vec2(lato * 3.0, vL.y * 6.0)));
              c = mattone * mix(0.75, 1.0, max(les, bordo));
              c *= mix(1.25, 0.7, smoothstep(-37.0, 37.0, vL.y)) * faccia;
            } else if (uTipo < 1.5) {
              // cella campanaria: pietra bianca, quattro archi per lato, accesa dentro
              float x = (lato + 9.0) / 18.0 * 4.0;
              float ci = fract(x) - 0.5;
              vec2 q = vec2(ci * 4.5, vL.y + 2.0);
              float arco = (q.y < 2.0 ? step(abs(q.x), 1.25) * step(-5.0, q.y) : step(length(vec2(q.x, q.y - 2.0)), 1.25)) * step(abs(lato), 8.3);
              c = vec3(0.92, 0.86, 0.74) * 0.95 * faccia;
              c = mix(c, vec3(1.0, 0.62, 0.3) * 1.6, arco);
            } else if (uTipo < 2.5) {
              // dado con i rilievi
              c = vec3(0.85, 0.75, 0.6) * (0.8 + 0.25 * vn(vec2(lato, vL.y) * 1.3)) * faccia;
            } else if (uTipo < 3.5) {
              // cuspide di rame verde
              c = vec3(0.16, 0.42, 0.32) * (0.75 + 0.3 * vn(vec2(lato * 2.0, vL.y * 3.0))) * (0.7 + 0.3 * faccia);
              c *= mix(1.1, 0.6, smoothstep(-16.0, 16.0, vL.y));
            } else {
              // l'angelo d'oro
              c = vec3(1.0, 0.72, 0.28) * (2.2 + 1.2 * pow(0.5 + 0.5 * sin(uT * 2.3), 6.0));
            }
            float d = length(vMondo - cameraPosition);
            c = mix(c, FOSCHIA, clamp(1.0 - exp(-d * 0.0016), 0.0, 1.0) * (uTipo > 3.5 ? 0.3 : 0.75));
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
    const g = new THREE.Group();
    const S = 1.75; // 1 metro = 1,75 unità
    const fusto = new THREE.Mesh(new THREE.BoxGeometry(12 * S, 50 * S, 12 * S), parte(0));
    fusto.position.y = 25 * S;
    const cella = new THREE.Mesh(new THREE.BoxGeometry(12 * S, 10 * S, 12 * S), parte(1));
    cella.position.y = 55 * S;
    const dado = new THREE.Mesh(new THREE.BoxGeometry(10.5 * S, 9 * S, 10.5 * S), parte(2));
    dado.position.y = 64.5 * S;
    const cuspide = new THREE.Mesh(new THREE.ConeGeometry(7.4 * S, 24 * S, 4, 1), parte(3));
    cuspide.rotation.y = Math.PI / 4;
    cuspide.position.y = 81 * S;
    const angelo = new THREE.Mesh(new THREE.BoxGeometry(1.0 * S, 3.2 * S, 0.8 * S), parte(4));
    angelo.position.y = 94.6 * S;
    const ali = new THREE.Mesh(new THREE.BoxGeometry(3.2 * S, 0.5 * S, 0.3 * S), parte(4));
    ali.position.y = 95.4 * S;
    g.add(fusto, cella, dado, cuspide, angelo, ali);
    g.position.set(36, ACQUA - 2, -520);
    g.rotation.y = 0.25;
    return { gruppo: g, u };
  }, []);
  u.uT.value = t;
  return <primitive object={gruppo} />;
};

// ------------------------------------------------------------------------------------------------ acqua

const Acqua: React.FC<{ t: number; livello: number; schiuma: number; anello: number; onda: number; binoY: number }> = ({ t, livello, schiuma, anello, onda, binoY }) => {
  const { specchio, u } = useMemo(() => {
    const onde = texturaRumore(23, (v) => v, 256);
    const u = { uT: { value: 0 }, uSchiuma: { value: 0 }, uAnello: { value: 0 }, uLivello: { value: ACQUA }, uOnda: { value: 1 }, uBinoY: { value: 0 } };
    const specchio = new Reflector(new THREE.PlaneGeometry(700, 1100), {
      textureWidth: 720,
      textureHeight: 1280,
      clipBias: 0.003,
      shader: {
        name: "CanalGrande",
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tOnde: { value: onde }, ...u },
        vertexShader: /* glsl */ `
          uniform mat4 textureMatrix;
          varying vec4 vUv; varying vec3 vMondo;
          void main() {
            vUv = textureMatrix * vec4(position, 1.0);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vMondo = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D tDiffuse; uniform sampler2D tOnde;
          uniform float uT; uniform float uSchiuma; uniform float uAnello; uniform float uLivello; uniform float uOnda; uniform float uBinoY;
          varying vec4 vUv; varying vec3 vMondo;
          const vec3 FOSCHIA = vec3(${FOSCHIA.r}, ${FOSCHIA.g}, ${FOSCHIA.b});
          ${RUMORE}
          ${CAUSTICA}
          void main() {
            vec2 w = vMondo.xz;
            // onde: due strati che scorrono; molto più fitte in profondità (le righe orizzontali dei riflessi)
            vec2 o1 = texture2D(tOnde, w * vec2(0.035, 0.12) + vec2(uT * 0.012, uT * 0.05)).rg - 0.5;
            vec2 o2 = texture2D(tOnde, w * vec2(0.09, 0.32) + vec2(-uT * 0.03, uT * 0.08) + 0.37).gb - 0.5;
            vec2 o3 = texture2D(tOnde, w * vec2(0.25, 0.8) + vec2(uT * 0.05, -uT * 0.11) + 0.71).rb - 0.5;
            vec2 o = o1 + o2 * 0.8 + o3 * 0.5;
            // anello che si allarga quando Bino ricade nell'acqua alta
            float rr = length(w - vec2(0.0, 0.3));
            float an = uAnello > 0.0 ? sin((rr - uAnello * 9.0) * 3.2) * exp(-pow((rr - uAnello * 9.0) * 0.45, 2.0)) * (1.0 - uAnello) : 0.0;
            o += vec2(an * 0.6, an * 0.9);
            vec4 uv = vUv;
            uv.x += o.x * 0.022 * uv.w;
            uv.y += o.y * 0.05 * uv.w;
            vec3 rifl = vec3(0.0);
            for (int i = -4; i <= 4; i++) {
              vec4 u2 = uv;
              u2.y += float(i) * 0.006 * uv.w;
              rifl += texture2DProj(tDiffuse, u2).rgb * (1.0 - abs(float(i)) * 0.08);
            }
            rifl /= 6.6;
            vec3 vista = normalize(cameraPosition - vMondo);
            float fresnel = 0.05 + 0.95 * pow(1.0 - abs(vista.y), 5.0);
            vec3 c = vec3(0.004, 0.017, 0.022) + rifl * (0.35 + 0.65 * fresnel);
            // luccichii: piccole creste che prendono la luce del cielo
            float cresta = smoothstep(0.32, 0.5, o.y + o.x * 0.3);
            c += vec3(0.12, 0.16, 0.26) * cresta * 0.35;
            // acqua alta: sulla riva l'acqua è bassa, si vede la pietra sotto; schiuma lungo i bordi
            vec2 dr = abs(w - vec2(0.0, -1.5)) - vec2(13.0, 8.5);
            float sulla = 1.0 - smoothstep(-0.3, 0.3, max(dr.x, dr.y));
            float prof = uLivello - (-8.5);
            // l'onda dell'acqua alta corre sulla riva dal bordo davanti verso il fondo: dietro il fronte la pietra è ancora asciutta
            float fronte = 9.5 - uOnda * 21.0 + (texture2D(tOnde, vec2(w.x * 0.05, 0.3)).r - 0.5) * 3.0;
            if (prof > 0.0 && uOnda < 1.0 && max(dr.x, dr.y) < 0.0 && w.y < fronte) discard;
            vec3 pietra = vec3(0.4, 0.4, 0.38) * (0.8 + 0.4 * texture2D(tOnde, w * 0.2).r) * 0.35;
            c = mix(c, pietra * 0.6 + rifl * (0.5 + 0.5 * fresnel), sulla * step(0.0, prof));
            // sotto l'acqua bassa la luce colorata del vetro di Bino continua a cadere sulla pietra
            c += causticaBino(vec3(w.x, -8.5, w.y), ${GIRA_VENEZIA.toFixed(3)}, uBinoY, uT) * 0.5 * sulla * step(0.0, prof);
            float bordo = exp(-abs(max(dr.x, dr.y)) * 0.6);
            float sch = smoothstep(0.45, 0.75, texture2D(tOnde, w * 0.18 + vec2(uT * 0.1, 0.0)).r + o.x * 0.4) * bordo * uSchiuma;
            // la schiuma sul fronte dell'onda
            float cresta2 = (1.0 - smoothstep(0.0, 2.2, w.y - fronte)) * step(fronte, w.y) * step(max(dr.x, dr.y), 0.5) * (uOnda < 1.0 ? 1.0 : 0.0);
            sch = max(sch, cresta2 * smoothstep(0.25, 0.6, texture2D(tOnde, w * vec2(0.3, 0.5) + uT * 0.3).r));
            // l'anello di schiuma quando Bino ricade nell'acqua alta
            float anelloS = uAnello > 0.0 ? exp(-pow((rr - 1.5 - uAnello * 9.0) * 1.1, 2.0)) * (1.0 - uAnello) : 0.0;
            sch = max(sch, anelloS * smoothstep(0.2, 0.55, texture2D(tOnde, w * 0.4 + uT * 0.2).r) * 0.9);
            c = mix(c, vec3(0.75, 0.82, 0.9), sch * 0.85);
            float d = length(vMondo - cameraPosition);
            c = mix(c, FOSCHIA * 0.9, clamp(1.0 - exp(-d * 0.0018), 0.0, 1.0) * 0.6);
            gl_FragColor = vec4(c, 1.0);
          }`,
      },
    });
    specchio.rotation.x = -Math.PI / 2;
    specchio.position.set(0, ACQUA, -380);
    return { specchio, u };
  }, []);
  u.uT.value = t;
  u.uSchiuma.value = schiuma;
  u.uAnello.value = anello;
  u.uLivello.value = livello;
  u.uOnda.value = onda;
  u.uBinoY.value = binoY;
  specchio.position.y = livello;
  return <primitive object={specchio} />;
};

// ------------------------------------------------------------------------------------------------ riva di pietra d'Istria

const Riva: React.FC<{ t: number; binoY: number }> = ({ t, binoY }) => {
  const { gruppo, u } = useMemo(() => {
    const u = { uT: { value: 0 }, uBinoY: { value: 0 } };
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6, metalness: 0 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPM;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPM = (modelMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nvarying vec3 vPM;\nuniform float uT; uniform float uBinoY;\n${RUMORE}\n${CAUSTICA}`)
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          // la luce colorata che attraversa il vetro di Bino e cade sulla pietra
          totalEmissiveRadiance += causticaBino(vPM, ${GIRA_VENEZIA.toFixed(3)}, uBinoY, uT) * 0.85 * step(-8.7, vPM.y);`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          {
            // lastre di pietra d'Istria: bianco caldo, fughe scure, macchie; in basso bagnata e verde di alghe
            vec2 q = vPM.xz * vec2(0.42, 0.62);
            vec2 id = floor(q + vec2(0.5 * step(1.0, mod(floor(q.y), 2.0)), 0.0));
            vec2 f = fract(q + vec2(0.5 * step(1.0, mod(floor(q.y), 2.0)), 0.0));
            float fuga = smoothstep(0.0, 0.035, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
            float n = fbm(vPM.xz * 0.7 + vPM.y);
            vec3 c = vec3(0.2, 0.2, 0.19) * (0.75 + 0.4 * hh(id)) * (0.7 + 0.6 * n);
            c *= mix(0.3, 1.0, fuga);
            // pozzanghere e macchie di umido: più scure e lucide
            float pozza = smoothstep(0.55, 0.7, fbm(vPM.xz * 0.18 + 3.0));
            c *= 1.0 - 0.45 * pozza;
            float bagnato = 1.0 - smoothstep(-9.6, -8.9, vPM.y);
            c = mix(c, vec3(0.06, 0.09, 0.06), bagnato * 0.85);
            diffuseColor.rgb = c;
          }`,
        )
        .replace(
          "#include <roughnessmap_fragment>",
          "#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.82, 0.3, smoothstep(0.55, 0.7, fbm(vPM.xz * 0.18 + 3.0))), 0.3, 1.0 - smoothstep(-9.6, -8.9, vPM.y));",
        )
        // la stanza bianca dell'ambiente si specchierebbe di taglio sulla pietra: qui riflette il cielo della sera, poco
        .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\nradiance *= 0.5;\niblIrradiance *= 0.6;");
    };
    mat.customProgramCacheKey = () => "venezia-riva";
    const g = new THREE.Group();
    const piano = new THREE.Mesh(new THREE.BoxGeometry(26, 4, 17), mat);
    piano.position.set(0, -10.5, -1.5);
    const gradino1 = new THREE.Mesh(new THREE.BoxGeometry(22, 4, 2.2), mat);
    gradino1.position.set(0, -11.15, 8.1);
    const gradino2 = new THREE.Mesh(new THREE.BoxGeometry(20, 4, 2.2), mat);
    gradino2.position.set(0, -11.8, 10.3);
    for (const m of [piano, gradino1, gradino2]) {
      m.receiveShadow = true;
      m.castShadow = true;
    }
    g.add(piano, gradino1, gradino2);
    return { gruppo: g, u };
  }, []);
  u.uT.value = t;
  u.uBinoY.value = binoY;
  return <primitive object={gruppo} />;
};

// ------------------------------------------------------------------------------------------------ pali da ormeggio

type Palo = { x: number; z: number; alto: number; tx: number; tz: number; a: string; b: string; passo: number };

const PALI: Palo[] = [
  // vicino a Bino: incorniciano la scena (sottili, storti, la spirale scrostata)
  { x: -14.2, z: -4, alto: 22, tx: -0.08, tz: 0.05, a: "#24425e", b: "#d9cfb6", passo: 4.2 },
  { x: -15.8, z: -21, alto: 19, tx: 0.05, tz: -0.06, a: "#24425e", b: "#d9cfb6", passo: 4.2 },
  { x: 13.4, z: -20, alto: 21, tx: 0.07, tz: 0.06, a: "#7c2a22", b: "#e0c98f", passo: 4.6 },
  // la stazione delle gondole a destra, nel canale
  { x: 21, z: -44, alto: 19, tx: -0.05, tz: 0.03, a: "#1d5a4a", b: "#e8dcc0", passo: 4.0 },
  { x: 27, z: -52, alto: 18, tx: 0.06, tz: -0.04, a: "#1d5a4a", b: "#e8dcc0", passo: 4.0 },
  ...[96, 101].map((s, i) => {
    const [x, z] = suRiva(s);
    return { x: x + NX * 8, z: z + NZ * 8, alto: 20, tx: -0.05 + 0.08 * i, tz: 0.03, a: "#6b2330", b: "#d8c9a6", passo: 2.6 };
  }),
];

const Pali: React.FC = () => {
  const gruppo = useMemo(() => {
    const g = new THREE.Group();
    PALI.forEach((p, i) => {
      const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.7, metalness: 0 });
      mat.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace("#include <common>", "#include <common>\nvarying vec3 vPL;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPL = position;");
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", `#include <common>\nvarying vec3 vPL;\n${RUMORE}`)
          .replace(
            "#include <color_fragment>",
            `#include <color_fragment>
            {
              // legno: venature lungo il palo; sopra la spirale dipinta e scrostata, sotto legno nudo bagnato con le alghe
              float ang = atan(vPL.z, vPL.x) / 6.2832;
              float y = vPL.y + ${(p.alto / 2).toFixed(2)};
              float ven = vn(vec2(ang * 40.0, y * 0.6)) * 0.6 + vn(vec2(ang * 90.0, y * 2.0)) * 0.4;
              vec3 legno = vec3(0.36, 0.25, 0.16) * (0.65 + 0.5 * ven);
              float spir = smoothstep(0.46, 0.54, fract(ang + y / ${p.passo.toFixed(2)}));
              vec3 vern = mix(vec3(${new THREE.Color(p.a).toArray().join(",")}), vec3(${new THREE.Color(p.b).toArray().join(",")}) * 0.72, spir);
              vern = mix(vern, legno, 0.25); // vernice vecchia, sbiadita dal sole e dal sale
              float scrostato = smoothstep(0.52, 0.64, fbm(vec2(ang * 14.0, y * 0.9) + ${i.toFixed(1)}) + 0.12 * (1.0 - smoothstep(9.0, 13.0, y)));
              vec3 c = mix(vern * (0.8 + 0.25 * ven), legno, scrostato);
              float dipinto = smoothstep(8.5, 9.5, y + 1.5 * vn(vec2(ang * 6.0, 3.0)));
              c = mix(legno * 0.7, c, dipinto);
              float alghe = 1.0 - smoothstep(1.2, 3.2, y + 0.8 * vn(vec2(ang * 12.0, 0.0)));
              c = mix(c, vec3(0.05, 0.1, 0.05), alghe * 0.85);
              diffuseColor.rgb = c;
            }`,
          );
      };
      mat.customProgramCacheKey = () => `venezia-palo-${i}`;
      const palo = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, p.alto, 14, 1), mat);
      palo.position.y = p.alto / 2;
      palo.castShadow = true;
      // cappello: un piccolo cono dipinto con il colore scuro
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 14), new THREE.MeshStandardMaterial({ color: p.a, roughness: 0.55 }));
      cap.position.y = p.alto + 0.4;
      const anello = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.14, 14), new THREE.MeshStandardMaterial({ color: "#c9a24a", roughness: 0.35, metalness: 0.8 }));
      anello.position.y = p.alto - 0.05;
      const uno = new THREE.Group();
      uno.add(palo, cap, anello);
      uno.position.set(p.x, ACQUA - 3.2, p.z);
      uno.rotation.set(p.tz, 0, p.tx);
      g.add(uno);
    });
    return g;
  }, []);
  return <primitive object={gruppo} />;
};

// ------------------------------------------------------------------------------------------------ gondole

/** Lo scafo nero di una gondola: lungo l'asse x (prua verso +x), la poppa più alta della prua. */
const scafo = (L: number, B: number) => {
  const NS = 72;
  const NT = 14;
  const pos: number[] = [];
  const idx: number[] = [];
  const bordo: [number, number, number][] = [];
  for (let i = 0; i <= NS; i++) {
    const s = i / NS;
    const e = Math.abs(2 * s - 1);
    const bw = B * Math.pow(Math.max(0, 1 - e * e), 0.6) + 0.03;
    const sheer = 0.9 + (s < 0.5 ? 2.6 : 1.5) * Math.pow(e, 3.4);
    const chiglia = -0.5 + (s < 0.5 ? 2.2 : 1.3) * Math.pow(e, 2.4);
    const x = (s - 0.5) * L;
    for (let j = 0; j <= NT; j++) {
      const th = (j / NT) * Math.PI;
      pos.push(x, sheer - (sheer - chiglia) * Math.pow(Math.sin(th), 0.65), bw * Math.cos(th));
    }
    bordo.push([x, sheer, bw]);
  }
  for (let i = 0; i < NS; i++)
    for (let j = 0; j < NT; j++) {
      const a = i * (NT + 1) + j;
      const b = a + NT + 1;
      idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  // coperta: chiude lo scafo in alto (si vede perché la camera sta un po' più in alto dell'acqua)
  const k0 = pos.length / 3;
  bordo.forEach(([x, y, w]) => pos.push(x, y - 0.05, w, x, y - 0.05, -w));
  for (let i = 0; i < NS; i++) {
    const a = k0 + i * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Il ferro di prua: la lama a S con i sei denti in avanti, uno indietro e il "cappello" in cima. */
const ferroDiPrua = () => {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(-0.12, 0.9);
  s.lineTo(-0.62, 1.02);
  s.lineTo(-0.64, 1.2);
  s.lineTo(-0.1, 1.26);
  s.quadraticCurveTo(0.06, 1.9, -0.12, 2.5);
  s.quadraticCurveTo(-0.22, 3.0, 0.15, 3.22);
  s.quadraticCurveTo(0.75, 3.42, 1.2, 3.05);
  s.lineTo(0.95, 2.86);
  let y = 2.8;
  for (let k = 0; k < 6; k++) {
    const x0 = 0.72 - k * 0.035;
    s.lineTo(x0, y);
    s.lineTo(x0 + 0.58, y - 0.02);
    s.lineTo(x0 + 0.58, y - 0.16);
    s.lineTo(x0, y - 0.19);
    y -= 0.3;
  }
  s.quadraticCurveTo(0.42, 0.6, 0.24, 0.0);
  s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1 });
  g.translate(0, 0, -0.045);
  return g;
};

const MAT_SCAFO = () => new THREE.MeshPhysicalMaterial({ color: "#040405", roughness: 0.4, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.35 });
const MAT_FERRO = () => new THREE.MeshStandardMaterial({ color: "#e4e6ea", roughness: 0.16, metalness: 1 });

export const creaGondola = (L = 30, B = 1.9, scalaFerro = 1.7) => {
  const g = new THREE.Group();
  const corpo = new THREE.Mesh(scafo(L, B), MAT_SCAFO());
  corpo.castShadow = true;
  const ferro = new THREE.Mesh(ferroDiPrua(), MAT_FERRO());
  ferro.scale.setScalar(scalaFerro);
  ferro.position.set(L / 2 - 0.35, 2.25, 0);
  // il "risso" di poppa: un piccolo ricciolo di metallo
  const risso = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.07, 6, 16, Math.PI * 1.5), MAT_FERRO());
  risso.position.set(-L / 2 + 0.25, 3.7, 0);
  // la forcola e i sedili rossi in mezzo (si intravedono)
  const sedile = new THREE.Mesh(new THREE.BoxGeometry(L * 0.14, 0.5, B * 1.2), new THREE.MeshStandardMaterial({ color: "#5a0d12", roughness: 0.8 }));
  sedile.position.set(-L * 0.02, 1.05, 0);
  const forcola = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.5, 0.25), new THREE.MeshStandardMaterial({ color: "#3a2414", roughness: 0.6 }));
  forcola.position.set(-L * 0.26, 1.6, -B * 0.75);
  g.add(corpo, ferro, risso, sedile, forcola);
  return g;
};

/** Le gondole ormeggiate davanti ai palazzi, con la prua verso il canale: dondolano piano. */
const GondoleOrmeggiate: React.FC<{ t: number; livello: number }> = ({ t, livello }) => {
  const gondole = useMemo(
    () =>
      [
        [20, -49, 0.5],
        [26, -58, 0.42],
      ].map(([x, z, a]) => {
        const g = creaGondola(30, 1.9, 1.8);
        g.position.set(x, ACQUA, z);
        g.rotation.y = a; // prua verso destra e un po' verso di noi: si vede il profilo con il ferro
        return g;
      }),
    [],
  );
  gondole.forEach((g, i) => {
    g.position.y = livello - 0.2 + 0.08 * Math.sin(t * 1.7 + i * 2.1);
    g.rotation.x = 0.03 * Math.sin(t * 1.3 + i);
    g.rotation.z = 0.02 * Math.sin(t * 1.1 + i * 1.7);
  });
  return (
    <>
      {gondole.map((g, i) => (
        <primitive key={i} object={g} />
      ))}
    </>
  );
};

/** Il gondoliere: pantaloni scuri, maglia a righe bianche e blu, paglietta, il remo nell'acqua (alto circa 5,5 unità). */
const creaGondoliere = () => {
  const g = new THREE.Group();
  const mat = (c: string, r = 0.7) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  const scuro = mat("#121522");
  for (const z of [-0.3, 0.3]) {
    const gamba = new THREE.Mesh(new THREE.BoxGeometry(0.42, 2.5, 0.42), scuro);
    gamba.position.set(0, 1.25, z);
    gamba.castShadow = true;
    g.add(gamba);
  }
  // maglia a righe: sei fasce alternate
  for (let k = 0; k < 6; k++) {
    const fascia = new THREE.Mesh(new THREE.CylinderGeometry(0.58 - k * 0.012, 0.6 - k * 0.012, 0.34, 14), mat(k % 2 ? "#1b2c63" : "#f2efe6", 0.8));
    fascia.position.y = 2.65 + k * 0.34;
    fascia.castShadow = true;
    g.add(fascia);
  }
  const testa = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 10), mat("#c98f6a", 0.6));
  testa.position.y = 5.0;
  const tesa = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 20), mat("#e3cd7c", 0.75));
  tesa.position.y = 5.35;
  const cupola = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.42, 16), mat("#e3cd7c", 0.75));
  cupola.position.y = 5.58;
  const nastro = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 0.12, 16), mat("#8c1a1f", 0.6));
  nastro.position.y = 5.45;
  // le braccia in avanti sul remo, il remo lungo che entra nell'acqua davanti e a destra
  const braccia = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.3, 0.3), mat("#f2efe6", 0.8));
  braccia.position.set(0.7, 4.0, -0.35);
  braccia.rotation.z = -0.35;
  const remo = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 10, 8), mat("#6b4a2b", 0.6));
  remo.position.set(2.4, 1.2, -1.6);
  remo.rotation.set(0.35, 0, 0.62);
  g.add(testa, tesa, cupola, nastro, braccia, remo);
  return g;
};

/**
 * La gondola che passa dietro Bino, da destra a sinistra: nera laccata e opaca, il ferro d'acciaio lucido, il gondoliere
 * in piedi a poppa. Sta poco dietro Bino (z = -12), quindi è a fuoco; si vede ai lati di Bino e, sfocata, attraverso il vetro.
 */
export const Z_GONDOLA = -12;
const L_GONDOLA = 26;
const GondolaDavanti: React.FC<{ xPrua: number; livello: number; t: number }> = ({ xPrua, livello, t }) => {
  const g = useMemo(() => {
    const g = creaGondola(L_GONDOLA, 1.9, 1.35);
    const gondoliere = creaGondoliere();
    gondoliere.position.set(-L_GONDOLA / 2 + 2.6, 1.7, 0.4);
    g.add(gondoliere);
    g.rotation.y = Math.PI; // prua verso -x
    return g;
  }, []);
  g.position.set(xPrua + L_GONDOLA / 2, livello - 0.25 + 0.05 * Math.sin(t * 2.0), Z_GONDOLA);
  g.rotation.z = 0.012 * Math.sin(t * 1.6);
  g.visible = xPrua < 30;
  return <primitive object={g} />;
};

// ------------------------------------------------------------------------------------------------ spruzzi e gabbiani

/** L'onda dell'acqua alta: 0 quando arriva al bordo davanti della riva, 1 quando ha coperto tutta la riva. */
export const ondaAlta = (k: number) => clamp((k - 0.06) / 0.22);
const FRONTE0 = 9.5; // z del fronte all'inizio (deve essere uguale allo shader dell'acqua)
const CORSA = 21;

const N_GOCCE = 230;

/**
 * Spruzzi: sul colpo 21 l'onda sbatte sui gradini della riva (un muro di gocce), poi corre sulla pietra e lancia gocce dal
 * fronte; quando Bino ricade nell'acqua alta, una corona di gocce ai suoi piedi.
 */
const Spruzzi: React.FC<{ t: number; t21: number; tCaduta: number; attivo: boolean }> = ({ t, t21, tCaduta, attivo }) => {
  const { mesh, gocce } = useMemo(() => {
    const r = generatore(91);
    const gocce = Array.from({ length: N_GOCCE }, (_, i) => {
      let p: THREE.Vector3;
      let v: THREE.Vector3;
      let t0: number;
      if (i < 100) {
        // l'onda sbatte sui lati e sul bordo della riva: getti alti che si vedono sopra il titolo
        const lato = r();
        if (lato < 0.35) p = new THREE.Vector3(-11 + r() * 22, -9.2, 9 + r() * 2);
        else p = new THREE.Vector3((lato < 0.68 ? -1 : 1) * (12.8 + r() * 0.6), -9.2, -6 + r() * 14);
        const fuori = Math.sign(p.x) * (lato < 0.35 ? 0 : 1);
        v = new THREE.Vector3((r() - 0.5) * 2.5 + fuori * (1 + r() * 2), 13 + r() * 8, (r() - 0.6) * 3);
        t0 = 0.03 + r() * 0.08;
        return { p, v, s: 0.08 + r() * 0.12, t0 };
      } else if (i < 170) {
        // gocce lanciate dal fronte che corre sulla pietra
        const z = 8 - r() * 17;
        p = new THREE.Vector3(-12.5 + r() * 25, -8.45, z);
        v = new THREE.Vector3((r() - 0.5) * 2, 2.5 + r() * 4, -2 - r() * 4);
        t0 = 0.06 + ((FRONTE0 - z) / CORSA) * 0.22;
      } else {
        // corona ai piedi di Bino (relativa a tCaduta)
        const a = r() * Math.PI * 2;
        const piede = r() < 0.5 ? -3.5 : 3.5;
        p = new THREE.Vector3(piede + Math.cos(a) * 1.6, -8.45, Math.sin(a) * 0.8);
        v = new THREE.Vector3(Math.cos(a) * (2 + r() * 3), 3 + r() * 5, Math.sin(a) * (1.5 + r() * 2));
        t0 = 1000 + r() * 0.04;
      }
      return { p, v, s: 0.05 + r() * 0.09, t0 };
    });
    const mat = new THREE.MeshStandardMaterial({ color: "#cfdbe8", roughness: 0.1, metalness: 0, emissive: new THREE.Color(0.16, 0.2, 0.28) });
    const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, N_GOCCE);
    mesh.frustumCulled = false;
    return { mesh, gocce };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const su = new THREE.Vector3(0, 1, 0);
    const vel = new THREE.Vector3();
    gocce.forEach((g, i) => {
      const t0 = g.t0 >= 1000 ? tCaduta + (g.t0 - 1000) : t21 + g.t0;
      const k = t - t0;
      const G = 38;
      if (!attivo || k < 0 || k > 0.5) {
        o.scale.setScalar(0);
      } else {
        o.position.set(g.p.x + g.v.x * k, g.p.y + g.v.y * k - 0.5 * G * k * k, g.p.z + g.v.z * k);
        vel.set(g.v.x, g.v.y - G * k, g.v.z);
        const sp = vel.length();
        o.quaternion.setFromUnitVectors(su, vel.normalize());
        const vita = Math.min(1, (0.5 - k) / 0.15);
        // goccia allungata nel verso del moto (il "mosso" di un fotogramma)
        o.scale.set(g.s * vita, g.s * vita * (1 + sp * 0.12), g.s * vita);
        if (o.position.y < -8.7 && k > 0.08) o.scale.setScalar(0);
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [t, t21, tCaduta, attivo, mesh, gocce]);
  return <primitive object={mesh} />;
};

/** Qualche gabbiano in alto che plana e batte le ali. */
const Gabbiani: React.FC<{ t: number }> = ({ t }) => {
  const uccelli = useMemo(() => {
    // sagome scure contro il cielo: ala sottile a "M" (gomito e punta), corpo piccolo
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.06, 0.1), side: THREE.DoubleSide });
    const ala = new THREE.BufferGeometry();
    ala.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.3, 0, 0, -0.25, 1.6, 0.35, 0.05, 1.6, 0.35, 0.05, 0, 0, -0.25, 1.6, 0.35, -0.3, 1.6, 0.35, 0.05, 1.6, 0.35, -0.3, 3.4, -0.2, -0.45], 3));
    ala.computeVertexNormals();
    const r = generatore(13);
    return Array.from({ length: 4 }, (_, i) => {
      const g = new THREE.Group();
      const sx = new THREE.Mesh(ala, mat);
      const dx = new THREE.Mesh(ala, mat);
      dx.scale.x = -1;
      const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 1.1, 3, 6), mat);
      corpo.rotation.x = Math.PI / 2;
      g.add(sx, dx, corpo);
      return { g, sx, dx, x0: -40 + i * 22 + r() * 10, y: 34 + r() * 16, z: -70 - r() * 40, v: 7 + r() * 4, fase: r() * 6, sc: 0.9 + r() * 0.4 };
    });
  }, []);
  uccelli.forEach((u) => {
    const x = u.x0 + u.v * (t - 8);
    u.g.position.set(x, u.y + Math.sin(t * 0.9 + u.fase) * 1.2, u.z);
    // volano verso destra, visti un po' da sotto
    u.g.rotation.set(-0.35, Math.PI / 2, Math.sin(t * 1.3 + u.fase) * 0.15);
    u.g.scale.setScalar(u.sc);
    const batti = Math.sin(t * 8 + u.fase) * 0.5 + 0.1;
    u.sx.rotation.z = batti;
    u.dx.rotation.z = -batti;
  });
  return (
    <>
      {uccelli.map((u, i) => (
        <primitive key={i} object={u.g} />
      ))}
    </>
  );
};

/** Nebbiolina bassa sull'acqua che scorre piano. */
const Foschia: React.FC<{ t: number }> = ({ t }) => {
  const { gruppo, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vMondo;
        void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vMondo = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: /* glsl */ `
        uniform float uT; varying vec2 vUv; varying vec3 vMondo;
        ${RUMORE}
        void main() {
          float n = fbm(vec2(vMondo.x * 0.025 + uT * 0.05, vUv.y * 1.5 + vMondo.z * 0.01));
          float a = smoothstep(0.35, 0.8, n) * smoothstep(0.0, 0.3, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          gl_FragColor = vec4(vec3(0.32, 0.38, 0.55), a * 0.22);
        }`,
    });
    const g = new THREE.Group();
    for (const [z, x, w, h] of [
      [-55, 0, 260, 14],
      [-120, 30, 320, 18],
      [-200, 60, 400, 24],
    ]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      p.position.set(x, ACQUA + h * 0.3, z);
      g.add(p);
    }
    return { gruppo: g, u };
  }, []);
  u.uT.value = t;
  return <primitive object={gruppo} />;
};

// ------------------------------------------------------------------------------------------------ il mondo

/** Dove sta la prua della gondola che passa dietro Bino (scivola per tutta la città, da destra a sinistra). */
export const xGondola = (m: Momento) => {
  if (m.lampo) {
    // nei lampi la gondola è già lì: il ferro a sinistra di Bino, il gondoliere a destra, scivola piano
    return -8.5 - 2 * clamp((m.t - m.inizio) / Math.max(m.durata, 0.2));
  }
  // il ferro sbuca a sinistra di Bino verso B0 + 2, il gondoliere entra da destra tra B0 + 2 e B0 + 3
  const tA = colpo(B0);
  const tB = colpo(B0 + 3);
  const k = (m.t - tA) / (tB - tA);
  return 6 - 22 * k;
};

/**
 * La camera scende verso l'acqua: alta sull'acqua alta (si vede la riva che si allaga), più bassa alla fine.
 * Nei lampi è più bassa: il campanile scende di circa 230 px e non finisce sotto la scheda del gancio (y 200-420).
 * Il centro guardato è più in basso di 1,45: Bino sale sullo schermo (piedi sopra y 1300, sopra la targhetta), il fondo
 * lontano resta quasi dov'era (la camera trasla, non ruota).
 */
export const cameraVenezia = (m: Momento) => {
  const centro: [number, number, number] = [0, CAM.guardaY - 1.45, 0];
  if (m.lampo) return { alto: -0.085, centro };
  return { alto: 0.05 - 0.055 * liscio((m.dentro - 0.5) / 0.4), centro };
};

/**
 * Il vetro di Bino più "vero" di quello del palco: più spesso (rifrange di più le luci del canale che ha dietro) e con la
 * dispersione (i bordi delle luci si aprono nei colori dell'arcobaleno, come nel vetro vero). Il materiale è di Bino3:
 * qui lo si cerca nella scena di questa città e gli si cambiano due valori, senza toccare il palco.
 */
const VetroVero: React.FC = () => {
  const { scene } = useThree();
  useLayoutEffect(() => {
    scene.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
      if (!(o instanceof THREE.InstancedMesh) || !m || !m.isMeshPhysicalMaterial || m.transmission <= 0) return;
      if (m.userData.vetroVero) return;
      m.userData.vetroVero = true;
      m.thickness = 1.6;
      m.dispersion = 1.5;
      m.ior = 1.52;
      m.specularIntensity = 1;
      m.needsUpdate = true;
    });
  });
  return null;
};

export const MondoVenezia: React.FC<{ m: Momento }> = ({ m }) => {
  const livello = livelloAcqua(m);
  const t21 = T_ALTA;
  const k21 = m.t - t21;
  const schiuma = m.lampo ? 0 : clamp(k21 / 0.06) * (1 - 0.6 * clamp((k21 - 0.2) / 0.8));
  const onda = m.lampo ? 1 : ondaAlta(k21);
  const tCaduta = t21 + 0.34;
  const anello = m.lampo || m.t < tCaduta ? 0 : clamp((m.t - tCaduta) / 0.9);
  const xg = xGondola(m);
  const binoY = saltoVenezia(m);
  return (
    <>
      <AmbienteSera />
      <VetroVero />
      <Cielo t={m.t} />
      <Palazzi t={m.t} />
      <Camini />
      <Campanile t={m.t} />
      <Acqua t={m.t} livello={livello} schiuma={schiuma} anello={anello} onda={onda} binoY={binoY} />
      <Riva t={m.t} binoY={binoY} />
      <Pali />
      <GondoleOrmeggiate t={m.t} livello={livello} />
      <GondolaDavanti xPrua={xg} livello={livello} t={m.t} />
      <Spruzzi t={m.t} t21={t21} tCaduta={tCaduta} attivo={!m.lampo} />
      <Gabbiani t={m.t} />
      <Foschia t={m.t} />
      {/* luce calda dei lampioni della riva, da destra: accende i bordi del vetro */}
      <pointLight position={[-20, -1, -16]} intensity={90} distance={60} decay={1.6} color="#ffc27a" />
    </>
  );
};
