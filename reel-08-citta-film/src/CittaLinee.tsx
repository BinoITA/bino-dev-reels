// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La stessa città vista "da dentro": solo gli spigoli dei palazzi, il fiume e i lampioni, in verde su nero.
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { FIUME_MEZZA_LARGHEZZA, fiumeX, generaCitta } from "./pianta";

const VERDE = new THREE.Color("#3FE08F");

export const CittaLinee: React.FC<{
  seme: number;
  camera: { pos: [number, number, number]; guarda: [number, number, number]; fov: number };
}> = ({ seme, camera }) => {
  const { camera: cam } = useThree();
  const dati = useMemo(() => generaCitta(seme), [seme]);

  useLayoutEffect(() => {
    const c = cam as THREE.PerspectiveCamera;
    c.position.set(...camera.pos);
    c.fov = camera.fov;
    c.near = 2;
    c.far = 6000;
    c.lookAt(...camera.guarda);
    c.updateProjectionMatrix();
  }, [cam, camera]);

  // i 12 spigoli di ogni blocco, tutti in un'unica geometria
  const spigoli = useMemo(() => {
    const v: number[] = [];
    for (const p of dati.pezzi) {
      const x0 = p.x - p.w / 2;
      const x1 = p.x + p.w / 2;
      const z0 = p.z - p.d / 2;
      const z1 = p.z + p.d / 2;
      const y0 = p.y;
      const y1 = p.y + p.h;
      const c = [
        [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
        [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1],
      ];
      const lati = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      for (const [a, b] of lati) v.push(...c[a], ...c[b]);
    }
    // argini del fiume
    for (const lato of [-1, 1]) {
      for (let z = 260; z > -2900; z -= 10) {
        v.push(fiumeX(z, seme) + lato * FIUME_MEZZA_LARGHEZZA, 0.3, z, fiumeX(z - 10, seme) + lato * FIUME_MEZZA_LARGHEZZA, 0.3, z - 10);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, [dati, seme]);

  const punti = useMemo(() => {
    const v = dati.luci.filter((l) => l.tipo !== "rosso").flatMap((l) => [l.x, l.y, l.z]);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    return g;
  }, [dati]);

  return (
    <>
      <color attach="background" args={["#020604"]} />
      <fog attach="fog" args={["#020604", 300, 3200]} />
      <lineSegments geometry={spigoli}>
        <lineBasicMaterial color={VERDE.clone().multiplyScalar(1.3)} transparent opacity={0.55} toneMapped={false} />
      </lineSegments>
      <points geometry={punti}>
        <pointsMaterial color={VERDE.clone().multiplyScalar(1.6)} size={2.2} sizeAttenuation={false} toneMapped={false} />
      </points>
    </>
  );
};
