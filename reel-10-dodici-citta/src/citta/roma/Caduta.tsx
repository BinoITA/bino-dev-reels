// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La caduta di Bino a Roma (città dal colpo 22 al 26, inciampo sul colpo forte 24). Tempi dal colpo 24:
//  -0,81 … 0     in piedi; il sampietrino sporge davanti al piede destro; negli ultimi 0,3 s alza il piede per il passo
//   0,00 … 0,17  il piede sbatte sul sampietrino e Bino cade DI SCHIENA (accelera come un peso)
//   0,17         tocca terra: polverone intorno al corpo, la camera trema; da qui gli occhi sono "> <"
//   0,10 … 0,28  la camera si inclina in basso di circa 36° e va sulla faccia: lo vediamo steso con le stelline
//   0,28 … 0,46  resta giù (si vede la faccia "> <" e le stelline che girano)
//   0,46 … 0,60  si rialza di scatto (supera un poco e torna), la camera torna su: in piedi entro il colpo 25,5
//   0,60 … 0,81  in piedi, stordito: ondeggia, le stelline girano ancora
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { CAM, colpo } from "../../ancora";
import { generatore } from "../../caso";
import { texturaPunto } from "../firenze/procedurale";
import type { Momento, Posa } from "../tipi";

export const T_INCIAMPO = colpo(24);
export const T_IMPATTO = T_INCIAMPO + 0.17;
/** Bino guardato un po' più in basso del centro: i piedi restano sopra y 1300 (la targhetta è salita). */
export const CENTRO_BASE: [number, number, number] = [0, CAM.guardaY - 1.45, 0];

const c1 = 1.70158;
const fuoriIndietro = (u: number) => {
  const x = Math.min(1, Math.max(0, u)) - 1;
  return 1 + (c1 + 1) * x * x * x + c1 * x * x;
};
const liscio = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Quanto è giù (0 in piedi, 1 steso; negativo = supera in avanti rialzandosi). */
export const quantoGiu = (tt: number) => {
  if (tt < 0) return 0;
  if (tt < 0.17) return (tt / 0.17) ** 2;
  if (tt < 0.27) return 1 - 0.05 * Math.sin((Math.PI * (tt - 0.17)) / 0.1);
  if (tt < 0.46) return 1;
  if (tt < 0.6) return 1 - fuoriIndietro((tt - 0.46) / 0.14);
  return -0.08 * Math.exp(-(tt - 0.6) / 0.06) * Math.cos((tt - 0.6) * 30);
};

const ROVESCIO = -1.5; // radianti: steso di schiena (verso il fondo), la faccia guarda il cielo
const LATO = 0.12;

const posaDa = (tt: number) => {
  const k = quantoGiu(tt);
  return { avanti: ROVESCIO * k, inclina: LATO * k, y: 0.58 * Math.max(0, k), z: -0.4 * Math.max(0, k) };
};

/** La posa di Bino. */
export const posaCaduta = (m: Momento): Posa => {
  if (m.lampo) return {};
  const tt = m.t - T_INCIAMPO;
  const p = posaDa(tt);
  // prima del colpo il piede destro si alza per fare il passo verso il sampietrino
  const passo = tt < 0 ? Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, (tt + 0.3) / 0.3)))) : 0;
  // braccia: volano in alto cadendo, restano larghe a terra, tornano giù quando è in piedi
  const braccia = tt < 0 ? 0 : tt < 0.06 ? tt / 0.06 : tt < 0.5 ? 1 : Math.max(0, 1 - (tt - 0.5) / 0.14);
  // in piedi e stordito: ondeggia
  const ondeggia = tt > 0.6 ? 0.07 * Math.sin((tt - 0.6) * 15) * Math.exp(-(tt - 0.6) / 0.4) : 0;
  return {
    ...p,
    inclina: p.inclina + ondeggia,
    // niente saltello automatico sul colpo forte: è il momento della caduta
    battito: tt < -0.05,
    perCella: (r, c, _parte, o) => {
      if (r >= 15 && c >= 9 && c <= 11) {
        o.position.y += 0.45 * passo;
        o.position.z += 0.5 * passo;
      }
      if (braccia > 0 && r >= 11 && r <= 13 && (c <= 2 || c >= 13)) {
        const sx = c <= 2;
        const px = sx ? -5.5 : 5.5;
        const py = -3;
        const a = (sx ? -1.9 : 1.9) * braccia;
        const dx = o.position.x - px;
        const dy = o.position.y - py;
        o.position.x = px + dx * Math.cos(a) - dy * Math.sin(a);
        o.position.y = py + dx * Math.sin(a) + dy * Math.cos(a);
        o.rotation.z += a;
      }
    },
  };
};

/** Un punto di Bino (coordinate dal suo centro) nel mondo, con la posa al tempo tt. */
const puntoDiBino = (tt: number, x: number, y: number, z: number, out: THREE.Vector3) => {
  const p = posaDa(tt);
  out.set(x, y + 8.5, z).applyEuler(new THREE.Euler(p.avanti, 0, p.inclina));
  return out.add(new THREE.Vector3(0, -8.5 + p.y, p.z));
};

/** La scossa all'impatto (unità del mondo). */
const scossa = (t: number): [number, number] => {
  const d = t - T_IMPATTO;
  if (d < 0) return [0, 0];
  const a = 0.6 * Math.exp(-d / 0.09);
  return [a * Math.sin(d * 95), a * Math.cos(d * 71)];
};

/** La camera di Roma: si inclina in basso e va sulla faccia di Bino steso, poi torna; trema all'impatto. */
export const cameraCaduta = (m: Momento) => {
  if (m.lampo) return { centro: CENTRO_BASE };
  const tt = m.t - T_INCIAMPO;
  const giu = liscio(0.1, 0.28, tt) * (1 - liscio(0.44, 0.62, tt));
  const faccia = puntoDiBino(tt, 0, 1.5, 0.47, new THREE.Vector3());
  const [sx, sy] = scossa(m.t);
  const e = 0.5 * m.avanti + 0.5 * liscio(0, 1, m.avanti);
  const centro: [number, number, number] = [
    CENTRO_BASE[0] + (faccia.x - CENTRO_BASE[0]) * giu + sx,
    CENTRO_BASE[1] + (faccia.y - CENTRO_BASE[1]) * giu + sy,
    CENTRO_BASE[2] + (faccia.z - CENTRO_BASE[2]) * giu,
  ];
  return { alto: 0.1 + 0.63 * giu, zoom: (0.8 + 0.08 * e) * (1 + 0.12 * giu), centro };
};

// ------------------------------------------------------------------------------------------------ il polverone

const POLV_VERT = /* glsl */ `
uniform float uTT; uniform float uPx;
attribute vec4 aSeme;
varying float vA;
void main() {
  float t = max(uTT, 0.0);
  vec3 v = vec3((aSeme.x - 0.5) * 9.0, 2.0 + aSeme.y * 5.0, (aSeme.z - 0.5) * 8.0);
  vec3 p = position + v * (1.0 - exp(-t * 6.0)) * 0.55;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = (1.2 + 1.8 * aSeme.w) * (1.0 + 2.5 * t) * uPx / -mv.z;
  vA = uTT > 0.0 ? smoothstep(0.0, 0.03, t) * (1.0 - smoothstep(0.15, 0.6, t)) * 0.5 : 0.0;
}`;
const POLV_FRAG = /* glsl */ `
uniform sampler2D uMacchia; uniform vec3 uColore; varying float vA;
void main() { float a = texture2D(uMacchia, gl_PointCoord).a * vA; gl_FragColor = vec4(uColore, a); }`;

/** Il polverone quando Bino sbatte la schiena: nasce intorno al corpo steso e si allarga. */
export const Polverone: React.FC<{ t: number }> = ({ t }) => {
  const { punti, u } = useMemo(() => {
    const rnd = generatore(4);
    const n = 110;
    const pos = new Float32Array(n * 3);
    const semi = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      // sul contorno del corpo steso (largo 16, lungo 17 verso il fondo)
      const lato = rnd();
      const x = lato < 0.5 ? (rnd() < 0.5 ? -8.5 : 8.5) + (rnd() - 0.5) * 2 : (rnd() - 0.5) * 17;
      const z = lato < 0.5 ? -rnd() * 17 : (rnd() < 0.5 ? 0.8 : -17.5) + (rnd() - 0.5) * 2;
      pos.set([x, -8.2, z - 0.4], i * 3);
      semi.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aSeme", new THREE.BufferAttribute(semi, 4));
    const u = {
      uTT: { value: -1 },
      uPx: { value: 1920 / (2 * Math.tan((17.5 * Math.PI) / 180)) },
      uMacchia: { value: texturaPunto() },
      uColore: { value: new THREE.Color("#e2cba8") },
    };
    const punti = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: POLV_VERT, fragmentShader: POLV_FRAG, transparent: true, depthWrite: false }));
    punti.frustumCulled = false;
    return { punti, u };
  }, []);
  useLayoutEffect(() => {
    u.uTT.value = t - T_IMPATTO;
  }, [u, t]);
  return <primitive object={punti} />;
};

// ------------------------------------------------------------------------------------------------ le stelline

/** Una stella gialla con il bordo nero, disegnata su una tela (sprite: guarda sempre la camera). */
let texStella: THREE.Texture | null = null;
const texturaStella = () => {
  if (texStella) return texStella;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const c = cv.getContext("2d")!;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 22 : 54;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const x = 64 + Math.cos(a) * r;
    const y = 66 + Math.sin(a) * r;
    if (i === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.closePath();
  c.lineJoin = "round";
  c.lineWidth = 9;
  c.strokeStyle = "#141414";
  c.stroke();
  c.fillStyle = "#FFD93D";
  c.fill();
  texStella = new THREE.CanvasTexture(cv);
  texStella.colorSpace = THREE.SRGBColorSpace;
  return texStella;
};

/** Tre stelline che girano intorno alla testa di Bino da quando tocca terra alla fine della città. */
export const Stelline: React.FC<{ t: number; lampo: boolean }> = ({ t, lampo }) => {
  const { g, stelle } = useMemo(() => {
    const g = new THREE.Group();
    const mat = new THREE.SpriteMaterial({ map: texturaStella(), transparent: true, depthTest: false, fog: false });
    const stelle = [0, 1, 2].map(() => {
      const s = new THREE.Sprite(mat);
      s.renderOrder = 20;
      g.add(s);
      return s;
    });
    return { g, stelle };
  }, []);
  useLayoutEffect(() => {
    const tt = t - T_INCIAMPO;
    const vis = !lampo && tt > 0.17;
    // sopra la testa (in piedi o stesa)
    const c = puntoDiBino(tt, 0, 10.5, 0.6, new THREE.Vector3());
    const comp = Math.min(1, Math.max(0, (tt - 0.17) / 0.06));
    stelle.forEach((s, i) => {
      const a = tt * 11 + (i * Math.PI * 2) / 3;
      s.visible = vis;
      s.position.set(c.x + Math.cos(a) * 4.2, c.y + 0.8 + Math.sin(a) * 0.9, c.z + Math.sin(a) * 2.0);
      s.material.rotation = tt * 6;
      s.scale.setScalar(2.4 * comp);
    });
  }, [t, lampo, stelle]);
  return <primitive object={g} />;
};
