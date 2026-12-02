// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il primo piano della terrazza: un grande vaso di cotto con gli iris viola (il giaggiolo di Firenze: il Giardino
// dell'Iris è proprio accanto al Piazzale Michelangelo) e un vaso di gerani rossi. Sono vicini alla camera, quindi
// la profondità di campo li sfoca: riempiono gli angoli in basso senza coprire Bino e il nome. Le foglie ondeggiano.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materiale, vec3 } from "./procedurale";

const GLSL_COTTO = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm(pm.xy * 1.5 + pm.z);
  float fasce = linea(fract(po.y * 2.2) - 0.5, 0.06);
  gRuv = 0.85;
  gAlt = 0.03 * n - 0.02 * fasce;
  vec3 c = mix(${vec3("#b5603a")}, ${vec3("#d48a5c")}, n);
  // un po' di calcare bianco sul bordo
  c = mix(c, ${vec3("#d8cbb6")}, smoothstep(0.62, 0.85, fbm(pm.xz * 2.0 + pm.y)) * 0.5);
  return c * (1.0 - 0.25 * fasce);
}
`;

/** Una foglia lunga a spada (iris) o tonda (geranio), nel piano XY, base all'origine. */
const fogliaSpada = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.22, 0);
  s.quadraticCurveTo(-0.3, 2.5, 0, 5);
  s.quadraticCurveTo(0.3, 2.5, 0.22, 0);
  s.lineTo(-0.22, 0);
  return new THREE.ShapeGeometry(s, 8);
};

type Foglia = { mesh: THREE.Mesh; base: THREE.Euler; f: number };

const Vaso: React.FC<{ t: number; pos: [number, number, number]; raggio: number; altezza: number; tipo: "iris" | "gerani"; seme: number }> = ({ t, pos, raggio, altezza, tipo, seme }) => {
  const { g, foglie } = useMemo(() => {
    const rnd = generatore(seme);
    const g = new THREE.Group();
    const cotto = materiale({ nome: "fi-vaso-cotto", glsl: GLSL_COTTO, ruvido: 0.85, env: 0.2 });
    // vaso: tronco di cono con il labbro
    const corpo = new THREE.Mesh(new THREE.CylinderGeometry(raggio, raggio * 0.72, altezza, 32), cotto);
    corpo.position.y = altezza / 2;
    const labbro = new THREE.Mesh(new THREE.TorusGeometry(raggio * 1.02, raggio * 0.12, 10, 32), cotto);
    labbro.rotation.x = Math.PI / 2;
    labbro.position.y = altezza;
    const terra = new THREE.Mesh(new THREE.CircleGeometry(raggio * 0.98, 24), new THREE.MeshStandardMaterial({ color: "#3a2a1e", roughness: 1 }));
    terra.rotation.x = -Math.PI / 2;
    terra.position.y = altezza - 0.25;
    for (const m of [corpo, labbro]) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    g.add(corpo, labbro, terra);
    const foglie: Foglia[] = [];
    const verde = new THREE.MeshStandardMaterial({ color: tipo === "iris" ? "#4f7a46" : "#3f6a32", roughness: 0.7, side: THREE.DoubleSide });
    if (tipo === "iris") {
      const geo = fogliaSpada();
      for (let i = 0; i < 26; i++) {
        const m = new THREE.Mesh(geo, verde);
        const a = rnd() * Math.PI * 2;
        const r = rnd() * raggio * 0.7;
        m.position.set(Math.cos(a) * r, altezza - 0.2, Math.sin(a) * r);
        const base = new THREE.Euler((rnd() - 0.5) * 0.5, rnd() * Math.PI, (rnd() - 0.5) * 0.6);
        m.rotation.copy(base);
        m.scale.set(1, 0.45 + rnd() * 0.35, 1);
        g.add(m);
        foglie.push({ mesh: m, base, f: rnd() * 6.28 });
      }
      // i fiori: tre petali che ricadono (con la barba gialla) e tre dritti, su uno stelo
      const viola = new THREE.MeshPhysicalMaterial({ color: "#6a3fb0", roughness: 0.45, sheen: 1, sheenColor: new THREE.Color("#c9a6ff"), side: THREE.DoubleSide });
      const violaScuro = new THREE.MeshPhysicalMaterial({ color: "#4a2585", roughness: 0.5, sheen: 1, sheenColor: new THREE.Color("#a77ce8"), side: THREE.DoubleSide });
      const giallo = new THREE.MeshStandardMaterial({ color: "#ffcf3a", roughness: 0.6 });
      const stelo = new THREE.MeshStandardMaterial({ color: "#5b8a4a", roughness: 0.7 });
      const sfera = new THREE.SphereGeometry(1, 14, 10);
      for (let k = 0; k < 6; k++) {
        const fiore = new THREE.Group();
        const a = (k / 6) * Math.PI * 2 + rnd();
        const r = raggio * (0.2 + rnd() * 0.5);
        const h = altezza + 2.2 + rnd() * 1.4;
        fiore.position.set(Math.cos(a) * r, h, Math.sin(a) * r);
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, h - altezza, 6), stelo);
        st.position.y = -(h - altezza) / 2;
        fiore.add(st);
        for (let p = 0; p < 3; p++) {
          const ap = (p / 3) * Math.PI * 2 + rnd() * 0.3;
          // petalo che ricade
          const giu = new THREE.Mesh(sfera, violaScuro);
          giu.scale.set(0.55, 0.12, 1.0);
          giu.position.set(Math.sin(ap) * 0.75, -0.25, Math.cos(ap) * 0.75);
          giu.rotation.set(0.7, ap, 0, "YXZ");
          fiore.add(giu);
          const barba = new THREE.Mesh(sfera, giallo);
          barba.scale.set(0.12, 0.08, 0.4);
          barba.position.set(Math.sin(ap) * 0.45, -0.05, Math.cos(ap) * 0.45);
          barba.rotation.set(0.5, ap, 0, "YXZ");
          fiore.add(barba);
          // petalo dritto
          const su = new THREE.Mesh(sfera, viola);
          su.scale.set(0.45, 0.1, 0.85);
          su.position.set(Math.sin(ap + 1.05) * 0.3, 0.6, Math.cos(ap + 1.05) * 0.3);
          su.rotation.set(-1.15, ap + 1.05, 0, "YXZ");
          fiore.add(su);
        }
        fiore.scale.setScalar(1.1);
        g.add(fiore);
        foglie.push({ mesh: fiore as unknown as THREE.Mesh, base: fiore.rotation.clone(), f: rnd() * 6.28 });
      }
    } else {
      // gerani: un cuscino di foglie tonde e tanti mazzetti rossi
      const foglia = new THREE.SphereGeometry(0.7, 10, 8);
      for (let i = 0; i < 34; i++) {
        const m = new THREE.Mesh(foglia, verde);
        const a = rnd() * Math.PI * 2;
        const r = rnd() * raggio * 1.05;
        m.position.set(Math.cos(a) * r, altezza + 0.4 + rnd() * 1.4, Math.sin(a) * r);
        m.scale.set(1, 0.45, 1);
        m.rotation.set(rnd(), rnd() * 6, rnd());
        g.add(m);
      }
      const rosso = new THREE.MeshStandardMaterial({ color: "#e0262b", roughness: 0.55 });
      const fiorellino = new THREE.SphereGeometry(0.22, 8, 6);
      for (let k = 0; k < 9; k++) {
        const mazzo = new THREE.Group();
        const a = rnd() * Math.PI * 2;
        const r = rnd() * raggio * 0.85;
        mazzo.position.set(Math.cos(a) * r, altezza + 2.0 + rnd() * 1.0, Math.sin(a) * r);
        for (let j = 0; j < 12; j++) {
          const f = new THREE.Mesh(fiorellino, rosso);
          f.position.set((rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.6, (rnd() - 0.5) * 0.9);
          mazzo.add(f);
        }
        g.add(mazzo);
        foglie.push({ mesh: mazzo as unknown as THREE.Mesh, base: mazzo.rotation.clone(), f: rnd() * 6.28 });
      }
    }
    return { g, foglie };
  }, [raggio, altezza, tipo, seme]);

  useLayoutEffect(() => {
    // la brezza: foglie e fiori ondeggiano piano
    foglie.forEach((f) => {
      f.mesh.rotation.set(f.base.x + 0.06 * Math.sin(t * 2.1 + f.f), f.base.y, f.base.z + 0.05 * Math.sin(t * 1.7 + f.f * 1.3));
    });
  }, [t, foglie]);

  return (
    <group position={pos}>
      <primitive object={g} />
    </group>
  );
};

/** I due vasi agli angoli in basso. */
export const Vasi: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Vaso t={t} pos={[-7.4, -8.5, 21]} raggio={2.4} altezza={3.4} tipo="iris" seme={8} />
    <Vaso t={t} pos={[7.6, -8.5, 22]} raggio={2.1} altezza={2.9} tipo="gerani" seme={9} />
  </>
);
