// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Lo sfondo della città (versione 2): un grande piano dietro Bino che riceve la sua ombra e si muove
// in parallasse quando la camera gira. Il disegno viene da sfondo() in mondiGlsl.ts.
import React, { useMemo } from "react";
import * as THREE from "three";
import { CAM, P } from "./ancora";
import { atlanteLettere } from "./lettere";
import { GLSL_MONDI } from "./mondiGlsl";

export const Z_SFONDO = -7;

export const Sfondo: React.FC<{ mondo: number; t: number; luce?: number; z?: number }> = ({ mondo, t, luce = 1, z = Z_SFONDO }) => {
  const { mesh, uniforms } = useMemo(() => {
    const uniforms = { uMondo: { value: 0 }, uT: { value: 0 }, uLuce: { value: 1 }, uLettere: { value: atlanteLettere() } };
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.92, metalness: 0, envMapIntensity: 0.15 });
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vPosMondo;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPosMondo = (modelMatrix * vec4(position, 1.0)).xyz;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\nuniform float uMondo; uniform float uT; uniform float uLuce;\nvarying vec3 vPosMondo;\n${GLSL_MONDI}\nvec3 gSfondo = vec3(0.0);`)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          {
            // coordinate "da schermo" come se il piano fosse al posto di Bino
            vec2 q = vec2(vPosMondo.x * ${P.toFixed(1)} + 540.0, 960.0 - (vPosMondo.y - (${CAM.guardaY.toFixed(4)})) * ${P.toFixed(1)});
            gSfondo = sfondo(uMondo, q, uT) * uLuce;
            diffuseColor.rgb = gSfondo * 0.55;
          }`,
        )
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gSfondo * 0.62;");
    };
    m.customProgramCacheKey = () => "sfondo-piano-v2";
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 160), m);
    mesh.position.set(0, CAM.guardaY, Z_SFONDO);
    mesh.receiveShadow = true;
    return { mesh, uniforms };
  }, []);
  uniforms.uMondo.value = mondo;
  uniforms.uT.value = t;
  uniforms.uLuce.value = luce;
  mesh.position.z = z;
  const k = (CAM.distanza - z) / (CAM.distanza - Z_SFONDO);
  mesh.scale.setScalar(k);
  return <primitive object={mesh} />;
};
