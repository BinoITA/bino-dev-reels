// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Una cassetta di legno del mercato (Ballarò, Vucciria) piena di limoni e qualche arancia rossa, con due foglie:
// sta davanti a destra, sulle balàte, e riempie il primo piano.
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materiale } from "../napoli/attrezzi";

const GLSL_LEGNO = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // venature lungo le assi, qualche nodo, legno chiaro di cassetta un po' ingrigito
  vec2 q = abs(nm.x) > 0.5 ? pl.zy : pl.xy;
  float ven = n_f(vec2(q.x * 1.2, q.y * 14.0));
  vec3 col = mix(vec3(0.32, 0.2, 0.1), vec3(0.55, 0.38, 0.2), ven);
  col *= 0.8 + 0.25 * n_v(q * 3.0);
  gAlt = 0.015 * ven;
  gRuvido = 0.8;
  return col;
}`;

const GLSL_BUCCIA = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // la buccia degli agrumi: pori fitti, un po' di lucido; il colore viene da ogni frutto
  vec3 v = n_vor(uv * vec2(60.0, 30.0));
  float poro = smoothstep(0.0, 0.25, v.x);
  vec3 col = gBase * (0.82 + 0.22 * poro) * (0.9 + 0.15 * n_v(uv * 8.0));
  gAlt = 0.01 * poro;
  gRuvido = 0.38;
  return col;
}`;

export const Cassetta: React.FC<{ pos: [number, number, number]; rot: number }> = ({ pos, rot }) => {
  const parti = useMemo(() => {
    const legno = materiale("palermo-cassetta", GLSL_LEGNO, { roughness: 0.8 });
    const buccia = materiale("palermo-agrumi", GLSL_BUCCIA, { roughness: 0.4, envMapIntensity: 0.5 });
    const foglia = new THREE.MeshStandardMaterial({ color: "#1f4a17", roughness: 0.5, side: THREE.DoubleSide });
    // la cassetta: 6 × 2,2 × 4,4, assi con le fessure
    const L = 6;
    const P = 4.4;
    const assi: { p: [number, number, number]; s: [number, number, number] }[] = [];
    assi.push({ p: [0, 0.12, 0], s: [L, 0.24, P] });
    for (const yy of [0.55, 1.45]) {
      assi.push({ p: [0, yy, P / 2 - 0.1], s: [L, 0.7, 0.2] });
      assi.push({ p: [0, yy, -P / 2 + 0.1], s: [L, 0.7, 0.2] });
      assi.push({ p: [L / 2 - 0.1, yy, 0], s: [0.2, 0.7, P] });
      assi.push({ p: [-L / 2 + 0.1, yy, 0], s: [0.2, 0.7, P] });
    }
    // i frutti: un mucchio che sale verso il centro
    const rnd = generatore(42);
    const frutti: { p: THREE.Vector3; s: THREE.Vector3; r: THREE.Euler; c: THREE.Color }[] = [];
    const g = new THREE.SphereGeometry(1, 28, 20);
    for (let i = 0; i < 300 && frutti.length < 34; i++) {
      const x = (rnd() - 0.5) * (L - 1.0);
      const z = (rnd() - 0.5) * (P - 1.0);
      const arancia = rnd() < 0.22;
      const r = arancia ? 0.62 + rnd() * 0.08 : 0.5 + rnd() * 0.08;
      const cupola = 1 - (x * x) / ((L / 2) * (L / 2)) - (z * z) / ((P / 2) * (P / 2));
      const y = 1.5 + 0.9 * Math.max(0, cupola) + rnd() * 0.2;
      if (frutti.some((f) => f.p.distanceTo(new THREE.Vector3(x, y, z)) < r + 0.45)) continue;
      const c = arancia ? new THREE.Color().setHSL(0.03 + rnd() * 0.02, 0.85, 0.32 + rnd() * 0.06) : new THREE.Color().setHSL(0.13 + rnd() * 0.025, 0.9, 0.42 + rnd() * 0.08);
      // i limoni sono allungati, le arance tonde
      const s = arancia ? new THREE.Vector3(r, r * 0.95, r) : new THREE.Vector3(r * 1.25, r, r);
      frutti.push({ p: new THREE.Vector3(x, y, z), s, r: new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3), c });
    }
    const mFrutti = new THREE.InstancedMesh(g, buccia.mat, frutti.length);
    const o = new THREE.Object3D();
    frutti.forEach((f, i) => {
      o.position.copy(f.p);
      o.scale.copy(f.s);
      o.rotation.copy(f.r);
      o.updateMatrix();
      mFrutti.setMatrixAt(i, o.matrix);
      mFrutti.setColorAt(i, f.c);
    });
    mFrutti.castShadow = true;
    mFrutti.receiveShadow = true;
    // due foglie di limone
    const gFoglia = new THREE.SphereGeometry(1, 12, 8);
    return { legno, assi, mFrutti, foglia, gFoglia };
  }, []);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      {parti.assi.map((a, i) => (
        <mesh key={i} material={parti.legno.mat} position={a.p} castShadow receiveShadow>
          <boxGeometry args={a.s} />
        </mesh>
      ))}
      <primitive object={parti.mFrutti} />
      <mesh geometry={parti.gFoglia} material={parti.foglia} position={[-1.2, 2.75, 0.6]} rotation={[0.4, 0.6, 0.3]} scale={[0.9, 0.06, 0.35]} />
      <mesh geometry={parti.gFoglia} material={parti.foglia} position={[1.4, 2.6, 0.9]} rotation={[-0.3, -0.8, -0.2]} scale={[0.8, 0.06, 0.3]} />
    </group>
  );
};
