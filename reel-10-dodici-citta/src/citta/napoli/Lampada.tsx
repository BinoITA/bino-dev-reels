// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La lampada a campana della pizzeria, in alto a sinistra: smalto verde fuori, bianco dentro, la lampadina accesa
// e un cono di luce appena visibile dove la farina luccica. Oscilla appena (qualcuno ha aperto la porta).
import React, { useMemo } from "react";
import * as THREE from "three";
import { aSchermo, luminoso } from "./attrezzi";
import { ALTO_NAPOLI } from "./Forno";

const Z_LAMPADA = -8;
const punto = aSchermo(205, 150, Z_LAMPADA, 0.84, ALTO_NAPOLI);

const GLSL_CONO = /* glsl */ `
vec4 colore(vec3 pm, vec2 uv, float t) {
  // uv.y: 1 in cima (sotto la lampada), 0 in fondo
  float giu = 1.0 - uv.y;
  float bordo = 1.0 - abs(uv.x - 0.5) * 2.0;
  float a = 0.07 * pow(clamp(uv.y, 0.0, 1.0), 1.4) * smoothstep(0.0, 0.6, bordo) * (0.85 + 0.15 * n_v(vec2(uv.x * 6.0, giu * 3.0 - t * 0.2)));
  return vec4(vec3(1.0, 0.78, 0.5) * a, a);
}`;

export const Lampada: React.FC<{ t: number }> = ({ t }) => {
  const parti = useMemo(() => {
    const smalto = new THREE.MeshStandardMaterial({ color: "#16382a", roughness: 0.25, metalness: 0.1, envMapIntensity: 0.6 });
    const dentro = new THREE.MeshStandardMaterial({ color: "#f3ead8", roughness: 0.5, side: THREE.BackSide, emissive: "#ffcf8a", emissiveIntensity: 0.6 });
    const filo = new THREE.MeshStandardMaterial({ color: "#111", roughness: 0.6 });
    const lampadina = new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.2, 2.2), toneMapped: false });
    const cono = luminoso(GLSL_CONO, { additivo: true, lato: THREE.DoubleSide });
    return { smalto, dentro, filo, lampadina, cono };
  }, []);
  parti.cono.u.uT.value = t;
  const dondola = 0.035 * Math.sin(t * 1.7) + 0.015 * Math.sin(t * 3.1);
  return (
    <group position={[punto.x, punto.y + 30, punto.z]} rotation={[0, 0, dondola]}>
      <group position={[0, -30, 0]}>
        <mesh material={parti.filo} position={[0, 15.5, 0]}>
          <cylinderGeometry args={[0.07, 0.07, 30, 6]} />
        </mesh>
        <mesh material={parti.smalto} position={[0, 0.6, 0]} castShadow>
          <cylinderGeometry args={[0.55, 2.6, 1.9, 40, 1, true]} />
        </mesh>
        <mesh material={parti.dentro} position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.55, 2.6, 1.9, 40, 1, true]} />
        </mesh>
        <mesh material={parti.smalto} position={[0, 1.65, 0]}>
          <cylinderGeometry args={[0.35, 0.55, 0.4, 20]} />
        </mesh>
        <mesh material={parti.lampadina} position={[0, -0.1, 0]}>
          <sphereGeometry args={[0.62, 24, 16]} />
        </mesh>
        {/* il cono di luce nella polvere */}
        <mesh material={parti.cono.mat} position={[0, -12, 0]}>
          <cylinderGeometry args={[2.4, 11, 23, 40, 1, true]} />
        </mesh>
        <pointLight position={[0, -1.2, 0]} intensity={70} distance={50} decay={2} color="#ffc98a" />
      </group>
    </group>
  );
};
