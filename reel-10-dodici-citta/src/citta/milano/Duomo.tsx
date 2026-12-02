// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Milano (versione 3): piazza del Duomo all'ora blu, con la nebbia. Tutto codice.
// - la facciata del Duomo in marmo di Candoglia (bianco rosato) illuminata dai fari, con il timpano, i sei contrafforti
//   e le loro guglie con le statue, le gugliette lungo gli spioventi, le finestre gotiche;
// - dietro, la foresta di guglie sui tetti e la guglia maggiore con la Madonnina d'oro che brilla;
// - la piazza bagnata (specchio vero) con il disegno delle lastre, la nebbia che scorre, i piccioni che volano.
import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { generatore, texturaRumore } from "../../caso";
import type { Momento } from "../tipi";

const SUOLO = -8.5;
const ZF = -180; // la facciata
const ZT = ZF - 55; // il tiburio con la guglia maggiore (più vicino del vero, se no la Madonnina esce dallo schermo)
const FOSCHIA = new THREE.Color(0.05, 0.07, 0.13);

const RUMORE = /* glsl */ `
float hh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++) { s += a * vn(p); p = p * 2.07 + 1.3; a *= 0.5; } return s; }
`;

// ------------------------------------------------------------------------------------------------ marmo illuminato

/**
 * Il marmo di Candoglia illuminato dai fari della piazza: più chiaro in basso e sulle facce verso la camera, le guglie
 * che si spengono piano verso il cielo; tipo 0 = facciata (con finestre e trafori), 1 = guglie e contrafforti, 2 = oro.
 */
const creaMarmo = (tipo: number, u: { uT: { value: number } }) =>
  new THREE.ShaderMaterial({
    uniforms: { ...u, uTipo: { value: tipo } },
    vertexShader: /* glsl */ `
      varying vec3 vPM; varying vec3 vN;
      void main() {
        #ifdef USE_INSTANCING
          vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
        #endif
        vPM = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT; uniform float uTipo;
      varying vec3 vPM; varying vec3 vN;
      const vec3 FOSCHIA = vec3(${FOSCHIA.r}, ${FOSCHIA.g}, ${FOSCHIA.b});
      ${RUMORE}
      float sdArco(vec2 q, float w, float h) {
        float hs = h - 0.866 * w;
        if (q.y < hs) return max(abs(q.x) - 0.5 * w, -q.y);
        return max(length(q - vec2(-0.5 * w, hs)), length(q - vec2(0.5 * w, hs))) - w;
      }
      void main() {
        vec3 n = normalize(vN);
        float y = vPM.y - (${SUOLO.toFixed(2)}); // metri dal suolo
        vec3 c;
        if (uTipo > 1.5) {
          // oro della Madonnina: brilla, con un luccichio che passa
          float l = 0.6 + 0.4 * max(dot(n, normalize(vec3(-0.3, 0.4, 1.0))), 0.0);
          c = vec3(1.0, 0.68, 0.22) * (2.6 * l + 1.6 * pow(0.5 + 0.5 * sin(uT * 2.6 + vPM.y * 0.8), 8.0));
          gl_FragColor = vec4(c, 1.0);
          return;
        }
        vec3 marmo = vec3(0.93, 0.85, 0.82) * (0.88 + 0.18 * vn(vPM.xy * vec2(0.6, 0.15)));
        // venature rosate del Candoglia
        marmo = mix(marmo, vec3(0.86, 0.66, 0.64), smoothstep(0.62, 0.8, fbm(vPM.xy * 0.09 + vPM.z * 0.05)) * 0.5);
        // i fari: dal basso, davanti; le facce in ombra prendono il blu del cielo
        vec3 L = normalize(vec3(0.15, 0.35, 1.0));
        float lam = max(dot(n, L), 0.0);
        float alto = smoothstep(10.0, 70.0, y);
        vec3 faro = vec3(1.0, 0.84, 0.64) * (1.05 - 0.6 * alto) * (0.22 + 0.78 * lam);
        vec3 cielo = vec3(0.08, 0.11, 0.22) * (0.6 + 0.4 * max(n.y, 0.0));
        c = marmo * (faro + cielo);
        if (uTipo < 0.5 && n.z > 0.5) {
          // facciata: lesene verticali, cornici orizzontali, finestre gotiche scure, file di statue
          float x = vPM.x;
          float les = smoothstep(0.04, 0.0, abs(fract(x / 1.15) - 0.5) - 0.42);
          c *= 1.0 - 0.38 * les * step(6.0, y);
          // ombra dei contrafforti sulla facciata (i fari vengono un po' da destra)
          for (int k = 0; k < 6; k++) {
            float xc = k == 0 ? -34.0 : k == 1 ? -21.0 : k == 2 ? -8.5 : k == 3 ? 8.5 : k == 4 ? 21.0 : 34.0;
            float dx = x - xc;
            c *= 1.0 - 0.3 * smoothstep(1.6, 2.0, -dx) * (1.0 - smoothstep(2.0, 4.5, -dx));
          }
          float fascia = 1.0 - smoothstep(0.0, 0.25, abs(fract(y / 6.5) - 0.5) - 0.44);
          c *= 1.0 - 0.2 * fascia;
          // finestroni
          float sd = 1e3;
          sd = min(sd, sdArco(vec2(x, y - 21.0), 7.5, 19.0));
          for (int k = -1; k <= 1; k += 2) {
            sd = min(sd, sdArco(vec2(x - float(k) * 14.5, y - 19.0), 4.6, 13.0));
            sd = min(sd, sdArco(vec2(x - float(k) * 27.5, y - 18.0), 4.0, 11.5));
          }
          float aa = fwidth(sd) + 0.02;
          float fin = 1.0 - smoothstep(-aa, aa, sd);
          float traf = smoothstep(0.08, 0.0, abs(fract(x * 0.75) - 0.5) - 0.42) + smoothstep(0.1, 0.0, abs(length(fract(vec2(x, y) * 0.5) - 0.5) - 0.3));
          c = mix(c, vec3(0.02, 0.022, 0.04) + marmo * faro * 0.25 * clamp(traf, 0.0, 1.0), fin);
          c *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.5, sd)) * step(0.0, sd); // cornice in rilievo: ombra
          // portali
          float p = 1e3;
          p = min(p, max(abs(x) - 3.2, y - 14.0));
          for (int k = -1; k <= 1; k += 2) {
            p = min(p, max(abs(x - float(k) * 14.5) - 2.2, y - 10.0));
            p = min(p, max(abs(x - float(k) * 27.5) - 1.8, y - 9.0));
          }
          c = mix(c, vec3(0.03, 0.025, 0.02) + vec3(0.35, 0.2, 0.08) * step(y, 3.0) * 0.4, 1.0 - smoothstep(-0.05, 0.05, p));
          // statue sulle mensole: piccole sagome in fila
          vec2 sg = vec2(x / 2.3, (y - 3.0) / 6.5);
          vec2 sf = fract(sg) - vec2(0.5, 0.45);
          float statua = step(abs(sf.x), 0.12) * step(abs(sf.y + 0.05), 0.2) * step(0.35, hh(floor(sg)));
          c *= 1.0 - 0.45 * statua * step(14.0, y) * (1.0 - fin);
        }
        if (uTipo > 0.5) {
          // guglie: scanalature verticali, che si scuriscono in punta
          float sc = smoothstep(0.1, 0.0, abs(fract((vPM.x + vPM.z) * 2.2) - 0.5) - 0.38);
          c *= 1.0 - 0.2 * sc;
        }
        // nebbia: fitta in basso, la facciata emerge in alto
        float d = length(vPM - cameraPosition);
        float nebbia = clamp(1.0 - exp(-d * 0.0035), 0.0, 1.0) * (0.35 + 0.65 * (1.0 - smoothstep(4.0, 34.0, y)));
        c = mix(c, FOSCHIA * 1.7 + vec3(0.03, 0.03, 0.035), nebbia);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

// ------------------------------------------------------------------------------------------------ geometrie del Duomo

/** Una guglia: fusto quadrato sottile, quattro gugliette agli angoli, ago a piramide e la statuina in cima (alta 1, base 1). */
const geometriaGuglia = () => {
  const parti: THREE.BufferGeometry[] = [];
  const fusto = new THREE.BoxGeometry(1, 0.6, 1);
  fusto.translate(0, 0.3, 0);
  parti.push(fusto);
  const edicola = new THREE.BoxGeometry(0.8, 0.12, 0.8);
  edicola.translate(0, 0.62, 0);
  parti.push(edicola);
  for (const [sx, sz] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const g = new THREE.ConeGeometry(0.12, 0.26, 4);
    g.translate(sx * 0.42, 0.73, sz * 0.42);
    parti.push(g);
  }
  const ago = new THREE.ConeGeometry(0.34, 0.28, 4);
  ago.rotateY(Math.PI / 4);
  ago.translate(0, 0.82, 0);
  parti.push(ago);
  const statua = new THREE.CylinderGeometry(0.07, 0.12, 0.1, 6);
  statua.translate(0, 1.0, 0);
  parti.push(statua);
  const testa = new THREE.SphereGeometry(0.05, 6, 4);
  testa.translate(0, 1.075, 0);
  parti.push(testa);
  return unisci(parti);
};

const unisci = (parti: THREE.BufferGeometry[]) => {
  const pos: number[] = [];
  const nor: number[] = [];
  for (const g0 of parti) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    g.computeVertexNormals();
    pos.push(...(g.getAttribute("position").array as Float32Array));
    nor.push(...(g.getAttribute("normal").array as Float32Array));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  return g;
};

type Guglia = { x: number; z: number; base: number; alto: number; lato: number };

/** Il profilo della facciata (metri, x da -34 a 34): timpano centrale, spioventi delle navate. */
const PROFILO: [number, number][] = [
  [-34, 0],
  [34, 0],
  [34, 37],
  [21, 41],
  [8.5, 45],
  [0, 54],
  [-8.5, 45],
  [-21, 41],
  [-34, 37],
];
const altezzaProfilo = (x: number) => {
  for (let i = 2; i < PROFILO.length - 1; i++) {
    const [x0, y0] = PROFILO[i];
    const [x1, y1] = PROFILO[i + 1];
    if ((x <= x0 && x >= x1) || (x >= x0 && x <= x1)) return y0 + ((x - x0) / (x1 - x0 || 1)) * (y1 - y0);
  }
  return 37;
};

const creaGuglie = (): Guglia[] => {
  const g: Guglia[] = [];
  // i sei contrafforti della facciata, con le guglie più alte vicino al timpano
  for (const [x, alto] of [
    [8.5, 60],
    [21, 53],
    [34, 48],
  ])
    for (const s of [-1, 1]) g.push({ x: s * x, z: ZF + 1.5, base: altezzaProfilo(s * x) - 6, alto: alto - altezzaProfilo(s * x) + 6, lato: 2.2 });
  // gugliette lungo gli spioventi e sul timpano
  for (let x = -32; x <= 32; x += 2.2) {
    if (Math.abs(Math.abs(x) - 8.5) < 1.3 || Math.abs(Math.abs(x) - 21) < 1.3 || Math.abs(x) > 32.5) continue;
    const h = altezzaProfilo(x);
    g.push({ x, z: ZF + 0.6, base: h - 0.5, alto: 4.2 + (Math.abs(x) < 8 ? 1.5 : 0), lato: 0.55 });
  }
  // la foresta di guglie sui tetti, dietro la facciata
  const r = generatore(33);
  for (let z = ZF - 8; z > ZF - 150; z -= 7) {
    for (const x of [-34, -27, -20, -12, 12, 20, 27, 34]) {
      if (r() < 0.2) continue;
      g.push({ x: x + (r() - 0.5) * 2, z: z + (r() - 0.5) * 3, base: 30 + r() * 6, alto: 16 + r() * 12, lato: 1.2 });
    }
  }
  // intorno al tiburio
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    g.push({ x: Math.cos(a) * 10, z: ZT + Math.sin(a) * 10, base: 44, alto: 14, lato: 1.2 });
  }
  return g;
};

const Duomo: React.FC<{ t: number }> = ({ t }) => {
  const { gruppo, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const marmo = creaMarmo(0, u);
    const marmoGuglie = creaMarmo(1, u);
    const oro = creaMarmo(2, u);
    const g = new THREE.Group();
    // corpo della facciata: il profilo estruso
    const forma = new THREE.Shape(PROFILO.map(([x, y]) => new THREE.Vector2(x, y)));
    const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 8, bevelEnabled: false }), marmo);
    corpo.position.set(0, SUOLO, ZF - 8);
    g.add(corpo);
    // contrafforti: pilastri che sporgono
    for (const x of [-34, -21, -8.5, 8.5, 21, 34]) {
      const h = altezzaProfilo(x) - 4;
      const p = new THREE.Mesh(new THREE.BoxGeometry(3.2, h, 3.4), marmoGuglie);
      p.position.set(x, SUOLO + h / 2, ZF + 1.2);
      g.add(p);
    }
    // navata e tetti dietro (scuri)
    const tetto = new THREE.Mesh(new THREE.BoxGeometry(66, 33, 150), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.03, 0.035, 0.06) }));
    tetto.position.set(0, SUOLO + 16.5, ZF - 83);
    g.add(tetto);
    // tiburio e guglia maggiore
    const tiburio = new THREE.Mesh(new THREE.CylinderGeometry(7, 8.5, 18, 8), marmoGuglie);
    tiburio.position.set(0, SUOLO + 39, ZT);
    const lanterna = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.8, 7, 8), marmoGuglie);
    lanterna.position.set(0, SUOLO + 51.5, ZT);
    const guglia = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 2.8, 20, 8), marmoGuglie);
    guglia.position.set(0, SUOLO + 65, ZT);
    // anelli di gugliette lungo la guglia maggiore
    for (const [h, r] of [
      [57, 2.6],
      [63, 2.0],
      [69, 1.4],
    ]) {
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.4, 4), marmoGuglie);
        p.position.set(Math.cos(a) * r, SUOLO + h, ZT + Math.sin(a) * r);
        g.add(p);
      }
    }
    g.add(tiburio, lanterna, guglia);
    // la Madonnina (un po' più grande del vero, perché si deve vedere anche nel lampo): veste, testa, braccia, raggiera
    const mad = new THREE.Group();
    const veste = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.25, 5.2, 10), oro);
    veste.position.y = 2.6;
    const busto = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.45, 1.6, 10), oro);
    busto.position.y = 5.9;
    const testa = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8), oro);
    testa.position.y = 7.15;
    const braccia = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.32, 0.32), oro);
    braccia.position.y = 6.0;
    braccia.rotation.z = 0.12;
    const asta = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.5, 6), oro);
    asta.position.set(1.5, 6.6, 0);
    const raggiera = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.09, 6, 24), oro);
    raggiera.position.y = 7.3;
    const globo = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), oro);
    globo.position.y = -0.4;
    mad.add(veste, busto, testa, braccia, asta, raggiera, globo);
    mad.position.set(0, SUOLO + 75.5, ZT);
    g.add(mad);
    // tutte le guglie in una InstancedMesh
    const lista = creaGuglie();
    const ig = new THREE.InstancedMesh(geometriaGuglia(), marmoGuglie, lista.length);
    const o = new THREE.Object3D();
    lista.forEach((q, i) => {
      o.position.set(q.x, SUOLO + q.base, q.z);
      o.scale.set(q.lato, q.alto, q.lato);
      o.updateMatrix();
      ig.setMatrixAt(i, o.matrix);
    });
    ig.frustumCulled = false;
    g.add(ig);
    return { gruppo: g, u };
  }, []);
  u.uT.value = t;
  return <primitive object={gruppo} />;
};

// ------------------------------------------------------------------------------------------------ cielo, ambiente

const Cielo: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uT; varying vec3 vD;
        ${RUMORE}
        void main() {
          vec3 d = normalize(vD);
          float h = d.y;
          vec3 c = mix(vec3(0.1, 0.14, 0.28), vec3(0.025, 0.06, 0.2), smoothstep(0.0, 0.22, h));
          c = mix(c, vec3(0.006, 0.016, 0.07), smoothstep(0.22, 0.6, h));
          // la città accesa sotto la nebbia: bagliore arancione basso
          c += vec3(0.35, 0.18, 0.08) * exp(-max(h, 0.0) * 9.0) * 0.5;
          // velature di nebbia alta che scorrono
          vec2 q = d.xz / max(h + 0.1, 0.05);
          float nu = fbm(q * vec2(0.5, 1.4) + vec2(uT * 0.03, 0.0));
          c = mix(c, vec3(0.12, 0.13, 0.2), smoothstep(0.5, 0.85, nu) * 0.35 * smoothstep(0.02, 0.15, h));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), mat);
    mesh.frustumCulled = false;
    return { mesh, u };
  }, []);
  u.uT.value = t;
  return <primitive object={mesh} />;
};

/** Ambiente per i riflessi (palette di plastica lucida, piazza bagnata): sera blu, fari caldi della facciata davanti. */
const AmbienteSera: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: /* glsl */ `varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vD;
        void main() {
          vec3 d = normalize(vD);
          float h = d.y;
          vec3 c = mix(vec3(0.12, 0.14, 0.25), vec3(0.02, 0.05, 0.16), smoothstep(0.0, 0.5, h));
          c = mix(vec3(0.05, 0.05, 0.06), c, smoothstep(-0.1, 0.0, h));
          // la facciata illuminata dietro (verso -z): una grande lastra calda
          float fac = step(abs(atan(d.x, -d.z)), 0.45) * step(0.0, h) * step(h, 0.35);
          c += vec3(1.6, 1.3, 1.05) * fac;
          // luci della galleria e dei lampioni ai lati
          c += vec3(3.0, 2.0, 1.0) * exp(-pow(length(d - normalize(vec3(-0.8, 0.2, 0.3))) * 6.0, 2.0));
          c += vec3(2.0, 1.6, 1.1) * exp(-pow(length(d - normalize(vec3(0.6, 0.45, 0.6))) * 5.0, 2.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    s.add(new THREE.Mesh(new THREE.SphereGeometry(10, 64, 32), mat));
    const tex = pm.fromScene(s, 0.02).texture;
    pm.dispose();
    const prima = scene.environment;
    scene.environment = tex;
    return () => {
      scene.environment = prima;
      tex.dispose();
    };
  }, [gl, scene]);
  return null;
};

// ------------------------------------------------------------------------------------------------ piazza bagnata

const Piazza: React.FC<{ t: number }> = ({ t }) => {
  const { specchio, ombra, u } = useMemo(() => {
    const onde = texturaRumore(19, (v) => v, 256);
    const u = { uT: { value: 0 } };
    const specchio = new Reflector(new THREE.PlaneGeometry(600, 600), {
      textureWidth: 720,
      textureHeight: 1280,
      clipBias: 0.003,
      shader: {
        name: "PiazzaDuomo",
        uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tOnde: { value: onde }, ...u },
        vertexShader: /* glsl */ `
          uniform mat4 textureMatrix;
          varying vec4 vUv; varying vec3 vMondo;
          void main() {
            vUv = textureMatrix * vec4(position, 1.0);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vMondo = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D tDiffuse; uniform sampler2D tOnde; uniform float uT;
          varying vec4 vUv; varying vec3 vMondo;
          const vec3 FOSCHIA = vec3(${FOSCHIA.r}, ${FOSCHIA.g}, ${FOSCHIA.b});
          ${RUMORE}
          void main() {
            vec2 w = vMondo.xz;
            // lastre di granito grigio (2 x 1 m) e fasce di pietra chiara che disegnano la piazza
            vec2 q = w * vec2(0.5, 1.0);
            vec2 id = floor(q + vec2(0.5 * mod(floor(q.y), 2.0), 0.0));
            vec2 f = fract(q + vec2(0.5 * mod(floor(q.y), 2.0), 0.0));
            float fuga = smoothstep(0.0, 0.04, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) * vec2(2.0, 1.0).x);
            vec3 pietra = vec3(0.11, 0.11, 0.12) * (0.75 + 0.5 * hh(id));
            float fascia = 1.0 - smoothstep(0.6, 0.75, abs(mod(w.x + 6.0, 12.0) - 6.0));
            fascia = max(fascia, 1.0 - smoothstep(0.6, 0.75, abs(mod(w.y + 6.0, 12.0) - 6.0)));
            float cerchio = 1.0 - smoothstep(0.5, 0.7, abs(length(w - vec2(0.0, -40.0)) - 26.0));
            pietra = mix(pietra, vec3(0.3, 0.27, 0.27), max(fascia, cerchio) * 0.8);
            pietra *= mix(0.55, 1.0, fuga);
            // pozzanghere: dove l'acqua è ferma lo specchio è netto
            float pozza = smoothstep(0.5, 0.62, fbm(w * 0.08 + 2.0));
            vec2 o = texture2D(tOnde, w * 0.05 + uT * 0.01).rg - 0.5;
            vec4 uv = vUv;
            uv.xy += o * 0.006 * uv.w * (1.0 - pozza);
            vec3 rifl = vec3(0.0);
            for (int i = -3; i <= 3; i++) { vec4 u2 = uv; u2.y += float(i) * mix(0.006, 0.0015, pozza) * uv.w; rifl += texture2DProj(tDiffuse, u2).rgb; }
            rifl /= 7.0;
            vec3 vista = normalize(cameraPosition - vMondo);
            float fresnel = 0.04 + 0.96 * pow(1.0 - abs(vista.y), 5.0);
            vec3 c = pietra * vec3(0.5, 0.52, 0.62) + rifl * mix(0.25, 0.85, pozza) * (0.4 + 0.6 * fresnel);
            float d = length(vMondo - cameraPosition);
            c = mix(c, FOSCHIA * 1.7, clamp(1.0 - exp(-d * 0.006), 0.0, 1.0) * 0.85);
            gl_FragColor = vec4(c, 1.0);
          }`,
      },
    });
    specchio.rotation.x = -Math.PI / 2;
    specchio.position.set(0, SUOLO, -120);
    // l'ombra di Bino sulla piazza (lo specchio non riceve ombre): un piano trasparente che mostra solo l'ombra
    const ombra = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), new THREE.ShadowMaterial({ opacity: 0.55, color: new THREE.Color(0.0, 0.0, 0.02) }));
    ombra.rotation.x = -Math.PI / 2;
    ombra.position.set(0, SUOLO + 0.01, 0);
    ombra.receiveShadow = true;
    return { specchio, ombra, u };
  }, []);
  u.uT.value = t;
  return (
    <>
      <primitive object={specchio} />
      <primitive object={ombra} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------ nebbia e piccioni

const Nebbia: React.FC<{ t: number }> = ({ t }) => {
  const { gruppo, u } = useMemo(() => {
    const u = { uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vMondo;
        void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vMondo = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
      fragmentShader: /* glsl */ `
        uniform float uT; varying vec2 vUv; varying vec3 vMondo;
        ${RUMORE}
        void main() {
          float n = fbm(vec2(vMondo.x * 0.03 - uT * 0.12, vUv.y * 1.8 + vMondo.z * 0.013));
          float a = smoothstep(0.3, 0.8, n) * smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.3, 1.0, vUv.y));
          // vicino alla facciata la nebbia è accesa di caldo dai fari della piazza
          float caldo = smoothstep(-120.0, -165.0, vMondo.z) * (1.0 - smoothstep(10.0, 40.0, abs(vMondo.x)));
          vec3 col = mix(vec3(0.36, 0.39, 0.5), vec3(0.85, 0.62, 0.42), caldo * 0.75);
          gl_FragColor = vec4(col, a * (0.55 + 0.2 * caldo));
        }`,
    });
    const g = new THREE.Group();
    for (const [z, h] of [
      [-60, 12],
      [-110, 22],
      [-160, 34],
    ]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(320, h), mat);
      p.position.set(0, SUOLO + h * 0.35, z);
      g.add(p);
    }
    return { gruppo: g, u };
  }, []);
  u.uT.value = t;
  return <primitive object={gruppo} />;
};

const N_PICCIONI = 16;

/** Uno stormo di piccioni che attraversa la piazza davanti alla facciata, battendo le ali. */
const Piccioni: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, uccelli } = useMemo(() => {
    const ala = new THREE.BufferGeometry();
    ala.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.3, 1.5, 0.1, -0.1, 0, 0, 0.35, 1.5, 0.1, -0.1, 1.2, 0.05, 0.3], 3));
    const corpo = new THREE.CapsuleGeometry(0.28, 0.8, 3, 6);
    corpo.rotateX(Math.PI / 2);
    // sagome scure contro il marmo acceso (MeshBasic: niente ombreggiatura strana sulle ali piatte)
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.05, 0.055, 0.075), side: THREE.DoubleSide });
    const m = {
      corpo: new THREE.InstancedMesh(corpo, mat, N_PICCIONI),
      sx: new THREE.InstancedMesh(ala, mat, N_PICCIONI),
      dx: new THREE.InstancedMesh(ala, mat, N_PICCIONI),
    };
    Object.values(m).forEach((x) => (x.frustumCulled = false));
    const r = generatore(57);
    const uccelli = Array.from({ length: N_PICCIONI }, () => ({ dx: (r() - 0.5) * 22, dy: (r() - 0.5) * 9, dz: (r() - 0.5) * 14, fase: r() * 6, f: 11 + r() * 4, sc: 1.1 + r() * 0.4 }));
    return { mesh: m, uccelli };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const a = new THREE.Object3D();
    // lo stormo attraversa la facciata da sinistra verso destra e sale un po' (t: secondi dall'inizio della città)
    const cx = -34 + 34 * t;
    uccelli.forEach((u, i) => {
      const x = cx + u.dx * 1.4 + Math.sin(t * 1.3 + u.fase) * 1.2;
      const y = 30 + u.dy * 1.3 + Math.sin(t * 2.1 + u.fase) * 0.8 + t * 5;
      const z = -95 + u.dz;
      o.position.set(x, y, z);
      o.rotation.set(0, Math.PI / 2 - 0.15, 0);
      o.scale.setScalar(u.sc);
      o.updateMatrix();
      mesh.corpo.setMatrixAt(i, o.matrix);
      const batti = Math.sin(t * u.f * 1.6 + u.fase) * 0.85;
      for (const [lato, m] of [
        [1, mesh.sx],
        [-1, mesh.dx],
      ] as [number, THREE.InstancedMesh][]) {
        a.position.copy(o.position);
        a.rotation.set(0, Math.PI / 2 - 0.15, lato * batti);
        a.scale.set(lato * u.sc, u.sc, u.sc);
        a.updateMatrix();
        m.setMatrixAt(i, a.matrix);
      }
    });
    Object.values(mesh).forEach((m) => (m.instanceMatrix.needsUpdate = true));
  }, [t, mesh, uccelli]);
  return (
    <>
      <primitive object={mesh.corpo} />
      <primitive object={mesh.sx} />
      <primitive object={mesh.dx} />
    </>
  );
};

// ------------------------------------------------------------------------------------------------ i palazzi ai lati

/**
 * I lati della piazza: a sinistra la Galleria (il grande arco acceso), a destra un palazzo con i portici.
 * Facciate verso la camera, finestre accese a caso, portici caldi al piano terra.
 */
const Lati: React.FC = () => {
  const gruppo = useMemo(() => {
    const mat = (arco: number) =>
      new THREE.ShaderMaterial({
        uniforms: { uArco: { value: arco } },
        vertexShader: /* glsl */ `
          varying vec3 vL; varying vec3 vPM; varying vec3 vN;
          void main() { vL = position; vN = normal; vec4 wp = modelMatrix * vec4(position, 1.0); vPM = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
        fragmentShader: /* glsl */ `
          uniform float uArco; varying vec3 vL; varying vec3 vPM; varying vec3 vN;
          const vec3 FOSCHIA = vec3(${FOSCHIA.r}, ${FOSCHIA.g}, ${FOSCHIA.b});
          ${RUMORE}
          void main() {
            float x = vL.x; float y = vPM.y - (${SUOLO.toFixed(2)});
            vec3 muro = vec3(0.62, 0.52, 0.4) * (0.85 + 0.2 * vn(vPM.xy * 0.2));
            vec3 c = muro * (vec3(0.07, 0.08, 0.14) + vec3(0.35, 0.25, 0.15) * exp(-y * 0.08));
            if (vN.z > 0.5) {
              // finestre in griglia, alcune accese
              vec2 g = vec2(x / 4.2, (y - 9.0) / 4.6);
              vec2 gi = floor(g); vec2 gf = fract(g) - 0.5;
              float fin = step(abs(gf.x), 0.18) * step(abs(gf.y), 0.3) * step(9.0, y) * step(y, 27.0);
              float accesa = step(0.45, hh(gi + uArco * 7.0));
              c = mix(c, mix(vec3(0.015, 0.018, 0.03), vec3(1.0, 0.7, 0.4) * 1.6, accesa), fin);
              // cornicione e marcapiani
              c *= 1.0 - 0.3 * step(abs(fract(y / 4.6 + 0.04) - 0.5), 0.03) * step(8.0, y);
              // portici: archi accesi al piano terra
              float ax = fract(x / 6.0) - 0.5;
              float portico = step(y, 7.0) * (y < 4.5 ? step(abs(ax), 0.38) : step(length(vec2(ax * 6.0, y - 4.5)), 2.3));
              c = mix(c, vec3(1.0, 0.62, 0.3) * (1.1 + 0.6 * exp(-pow(ax * 4.0, 2.0))), portico);
              // il grande arco della Galleria
              if (uArco > 0.5) {
                float ga = x - 30.0;
                float dentro = (y < 18.0 ? step(abs(ga), 7.5) : step(length(vec2(ga, y - 18.0)), 7.5)) * step(0.0, y);
                float bordo = (y < 18.0 ? step(abs(ga), 9.0) : step(length(vec2(ga, y - 18.0)), 9.0)) * (1.0 - dentro) * step(0.0, y) * step(y, 28.0);
                c = mix(c, muro * vec3(0.9, 0.8, 0.7) * 0.7, bordo);
                c = mix(c, vec3(1.0, 0.7, 0.38) * (1.4 + 1.2 * smoothstep(25.0, 5.0, y)), dentro);
              }
            }
            float d = length(vPM - cameraPosition);
            c = mix(c, FOSCHIA * 1.6, clamp(1.0 - exp(-d * 0.004), 0.0, 1.0) * (0.45 + 0.4 * (1.0 - smoothstep(3.0, 25.0, y))));
            gl_FragColor = vec4(c, 1.0);
          }`,
      });
    const g = new THREE.Group();
    const sx = new THREE.Mesh(new THREE.BoxGeometry(80, 30, 20), mat(1));
    sx.position.set(-38 - 40, SUOLO + 15, ZF + 18);
    const dx = new THREE.Mesh(new THREE.BoxGeometry(80, 26, 20), mat(0));
    dx.position.set(38 + 40, SUOLO + 13, ZF + 26);
    g.add(sx, dx);
    return g;
  }, []);
  return <primitive object={gruppo} />;
};

// ------------------------------------------------------------------------------------------------ il mondo

export const MondoMilano: React.FC<{ m: Momento }> = ({ m }) => (
  <>
    <AmbienteSera />
    <Cielo t={m.t} />
    <Duomo t={m.t} />
    <Lati />
    <Piazza t={m.t} />
    <Nebbia t={m.t} />
    <Piccioni t={m.t - m.inizio} />
  </>
);
