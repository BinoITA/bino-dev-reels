// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Una palma delle Canarie (quelle delle piazze di Palermo): tronco con le cicatrici delle foglie a rombi,
// chioma di foglie pennate che si piegano verso il basso e ondeggiano nel vento caldo della sera.
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materiale } from "../napoli/attrezzi";

const GLSL_TRONCO = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // uv.x attorno, uv.y lungo il tronco: cicatrici a rombi
  vec2 g = vec2(uv.x * 9.0, uv.y * 34.0);
  g.x += 0.5 * mod(floor(g.y), 2.0);
  vec2 f = fract(g) - 0.5;
  float rombo = abs(f.x) + abs(f.y);
  float scaglia = smoothstep(0.5, 0.36, rombo);
  vec3 col = mix(vec3(0.08, 0.05, 0.03), vec3(0.26, 0.17, 0.1), scaglia) * (0.8 + 0.35 * n_h(floor(g)));
  gAlt = 0.12 * scaglia;
  gRuvido = 0.9;
  return col;
}`;

const GLSL_FOGLIA = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // uv.x di traverso (0,5 = nervatura), uv.y dalla base alla punta: foglioline a spina di pesce
  float u = abs(uv.x - 0.5) * 2.0;
  float lun = 1.0 - smoothstep(0.82, 1.0, uv.y) * 0.6;
  float spina = fract(uv.y * 38.0 - u * 2.4);
  float fogliolina = step(spina, 0.42) * step(u, lun) * step(0.04, uv.y);
  float nervo = step(u, 0.06);
  if (fogliolina + nervo < 0.5) discard;
  vec3 col = mix(vec3(0.05, 0.1, 0.03), vec3(0.14, 0.22, 0.06), uv.y * 0.7 + 0.3 * n_h(vec2(floor(uv.y * 38.0), 1.0)));
  col = mix(col, vec3(0.2, 0.16, 0.07), nervo);
  gRuvido = 0.6;
  return col;
}`;

type Fronda = { geo: THREE.BufferGeometry; az: number; fase: number };

/** Una foglia: un nastro lungo L che parte inclinato di el0 e si piega verso il basso. */
const nastro = (L: number, el0: number, piega: number, largo: number, passi = 18) => {
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  let x = 0;
  let y = 0;
  for (let i = 0; i <= passi; i++) {
    const s = i / passi;
    const el = el0 - piega * s * s;
    if (i > 0) {
      x += (Math.cos(el) * L) / passi;
      y += (Math.sin(el) * L) / passi;
    }
    const w = largo * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.15 + 0.08)), 0.6) * (1 - 0.35 * s);
    // la foglia è un po' a V (le foglioline salgono dai lati)
    pos.push(x, y + w * 0.25, -w, x, y + w * 0.25, w);
    uv.push(0, s, 1, s);
    if (i < passi) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

export const Palma: React.FC<{ pos: [number, number, number]; alta: number; seme: number; scala?: number; t: number; vento?: number }> = ({ pos, alta, seme, scala = 1, t, vento = 1 }) => {
  const parti = useMemo(() => {
    const rnd = generatore(seme);
    const tronco = materiale("palermo-tronco", GLSL_TRONCO, { roughness: 0.9 });
    const foglia = materiale("palermo-foglia", GLSL_FOGLIA, { roughness: 0.6, side: THREE.DoubleSide });
    // tronco leggermente curvo
    const curva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.6 * (rnd() - 0.5), alta * 0.35, 0),
      new THREE.Vector3(1.2 * (rnd() - 0.5) + 0.4, alta * 0.7, 0),
      new THREE.Vector3(0.6, alta, 0),
    ]);
    const gTronco = new THREE.TubeGeometry(curva, 24, 0.85, 14, false);
    const cima = curva.getPoint(1);
    const fronde: Fronda[] = [];
    const n = 26;
    for (let i = 0; i < n; i++) {
      const strato = i % 3;
      const el0 = [0.95, 0.45, -0.05][strato] + (rnd() - 0.5) * 0.3;
      const L = 8.5 + rnd() * 2.5 - strato * 0.5;
      fronde.push({ geo: nastro(L, el0, 1.6 + rnd() * 0.8 + strato * 0.3, 1.25 + rnd() * 0.3), az: (i / n) * Math.PI * 2 + rnd() * 0.25, fase: rnd() * 6.28 });
    }
    return { tronco, foglia, gTronco, cima, fronde };
  }, [alta, seme]);
  const raffica = 0.5 + 0.5 * Math.sin(t * 1.3 + seme);
  return (
    <group position={pos} scale={scala}>
      <mesh geometry={parti.gTronco} material={parti.tronco.mat} castShadow receiveShadow />
      <group position={parti.cima} rotation={[0, 0, 0.04 * vento * Math.sin(t * 2.1 + seme)]}>
        {parti.fronde.map((f, i) => (
          <group key={i} rotation={[0, f.az, 0]}>
            <mesh geometry={f.geo} material={parti.foglia.mat} rotation={[0, 0, vento * (0.05 + 0.05 * raffica) * Math.sin(t * 3.4 + f.fase)]} castShadow />
          </group>
        ))}
        {/* il ciuffo dei datteri/fibre al centro della chioma */}
        <mesh material={parti.tronco.mat} position={[0, -0.6, 0]}>
          <sphereGeometry args={[1.4, 16, 12]} />
        </mesh>
      </group>
    </group>
  );
};
