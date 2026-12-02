// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Attrezzi per costruire i mondi di Napoli e Palermo (versione 3):
// - aSchermo: dove mettere un oggetto nel mondo perché cada in un punto preciso dello schermo;
// - materiale: un MeshStandardMaterial con il colore, la ruvidità, il rilievo e la luce scritti in GLSL;
// - luminoso: un materiale senza luci (cielo, fuoco, vapore), anche trasparente o additivo.
// Le funzioni GLSL qui hanno nomi propri (n_*) per non scontrarsi con quelle di comune.ts.
import * as THREE from "three";
import { CAM, P } from "../../ancora";

const DIST = 1920 / P / (2 * Math.tan((15 * Math.PI) / 180)); // come CAM3.distanza in Palco.tsx
const GUARDA_Y = CAM.guardaY;

/** La camera del palco con giro 0 (per misurare). */
export const vistaBase = (zoom = 0.84, alto = 0.05) => {
  const cam = new THREE.PerspectiveCamera(30 / zoom, 1080 / 1920, 0.5, 2000);
  cam.position.set(0, GUARDA_Y + Math.sin(alto) * DIST, Math.cos(alto) * DIST);
  cam.lookAt(0, GUARDA_Y, 0);
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  return cam;
};

/** Il punto del piano z = Z che la camera vede in (sx, sy) px sullo schermo 1080×1920. */
export const aSchermo = (sx: number, sy: number, Z: number, zoom = 0.84, alto = 0.05) => {
  const cam = vistaBase(zoom, alto);
  const v = new THREE.Vector3(sx / 540 - 1, 1 - sy / 960, 0.5).unproject(cam);
  const dir = v.sub(cam.position).normalize();
  const k = (Z - cam.position.z) / dir.z;
  return cam.position.clone().add(dir.multiplyScalar(k));
};

/** Quante unità del mondo sono 1 px alla profondità Z (circa). */
export const unitaPerPx = (Z: number, zoom = 0.84, alto = 0.05) => {
  const a = aSchermo(540, 960, Z, zoom, alto);
  const b = aSchermo(640, 960, Z, zoom, alto);
  return (b.x - a.x) / 100;
};

export const GLSL_RUMORE = /* glsl */ `
float n_h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n_v(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(n_h(i), n_h(i + vec2(1.0, 0.0)), f.x), mix(n_h(i + vec2(0.0, 1.0)), n_h(i + vec2(1.0, 1.0)), f.x), f.y);
}
float n_f(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * n_v(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float n_f3(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 3; k++) { s += a * n_v(p); p = p * 2.03 + 1.7; a *= 0.5; } return s / 0.875; }
// x: distanza dal punto più vicino, y: distanza dal bordo, z: numero a caso della cella
vec3 n_vor(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(n_h(g + o), n_h(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = n_h(g + o + 13.1); } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), id);
}
`;

type Uniformi = Record<string, { value: unknown }>;

/**
 * Un materiale fisico con la superficie in GLSL. Il codice deve definire
 *   vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t)
 * (pm posizione nel mondo, pl posizione nell'oggetto, nm normale nel mondo) e può scrivere
 * gRuvido (0-1), gAlt (rilievo in unità), gEmiss (luce propria, colore), oppure fare discard.
 * gBase è il colore del materiale (con quello delle istanze, se ci sono).
 */
export const materiale = (chiave: string, glsl: string, opz: THREE.MeshStandardMaterialParameters = {}, uniformi: Uniformi = {}) => {
  const u: Uniformi = { uT: { value: 0 }, ...uniformi };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, envMapIntensity: 0.25, ...opz });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPosM; varying vec3 vPosL; varying vec3 vNorM; varying vec2 vUvS;")
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        {
          vec4 pm = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
          pm = instanceMatrix * pm;
          #endif
          vPosM = (modelMatrix * pm).xyz; vPosL = transformed; vUvS = uv;
          vNorM = normalize(mat3(modelMatrix) * objectNormal);
        }`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uT;
        varying vec3 vPosM; varying vec3 vPosL; varying vec3 vNorM; varying vec2 vUvS;
        float gAlt = 0.0; float gRuvido = 0.8; vec3 gEmiss = vec3(0.0); vec3 gBase = vec3(1.0);
        ${GLSL_RUMORE}
        ${glsl}`,
      )
      .replace("#include <color_fragment>", "#include <color_fragment>\ngBase = diffuseColor.rgb;\ndiffuseColor.rgb = superficie(vPosM, vPosL, normalize(vNorM), vUvS, uT);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = gRuvido;")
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
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gEmiss;");
  };
  mat.customProgramCacheKey = () => `nap-pal-${chiave}`;
  return { mat, u };
};

/**
 * Un materiale senza luci: il codice deve definire vec4 colore(vec3 pm, vec2 uv, float t) (rgb lineare, alfa).
 * additivo: la luce si somma (fuoco, scintille); altrimenti si mescola con l'alfa (vapore, farina, cielo).
 */
export const luminoso = (glsl: string, opz: { additivo?: boolean; trasparente?: boolean; lato?: THREE.Side; profondita?: boolean } = {}, uniformi: Uniformi = {}) => {
  const u: Uniformi = { uT: { value: 0 }, ...uniformi };
  const mat = new THREE.ShaderMaterial({
    uniforms: u,
    vertexShader: /* glsl */ `
      varying vec3 vPosM; varying vec2 vUvS;
      void main() {
        vec4 pm = vec4(position, 1.0);
        #ifdef USE_INSTANCING
        pm = instanceMatrix * pm;
        #endif
        vPosM = (modelMatrix * pm).xyz; vUvS = uv;
        gl_Position = projectionMatrix * viewMatrix * vec4(vPosM, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT;
      varying vec3 vPosM; varying vec2 vUvS;
      ${GLSL_RUMORE}
      ${glsl}
      void main() { gl_FragColor = colore(vPosM, vUvS, uT); }`,
    transparent: !!(opz.additivo || opz.trasparente),
    blending: opz.additivo ? THREE.AdditiveBlending : THREE.NormalBlending,
    depthWrite: opz.profondita ?? !(opz.additivo || opz.trasparente),
    side: opz.lato ?? THREE.FrontSide,
    toneMapped: false,
  });
  return { mat, u };
};
