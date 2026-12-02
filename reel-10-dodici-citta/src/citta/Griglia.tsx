// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il finale della versione 3: i 12 Bino, uno per città, in griglia 3×4 sulla carta della pagina, con il nome sotto.
// Spuntano uno dopo l'altro sul colpo 36, sul 37 arriva l'invito "Mandalo a chi è di una di queste".
// Un solo InstancedMesh con 12 × 178 cubetti; ogni cubetto ha il materiale della sua città.
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { colpo, FORTI, inColpi } from "../ancora";
import { fontCodice, fontTitolo } from "../stile";
import { creaMaterialeBino, geometriaBino } from "./Bino3";
import { CITTA } from "./indice";
import { B_FINE, B_GRIGLIA, SCALETTA } from "./scaletta";
import { clamp, dalColpo } from "./tipi";

const LATO = 13.5; // px per pixel di Bino
const COL_X = [240, 540, 840];
const RIGA_Y = [560, 835, 1110, 1385];
// il fotogramma 0 del video: Bino di Napoli ha il centro a (540, 958) e un pixel di circa 40 px
const NAPOLI_Y0 = 958;
const ZOOM_FINE = 40 / LATO;
const DIST = 960 / Math.tan((10 * Math.PI) / 180); // con fov 20°: 1 unità = 1 px sul piano z = 0

const posizione = (k: number) => ({ x: COL_X[k % 3], y: RIGA_Y[Math.floor(k / 3)] });
const fuori = (x: number) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2; // easeOutBack
const comparsa = (k: number, t: number) => {
  const t0 = colpo(B_GRIGLIA) + (k * 1.2) / 30;
  return t < t0 ? 0 : fuori(clamp((t - t0) / 0.28));
};

/** La camera della griglia. z da 0 a 1: entra nel Bino di Napoli finché è grande come nel fotogramma 0 (il loop). */
const Camera: React.FC<{ z: number }> = ({ z }) => {
  const { camera, gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    pm.dispose();
  }, [gl, scene]);
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    const s = Math.pow(ZOOM_FINE, z);
    const yNapoli = RIGA_Y[0] + (NAPOLI_Y0 - RIGA_Y[0]) * z; // dove sta il centro di Napoli sullo schermo
    const guarda = 960 - RIGA_Y[0] - (960 - yNapoli) / s; // y del mondo al centro dello schermo
    c.fov = 20;
    c.near = 20;
    c.far = 20000;
    c.position.set(0, guarda, DIST / s);
    c.lookAt(0, guarda, 0);
    c.updateProjectionMatrix();
  }, [camera, z]);
  return null;
};

/**
 * Un mesh per città, ognuno con lo shader della sua città sola: uno shader unico con tutte e 12 le città
 * è troppo grande e la compilazione supera il tempo massimo del render.
 */
const Binini: React.FC<{ t: number; z: number; fermo?: boolean }> = ({ t, z, fermo = false }) => {
  const elenco = useMemo(() => SCALETTA.map((s) => CITTA[s.chiave]), []);
  const pezzi = useMemo(
    () =>
      elenco.map((c) => {
        const { g, dati, n } = geometriaBino(1);
        const uniforms = { uT: { value: 0 } };
        const mat = creaMaterialeBino([c], uniforms);
        const mesh = new THREE.InstancedMesh(g, mat, n);
        mesh.frustumCulled = false;
        const dav = g.getAttribute("aDavanti") as THREE.InstancedBufferAttribute;
        const die = g.getAttribute("aDietro") as THREE.InstancedBufferAttribute;
        dati.forEach((_, i) => {
          dav.setX(i, c.id);
          die.setX(i, c.id);
        });
        return { mesh, uniforms, dati };
      }),
    [elenco],
  );

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const rot = new THREE.Euler();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    elenco.forEach((c, k) => {
      const { mesh, uniforms, dati } = pezzi[k];
      uniforms.uT.value = t;
      const { x, y } = posizione(k);
      // mentre la camera entra in Napoli gli altri Bino si rimpiccioliscono e spariscono
      const s = comparsa(k, t) * (c.chiave === "napoli" ? 1 : 1 - clamp(z / 0.45));
      const pisa = c.chiave === "pisa" ? -0.16 : 0;
      // Napoli si raddrizza mentre la camera entra (deve finire come nel fotogramma 0)
      const calma = c.chiave === "napoli" ? 1 - z : 1;
      rot.set(0.12 * calma, 0.38 * Math.sin(t * 2.1 + k * 1.7) * calma, pisa);
      q.setFromEuler(rot);
      // saltello su ogni colpo, più alto sui colpi forti (dopo che è comparso)
      // un'onda che attraversa i 12 Bino a ogni colpo (più alta sui colpi forti 43-45)
      const { b: bc, dt } = dalColpo(t);
      const forte = FORTI.includes(bc) ? 2.6 : 1;
      const dk = dt - k * 0.022;
      const salto = !fermo && s >= 0.99 && dk > 0 && dk < 0.26 ? 15 * forte * Math.sin((Math.PI * dk) / 0.26) * calma : 0;
      dati.forEach((d, i) => {
        v.set((d.c - 7.5) * LATO, (8 - d.r) * LATO + 8.5 * LATO, 0).applyQuaternion(q).multiplyScalar(s);
        o.position.set(x - 540 + v.x, 960 - y - 8.5 * LATO * s + v.y + salto, v.z);
        o.quaternion.copy(q);
        o.scale.setScalar(Math.max(0.0001, LATO * s));
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
  }, [t, pezzi, elenco]);

  return (
    <>
      {pezzi.map((p, k) => (
        <primitive key={k} object={p.mesh} />
      ))}
    </>
  );
};

/** z da 0 a 1: la camera entra nel Bino di Napoli (la carta sparisce e sotto c'è già la pizzeria del fotogramma 0). */
/** invito: false e fermo: true per la copertina (niente scheda dell'invito, niente saltelli). */
export const Griglia: React.FC<{ t: number; z?: number; invito?: boolean; fermo?: boolean }> = ({ t, z = 0, invito = true, fermo = false }) => {
  const tCarta = colpo(B_GRIGLIA + 1);
  const kc = t < tCarta - 0.02 ? 0 : fuori(clamp((t - tCarta + 0.02) / 0.25));
  // nomi e invito spariscono poco prima che la camera parta (sono scritte ferme sullo schermo)
  const scritte = 1 - clamp((inColpi(t) - (B_FINE - 2.45)) / 0.4);
  const carta = 1 - clamp((z - 0.9) / 0.1);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ opacity: carta, background: "#F2EEE3", backgroundImage: "radial-gradient(#d6cfbd 2.2px, transparent 2.4px)", backgroundSize: "30px 30px" }} />
      <ThreeCanvas width={1080} height={1920} dpr={1} gl={{ antialias: true, alpha: true }} camera={{ fov: 20, near: 100, far: 20000, position: [0, 0, DIST] }} style={{ position: "absolute", inset: 0 }}>
        <Camera z={z} />
        <directionalLight position={[-400, 600, 1200]} intensity={2.4} color="#fff6ea" />
        <directionalLight position={[300, 200, -800]} intensity={1.2} color="#dfe8ff" />
        <ambientLight intensity={0.35} />
        <Binini t={t} z={z} fermo={fermo} />
      </ThreeCanvas>
      {/* i nomi sotto i Bino */}
      {SCALETTA.map((s, k) => {
        const { x, y } = posizione(k);
        const c = comparsa(k, t);
        return (
          <div
            key={s.chiave}
            style={{
              position: "absolute",
              left: x - 140,
              width: 280,
              top: y + 118,
              textAlign: "center",
              fontFamily: fontTitolo,
              fontWeight: 700,
              fontSize: 31,
              letterSpacing: 1,
              color: "#141414",
              opacity: c > 0 ? scritte : 0,
              transform: `scale(${Math.max(0, c)})`,
            }}
          >
            {CITTA[s.chiave].luogo}
          </div>
        );
      })}
      {/* l'invito */}
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 150 }}>
        <div
          style={{
            fontFamily: fontTitolo,
            fontWeight: 700,
            fontSize: 60,
            lineHeight: 1.08,
            color: "#141414",
            background: "#FFFFFF",
            border: "4px solid #141414",
            borderRadius: 22,
            boxShadow: "10px 10px 0 #141414",
            padding: "16px 30px 18px",
            transform: `rotate(-2deg) scale(${kc})`,
            opacity: kc > 0 && invito ? scritte : 0,
            letterSpacing: -1,
            textAlign: "center",
          }}
        >
          MANDALO A CHI È
          <br />
          <span style={{ background: "#3FE08F", padding: "0 10px", borderRadius: 8 }}>DI UNA DI QUESTE.</span>
          <div style={{ fontFamily: fontCodice, fontWeight: 700, fontSize: 38, letterSpacing: 0, marginTop: 8, color: "#444" }}>0 foto · solo codice</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
