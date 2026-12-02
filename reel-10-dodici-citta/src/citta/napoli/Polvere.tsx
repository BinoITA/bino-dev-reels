// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Particelle calcolate tutte nello shader dal tempo (niente stato tra un fotogramma e l'altro):
// - Polvere: farina, scintille, pulviscolo che galleggiano in una scatola e ci rientrano dall'altra parte;
// - Sbuffo: una nuvola che esplode da un punto a un certo istante e si posa (la farina della pizza lanciata).
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";

const FRAMMENTO = /* glsl */ `
  uniform vec3 uColore; uniform float uMorbido;
  varying float vAlfa; varying float vLuce;
  void main() {
    vec2 q = gl_PointCoord - 0.5;
    float d = length(q) * 2.0;
    float a = smoothstep(1.0, uMorbido, d) * vAlfa;
    if (a < 0.003) discard;
    gl_FragColor = vec4(uColore * vLuce, a);
  }`;

type Scatola = [number, number, number, number, number, number];

export const Polvere: React.FC<{
  n: number;
  seme: number;
  scatola: Scatola; // x0 x1 y0 y1 z0 z1
  vento: [number, number, number]; // unità al secondo
  dim: number; // diametro in px a 64 unità dalla camera
  colore: string;
  alfa: number;
  t: number;
  additivo?: boolean;
  luccica?: number; // 0-1: quanto le particelle si accendono e spengono
  luce?: number; // moltiplica il colore (oltre 1 fa bagliore)
  morbido?: number; // 0 bordo sfumato, 0,8 puntino netto
}> = ({ n, seme, scatola, vento, dim, colore, alfa, t, additivo = false, luccica = 0.4, luce = 1, morbido = 0 }) => {
  const { punti, u } = useMemo(() => {
    const rnd = generatore(seme);
    const pos = new Float32Array(n * 3);
    const caso = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      pos[i * 3] = rnd();
      pos[i * 3 + 1] = rnd();
      pos[i * 3 + 2] = rnd();
      caso[i * 4] = rnd();
      caso[i * 4 + 1] = rnd();
      caso[i * 4 + 2] = rnd();
      caso[i * 4 + 3] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    g.setAttribute("aCaso", new THREE.BufferAttribute(caso, 4));
    const u = {
      uT: { value: 0 },
      uMin: { value: new THREE.Vector3() },
      uLato: { value: new THREE.Vector3() },
      uVento: { value: new THREE.Vector3() },
      uDim: { value: 1 },
      uAlfa: { value: 1 },
      uLuccica: { value: 0.4 },
      uLuce: { value: 1 },
      uColore: { value: new THREE.Color() },
      uMorbido: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: /* glsl */ `
        uniform float uT; uniform vec3 uMin; uniform vec3 uLato; uniform vec3 uVento;
        uniform float uDim; uniform float uAlfa; uniform float uLuccica; uniform float uLuce;
        attribute vec4 aCaso;
        varying float vAlfa; varying float vLuce;
        void main() {
          vec3 q = position * uLato + uVento * uT * (0.6 + 0.8 * aCaso.x);
          // un po' di mulinello: ogni granello ondeggia a modo suo
          q += vec3(sin(uT * (0.7 + aCaso.y) + aCaso.z * 6.28), cos(uT * (0.5 + aCaso.z) + aCaso.w * 6.28), sin(uT * 0.4 + aCaso.x * 6.28)) * 0.35;
          q = uMin + mod(q, uLato);
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          gl_Position = projectionMatrix * mv;
          float s = 0.45 + 1.1 * aCaso.w * aCaso.w;
          gl_PointSize = max(1.5, uDim * s * 64.0 / -mv.z);
          float tw = 1.0 - uLuccica + uLuccica * (0.5 + 0.5 * sin(uT * (3.0 + 5.0 * aCaso.y) + aCaso.x * 40.0));
          vAlfa = uAlfa * tw * (0.35 + 0.65 * aCaso.z);
          vLuce = uLuce;
        }`,
      fragmentShader: FRAMMENTO,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const punti = new THREE.Points(g, mat);
    punti.frustumCulled = false;
    return { punti, u };
  }, [n, seme]);
  const mat = punti.material as THREE.ShaderMaterial;
  mat.blending = additivo ? THREE.AdditiveBlending : THREE.NormalBlending;
  u.uT.value = t;
  u.uMin.value.set(scatola[0], scatola[2], scatola[4]);
  u.uLato.value.set(scatola[1] - scatola[0], scatola[3] - scatola[2], scatola[5] - scatola[4]);
  u.uVento.value.set(...vento);
  u.uDim.value = dim;
  u.uAlfa.value = alfa;
  u.uLuccica.value = luccica;
  u.uLuce.value = luce;
  u.uColore.value.set(colore);
  u.uMorbido.value = morbido;
  return <primitive object={punti} />;
};

/** Una nuvola che esplode da "centro" all'istante t0: i granelli rallentano nell'aria e cadono piano. */
export const Sbuffo: React.FC<{
  n: number;
  seme: number;
  centro: [number, number, number];
  raggio: [number, number, number]; // quanto si allarga (unità) in x, y, z
  su?: number; // spinta verso l'alto (0-1)
  t: number;
  t0: number;
  vita: number; // secondi
  dim: number;
  colore: string;
  alfa: number;
  luce?: number;
  additivo?: boolean;
}> = ({ n, seme, centro, raggio, su = 0.3, t, t0, vita, dim, colore, alfa, luce = 1, additivo = false }) => {
  const { punti, u } = useMemo(() => {
    const rnd = generatore(seme);
    const dir = new Float32Array(n * 3);
    const caso = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      // direzioni sparse su una sfera, più fitte sul piano orizzontale
      const th = rnd() * Math.PI * 2;
      const zz = (rnd() * 2 - 1) * 0.8;
      const rr = Math.sqrt(1 - zz * zz);
      dir[i * 3] = Math.cos(th) * rr;
      dir[i * 3 + 1] = zz;
      dir[i * 3 + 2] = Math.sin(th) * rr;
      caso[i * 4] = rnd();
      caso[i * 4 + 1] = rnd();
      caso[i * 4 + 2] = rnd();
      caso[i * 4 + 3] = rnd();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(dir, 3));
    g.setAttribute("aCaso", new THREE.BufferAttribute(caso, 4));
    const u = {
      uEta: { value: 0 },
      uVita: { value: 1 },
      uCentro: { value: new THREE.Vector3() },
      uRaggio: { value: new THREE.Vector3() },
      uSu: { value: 0.3 },
      uDim: { value: 1 },
      uAlfa: { value: 1 },
      uLuce: { value: 1 },
      uColore: { value: new THREE.Color() },
      uMorbido: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: /* glsl */ `
        uniform float uEta; uniform float uVita; uniform vec3 uCentro; uniform vec3 uRaggio; uniform float uSu;
        uniform float uDim; uniform float uAlfa; uniform float uLuce;
        attribute vec4 aCaso;
        varying float vAlfa; varying float vLuce;
        void main() {
          float e = clamp(uEta / uVita, 0.0, 1.0);
          float via = 1.0 - exp(-uEta * (5.0 + 4.0 * aCaso.x));
          vec3 q = uCentro + position * uRaggio * via * (0.35 + 0.65 * aCaso.y);
          q.y += uSu * uRaggio.y * via * (0.5 + aCaso.z) - 1.6 * uEta * uEta * (0.3 + aCaso.w);
          vec4 mv = modelViewMatrix * vec4(q, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.5, uDim * (0.5 + 1.2 * aCaso.w) * (0.6 + 1.6 * via) * 64.0 / -mv.z);
          float vivo = step(0.0, uEta) * (1.0 - smoothstep(0.35, 1.0, e));
          vAlfa = uAlfa * vivo * (0.4 + 0.6 * aCaso.z);
          vLuce = uLuce;
        }`,
      fragmentShader: FRAMMENTO,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const punti = new THREE.Points(g, mat);
    punti.frustumCulled = false;
    return { punti, u };
  }, [n, seme]);
  const mat = punti.material as THREE.ShaderMaterial;
  mat.blending = additivo ? THREE.AdditiveBlending : THREE.NormalBlending;
  u.uEta.value = t - t0;
  u.uVita.value = vita;
  u.uCentro.value.set(...centro);
  u.uRaggio.value.set(...raggio);
  u.uSu.value = su;
  u.uDim.value = dim;
  u.uAlfa.value = alfa;
  u.uLuce.value = luce;
  u.uColore.value.set(colore);
  punti.visible = t >= t0 && t - t0 < vita;
  return <primitive object={punti} />;
};
