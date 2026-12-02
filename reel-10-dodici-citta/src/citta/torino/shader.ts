// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Torino: materiali fisici (luce, ombre) con un pezzo di GLSL che decide colore, luce propria, ruvidità, rilievo e foschia.
import * as THREE from "three";

/** Rumori GLSL con nomi propri (niente conflitti con le altre città). */
export const RUMORE_TO = /* glsl */ `
float toH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float toN(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(toH(i), toH(i + vec2(1.0, 0.0)), f.x), mix(toH(i + vec2(0.0, 1.0)), toH(i + vec2(1.0, 1.0)), f.x), f.y);
}
float toF(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * toN(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
vec2 toV(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(toH(g + o), toH(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
`;

/**
 * MeshStandardMaterial con GLSL. Nel corpo ci sono: pw (posizione nel mondo), pl (locale), nl (normale locale),
 * base (centro dell'istanza nel mondo), uvq (uv della geometria), col (colore, parte da quello del materiale), emis (luce propria),
 * rug (ruvidità), met (metallo), alt (rilievo in unità), neb (0-1 foschia) e nebCol (colore della foschia).
 */
export const materialeTO = (chiave: string, uniforms: Record<string, THREE.IUniform>, testa: string, corpo: string, param: THREE.MeshStandardMaterialParameters = {}) => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...param });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vPw; varying vec3 vPl; varying vec3 vNl; varying vec3 vBase; varying vec2 vUvTO;").replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      {
        vec4 wq = vec4(transformed, 1.0); vec4 b0 = vec4(0.0, 0.0, 0.0, 1.0);
        #ifdef USE_INSTANCING
        wq = instanceMatrix * wq; b0 = instanceMatrix * b0;
        #endif
        vPw = (modelMatrix * wq).xyz; vBase = (modelMatrix * b0).xyz; vPl = position; vNl = normal; vUvTO = uv;
      }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vPw; varying vec3 vPl; varying vec3 vNl; varying vec3 vBase; varying vec2 vUvTO;
        ${RUMORE_TO}
        ${testa}
        vec3 gEmisTO = vec3(0.0); float gRugTO = 0.8; float gMetTO = 0.0; float gAltTO = 0.0; float gNebTO = 0.0; vec3 gNebColTO = vec3(0.0);`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec3 pw = vPw, pl = vPl, nl = normalize(vNl), base = vBase; vec2 uvq = vUvTO;
          vec3 col = diffuseColor.rgb; vec3 emis = vec3(0.0); float rug = roughness; float met = metalness; float alt = 0.0;
          float neb = 0.0; vec3 nebCol = vec3(0.0);
          ${corpo}
          diffuseColor.rgb = col; gEmisTO = emis; gRugTO = rug; gMetTO = met; gAltTO = alt; gNebTO = neb; gNebColTO = nebCol;
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = gRugTO;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = gMetTO;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 sp = -vViewPosition;
          vec3 sx = dFdx(sp), sy = dFdy(sp);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec2 dh = vec2(dFdx(gAltTO), dFdy(gAltTO));
          vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - grad);
        }`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEmisTO;")
      .replace("#include <opaque_fragment>", "outgoingLight = mix(outgoingLight, gNebColTO, gNebTO);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `torino-${chiave}`;
  return m;
};
