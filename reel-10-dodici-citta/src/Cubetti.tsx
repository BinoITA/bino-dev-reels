// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Bino fatto di 178 cubetti (versione 2). Ogni cubetto mostra una città sulla faccia davanti e la prossima su quella
// dietro: gira a onda e l'onda FINISCE sul colpo, così la città è piena proprio sul battito. Nel tratto veloce
// il giro è un taglio secco di 2 fotogrammi. Materiale fisico: lucido, vernice trasparente, vetro vero a Venezia.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { colpo, PASSO } from "./ancora";
import { celle } from "./forma";
import { atlanteLettere } from "./lettere";
import { GLSL_MONDI } from "./mondiGlsl";

export type Onda = "alto" | "basso" | "centro" | "diagonale" | "lampadina" | "scacchi" | "tutti" | "sinistra";
export type Cambio = {
  b: number; // colpo su cui la città è piena (contato da 0)
  mondo: number | ((r: number, c: number) => number);
  onda: Onda;
  durata?: number; // colpi che l'onda impiega ad attraversare Bino, PRIMA del colpo (default 0,5)
  taglio?: boolean; // giro di 2 fotogrammi invece di 0,17 s
};

export const GIRO = 0.17;
const GIRO_TAGLIO = 0.067;
const PARTE: Record<string, number> = { G: 0, K: 1, W: 2, Y: 3, R: 4 };

export const ritardo = (onda: Onda, r: number, c: number) => {
  switch (onda) {
    case "alto":
      return r / 16;
    case "basso":
      return (16 - r) / 16;
    case "sinistra":
      return c / 15;
    case "centro":
      return Math.min(1, Math.hypot(c - 7.5, (r - 8) * 0.95) / 10.5);
    case "diagonale":
      return (c + r) / 31;
    case "lampadina":
      return Math.min(1, Math.hypot(c - 7.5, r) / 17.5);
    case "scacchi":
      return (r + c) % 2 ? 0.55 : 0;
    default:
      return 0;
  }
};

const tempiCella = (k: Cambio, r: number, c: number) => {
  const giro = k.taglio ? GIRO_TAGLIO : GIRO;
  const fine = colpo(k.b) - (1 - ritardo(k.onda, r, c)) * (k.durata ?? 0.5) * PASSO;
  return { inizio: fine - giro, giro };
};

/** Che città mostra la cella al tempo t, e se sta girando (p da 0 a 1). */
export const statoCella = (cambi: Cambio[], r: number, c: number, t: number) => {
  let davanti = 0;
  for (const k of cambi) {
    const nuovo = typeof k.mondo === "function" ? k.mondo(r, c) : k.mondo;
    const { inizio, giro } = tempiCella(k, r, c);
    if (t < inizio) break;
    if (t < inizio + giro) return { davanti, dietro: nuovo, p: (t - inizio) / giro, asse: k.onda === "sinistra" || k.onda === "centro" ? 1 : 0 };
    davanti = nuovo;
  }
  return { davanti, dietro: davanti, p: 0, asse: 0 };
};

/** La città dello sfondo: cambia sul colpo. */
export const mondoSfondo = (cambi: Cambio[], t: number) => {
  let m = 0;
  for (const k of cambi) {
    if (t < colpo(k.b) - 0.03) break;
    m = typeof k.mondo === "function" ? k.mondo(8, 7) : k.mondo;
  }
  return m;
};

/** Il colpo dell'ultimo cambio già avvenuto (per lo scatto dei titoli). */
export const ultimoCambio = (cambi: Cambio[], t: number) => cambi.filter((k) => colpo(k.b) - 0.03 <= t).pop();

const facile = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

export const Cubetti: React.FC<{
  cambi: Cambio[];
  t: number;
  visibile?: number;
  battiti?: number[]; // tempi (s) dei salti a onda
  inclina?: number; // radianti: Bino pende (Pisa), intorno ai piedi
  vetro?: number; // 0-1: trasmissione del vetro (Venezia)
}> = ({ cambi, t, visibile = 1, battiti = [], inclina = 0, vetro = 0 }) => {
  const dati = useMemo(() => celle(), []);
  const { mesh, uniforms, mat } = useMemo(() => {
    const g = new RoundedBoxGeometry(0.94, 0.94, 0.94, 3, 0.07);
    const n = dati.length;
    const attr = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k);
    g.setAttribute("aCella", attr(2));
    g.setAttribute("aParte", attr(1));
    g.setAttribute("aDavanti", attr(1));
    g.setAttribute("aDietro", attr(1));
    g.setAttribute("aAsse", attr(1));
    const cella = g.getAttribute("aCella") as THREE.InstancedBufferAttribute;
    const parte = g.getAttribute("aParte") as THREE.InstancedBufferAttribute;
    dati.forEach((d, i) => {
      cella.setXY(i, d.c, d.r);
      parte.setX(i, PARTE[d.parte]);
    });
    const uniforms = { uT: { value: 0 }, uLettere: { value: atlanteLettere() } };
    const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, envMapIntensity: 0.8, clearcoat: 0.8, clearcoatRoughness: 0.12, ior: 1.5, thickness: 0.9 });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          attribute vec2 aCella; attribute float aParte; attribute float aDavanti; attribute float aDietro; attribute float aAsse;
          varying vec2 vCella; varying float vParte; varying float vDavanti; varying float vDietro; varying float vAsse;
          varying vec3 vPosObj; varying vec3 vNorObj;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
          vCella = aCella; vParte = aParte; vDavanti = aDavanti; vDietro = aDietro; vAsse = aAsse;
          vPosObj = position; vNorObj = normal;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uT;
          varying vec2 vCella; varying float vParte; varying float vDavanti; varying float vDietro; varying float vAsse;
          varying vec3 vPosObj; varying vec3 vNorObj;
          ${GLSL_MONDI}
          float gLuce = 0.0; float gLucido = 0.3;`,
        )
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          {
            vec3 nO = normalize(vNorObj);
            vec2 uvF = clamp(vPosObj.xy / 0.94 + 0.5, 0.0, 1.0);
            vec3 col;
            if (nO.z > 0.6) {
              col = faccia(vDavanti, uvF, vCella, vParte, uT, gLuce, gLucido);
            } else if (nO.z < -0.6) {
              vec2 uvB = vAsse < 0.5 ? vec2(uvF.x, 1.0 - uvF.y) : vec2(1.0 - uvF.x, uvF.y);
              col = faccia(vDietro, uvB, vCella, vParte, uT, gLuce, gLucido);
            } else {
              col = faccia(vDavanti, vec2(0.5, 0.5), vCella, vParte, uT, gLuce, gLucido) * 0.55;
              gLuce *= 0.25;
            }
            diffuseColor.rgb = col;
          }`,
        )
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.85, 0.06, gLucido);")
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= smoothstep(0.55, 0.95, gLucido);\n#endif")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gLuce;");
    };
    mat.customProgramCacheKey = () => "cubetti-citta-v2";
    const mesh = new THREE.InstancedMesh(g, mat, n);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, uniforms, mat };
  }, [dati]);

  mat.transmission = vetro;

  useLayoutEffect(() => {
    uniforms.uT.value = t;
    const g = mesh.geometry;
    const dav = g.getAttribute("aDavanti") as THREE.InstancedBufferAttribute;
    const die = g.getAttribute("aDietro") as THREE.InstancedBufferAttribute;
    const asse = g.getAttribute("aAsse") as THREE.InstancedBufferAttribute;
    const o = new THREE.Object3D();
    dati.forEach((d, i) => {
      const s = statoCella(cambi, d.r, d.c, t);
      dav.setX(i, s.davanti);
      die.setX(i, s.dietro);
      asse.setX(i, s.asse);
      const k = facile(s.p);
      const gobba = Math.sin(Math.PI * s.p);
      let salto = 0;
      for (const tb of battiti) {
        const dt = t - tb - ritardo("lampadina", d.r, d.c) * 0.2;
        if (dt > 0 && dt < 0.32) salto = Math.max(salto, Math.sin((dt / 0.32) * Math.PI) * (1 - dt / 0.32));
      }
      o.position.set(d.c - 7.5, 8 - d.r, 0.55 * gobba + 1.6 * salto);
      o.rotation.set(s.asse === 0 ? Math.PI * k : 0, s.asse === 1 ? Math.PI * k : 0, 0);
      o.scale.setScalar(Math.max(0.0001, (1 - 0.26 * gobba + 0.16 * salto) * visibile));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    dav.needsUpdate = true;
    die.needsUpdate = true;
    asse.needsUpdate = true;
  }, [t, cambi, mesh, uniforms, dati, visibile, battiti]);

  // Pisa: Bino pende intorno ai piedi (y = -8,5)
  return (
    <group position={[0, -8.5, 0]} rotation={[0, 0, inclina]}>
      <group position={[0, 8.5, 0]}>
        <primitive object={mesh} />
      </group>
    </group>
  );
};
