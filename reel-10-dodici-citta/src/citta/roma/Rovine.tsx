// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Rovine sulla strada verso il Colosseo: una colonna scanalata spezzata in cima, rocchi caduti per terra e un
// capitello. Marmo bianco consumato dal tempo. Servono a dare profondità ai lati di Bino.
import React, { useMemo } from "react";
import * as THREE from "three";
import { materiale, vec3 } from "../firenze/procedurale";
import { SUOLO } from "./Strada";

const GLSL_MARMO_ANTICO = /* glsl */ `
uniform float uRotto; // 1 = la cima è spezzata
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float a = atan(po.z, po.x);
  float r = length(po.xz);
  // spezzata in cima: un bordo irregolare
  float rottura = 0.5 - 0.22 * fbm(vec2(a * 2.0, ci.x));
  if (uRotto > 0.5 && po.y > rottura) { gAlfa = 0.0; return vec3(0.0); }
  // scanalature (24) sul fusto
  float sc = 0.5 + 0.5 * cos(a * 24.0);
  gAlt = gl_FrontFacing ? -0.08 * pow(sc, 3.0) * step(0.8, r) : 0.0;
  float n = fbm(vec2(a * 3.0, po.y * 2.0) + ci.xz);
  float sporco = smoothstep(0.45, 0.8, fbm(vec2(a * 6.0, po.y * 0.8) + 7.0));
  vec3 c = mix(${vec3("#e7dfd0")}, ${vec3("#b9ad98")}, n * 0.7);
  c = mix(c, c * 0.6, sporco * 0.6);
  c *= 0.85 + 0.15 * smoothstep(-0.5, 0.0, po.y);
  gRuv = 0.75;
  return gl_FrontFacing ? c : c * 0.55;
}
`;

export const Rovine: React.FC = () => {
  const g = useMemo(() => {
    const g = new THREE.Group();
    const intero = materiale({ nome: "ro-marmo-antico", glsl: GLSL_MARMO_ANTICO, uniforms: { uRotto: { value: 0 } }, ruvido: 0.75, env: 0.2, doppio: true });
    const rotto = materiale({ nome: "ro-marmo-antico-rotto", glsl: GLSL_MARMO_ANTICO, uniforms: { uRotto: { value: 1 } }, ruvido: 0.75, env: 0.2, doppio: true });
    const fusto = new THREE.CylinderGeometry(1, 1.06, 1, 40, 1, true);
    const metti = (m: THREE.Mesh, x: number, y: number, z: number, sx: number, sy: number, sz: number, rx = 0, ry = 0, rz = 0) => {
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    // a sinistra: la colonna in piedi su un basamento, spezzata in cima
    metti(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), intero), -15, SUOLO + 0.9, -27, 4.0, 1.8, 4.0);
    metti(new THREE.Mesh(fusto, rotto), -15, SUOLO + 1.8 + 9, -27, 1.45, 18, 1.45);
    // un capitello caduto ai suoi piedi
    metti(new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.3, 1.6, 24), intero), -11.5, SUOLO + 0.8, -22, 1, 1, 1, 0.2, 0.3, 0.1);
    // a destra: due rocchi caduti e un mozzicone
    metti(new THREE.Mesh(fusto, intero), 14.5, SUOLO + 1.3, -21, 1.3, 4.2, 1.3, 0, 0.6, Math.PI / 2);
    metti(new THREE.Mesh(fusto, intero), 19.5, SUOLO + 1.3, -30, 1.3, 3.4, 1.3, 0, -0.4, Math.PI / 2);
    metti(new THREE.Mesh(fusto, rotto), 16.5, SUOLO + 3.0, -38, 1.4, 6, 1.4);
    return g;
  }, []);
  return <primitive object={g} />;
};
