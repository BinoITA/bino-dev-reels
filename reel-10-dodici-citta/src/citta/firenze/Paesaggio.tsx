// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Firenze all'ora d'oro: il cielo, le colline di Fiesole nella foschia, il mare di tetti di coppi e i veli di foschia
// che scorrono sulla città. Tutto deterministico (generatore con il seme).
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materiale, materialeCielo, RUMORE, vec3 } from "./procedurale";

export const SUOLO_CITTA = -42;

// ------------------------------------------------------------------------------------------------ cielo

const GLSL_CIELO = /* glsl */ `
uniform float uT;
vec3 cielo(vec3 d) {
  float h = d.y;
  vec3 orizz = ${vec3("#ffd394")};
  vec3 medio = ${vec3("#f8bf8a")};
  vec3 alto = ${vec3("#8fb0d8")};
  vec3 zenit = ${vec3("#4f78b4")};
  vec3 c = mix(orizz, medio, smoothstep(0.0, 0.08, h));
  c = mix(c, alto, smoothstep(0.06, 0.32, h));
  c = mix(c, zenit, smoothstep(0.3, 0.75, h));
  // il sole è fuori dall'inquadratura, a sinistra e basso: quel lato è più dorato
  vec3 sole = normalize(vec3(-0.92, 0.1, 0.38));
  float s = max(dot(d, sole), 0.0);
  c += ${vec3("#ffb35c")} * (0.55 * pow(s, 3.0) + 0.6 * pow(s, 14.0)) * (1.0 - smoothstep(0.1, 0.5, h));
  // dal lato opposto un filo di rosa (la fascia di Venere)
  c = mix(c, ${vec3("#e9a6a0")}, 0.25 * smoothstep(0.2, 0.9, -d.x) * smoothstep(0.02, 0.1, h) * (1.0 - smoothstep(0.12, 0.3, h)));
  // nuvole sottili e allungate, illuminate da sotto, che scorrono piano
  vec2 q = d.xz / max(h + 0.12, 0.05);
  float n = fbm(q * vec2(0.55, 2.6) + vec2(uT * 0.03, 0.0));
  float nuv = smoothstep(0.52, 0.78, n) * smoothstep(0.03, 0.14, h) * (1.0 - smoothstep(0.32, 0.55, h));
  vec3 cn = mix(${vec3("#ffcf9a")}, ${vec3("#c98f8a")}, smoothstep(0.55, 0.85, n));
  c = mix(c, cn * (1.0 + 0.5 * pow(s, 4.0)), nuv * 0.75);
  return c;
}
`;

export const CieloFirenze: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const m = materialeCielo("fi-cielo", GLSL_CIELO, u);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1700, 48, 24), m);
    mesh.renderOrder = -10;
    mesh.frustumCulled = false;
    return { mesh, u };
  }, []);
  u.uT.value = t;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------------------------------------ colline

const GLSL_COLLINE = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm3(pm.xz * 0.02);
  gRuv = 1.0;
  // macchie di bosco e di ulivi
  return mix(${vec3("#58603c")}, ${vec3("#2f3d26")}, smoothstep(0.35, 0.7, n));
}
`;

export const Colline: React.FC = () => {
  const g = useMemo(() => {
    const g = new THREE.Group();
    const rnd = generatore(77);
    const mat = materiale({ nome: "fi-colline", glsl: GLSL_COLLINE, ruvido: 1, env: 0.05 });
    const creste = [
      { z: -1150, alt: 70, amp: 22, f: 0.004 },
      { z: -1350, alt: 98, amp: 34, f: 0.003 },
      { z: -1560, alt: 128, amp: 40, f: 0.0022 },
    ];
    for (const c of creste) {
      const ph = rnd() * 100;
      const pts: number[] = [];
      const idx: number[] = [];
      const N = 160;
      for (let i = 0; i <= N; i++) {
        const x = -1600 + (3200 * i) / N;
        const y = SUOLO_CITTA + c.alt + c.amp * (Math.sin(x * c.f + ph) * 0.6 + Math.sin(x * c.f * 2.7 + ph * 1.3) * 0.3 + Math.sin(x * c.f * 7.1 + ph) * 0.1);
        pts.push(x, y, c.z + Math.sin(x * 0.01 + ph) * 30, x, SUOLO_CITTA - 30, c.z + 120);
      }
      for (let i = 0; i < N; i++) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      g.add(m);
    }
    return g;
  }, []);
  return <primitive object={g} />;
};

// ------------------------------------------------------------------------------------------------ i tetti

const GLSL_MURI = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  // finestre in file, persiane verdi o marroni a volte chiuse
  float lato = abs(nm.x) > 0.5 ? pm.z : pm.x;
  float y = pm.y - ci.y;
  vec2 cel = vec2(lato / 4.6, (y - 2.0) / 4.9);
  vec2 f = fract(cel) - 0.5;
  float id = hh(floor(cel) + ci.xz);
  float fin = (1.0 - passo(0.15, abs(f.x))) * (1.0 - passo(0.24, abs(f.y))) * step(1.5, y) * step(abs(nm.y), 0.5);
  vec3 c = vec3(1.0) * (0.9 + 0.12 * fbm3(pm.xy * 0.3));
  // persiane verdi chiuse o finestre aperte (scure), mai nere del tutto
  vec3 vetro = mix(${vec3("#4b3f33")}, ${vec3("#5d6b4c")}, step(0.5, id));
  // ombra sotto la gronda e un po' di sporco in basso
  c *= 1.0 - 0.45 * smoothstep(0.82, 1.0, po.y);
  c *= 0.85 + 0.15 * smoothstep(0.0, 0.25, po.y);
  gRuv = 0.9;
  return mix(c, vetro, fin * 0.85);
}
`;

const GLSL_TETTI = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  // file di coppi lungo la pendenza: la direzione del colmo viene dalla normale
  vec2 giu = normalize(nm.xz + vec2(1e-4));
  vec2 colmo = vec2(-giu.y, giu.x);
  float x = dot(pm.xz, colmo) * 1.3;
  float fw = fwidth(x);
  float dorso = sin(6.2831 * x) * (1.0 - smoothstep(0.25, 0.6, fw));
  float id = hh(floor(vec2(x, dot(pm.xz, giu) * 1.5)) + ci.xz);
  gAlt = 0.04 * dorso;
  gRuv = 0.85;
  return vec3(1.0) * (0.86 + 0.14 * dorso) * (0.85 + 0.3 * id * (1.0 - smoothstep(0.25, 0.6, fw)));
}
`;

const muriColori = ["#ead8b4", "#e3c48c", "#efdfb8", "#e2b99a", "#f0e6d2", "#d9b070", "#e8cfa0", "#d6a585"];
const tettiColori = ["#b45f3a", "#a3532f", "#c27048", "#9a5a42", "#b86c45", "#a8654a", "#c47b56"];

/** Il mare di tetti: case di 3-6 piani dall'Oltrarno fino ai colli, tranne dove ci sono Duomo, campanile e Palazzo Vecchio. */
export const Tetti: React.FC<{ vuoti: { x: number; z: number; r: number }[] }> = ({ vuoti }) => {
  const { muri, tetti } = useMemo(() => {
    const rnd = generatore(1504);
    type Casa = { x: number; z: number; w: number; d: number; h: number; yaw: number; cm: THREE.Color; ct: THREE.Color; falda: number };
    const case_: Casa[] = [];
    for (let z = -70; z > -1150; ) {
      const passo = 15 + Math.max(0, -z - 100) * 0.012;
      const xr = 0.23 * (64 - z) + 40;
      for (let x = -xr + rnd() * passo; x < xr; x += passo * (0.85 + rnd() * 0.3)) {
        const zz = z + (rnd() - 0.5) * passo * 0.5;
        if (vuoti.some((v) => Math.hypot(x - v.x, zz - v.z) < v.r)) continue;
        const w = passo * (0.75 + rnd() * 0.35);
        const d = passo * (0.7 + rnd() * 0.4);
        const piani = 3 + Math.floor(rnd() * 3.3);
        case_.push({
          x,
          z: zz,
          w,
          d,
          h: 4.9 * piani + 1.5 + rnd() * 2,
          yaw: (rnd() < 0.5 ? 0 : Math.PI / 2) + (rnd() - 0.5) * 0.16,
          cm: new THREE.Color(muriColori[Math.floor(rnd() * muriColori.length)]),
          ct: new THREE.Color(tettiColori[Math.floor(rnd() * tettiColori.length)]),
          falda: 2.6 + rnd() * 2.0,
        });
      }
      z -= passo;
    }
    const gMuro = new THREE.BoxGeometry(1, 1, 1);
    gMuro.translate(0, 0.5, 0);
    // tetto a capanna: prisma con il colmo lungo x, un po' più largo del muro (gronda)
    const gTetto = new THREE.BufferGeometry();
    const v = [
      // falda +z
      -0.5, 0, 0.5, 0.5, 0, 0.5, 0.5, 1, 0, -0.5, 0, 0.5, 0.5, 1, 0, -0.5, 1, 0,
      // falda −z
      0.5, 0, -0.5, -0.5, 0, -0.5, -0.5, 1, 0, 0.5, 0, -0.5, -0.5, 1, 0, 0.5, 1, 0,
      // timpani
      -0.5, 0, -0.5, -0.5, 0, 0.5, -0.5, 1, 0, 0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 1, 0,
    ];
    gTetto.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    gTetto.computeVertexNormals();
    const mMuri = materiale({ nome: "fi-muri", glsl: GLSL_MURI, ruvido: 0.9, env: 0.15 });
    const mTetti = materiale({ nome: "fi-tetti", glsl: GLSL_TETTI, ruvido: 0.85, env: 0.15 });
    const muri = new THREE.InstancedMesh(gMuro, mMuri, case_.length);
    const tetti = new THREE.InstancedMesh(gTetto, mTetti, case_.length);
    const o = new THREE.Object3D();
    case_.forEach((c, i) => {
      o.position.set(c.x, SUOLO_CITTA, c.z);
      o.rotation.set(0, c.yaw, 0);
      o.scale.set(c.w, c.h, c.d);
      o.updateMatrix();
      muri.setMatrixAt(i, o.matrix);
      muri.setColorAt(i, c.cm);
      o.position.set(c.x, SUOLO_CITTA + c.h, c.z);
      o.scale.set(c.w + 1.6, c.falda, c.d + 1.6);
      o.updateMatrix();
      tetti.setMatrixAt(i, o.matrix);
      tetti.setColorAt(i, c.ct);
    });
    muri.frustumCulled = false;
    tetti.frustumCulled = false;
    return { muri, tetti };
  }, [vuoti]);
  return (
    <>
      <primitive object={muri} />
      <primitive object={tetti} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------ foschia

const FOSCHIA_FRAG = /* glsl */ `
uniform float uT; uniform vec3 uColore; uniform float uForza; uniform float uSeme;
varying vec2 vUv;
${RUMORE}
void main() {
  vec2 q = vUv * vec2(9.0, 1.4) + vec2(uT * 0.06 + uSeme, uSeme * 0.3);
  float n = fbm(q + vec2(fbm(q * 1.7 + uT * 0.04), 0.0));
  float basso = smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.0, 0.18, vUv.y);
  float lati = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
  float a = smoothstep(0.32, 0.75, n) * basso * lati * uForza;
  gl_FragColor = vec4(uColore, a);
}
`;

/** Un velo di foschia (piano verticale trasparente) che scorre piano. */
export const Velo: React.FC<{ t: number; pos: [number, number, number]; dim: [number, number]; colore: string; forza: number; seme: number }> = ({ t, pos, dim, colore, forza, seme }) => {
  const { mesh, u } = useMemo(() => {
    const u = { uT: { value: 0 }, uColore: { value: new THREE.Color(colore) }, uForza: { value: forza }, uSeme: { value: seme } };
    const m = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: FOSCHIA_FRAG,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(dim[0], dim[1]), m);
    mesh.position.set(...pos);
    return { mesh, u };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [colore, forza, seme, dim[0], dim[1], pos[0], pos[1], pos[2]]);
  u.uT.value = t;
  return <primitive object={mesh} />;
};
