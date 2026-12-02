// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il turista di Pisa, low poly: cappellino, occhiali da sole, maglietta rossa, pantaloncini, macchina fotografica al
// collo. Sta accanto a Bino nella posa più famosa di Pisa ("reggo la Torre"), ma regge Bino: le mani restano sempre
// sul fianco della sua testa (braccia a due segmenti calcolate a ogni fotogramma). Sul colpo 39 Bino gli crolla
// addosso: il turista piega le gambe, lo regge e lo rispinge.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import type { Momento } from "../tipi";
import { bordoBino, inclinazione, sforzo } from "./coreografia";

const SUOLO = -8.5;
/** Dove sta il turista (i piedi) e da che parte guarda (verso Bino e un po' verso la camera). */
const POSTO = { x: -8.75, z: 0.9, gira: 0.8 };
/** Misure (unità di Bino): è piccolo, circa un terzo di Bino. */
const M = { gamba: 2.5, busto: 2.3, spalla: 0.62, braccio: 2.15, avambraccio: 2.0, testa: 0.6 };

const mat = (colore: string, ruvido = 0.75) => new THREE.MeshStandardMaterial({ color: colore, roughness: ruvido, flatShading: true });

/** Un cilindro che va da a a b (per braccia e avambracci). */
const segmento = (me: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) => {
  const d = new THREE.Vector3().subVectors(b, a);
  me.position.copy(a).addScaledVector(d, 0.5);
  me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
  me.scale.set(1, d.length(), 1);
};

/** Il gomito di un braccio a due segmenti (spalla s, mano m, lunghezze a e b), piegato verso il polo. */
const gomito = (s: THREE.Vector3, m: THREE.Vector3, a: number, b: number, polo: THREE.Vector3) => {
  const dir = new THREE.Vector3().subVectors(m, s);
  const d = Math.min(dir.length(), a + b - 0.02);
  dir.normalize();
  const cosA = (a * a + d * d - b * b) / (2 * a * d);
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  const perp = polo.clone().addScaledVector(dir, -polo.dot(dir)).normalize();
  const mano = s.clone().addScaledVector(dir, d);
  return { gomito: s.clone().addScaledVector(dir, a * cosA).addScaledVector(perp, a * sinA), mano };
};

export const Turista: React.FC<{ m: Momento }> = ({ m }) => {
  const s = useMemo(() => {
    const pelle = mat("#e7ad84");
    const maglia = mat("#d8283c");
    const calzoni = mat("#c9ae7c");
    const scarpe = mat("#f2f2f2");
    const nero = mat("#161616", 0.35);
    const cappello = mat("#2457d6");
    const gruppo = new THREE.Group();
    // il corpo (gambe, busto, testa) in un gruppo che guarda verso Bino; le braccia sono a parte, nel mondo
    const corpo = new THREE.Group();
    const gambe = new THREE.Group();
    for (const lato of [-1, 1]) {
      const scarpa = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.8).translate(lato * 0.3, 0.14, 0.12), scarpe);
      const stinco = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.35, 6).translate(lato * 0.3, 0.28 + 0.67, 0), pelle);
      const coscia = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.95, 6).translate(lato * 0.3, 1.6 + 0.47, 0), calzoni);
      gambe.add(scarpa, stinco, coscia);
    }
    corpo.add(gambe);
    const busto = new THREE.Group();
    busto.add(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.6, M.busto, 7).translate(0, M.busto / 2, 0), maglia));
    // macchina fotografica al collo: corpo nero, obiettivo, cinghia
    busto.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.42, 0.3).translate(0, 1.2, 0.72), nero));
    busto.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 8).rotateX(Math.PI / 2).translate(0, 1.2, 0.95), mat("#9aa2ab", 0.3)));
    for (const lato of [-1, 1]) busto.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.06).rotateZ(lato * 0.35).translate(lato * 0.28, 1.85, 0.62), nero));
    // testa: low poly, occhiali da sole e cappellino con la visiera
    const testa = new THREE.Group();
    testa.add(new THREE.Mesh(new THREE.IcosahedronGeometry(M.testa, 1), pelle));
    testa.add(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.2, 0.22).translate(0, 0.08, 0.5), nero));
    testa.add(new THREE.Mesh(new THREE.SphereGeometry(0.64, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 0.16, 0), cappello));
    testa.add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.07, 0.55).translate(0, 0.2, 0.72), cappello));
    testa.position.set(0, M.busto + M.testa + 0.05, 0);
    busto.add(testa);
    busto.position.y = M.gamba;
    corpo.add(busto);
    gruppo.add(corpo);
    // braccia: manica (maglia) + avambraccio (pelle) + mano
    const cil = (r0: number, r1: number, m0: THREE.Material) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 6), m0);
    const braccia = [0, 1].map(() => {
      const sopra = cil(0.31, 0.27, pelle);
      const manica = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.75, 6), maglia);
      const sotto = cil(0.26, 0.22, pelle);
      const mano = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 0), pelle);
      gruppo.add(sopra, manica, sotto, mano);
      return { sopra, manica, sotto, mano };
    });
    gruppo.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    return { gruppo, corpo, gambe, busto, testa, braccia };
  }, []);

  useLayoutEffect(() => {
    const a = inclinazione(m);
    const f = sforzo(m);
    // il corpo: piega le gambe quando fa forza, si inclina in avanti verso Bino, respira
    const piega = 0.55 * f;
    s.corpo.position.set(POSTO.x, SUOLO, POSTO.z);
    s.corpo.rotation.set(0, POSTO.gira, 0);
    s.gambe.scale.y = 1 - piega / M.gamba;
    s.busto.position.y = M.gamba - piega + 0.03 * Math.sin(m.t * 5);
    s.busto.rotation.set(0.12 + 0.18 * f, 0, 0);
    // la testa guarda su, verso Bino
    s.testa.rotation.set(-0.35 - 0.1 * f, 0, 0);
    s.corpo.updateMatrixWorld(true);
    // le spalle nel mondo e le mani sul fianco di Bino (una più in alto, una più in basso)
    const spalle = [-1, 1].map((l) => new THREE.Vector3(l * M.spalla, M.busto - 0.25, 0).applyMatrix4(s.busto.matrixWorld));
    spalle.sort((p, q) => p.y - q.y || p.x - q.x);
    const mani = [bordoBino(a, 8.2), bordoBino(a, 10.0)];
    const polo = new THREE.Vector3(-0.6, -1, 0.5).normalize();
    s.braccia.forEach((b, i) => {
      const sp = spalle[i];
      const { gomito: g, mano } = gomito(sp, mani[i], M.braccio, M.avambraccio, polo);
      segmento(b.sopra, sp, g);
      b.manica.position.copy(sp).lerp(g, 0.25);
      b.manica.quaternion.copy(b.sopra.quaternion);
      segmento(b.sotto, g, mano);
      b.mano.position.copy(mano);
    });
  }, [m, s]);

  return <primitive object={s.gruppo} />;
};
