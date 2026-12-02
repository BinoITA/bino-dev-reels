// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La fetta di mortadella gigante: cade dall'alto girando e atterra in piedi accanto a Bino esattamente sul colpo
// forte 36, rimbalza, si schiaccia e ondeggia come una moneta. Di fronte alla camera, così si legge al volo:
// carne rosa, quadretti di grasso, pistacchi, pepe e il budello scuro sul bordo. Nei lampi è già atterrata.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { colpo } from "../../ancora";
import { atlanteLettere } from "../../lettere";
import { GLSL_COMUNE } from "../comune";
import type { Momento } from "../tipi";
import { GLSL_MORTADELLA } from "./mortadella";

/** Dove atterra la fetta (in piedi, a sinistra di Bino nello schermo, un po' davanti a lui) e quanto è grande. */
export const FETTA = { x: -5.5, z: 5.5, r: 4.0, spessore: 0.34, colpo: 36, caduta: 0.3 };

const creaMateriale = () => {
  const mat = new THREE.MeshPhysicalMaterial({ roughness: 0.4, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.18, envMapIntensity: 0.8 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uLettere = { value: atlanteLettere() };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPosObj; varying vec3 vNorObj;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPosObj = position; vNorObj = normal;");
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vPosObj; varying vec3 vNorObj;
        ${GLSL_COMUNE}
        ${GLSL_MORTADELLA}
        float gGrasso = 0.0;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec3 nO = normalize(vNorObj);
          vec3 col;
          if (abs(nO.z) > 0.5) {
            // la faccia della fetta: mortadella, con il budello rosso scuro sul bordo
            float r = length(vPosObj.xy) / ${FETTA.r.toFixed(2)};
            float h, g;
            col = mortadella_bo(vPosObj.xy * 1.05 + vec2(3.7, 1.1), 0.0, h, g);
            float budello = smoothstep(0.955, 0.975, r);
            col = mix(col, vec3(0.4, 0.09, 0.08), budello);
            gAltezza = h * (1.0 - budello) + 0.02 * budello;
            gGrasso = g;
          } else {
            // il taglio di lato: carne e budello
            col = mix(vec3(0.8, 0.32, 0.36), vec3(0.4, 0.09, 0.08), step(0.35, abs(vPosObj.z) / ${FETTA.spessore.toFixed(2)})) * (0.9 + 0.2 * vrum(vPosObj.xy * 3.0));
          }
          diffuseColor.rgb = col;
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.42, 0.24, gGrasso);")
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
      );
  };
  mat.customProgramCacheKey = () => "fetta-mortadella-bo";
  return mat;
};

export const Fetta: React.FC<{ m: Momento }> = ({ m }) => {
  const mesh = useMemo(() => {
    const g = new THREE.CylinderGeometry(FETTA.r, FETTA.r, FETTA.spessore, 96, 1).rotateX(Math.PI / 2);
    const me = new THREE.Mesh(g, creaMateriale());
    me.castShadow = true;
    me.receiveShadow = true;
    me.frustumCulled = false;
    return me;
  }, []);

  useLayoutEffect(() => {
    const suolo = -8.5;
    const verso = Math.atan2(-FETTA.x, 64 - FETTA.z); // girata verso la camera
    // nei lampi è già a terra; dopo il drop cade nei 0,3 s prima del colpo 36 e atterra sul colpo
    const dt = m.lampo ? (m.t < colpo(8) ? -99 : 2) : m.t - colpo(FETTA.colpo); // prima del drop la fetta non c'è
    if (dt < -FETTA.caduta) {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    // l'ombra solo da quando è a terra: in volo passerebbe sulla faccia di Bino e la spegnerebbe
    mesh.castShadow = dt >= 0;
    if (dt < 0) {
      // in volo: cade dritta dall'alto (sempre tutta dentro il quadro), gira nel suo piano, un po' inclinata
      const u = -dt / FETTA.caduta;
      mesh.position.set(FETTA.x, suolo + FETTA.r + 27 * u * u, FETTA.z);
      mesh.rotation.set(0.5 * u, verso, 2.6 * u);
      mesh.scale.set(1, 1, 1);
    } else {
      // l'urto: si schiaccia, rimbalza due volte e ondeggia come una moneta
      const urto = Math.exp(-dt / 0.05);
      const salto = 1.3 * Math.exp(-dt / 0.13) * Math.abs(Math.sin(dt * 17));
      const sy = 1 - 0.16 * urto;
      mesh.position.set(FETTA.x, suolo + FETTA.r * sy + salto, FETTA.z);
      mesh.rotation.set(0, verso + 0.32 * Math.exp(-dt / 0.22) * Math.sin(dt * 21), 0.1 * Math.exp(-dt / 0.2) * Math.sin(dt * 14));
      mesh.scale.set(1 + 0.1 * urto, sy, 1);
    }
  }, [m.t, m.lampo, mesh]);

  return <primitive object={mesh} />;
};
