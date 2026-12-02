// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Gli storni sopra il Colosseo: pochi uccelli a "V" netta (il segno che tutti leggono come uccello), in un gruppo
// largo che gira piano nel cielo; ognuno batte le ali con il suo ritmo. Niente nuvola fitta (sembrava una macchia).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";

/** Una "V" di due tratti nel piano XY; aAla = 0 al centro, 1 sulle punte (sono le punte che si alzano e si abbassano). */
export const geometriaV = (spessore = 0.075) => {
  const pos: number[] = [];
  const ala: number[] = [];
  const idx: number[] = [];
  const sp = spessore; // mezzo spessore del tratto
  for (const verso of [-1, 1]) {
    // ala curva: tre punti (spalla, gomito, punta)
    const punti: [number, number, number][] = [
      [0, 0, 0],
      [verso * 0.26, 0.12, 0.55],
      [verso * 0.55, 0.06, 1],
    ];
    const base = pos.length / 3;
    punti.forEach(([x, y, a], i) => {
      const s = sp * (1 - 0.55 * (i / 2));
      pos.push(x, y + s, 0, x, y - s, 0);
      ala.push(a, a);
    });
    for (let i = 0; i < 2; i++) {
      const k = base + i * 2;
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aAla", new THREE.Float32BufferAttribute(ala, 1));
  g.setIndex(idx);
  return g;
};

const VERT = /* glsl */ `
attribute float aAla;
attribute float aFase;
uniform float uT;
void main() {
  vec3 p = position;
  float batti = sin(uT * 34.0 + aFase);          // circa 5,4 battiti al secondo
  p.y += aAla * (0.32 * batti - 0.05);
  p.x *= 1.0 - 0.12 * aAla * max(batti, 0.0);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
}`;
const FRAG = /* glsl */ `
uniform vec3 uColore;
void main() { gl_FragColor = vec4(uColore, 1.0); }`;

/** n uccelli a "V" (InstancedMesh) con la fase del battito per ognuno: il chiamante mette le matrici e uT. */
export const creaUccelliV = (fasi: number[], colore: string, spessore = 0.075) => {
  const g = geometriaV(spessore);
  g.setAttribute("aFase", new THREE.InstancedBufferAttribute(Float32Array.from(fasi), 1));
  const u = { uT: { value: 0 }, uColore: { value: new THREE.Color(colore) } };
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide });
  const mesh = new THREE.InstancedMesh(g, m, fasi.length);
  mesh.frustumCulled = false;
  return { mesh, u };
};

type Storno = { x: number; y: number; z: number; r: number; v: number; f: number; s: number };

export const Storni: React.FC<{ t: number; n?: number; centro: [number, number, number]; colore?: string }> = ({ t, n = 28, centro, colore = "#241a17" }) => {
  const { mesh, dati, u } = useMemo(() => {
    const rnd = generatore(1871);
    const dati: Storno[] = Array.from({ length: n }, () => ({
      x: (rnd() - 0.5) * 46,
      y: (rnd() - 0.5) * 14,
      z: (rnd() - 0.5) * 10,
      r: 1.5 + rnd() * 2.5,
      v: 0.9 + rnd() * 0.8,
      f: rnd() * 6.28,
      s: 2.7 + rnd() * 1.1,
    }));
    const { mesh, u } = creaUccelliV(dati.map((d) => d.f), colore);
    return { mesh, dati, u };
  }, [n, colore]);

  useLayoutEffect(() => {
    u.uT.value = t;
    const o = new THREE.Object3D();
    dati.forEach((d, i) => {
      // ognuno fa un piccolo giro su sé stesso, tutto il gruppo scivola piano
      const a = t * d.v + d.f;
      o.position.set(centro[0] + d.x + Math.cos(a) * d.r + 3 * Math.sin(t * 0.6), centro[1] + d.y + Math.sin(a * 1.3) * d.r * 0.4, centro[2] + d.z);
      // inclinati nel verso in cui girano
      o.rotation.set(0, 0, Math.sin(a) * 0.35);
      o.scale.setScalar(d.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [t, dati, mesh, u, centro]);

  return <primitive object={mesh} />;
};
