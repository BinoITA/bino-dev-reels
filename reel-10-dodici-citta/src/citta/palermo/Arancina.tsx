// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// L'arancina vera, accanto ai piedi di Bino e a fuoco: una palla dorata di pangrattato fritto e, davanti,
// l'altra metà tagliata che mostra il riso allo zafferano, il ragù con i piselli e il formaggio filante.
// (Catania avrà l'arancino a punta: nel montaggio stanno uno accanto all'altro per la battuta arancinA/arancinO.)
import React, { useMemo } from "react";
import * as THREE from "three";
import { luminoso, materiale } from "../napoli/attrezzi";

const GLSL_CROSTA = /* glsl */ `
uniform float uGiro; // quante celle attorno (la mezza sfera ne ha metà)
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec2 q = vec2(uv.x * uGiro, uv.y * 36.0);
  float grumi = n_f(q * 0.2 + 3.0);
  vec3 c = mix(vec3(0.42, 0.2, 0.035), vec3(0.82, 0.5, 0.13), smoothstep(0.3, 0.75, grumi));
  c = mix(c, vec3(0.26, 0.1, 0.015), smoothstep(0.5, 0.8, n_f(q * 0.08 + 1.0)) * 0.6);
  vec3 v = n_vor(q);
  float bric = 1.0 - smoothstep(0.0, 0.55, v.x);
  float fessura = smoothstep(0.0, 0.09, v.y);
  c *= 0.78 + 0.3 * bric * fessura;
  c = mix(c, vec3(0.2, 0.065, 0.01), step(0.9, v.z) * bric * 0.7);
  c = mix(c, vec3(1.0, 0.75, 0.3), step(v.z, 0.05) * bric * 0.5);
  gAlt = 0.06 * smoothstep(0.3, 0.8, grumi) + 0.045 * bric * fessura;
  gRuvido = 0.62 - 0.3 * bric * fessura;
  return c;
}`;

// la faccia del taglio: un filo di crosta, l'anello di riso giallo, il cuore di ragù con piselli e formaggio
const GLSL_TAGLIO = /* glsl */ `
uniform float uR;
float chicchi(vec2 p, out float id) {
  vec2 g = floor(p), f = fract(p);
  float best = 9.0; id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 cc = g + o;
    float h = n_h(cc * 1.31 + 0.7);
    vec2 r = o + vec2(n_h(cc), n_h(cc + 5.7)) * 0.8 + 0.1 - f;
    float an = h * 6.283;
    vec2 rr = mat2(cos(an), -sin(an), sin(an), cos(an)) * r;
    float d = length(rr * vec2(1.0, 2.3));
    if (d < best) { best = d; id = h; }
  }
  return best;
}
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec2 q = pl.xy / uR;
  float r = length(q);
  float bordoCuore = 0.46 + 0.07 * (n_v(q * 5.0) - 0.5);
  vec3 c;
  if (r > 0.9) {
    // la crosta tagliata: dorata fuori, più chiara verso il riso
    c = mix(vec3(0.85, 0.48, 0.09), vec3(0.45, 0.16, 0.02), smoothstep(0.9, 1.0, r)) * (0.8 + 0.3 * n_v(q * 40.0));
    gAlt = 0.03 * n_v(q * 40.0);
    gRuvido = 0.6;
  } else if (r > bordoCuore) {
    float id;
    float d = chicchi(q * 13.0, id);
    float chicco = smoothstep(0.52, 0.34, d);
    c = mix(vec3(0.66, 0.32, 0.02), vec3(1.0, 0.66, 0.08), id);
    c = mix(vec3(0.34, 0.13, 0.01), c, chicco);
    gAlt = 0.04 * chicco;
    gRuvido = 0.45;
  } else {
    vec3 v = n_vor(q * 16.0);
    c = mix(vec3(0.16, 0.03, 0.008), vec3(0.42, 0.09, 0.02), v.z) * (0.7 + 0.45 * smoothstep(0.0, 0.35, v.y));
    // piselli
    vec3 vp = n_vor(q * 6.0 + 4.0);
    float pis = step(0.55, vp.z) * smoothstep(0.3, 0.24, vp.x);
    c = mix(c, vec3(0.12, 0.42, 0.03) * (0.65 + 0.6 * smoothstep(0.3, 0.0, vp.x - 0.06)), pis);
    // il formaggio filante, una colata in mezzo al ragù
    float fo = smoothstep(0.2, 0.12, length((q - vec2(0.06, -0.04)) * vec2(1.0, 1.5)) + 0.06 * n_v(q * 9.0));
    c = mix(c, vec3(0.95, 0.9, 0.72), fo);
    gAlt = 0.02 * v.y + 0.06 * pis * sqrt(max(0.0, 1.0 - vp.x * vp.x / 0.09)) + 0.04 * fo;
    gRuvido = mix(0.4, 0.25, max(pis, fo));
  }
  return c;
}`;

const GLSL_VAPORE_A = /* glsl */ `
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 p = uv;
  float sale = t * 1.5;
  float curva = 0.15 * sin(p.y * 4.0 - sale * 1.6) * p.y;
  float n = n_f(vec2((p.x + curva) * 3.0, p.y * 2.2 - sale));
  float filo = smoothstep(0.42, 0.0, abs(p.x - 0.5 + curva) - 0.03 - 0.15 * p.y);
  float a = filo * smoothstep(0.38, 0.75, n) * smoothstep(0.0, 0.12, p.y) * smoothstep(1.0, 0.4, p.y);
  return vec4(vec3(1.0, 0.93, 0.85), a * 0.55);
}`;

export const Arancine: React.FC<{ t: number; tagliata: [number, number, number]; intera: [number, number, number]; R: number }> = ({ t, tagliata, intera, R }) => {
  const parti = useMemo(() => {
    const crostaSfera = materiale("palermo-arancina-sfera", GLSL_CROSTA, { roughness: 0.5, envMapIntensity: 0.4 }, { uGiro: { value: 72 } });
    const crostaMezza = materiale("palermo-arancina-mezza", GLSL_CROSTA, { roughness: 0.5, envMapIntensity: 0.4 }, { uGiro: { value: 36 } });
    const taglio = materiale("palermo-arancina-taglio", GLSL_TAGLIO, { roughness: 0.45, envMapIntensity: 0.3 }, { uR: { value: R } });
    const vapore = luminoso(GLSL_VAPORE_A, { trasparente: true, lato: THREE.DoubleSide });
    const gSfera = new THREE.SphereGeometry(R, 64, 40);
    const gMezza = new THREE.SphereGeometry(R, 48, 40, Math.PI, Math.PI); // la metà con z ≤ 0: il taglio guarda +z
    const gTaglio = new THREE.CircleGeometry(R, 64);
    return { crostaSfera, crostaMezza, taglio, vapore, gSfera, gMezza, gTaglio };
  }, [R]);
  parti.vapore.u.uT.value = t;
  return (
    <group>
      {/* l'arancina intera, un po' più indietro */}
      <mesh geometry={parti.gSfera} material={parti.crostaSfera.mat} position={intera} scale={[1, 1.04, 1]} castShadow receiveShadow />
      {/* la metà tagliata, appoggiata sul dorso con il taglio verso l'alto e verso la camera */}
      <group position={tagliata} rotation={[-0.95, 0.28, 0.05]}>
        <mesh geometry={parti.gMezza} material={parti.crostaMezza.mat} castShadow receiveShadow />
        <mesh geometry={parti.gTaglio} material={parti.taglio.mat} position={[0, 0, 0.005]} receiveShadow />
      </group>
      {/* il vapore che sale dal taglio */}
      <mesh material={parti.vapore.mat} position={[tagliata[0] + 0.2, tagliata[1] + R * 1.7, tagliata[2] - 0.3]} scale={[R * 1.4, R * 3.0, 1]}>
        <planeGeometry args={[1, 1]} />
      </mesh>
    </group>
  );
};
