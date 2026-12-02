// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania: materiali fisici (luce, ombre) con un pezzo di GLSL che decide colore, luce propria, ruvidità, rilievo e foschia.
import * as THREE from "three";

/** Rumori GLSL con nomi propri (niente conflitti con le altre città). */
export const RUMORE_CT = /* glsl */ `
float ctH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float ctN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ctH(i), ctH(i + vec2(1.0, 0.0)), f.x), mix(ctH(i + vec2(0.0, 1.0)), ctH(i + vec2(1.0, 1.0)), f.x), f.y);
}
float ctF(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * ctN(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
// come ctF, ma le ottave più fini di un pixel (lato = quanto p cambia in un pixel) diventano il loro valore medio
float ctFL(vec2 p, float lato) {
  float a = 0.5, s = 0.0, f = 1.0;
  for (int k = 0; k < 5; k++) {
    float vede = 1.0 - smoothstep(0.12, 0.35, lato * f);
    s += a * mix(0.5, ctN(p), vede);
    p = p * 2.03 + 1.7; f *= 2.03; a *= 0.5;
  }
  return s;
}
vec2 ctV(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(ctH(g + o), ctH(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
`;

/**
 * MeshStandardMaterial con GLSL. Nel corpo ci sono: pw (posizione nel mondo), pl (locale), nl (normale locale),
 * base (centro dell'istanza nel mondo), col (colore, parte da quello del materiale), emis (luce propria),
 * rug (ruvidità), met (metallo), alt (rilievo in unità), neb (0-1 foschia) e nebCol (colore della foschia).
 */
export const materialeCT = (chiave: string, uniforms: Record<string, THREE.IUniform>, testa: string, corpo: string, param: THREE.MeshStandardMaterialParameters = {}) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...param });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPw; varying vec3 vPl; varying vec3 vNl; varying vec3 vBase;").replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      {
        vec4 wq = vec4(transformed, 1.0); vec4 b0 = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
        wq = instanceMatrix * wq; b0 = instanceMatrix * b0;
        #endif
        vPw = (modelMatrix * wq).xyz; vBase = (modelMatrix * b0).xyz; vPl = position; vNl = normal;
      }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vPw; varying vec3 vPl; varying vec3 vNl; varying vec3 vBase;
        ${RUMORE_CT}
        ${testa}
        vec3 gEmisCT = vec3(0.0); float gRugCT = 0.8; float gMetCT = 0.0; float gAltCT = 0.0; float gNebCT = 0.0; vec3 gNebColCT = vec3(0.0);`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec3 pw = vPw, pl = vPl, nl = normalize(vNl), base = vBase;
          vec3 col = diffuseColor.rgb; vec3 emis = vec3(0.0); float rug = roughness; float met = metalness; float alt = 0.0;
          float neb = 0.0; vec3 nebCol = vec3(0.0);
          ${corpo}
          diffuseColor.rgb = col; gEmisCT = emis; gRugCT = rug; gMetCT = met; gAltCT = alt; gNebCT = neb; gNebColCT = nebCol;
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = gRugCT;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = gMetCT;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 sp = -vViewPosition;
          vec3 sx = dFdx(sp), sy = dFdy(sp);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec2 dh = vec2(dFdx(gAltCT), dFdy(gAltCT));
          vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - grad);
        }`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEmisCT;")
      .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, gNebColCT, gNebCT);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `catania-${chiave}`;
  return m;
};
