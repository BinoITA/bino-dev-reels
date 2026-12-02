// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania: l'arancino a punta, come lo fanno a Catania (la forma ricorda l'Etna). È grande, a fuoco, accanto al piede
// di Bino, con la stessa crosta di pangrattato fritto dell'arancina di Palermo (così la battuta arancinA/arancinO si
// vede: stessa crosta, forma diversa). Fuma sempre un po' dalla punta e sul colpo 32 sbuffa insieme all'Etna.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materialeCT, RUMORE_CT } from "./shader";

/** Il profilo (raggio, altezza): base tonda e larga, fianchi dritti, punta. */
const PROFILO: [number, number][] = [
  [0.0, 0.0],
  [1.6, 0.0],
  [2.2, 0.12],
  [2.48, 0.42],
  [2.55, 0.8],
  [2.45, 1.3],
  [2.2, 1.95],
  [1.85, 2.7],
  [1.45, 3.45],
  [1.03, 4.2],
  [0.62, 4.85],
  [0.3, 5.3],
  [0.1, 5.55],
  [0.0, 5.62],
];
export const ALTEZZA_ARANCINO = 5.62;

/** Il morso: una sfera che taglia il fianco rivolto verso la camera (un po' a destra), fino quasi al cuore. */
const DIR_MORSO = new THREE.Vector3(0.42, 0, 0.91).normalize();
const MORSO = { centro: DIR_MORSO.clone().multiplyScalar(1.78).add(new THREE.Vector3(0, 3.1, 0)), r: 1.32 };
const LATO_MORSO = new THREE.Vector3().crossVectors(DIR_MORSO, new THREE.Vector3(0, 1, 0)).normalize();

/** La crosta dell'arancina di Palermo (palermo.tsx, pal_crosta), qui in 3 proiezioni (niente giunture sul cono). */
const TESTA_ARANCINO = /* glsl */ `
vec3 arVor(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(ctH(g + o), ctH(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = ctH(g + o + 13.1); } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), id);
}
vec3 arCrosta(vec2 p, out float h, out float lu) {
  float grumi = ctF(p * 2.6 + 3.0);
  float zone = ctF(p * 0.9 + 1.0);
  vec3 c = mix(vec3(0.62, 0.26, 0.035), vec3(0.95, 0.56, 0.1), smoothstep(0.3, 0.75, grumi));
  c = mix(c, vec3(0.36, 0.12, 0.015), smoothstep(0.55, 0.8, zone) * 0.55);
  vec3 v = arVor(p * 7.0);
  float bric = 1.0 - smoothstep(0.0, 0.55, v.x);
  float fessura = smoothstep(0.0, 0.08, v.y);
  c *= 0.82 + 0.25 * bric * fessura;
  c = mix(c, vec3(0.22, 0.07, 0.01), step(0.9, v.z) * bric * 0.7);
  c = mix(c, vec3(1.0, 0.75, 0.3), step(v.z, 0.06) * bric * 0.5);
  h = 0.09 * smoothstep(0.3, 0.8, grumi) + 0.025 * bric * fessura;
  lu = 0.35 + 0.3 * bric * smoothstep(0.4, 0.8, grumi);
  return c;
}
`;

/** Il riso allo zafferano e il ragù con i piselli (palermo.tsx, pal_riso e pal_ragu): si vedono nel morso. */
const TESTA_DENTRO = /* glsl */ `
uniform vec4 uMorso; uniform vec3 uMorsoDir;
// il bordo del morso non è un cerchio: i denti lasciano dei lobi
float arMorso(vec3 q) {
  vec3 d = q - uMorso.xyz;
  vec3 lato = normalize(cross(uMorsoDir, vec3(0.0, 1.0, 0.0)));
  float ang = atan(dot(d, lato), d.y);
  return length(d) - uMorso.w * (1.0 + 0.07 * sin(7.0 * ang + 0.5));
}
vec3 arRiso(vec2 p, out float h) {
  vec2 g = floor(p * 5.0), f = fract(p * 5.0);
  float best = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 cc = g + o;
    float hh = ctH(cc * 1.31 + 0.7);
    vec2 r = o + vec2(ctH(cc), ctH(cc + 5.7)) * 0.8 + 0.1 - f;
    float an = hh * 6.283;
    vec2 rr = mat2(cos(an), -sin(an), sin(an), cos(an)) * r;
    float d = length(rr * vec2(1.0, 2.3));
    if (d < best) { best = d; id = hh; }
  }
  float chicco = smoothstep(0.52, 0.34, best);
  // riso allo zafferano: più giallo e più chiaro della crosta, perché il morso si veda subito
  vec3 c = mix(vec3(0.95, 0.76, 0.3), vec3(1.0, 0.92, 0.58), id);
  c = mix(vec3(0.55, 0.3, 0.03), c, chicco);
  h = 0.035 * chicco;
  return c;
}
vec3 arRagu(vec2 p, out float h) {
  vec3 v = arVor(p * 6.0);
  vec3 c = mix(vec3(0.16, 0.03, 0.008), vec3(0.38, 0.08, 0.02), v.z);
  c *= 0.7 + 0.45 * smoothstep(0.0, 0.35, v.y);
  vec3 vp = arVor(p * 3.2 + 4.0);
  float pis = step(0.8, vp.z) * smoothstep(0.22, 0.17, vp.x);
  vec3 verde = vec3(0.12, 0.4, 0.03) * (0.65 + 0.6 * smoothstep(0.25, 0.0, vp.x - 0.06));
  c = mix(c, verde, pis);
  h = 0.02 * v.y + 0.08 * pis * sqrt(max(0.0, 1.0 - vp.x * vp.x / 0.0625));
  return c;
}
`;

const CORPO_ARANCINO = /* glsl */ `
  vec3 w = pow(abs(nl), vec3(4.0));
  w /= (w.x + w.y + w.z);
  float h1, h2, h3, l1, l2, l3;
  vec3 c1 = arCrosta(pl.zy + 11.0, h1, l1);
  vec3 c2 = arCrosta(pl.xz + 23.0, h2, l2);
  vec3 c3 = arCrosta(pl.xy, h3, l3);
  col = c1 * w.x + c2 * w.y + c3 * w.z;
  alt = h1 * w.x + h2 * w.y + h3 * w.z;
  float lu = l1 * w.x + l2 * w.y + l3 * w.z;
  rug = mix(0.85, 0.08, lu);
  // la base, appoggiata, è un po' più fritta
  col *= 0.75 + 0.25 * smoothstep(0.0, 0.6, pl.y);
  // il morso: dentro il riso giallo, e il ragù al centro (vicino all'asse dell'arancino)
  float dm = arMorso(pl);
  if (dm < 0.05) {
    float hr, hg;
    vec2 pm = pl.xy * 1.3 + pl.z * 0.6;
    vec3 riso = arRiso(pm, hr);
    vec3 ragu = arRagu(pm, hg);
    float cuore = smoothstep(0.95, 0.75, length(pl.xz) + 0.12 * (ctN(pm * 3.0) - 0.5));
    vec3 dentro = mix(riso, ragu, cuore);
    // il bordo del morso: una riga di crosta più scura
    float orlo = smoothstep(-0.1, 0.04, dm);
    col = mix(dentro, col * 0.55, orlo);
    alt = mix(mix(hr, hg, cuore), alt, orlo);
    rug = mix(mix(0.5, 0.3, cuore), rug, orlo);
    // dentro è caldo e fa luce (il morso resta leggibile anche in ombra)
    emis = dentro * (1.0 - orlo) * 0.22;
  }
  emis += col * 0.06;
`;

const creaVapore = (n: number) => {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vDati;
      void main() {
        vUv = uv;
        vec4 centro = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(instanceMatrix[0].xyz);
        vec4 mvp = viewMatrix * centro;
        mvp.xy += position.xy * s;
        vDati = instanceColor;
        gl_Position = projectionMatrix * mvp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT;
      varying vec2 vUv; varying vec3 vDati;
      ${RUMORE_CT}
      void main() {
        vec2 d = vUv - 0.5;
        // filo di vapore: più stretto in orizzontale, mosso dal rumore
        d.x += (ctN(vec2(vUv.y * 3.0 + vDati.x * 7.0, uT * 1.5)) - 0.5) * 0.35;
        float r = length(d * vec2(1.6, 1.0)) * 2.0;
        float n = ctF(d * 3.0 + vDati.x * 9.0 + vec2(0.0, -uT * 0.8));
        float a = smoothstep(1.0, 0.25, r + (n - 0.5) * 0.9) * vDati.z;
        if (a < 0.004) discard;
        vec3 c = vec3(0.95, 0.9, 0.85) * (0.7 + 0.4 * n) + vec3(1.0, 0.45, 0.15) * 0.18;
        gl_FragColor = vec4(c * a, a);
      }`,
  });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, n);
  m.frustumCulled = false;
  m.setColorAt(0, new THREE.Color());
  return { m, mat };
};

const N_FILI = 12;
const N_SBUFFO = 12;

/** ts = secondi dallo sbuffo dell'Etna (negativo: niente sbuffo). */
export const Arancino: React.FC<{ t: number; ts: number; pos: [number, number, number] }> = ({ t, ts, pos }) => {
  const { mesh, vapore, mv, semi } = useMemo(() => {
    const curva = new THREE.SplineCurve(PROFILO.map(([x, y]) => new THREE.Vector2(x, y)));
    const punti = curva.getPoints(64);
    punti[0].set(0, 0);
    punti[punti.length - 1].set(0, ALTEZZA_ARANCINO);
    const g = new THREE.LatheGeometry(punti, 96);
    // fatto a mano: qualche bozza sulla superficie, poi il morso (i vertici dentro la sfera vanno sulla sua superficie)
    const p = g.getAttribute("position") as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const r = Math.hypot(v.x, v.z);
      if (r > 1e-4) {
        const th = Math.atan2(v.z, v.x);
        const bozza = 0.07 * Math.sin(3 * th + 1.3) * Math.sin(2.2 * v.y) + 0.05 * Math.sin(5 * th + 0.5 + v.y * 1.7);
        const k = (r + bozza * Math.min(1, v.y / 0.5)) / r;
        v.x *= k;
        v.z *= k;
      }
      const d = v.clone().sub(MORSO.centro);
      const ang = Math.atan2(d.dot(LATO_MORSO), d.y);
      const rm = MORSO.r * (1 + 0.07 * Math.sin(7 * ang + 0.5));
      if (d.length() < rm) v.copy(MORSO.centro).addScaledVector(d.normalize(), rm);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const uniforms = { uMorso: { value: new THREE.Vector4(MORSO.centro.x, MORSO.centro.y, MORSO.centro.z, MORSO.r) }, uMorsoDir: { value: DIR_MORSO.clone() } };
    const mat = materialeCT("arancino", uniforms, TESTA_ARANCINO + TESTA_DENTRO, CORPO_ARANCINO, { roughness: 0.5, envMapIntensity: 0.9 });
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const { m: vapore, mat: mv } = creaVapore(N_FILI + N_SBUFFO);
    const r = generatore(13);
    const semi = Array.from({ length: N_FILI + N_SBUFFO }, () => [r(), r(), r()]);
    return { mesh, vapore, mv, semi };
  }, []);

  const punta = pos[1] + ALTEZZA_ARANCINO;
  useLayoutEffect(() => {
    mv.uniforms.uT.value = t;
    const o = new THREE.Object3D();
    const arr = vapore.instanceColor!.array as Float32Array;
    semi.forEach(([a, b, c], i) => {
      let x = 0;
      let y = -500;
      let s = 0.001;
      let alfa = 0;
      if (i < N_FILI) {
        // il vapore continuo: fili che salgono dalla punta e dal morso (dentro è caldo), si allargano e spariscono
        const P = 1.3;
        const e = ((((t / P + i / N_FILI) % 1) + 1) % 1) * P;
        const k = e / P;
        const dalMorso = i % 3 !== 0;
        const x0 = dalMorso ? pos[0] + MORSO.centro.x * 0.55 : pos[0];
        const y0 = dalMorso ? pos[1] + MORSO.centro.y + 0.2 : punta + 0.2;
        x = x0 + Math.sin(e * 3 + a * 6) * 0.35 * k + (a - 0.5) * 0.3;
        y = y0 + 4.2 * k;
        s = 0.5 + 1.8 * k * (0.7 + 0.6 * b);
        alfa = Math.min(1, k / 0.12) * (1 - k) * 0.55;
      } else if (ts > 0) {
        // lo sbuffo del colpo 32: uno spruzzo più grande e più bianco
        const e = ts - (i - N_FILI) * 0.015;
        if (e > 0) {
          const k = 1 - Math.exp(-e / 0.22);
          x = pos[0] + (a - 0.5) * 2.2 * k + 0.8 * e;
          y = punta + 0.4 + 5.5 * k + 2 * e;
          s = 0.8 + 3.0 * k * (0.7 + 0.6 * c);
          alfa = Math.min(1, e / 0.03) * Math.exp(-e / 0.6) * 0.75;
        }
      }
      o.position.set(x, y, pos[2] + 0.4 + (b - 0.5) * 0.5);
      o.scale.set(s, s * 1.5, s);
      o.updateMatrix();
      vapore.setMatrixAt(i, o.matrix);
      arr[i * 3] = a;
      arr[i * 3 + 2] = alfa;
    });
    vapore.instanceMatrix.needsUpdate = true;
    vapore.instanceColor!.needsUpdate = true;
  }, [t, ts, vapore, mv, semi, pos, punta]);

  // sul colpo 32 l'arancino fa un saltello (anche lui "erutta")
  const salto = ts > 0 && ts < 0.3 ? Math.sin((Math.PI * ts) / 0.3) * 0.6 : 0;
  return (
    <>
      <group position={[pos[0], pos[1] + salto, pos[2]]} rotation={[0, 0, 0.03]}>
        <primitive object={mesh} />
      </group>
      <primitive object={vapore} />
      {/* una luce calda tutta sua: la crosta resta dorata anche sotto la luna */}
      <pointLight position={[pos[0] - 3, pos[1] + 5, pos[2] + 7]} intensity={70} distance={18} decay={1.6} color="#ffbd7a" />
    </>
  );
};
