// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Lo stormo di piccioni di Firenze: sul colpo forte esplode da sotto la terrazza e sale nel cielo davanti alla Cupola,
// a ventaglio, con i più vicini grandi e i più lontani piccoli; prima del colpo ne girano pochi in alto.
// Uccelli a "V" netta (lo stesso disegno degli storni di Roma), un po' più grossi e grigi come i piccioni.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { creaUccelliV } from "../roma/Storni";

type Colombo = { p0: THREE.Vector3; v: THREE.Vector3; ritardo: number; s: number; giro: boolean; r: number; f: number };

export const Colombi: React.FC<{ t: number; tVolo: number; n?: number }> = ({ t, tVolo, n = 130 }) => {
  const { mesh, u, dati } = useMemo(() => {
    const rnd = generatore(2121);
    const dati: Colombo[] = Array.from({ length: n }, (_, i) => {
      // gli ultimi 24 sono vicini alla camera: salgono da sotto il quadro e passano davanti a Bino, grandi e un po' sfocati
      if (i >= n - 24) {
        return {
          p0: new THREE.Vector3(-10 + rnd() * 14, -13 - rnd() * 3, 10 + rnd() * 22),
          v: new THREE.Vector3(14 + rnd() * 20, 115 + rnd() * 45, (rnd() - 0.5) * 6),
          ritardo: rnd() * 0.07,
          s: 1.7 + rnd() * 0.9,
          giro: false,
          r: 0,
          f: rnd() * 6.28,
        };
      }
      const giro = i < 14;
      // quelli che si alzano partono da sotto la balaustra (tetti e pendio, nascosti) e salgono a ventaglio
      const z = -55 - rnd() * 130;
      const x = (rnd() - 0.5) * (50 + 0.6 * -z);
      return {
        p0: giro ? new THREE.Vector3(60 + rnd() * 90, 70 + rnd() * 30, -420 - rnd() * 120) : new THREE.Vector3(x, -13 - rnd() * 5, z),
        v: new THREE.Vector3(x * 0.9 + (rnd() - 0.5) * 30, 130 + rnd() * 70, (rnd() - 0.5) * 30),
        ritardo: rnd() * 0.08,
        s: giro ? 3.2 : 2.6 + rnd() * 1.4,
        giro,
        r: 14 + rnd() * 18,
        f: rnd() * 6.28,
      };
    });
    const { mesh, u } = creaUccelliV(
      dati.map((d) => d.f),
      "#3d4049",
      0.1,
    );
    return { mesh, u, dati };
  }, [n]);

  useLayoutEffect(() => {
    u.uT.value = t;
    const o = new THREE.Object3D();
    dati.forEach((d, i) => {
      if (d.giro) {
        const a = t * 0.6 + d.f;
        o.position.set(d.p0.x + Math.cos(a) * d.r, d.p0.y + Math.sin(a * 1.7) * 4, d.p0.z + Math.sin(a) * d.r * 0.5);
        o.rotation.set(0, 0, Math.sin(a) * 0.4);
        o.scale.setScalar(d.s);
      } else {
        const tt = t - tVolo - d.ritardo;
        if (tt < 0) {
          o.position.set(0, -500, 0);
          o.scale.setScalar(0.001);
        } else {
          // salita veloce che rallenta (attrito), un po' di curva
          const k = (1 - Math.exp(-tt * 2.2)) / 2.2;
          o.position.set(d.p0.x + d.v.x * k, d.p0.y + d.v.y * k, d.p0.z + d.v.z * k);
          o.rotation.set(0, 0, -Math.atan2(d.v.x, d.v.y) * 0.5 + 0.15 * Math.sin(tt * 9 + d.f));
          o.scale.setScalar(d.s * Math.min(1, tt / 0.04));
        }
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [t, tVolo, dati, mesh, u]);

  return <primitive object={mesh} />;
};
