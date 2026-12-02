// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Bino fatto di 178 cubetti (versione 3). Il materiale di ogni cubetto viene dalla funzione faccia_<città> del file
// della città: lo shader contiene solo le città che servono. Si vedono anche i lati dei cubetti (la camera gira),
// e il materiale può avere rilievo (gAltezza). La posa muove tutto Bino o i singoli cubetti.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { statoCella, type Cambio } from "../Cubetti";
import { celle } from "../forma";
import { atlanteLettere } from "../lettere";
import { GLSL_COMUNE } from "./comune";
import type { Citta, Posa } from "./tipi";

export const PARTE: Record<string, number> = { G: 0, K: 1, W: 2, Y: 3, R: 4 };
const facile = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

const unica = (citta: Citta[]) => citta.filter((c, i) => citta.findIndex((k) => k.id === c.id) === i);

/** Lo shader dei cubetti con le città date (e la funzione faccia che sceglie per numero). */
export const glslBino = (citta: Citta[]) => `${GLSL_COMUNE}
${unica(citta)
  .map((c) => c.glsl)
  .join("\n")}
vec3 faccia(float mondo, vec2 uv, vec2 cella, float parte, float t, out float luce, out float lucido) {
  luce = 0.0; lucido = 0.3; gAltezza = 0.0;
  ${unica(citta)
    .map((c) => `if (abs(mondo - ${c.id.toFixed(1)}) < 0.5) return faccia_${c.chiave}(uv, cella, parte, t, luce, lucido);`)
    .join("\n  ")}
  return coloreParte(parte);
}`;

/** Il materiale fisico dei cubetti: colore e luce dalla città, lucentezza → ruvidità e vernice, rilievo → normale. */
export const creaMaterialeBino = (citta: Citta[], uniforms: { uT: { value: number } }) => {
  const u = { ...uniforms, uLettere: { value: atlanteLettere() } };
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.5, metalness: 0, envMapIntensity: 0.8, clearcoat: 0.8, clearcoatRoughness: 0.12, ior: 1.5, thickness: 0.9 });
  const codice = glslBino(citta);
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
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
        ${codice}
        float gLuce = 0.0; float gLucido = 0.3;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec3 nO = normalize(vNorObj);
          vec2 uvF = clamp(vPosObj.xy / 0.94 + 0.5, 0.0, 1.0);
          float zz = clamp(vPosObj.z / 0.94 + 0.5, 0.0, 1.0);
          vec3 col;
          if (nO.z > 0.6) {
            col = faccia(vDavanti, uvF, vCella, vParte, uT, gLuce, gLucido);
          } else if (nO.z < -0.6) {
            vec2 uvB = vAsse < 0.5 ? vec2(uvF.x, 1.0 - uvF.y) : vec2(1.0 - uvF.x, uvF.y);
            // la schiena di Bino (quando non sta girando verso un'altra città) è liscia come il retro di una TV:
            // tutta nel materiale della cornice, senza faccia (si vede quando cade o si gira)
            float parteRetro = abs(vDietro - vDavanti) < 0.5 ? 0.0 : vParte;
            col = faccia(vDietro, uvB, vCella, parteRetro, uT, gLuce, gLucido);
          } else {
            vec2 uvS = abs(nO.x) > 0.6 ? vec2(zz, uvF.y) : vec2(uvF.x, zz);
            col = faccia(vDavanti, uvS, vCella, vParte, uT, gLuce, gLucido) * 0.85;
            gLuce *= 0.5;
          }
          diffuseColor.rgb = col;
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.85, 0.06, gLucido);")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 sp = -vViewPosition;
          vec3 sx = dFdx(sp), sy = dFdy(sp);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec2 dh = vec2(dFdx(gAltezza), dFdy(gAltezza));
          vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - grad);
        }`,
      )
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat *= smoothstep(0.55, 0.95, gLucido);\n#endif")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gLuce;");
  };
  mat.customProgramCacheKey = () => `bino3-${unica(citta)
    .map((c) => c.id)
    .join("-")}`;
  return mat;
};

/** La geometria: 178 cubetti con riga, colonna e parte. n copie di Bino in fila (per la griglia finale). */
export const geometriaBino = (copie = 1) => {
  const dati = celle();
  const g = new RoundedBoxGeometry(0.94, 0.94, 0.94, 3, 0.07);
  const n = dati.length * copie;
  const attr = (k: number) => new THREE.InstancedBufferAttribute(new Float32Array(n * k), k);
  g.setAttribute("aCella", attr(2));
  g.setAttribute("aParte", attr(1));
  g.setAttribute("aDavanti", attr(1));
  g.setAttribute("aDietro", attr(1));
  g.setAttribute("aAsse", attr(1));
  const cella = g.getAttribute("aCella") as THREE.InstancedBufferAttribute;
  const parte = g.getAttribute("aParte") as THREE.InstancedBufferAttribute;
  for (let k = 0; k < copie; k++)
    dati.forEach((d, i) => {
      cella.setXY(k * dati.length + i, d.c, d.r);
      parte.setX(k * dati.length + i, PARTE[d.parte]);
    });
  return { g, dati, n };
};

export const Bino3: React.FC<{
  citta: Citta[]; // le città che il materiale deve conoscere (la prima è quella di Bino se non ci sono cambi)
  t: number;
  posa?: Posa;
  cambi?: Cambio[]; // cubetti che girano da una città all'altra (facoltativo)
  vetro?: number;
}> = ({ citta, t, posa = {}, cambi, vetro = 0 }) => {
  const chiaveCitta = unica(citta)
    .map((c) => c.id)
    .join("-");
  const { mesh, uniforms, mat, dati } = useMemo(() => {
    const { g, dati, n } = geometriaBino(1);
    const uniforms = { uT: { value: 0 } };
    const mat = creaMaterialeBino(citta, uniforms);
    const mesh = new THREE.InstancedMesh(g, mat, n);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, uniforms, mat, dati };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chiaveCitta]);

  mat.transmission = vetro;
  const mondo = citta[0].id;

  useLayoutEffect(() => {
    uniforms.uT.value = t;
    const g = mesh.geometry;
    const dav = g.getAttribute("aDavanti") as THREE.InstancedBufferAttribute;
    const die = g.getAttribute("aDietro") as THREE.InstancedBufferAttribute;
    const asse = g.getAttribute("aAsse") as THREE.InstancedBufferAttribute;
    const o = new THREE.Object3D();
    dati.forEach((d, i) => {
      const s = cambi ? statoCella(cambi, d.r, d.c, t) : { davanti: mondo, dietro: mondo, p: 0, asse: 0 };
      dav.setX(i, s.davanti);
      die.setX(i, s.dietro);
      asse.setX(i, s.asse);
      const k = facile(s.p);
      const gobba = Math.sin(Math.PI * s.p);
      o.position.set(d.c - 7.5, 8 - d.r, 0.55 * gobba);
      o.rotation.set(s.asse === 0 ? Math.PI * k : 0, s.asse === 1 ? Math.PI * k : 0, 0);
      o.scale.setScalar(1 - 0.26 * gobba);
      posa.perCella?.(d.r, d.c, PARTE[d.parte], o);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    dav.needsUpdate = true;
    die.needsUpdate = true;
    asse.needsUpdate = true;
  }, [t, cambi, mesh, uniforms, dati, posa, mondo]);

  const sy = posa.schiaccia ?? 1;
  const sx = 1 + (1 - sy) * 0.6;
  const sc = posa.scala ?? 1;
  return (
    <group position={[posa.x ?? 0, posa.y ?? 0, posa.z ?? 0]} scale={sc}>
      {/* perno sui piedi (y = -8,5): schiacciata, Pisa, inciampo */}
      <group position={[0, -8.5, 0]} rotation={[posa.avanti ?? 0, 0, posa.inclina ?? 0]} scale={[sx, sy, sx]}>
        {/* perno al centro: la pizza che gira, Bino che si volta */}
        <group position={[0, 8.5, 0]} rotation={[0, posa.giraY ?? 0, posa.ruota ?? 0]}>
          <primitive object={mesh} />
        </group>
      </group>
    </group>
  );
};
