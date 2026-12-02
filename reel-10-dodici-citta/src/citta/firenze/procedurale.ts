// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Attrezzi per le scene di Firenze e Roma: un materiale "fisico" (luci, ombre, nebbia) il cui colore, ruvidità,
// rilievo e luce propria vengono da una funzione GLSL; un cielo a cupola; le macchie morbide per le particelle.
import * as THREE from "three";

/** Rumori GLSL (nomi propri, per non scontrarsi con quelli di comune.ts). */
export const RUMORE = /* glsl */ `
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float rum(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * rum(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float fbm3(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 3; k++) { s += a * rum(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
vec2 vor(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(hh(g + o), hh(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
// linea morbida e senza scalini anche da lontano (w = mezza larghezza)
float linea(float x, float w) { float fw = max(fwidth(x), 1e-4); return 1.0 - smoothstep(w - fw, w + fw, abs(x)); }
float passo(float a, float x) { float fw = max(fwidth(x), 1e-4); return smoothstep(a - fw, a + fw, x); }
`;

export type OpzioniMateriale = {
  /** nome unico (cache dei programmi di Three) */
  nome: string;
  /**
   * GLSL che definisce: vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci)
   *   po = posizione nell'oggetto, pm = nel mondo, nm = normale nel mondo, ci = centro dell'istanza nel mondo (InstancedMesh).
   * Ritorna il colore (si moltiplica per il colore dell'istanza). Può scrivere: gRuv (ruvidità), gMet (metallo),
   * gLuce (luce propria), gAlt (rilievo in unità), gAlfa (0 = buco).
   */
  glsl: string;
  uniforms?: Record<string, THREE.IUniform>;
  ruvido?: number;
  metallo?: number;
  env?: number;
  doppio?: boolean;
  trasparente?: boolean;
  nebbia?: boolean;
  piatto?: boolean;
};

export const materiale = (o: OpzioniMateriale) => {
  const m = new THREE.MeshStandardMaterial({
    roughness: o.ruvido ?? 0.85,
    metalness: o.metallo ?? 0,
    envMapIntensity: o.env ?? 0.25,
    side: o.doppio ? THREE.DoubleSide : THREE.FrontSide,
    transparent: !!o.trasparente,
    fog: o.nebbia ?? true,
    flatShading: !!o.piatto,
  });
  if (o.trasparente) m.depthWrite = false;
  const u = o.uniforms ?? {};
  const ruv = (o.ruvido ?? 0.85).toFixed(3);
  const met = (o.metallo ?? 0).toFixed(3);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPo; varying vec3 vPm; varying vec3 vNm; varying vec3 vCi;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        {
          vec4 qq = vec4(transformed, 1.0);
          vec3 nq = objectNormal;
          vCi = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #ifdef USE_INSTANCING
          qq = instanceMatrix * qq; nq = mat3(instanceMatrix) * nq; vCi = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
          #endif
          vPo = transformed; vPm = (modelMatrix * qq).xyz; vNm = normalize(mat3(modelMatrix) * nq);
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vPo; varying vec3 vPm; varying vec3 vNm; varying vec3 vCi;
        float gRuv = ${ruv}; float gMet = ${met}; float gLuce = 0.0; float gAlt = 0.0; float gAlfa = 1.0;
        ${RUMORE}
        ${o.glsl}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb *= superficie(vPo, vPm, normalize(vNm), vCi);
        diffuseColor.a *= gAlfa;
        if (gAlfa < 0.004) discard;`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = gRuv;")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = gMet;")
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        {
          vec3 sp = -vViewPosition;
          vec3 sx = dFdx(sp), sy = dFdy(sp);
          vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
          float det = dot(sx, r1);
          vec2 dh = vec2(dFdx(gAlt), dFdy(gAlt));
          vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
          normal = normalize(abs(det) * normal - grad);
        }`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * gLuce;");
  };
  m.customProgramCacheKey = () => `bino-proc-${o.nome}`;
  return m;
};

/** Un cielo: sfera enorme vista da dentro, colore da una funzione GLSL  vec3 cielo(vec3 d)  (d = direzione). */
export const materialeCielo = (nome: string, glsl: string, uniforms: Record<string, THREE.IUniform>) => {
  const m = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vDir;
      ${RUMORE}
      ${glsl}
      void main() { gl_FragColor = vec4(cielo(normalize(vDir)), 1.0); }`,
  });
  m.name = nome;
  return m;
};

/** Colore in spazio lineare (come lo vuole lo shader) da un esadecimale sRGB. */
export const lin = (hex: string) => new THREE.Color(hex);
export const vec3 = (hex: string) => {
  const c = new THREE.Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};

/** Texture di una macchia tonda e morbida (per pulviscolo e scintille). */
let macchia: THREE.Texture | null = null;
export const texturaPunto = () => {
  if (macchia) return macchia;
  const n = 64;
  const dati = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n - 0.5;
      const v = (y + 0.5) / n - 0.5;
      const r = Math.sqrt(u * u + v * v) * 2;
      const g = Math.max(0, 1 - r) ** 2.2;
      const k = (y * n + x) * 4;
      dati[k] = dati[k + 1] = dati[k + 2] = 255;
      dati[k + 3] = Math.round(g * 255);
    }
  const t = new THREE.DataTexture(dati, n, n, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  macchia = t;
  return t;
};
