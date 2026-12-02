// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La terrazza da cui Bino guarda Firenze: lastre di pietra serena, la balaustra con le colonnine, e sotto il pendio
// con pini e cipressi che scende verso l'Oltrarno.
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materiale, vec3 } from "./procedurale";
import { SUOLO_CITTA } from "./Paesaggio";

export const Z_BALAUSTRA = -6.5;

const GLSL_LASTRE = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  vec2 q = pm.xz;
  float riga = floor(q.y / 2.1);
  vec2 b = vec2(q.x / 3.3 + 0.37 * riga, q.y / 2.1);
  vec2 id = floor(b);
  vec2 f = fract(b);
  float j = hh(id);
  float fuga = 1.0 - passo(0.018, min(min(f.x, 1.0 - f.x) * 3.3, min(f.y, 1.0 - f.y) * 2.1) / 2.1);
  float n = fbm(q * 0.9 + j * 10.0);
  float macchie = smoothstep(0.55, 0.8, fbm3(q * 0.25 + 3.0));
  vec3 c = mix(${vec3("#8f8d83")}, ${vec3("#a29c8c")}, j) * (0.86 + 0.22 * n);
  c = mix(c, ${vec3("#6e6a5e")}, macchie * 0.35);
  // l'usura lucida dove si cammina
  gRuv = 0.82 - 0.2 * (1.0 - macchie) * smoothstep(0.4, 0.7, n);
  gAlt = -0.05 * fuga + 0.012 * n;
  return mix(c, ${vec3("#2f2c27")}, fuga);
}
`;

const GLSL_SERENA = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm3(pm.xy * 1.3 + pm.z * 0.7);
  float lic = smoothstep(0.6, 0.85, fbm3(pm.xz * 0.5 + pm.y * 0.8));
  vec3 c = ${vec3("#8c8b82")} * (0.85 + 0.25 * n);
  c = mix(c, ${vec3("#6c6a58")}, lic * 0.4);
  gRuv = 0.85;
  gAlt = 0.01 * n;
  return c;
}
`;

const GLSL_CHIOME = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm3(pm.xy * 1.2 + pm.z);
  gRuv = 1.0;
  gAlt = 0.4 * n;
  return vec3(1.0) * (0.7 + 0.5 * n);
}
`;

/** I pilastrini della balaustra sono a x = 4,6 + 9,2 k. */
const vicinoPilastro = (x: number) => {
  const m = (((x - 4.6) % 9.2) + 9.2) % 9.2;
  return Math.min(m, 9.2 - m) < 0.95;
};

/** Profilo della colonnina (raggio, altezza), da 0 a 1 in altezza. */
const profiloColonnina = () => {
  const p: [number, number][] = [
    [0.0, 0.0],
    [0.36, 0.0],
    [0.36, 0.07],
    [0.27, 0.1],
    [0.22, 0.16],
    [0.31, 0.3],
    [0.37, 0.42],
    [0.33, 0.55],
    [0.2, 0.7],
    [0.15, 0.78],
    [0.22, 0.83],
    [0.15, 0.87],
    [0.3, 0.93],
    [0.34, 1.0],
    [0.0, 1.0],
  ];
  return p.map(([r, h]) => new THREE.Vector2(r, h));
};

export const Terrazza: React.FC = () => {
  const g = useMemo(() => {
    const g = new THREE.Group();
    // pavimento
    const pav = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), materiale({ nome: "fi-lastre", glsl: GLSL_LASTRE, ruvido: 0.8, env: 0.2 }));
    pav.rotation.x = -Math.PI / 2;
    pav.position.set(0, -8.5, Z_BALAUSTRA + 45 - 0.8);
    pav.receiveShadow = true;
    g.add(pav);

    // balaustra: zoccolo, colonnine, corrimano, pilastrini
    const serena = materiale({ nome: "fi-serena", glsl: GLSL_SERENA, ruvido: 0.85, env: 0.2 });
    const L = 150;
    const zoccolo = new THREE.Mesh(new THREE.BoxGeometry(L, 0.7, 1.5), serena);
    zoccolo.position.set(0, -8.5 + 0.35, Z_BALAUSTRA);
    const corrimano = new THREE.Mesh(new THREE.BoxGeometry(L, 0.55, 1.7), serena);
    corrimano.position.set(0, -8.5 + 0.7 + 2.3 + 0.27, Z_BALAUSTRA);
    for (const m of [zoccolo, corrimano]) {
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    const geoC = new THREE.LatheGeometry(profiloColonnina(), 14);
    const passo = 1.15;
    const n = Math.floor(L / passo);
    const col = new THREE.InstancedMesh(geoC, serena, n);
    const o = new THREE.Object3D();
    let k = 0;
    for (let i = 0; i < n; i++) {
      const x = -L / 2 + (i + 0.5) * passo;
      if (vicinoPilastro(x)) continue; // spazio per i pilastrini
      o.position.set(x, -8.5 + 0.7, Z_BALAUSTRA);
      o.scale.set(1, 2.3, 1);
      o.updateMatrix();
      col.setMatrixAt(k++, o.matrix);
    }
    col.count = k;
    col.castShadow = true;
    col.receiveShadow = true;
    g.add(col);
    for (let x = 4.6 - 9.2 * 8; x < L / 2; x += 9.2) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.0, 2.4, 1.3), serena);
      p.position.set(x, -8.5 + 0.7 + 1.2, Z_BALAUSTRA);
      p.castShadow = true;
      p.receiveShadow = true;
      g.add(p);
    }

    // il pendio sotto la terrazza (da y -10 a z -8 fino alla città a z -62), con pini a ombrello e cipressi:
    // da qui si vedono solo le punte dei cipressi più vicini, dietro la balaustra
    const zA = Z_BALAUSTRA - 1.5;
    const zB = -62;
    const yA = -10;
    const pendenza = (yA - SUOLO_CITTA) / (zA - zB);
    const pendio = new THREE.Mesh(new THREE.PlaneGeometry(420, Math.hypot(zA - zB, yA - SUOLO_CITTA)), new THREE.MeshStandardMaterial({ color: "#2c3320", roughness: 1, side: THREE.DoubleSide }));
    pendio.position.set(0, (yA + SUOLO_CITTA) / 2, (zA + zB) / 2);
    pendio.rotation.x = -Math.PI / 2 - Math.atan(pendenza);
    g.add(pendio);
    const rnd = generatore(31);
    const chioma = new THREE.SphereGeometry(1, 10, 8);
    const N = 220;
    const alberi = new THREE.InstancedMesh(chioma, materiale({ nome: "fi-chiome", glsl: GLSL_CHIOME, ruvido: 1, env: 0.1 }), N);
    for (let i = 0; i < N; i++) {
      const x = (rnd() - 0.5) * 240;
      const z = zA - 4 - rnd() * 40;
      const y = yA - (zA - z) * pendenza;
      const cipresso = rnd() < 0.45;
      const h = cipresso ? 6.5 + rnd() * 3.5 : 2 + rnd() * 0.8;
      o.position.set(x, y + h * (cipresso ? 0.95 : 4), z);
      o.rotation.set(0, rnd() * 6, 0);
      if (cipresso) o.scale.set(1.1 + rnd() * 0.4, h, 1.1 + rnd() * 0.4);
      else o.scale.set(4.5 + rnd() * 2.5, h, 4.5 + rnd() * 2.5);
      o.updateMatrix();
      alberi.setMatrixAt(i, o.matrix);
      alberi.setColorAt(i, new THREE.Color(cipresso ? "#26361f" : "#3b4b28").multiplyScalar(0.8 + rnd() * 0.4));
    }
    g.add(alberi);
    return g;
  }, []);
  return <primitive object={g} />;
};

