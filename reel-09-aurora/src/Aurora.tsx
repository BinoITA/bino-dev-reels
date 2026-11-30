// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Prova di look per gli auguri: aurora boreale sopra un lago ghiacciato, montagne innevate, pini e una baita accesa.
// Tutto codice: l'aurora è uno shader (veli verticali a quote diverse), il lago è uno specchio, le montagne sono rumore.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { generatore, mappaRumore } from "./caso";
import { Effetti } from "./effetti";
import { fontTitolo } from "./stile";

export type Cam = { pos: [number, number, number]; guarda: [number, number, number]; fov: number };
const FOSCHIA = new THREE.Color("#0f1c29");

// ------------------------------------------------------------------ cielo: aurora e stelle

const NOISE = /* glsl */ `
float h12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float rumore(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h12(i), h12(i + vec2(1, 0)), f.x), mix(h12(i + vec2(0, 1)), h12(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { s += a * rumore(p); p *= 2.03; a *= 0.5; } return s; }
`;

const creaCielo = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uT: { value: 0 },
      uFase: { value: 0 },
      uStrati: { value: 0 },
      uForza: { value: 1 },
      uTesto: { value: null as THREE.Texture | null },
      uTestoForza: { value: 0 },
      // centro (azimut, elevazione) e dimensioni del testo nel cielo, in radianti
      uTestoCentro: { value: new THREE.Vector2(0.0, 0.5) },
      uTestoDim: { value: new THREE.Vector2(1.15, 0.2) },
    },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      uniform float uT;
      uniform float uFase;   // 0-1: il cielo fa un giro completo e torna uguale (loop perfetto)
      uniform float uStrati; // 0 = aurora, 1 = aurora scomposta nei suoi strati
      uniform float uForza;
      uniform sampler2D uTesto;
      uniform float uTestoForza;
      uniform vec2 uTestoCentro;
      uniform vec2 uTestoDim;
      varying vec3 vD;
      ${NOISE}
      // il nome scritto dall'aurora: le lettere sono il bordo basso dei veli, la luce sale verso l'alto a raggi
      vec3 nomeNelCielo(vec3 d) {
        float az = atan(d.x, -d.z);
        float el = asin(clamp(d.y, -1.0, 1.0));
        vec2 uv = vec2((az - uTestoCentro.x) / uTestoDim.x + 0.5, (el - uTestoCentro.y) / uTestoDim.y + 0.5);
        if (uv.x < -0.1 || uv.x > 1.1 || uv.y < -0.2 || uv.y > 2.5) return vec3(0.0);
        vec3 acc = vec3(0.0);
        float raggi = 0.35 + 1.1 * pow(rumore(vec2(uv.x * 160.0 + uT * 0.8, 1.0)), 2.5);
        for (int k = 0; k < 24; k++) {
          float q = float(k) / 23.0;
          float a = texture2D(uTesto, uv - vec2(0.0, q * 0.9)).a;
          vec3 col = mix(vec3(0.15, 1.0, 0.45), vec3(0.55, 0.25, 0.9), smoothstep(0.15, 0.8, q));
          acc += col * a * exp(-q * 4.0) * (k == 0 ? 2.5 : raggi);
        }
        return acc * 0.3 * uTestoForza;
      }
      // un velo d'aurora: una linea che ondeggia sul piano orizzontale; il velo scende dall'alto ed è netto in basso
      // il tempo gira in cerchio nel rumore: alla fine del video il cielo è identico all'inizio
      vec2 giro() { float a = 6.2831853 * uFase; return vec2(cos(a), sin(a)); }
      float curva(float x, float base, float sfasa) {
        vec2 g = giro();
        return base + 0.5 * sin(x * 0.9 + sfasa + 0.3 * g.y) + 0.8 * (fbm(vec2(x * 0.5 + sfasa + 0.25 * g.x, 0.25 * g.y)) - 0.5);
      }
      vec3 aurora(vec3 d) {
        if (d.y < 0.01) return vec3(0.0);
        vec3 acc = vec3(0.0);
        for (int i = 0; i < 72; i++) {
          float q = float(i) / 71.0;        // 0 = bordo basso del velo, 1 = cima
          float rum = h12(gl_FragCoord.xy + float(i)) / 71.0 * (1.0 - uStrati);
          float h = 1.0 + (q + rum) * 2.6 * (1.0 + uStrati * 0.9); // quota del piano (con un po' di rumore contro le righe)
          vec2 p0 = d.xz / d.y * h * 0.32;
          vec2 p = vec2(p0.x * 0.9 - p0.y * 0.44, p0.x * 0.44 + p0.y * 0.9); // veli girati in diagonale
          for (int k = 0; k < 2; k++) {
            float sf = float(k) * 1.7;
            float dz = p.y - curva(p.x, k == 0 ? -1.75 : -0.55, sf);
            float velo = exp(-dz * dz * mix(mix(700.0, 160.0, q), 9000.0, uStrati));
            // raggi verticali: cambiano lungo il velo ma non con la quota (fini e netti, più qualche nodo luminoso)
            vec2 g = giro();
            float raggi = 0.12 + 1.3 * pow(rumore(vec2(p.x * 38.0 + sf * 9.0 + 2.2 * g.x, sf + 2.2 * g.y)), 3.0) + 0.5 * pow(rumore(vec2(p.x * 90.0 - 3.0 * g.y, sf + 3.0 + 3.0 * g.x)), 4.0);
            raggi = mix(raggi, 1.0, uStrati);
            raggi *= 0.55 + 0.9 * smoothstep(0.35, 0.8, fbm(vec2(p.x * 1.3 + sf, 7.0)));
            float profilo = mix(exp(-q * 2.6), 0.75, uStrati);
            vec3 col = mix(vec3(0.15, 1.0, 0.45), vec3(0.55, 0.25, 0.9), smoothstep(0.25, 0.85, q));
            col = mix(col, vec3(1.0, 0.25, 0.45), smoothstep(0.75, 1.0, q) * 0.5);
            col = mix(col, vec3(0.25, 0.88, 0.56) * 1.1, uStrati); // gli strati: linee verdi del colore della pagina
            acc += col * velo * raggi * profilo * (k == 0 ? 1.0 : 0.55);
          }
        }
        return acc * 0.55 * uForza * smoothstep(0.01, 0.1, d.y);
      }
      void main() {
        vec3 d = normalize(vD);
        float y = d.y;
        vec3 c = mix(vec3(0.06, 0.11, 0.16), vec3(0.008, 0.012, 0.03), smoothstep(0.0, 0.45, y));
        if (y < 0.0) c = vec3(0.06, 0.11, 0.16);
        // Via Lattea: una fascia di nebbia di stelle, più fitta e un po' polverosa
        vec3 asse = normalize(vec3(0.35, 0.55, 0.76));
        float banda = exp(-pow(dot(d, asse), 2.0) * 16.0) * smoothstep(0.02, 0.35, y);
        float nube = fbm(vec2(d.x * 5.0 + d.z * 3.0, d.y * 9.0) + 3.0);
        float polvere = fbm(vec2(d.x * 12.0 - d.z * 7.0, d.y * 20.0) + 11.0);
        c += vec3(0.03, 0.034, 0.05) * banda * smoothstep(0.35, 0.85, nube) * (1.0 - 0.6 * smoothstep(0.55, 0.75, polvere));
        // stelle: punti tondi di luminosità e colore diversi, su due griglie (brillanti e deboli)
        vec3 q1 = d * 420.0;
        vec3 g1 = floor(q1);
        float s1 = h12(g1.xy + g1.z * 17.0);
        float r1 = length(fract(q1) - 0.5);
        float st1 = smoothstep(0.9968, 1.0, s1) * smoothstep(0.42, 0.05, r1);
        vec3 tinta = mix(vec3(1.0, 0.85, 0.7), vec3(0.75, 0.85, 1.0), h12(g1.zx));
        c += tinta * st1 * (0.5 + 1.8 * pow(h12(g1.zy), 3.0));
        vec3 q2 = d * 1100.0;
        vec3 g2 = floor(q2);
        float s2 = h12(g2.xy + g2.z * 31.0);
        float st2 = smoothstep(0.996 - banda * 0.012, 1.0, s2) * smoothstep(0.45, 0.1, length(fract(q2) - 0.5));
        c += vec3(0.85, 0.9, 1.0) * st2 * 0.35;
        c = c * smoothstep(-0.02, 0.02, y) + vec3(0.06, 0.11, 0.16) * (1.0 - smoothstep(-0.02, 0.02, y));
        c += aurora(d);
        if (uTestoForza > 0.0) c += nomeNelCielo(d);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

// ------------------------------------------------------------------ terreno, montagne, alberi, baita

const campiona = (valori: Float32Array, lato: number, u: number, v: number) => {
  const x = (((u % 1) + 1) % 1) * lato;
  const y = (((v % 1) + 1) % 1) * lato;
  const i = Math.floor(x);
  const j = Math.floor(y);
  const a = x - i;
  const b = y - j;
  const g = (ii: number, jj: number) => valori[(jj % lato) * lato + (ii % lato)];
  return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b;
};

const LAGO = { cx: 0, cz: -470, rx: 560, rz: 535 };
const dentroLago = (x: number, z: number) => ((x - LAGO.cx) / LAGO.rx) ** 2 + ((z - LAGO.cz) / LAGO.rz) ** 2;

// rumore continuo (non a griglia ripetuta) per montagne più vere
const hash2 = (x: number, y: number) => {
  const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const rumore2 = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi);
  const b = hash2(xi + 1, yi);
  const c = hash2(xi, yi + 1);
  const d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm2 = (x: number, y: number, ottave: number) => {
  let somma = 0;
  let amp = 0.5;
  let fr = 1;
  for (let o = 0; o < ottave; o++) {
    somma += amp * rumore2(x * fr + o * 17.3, y * fr - o * 9.1);
    fr *= 2.03;
    amp *= 0.5;
  }
  return somma;
};
/** Rumore "a creste" (multifrattale): creste affilate e canaloni, come l'erosione. */
const creste = (x: number, y: number, ottave: number) => {
  let somma = 0;
  let amp = 0.55;
  let fr = 1;
  let peso = 1;
  for (let o = 0; o < ottave; o++) {
    let n = 1 - Math.abs(rumore2(x * fr + o * 5.7, y * fr + o * 3.1) * 2 - 1);
    n *= n;
    n *= peso;
    peso = Math.min(1, n * 2.2);
    somma += n * amp;
    fr *= 2.07;
    amp *= 0.5;
  }
  return somma;
};

const creaTerreno = () => {
  const g = new THREE.PlaneGeometry(9000, 9000, 680, 680);
  g.rotateX(-Math.PI / 2);
  const pos = g.getAttribute("position") as THREE.BufferAttribute;
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k);
    const z = pos.getZ(k) - 1500;
    // un po' di distorsione: le catene non sono allineate alla griglia
    const wx = x + 520 * (fbm2(x / 2200 + 5, z / 2200, 3) - 0.5);
    const wz = z + 520 * (fbm2(x / 2200, z / 2200 + 7, 3) - 0.5);
    let h = (fbm2(x / 70, z / 70, 3) - 0.5) * 1.6;
    const lago = dentroLago(x, z);
    h -= 2.5 * (1 - THREE.MathUtils.smoothstep(lago, 0.85, 1.05));
    const lati = THREE.MathUtils.smoothstep(Math.abs(x), 330, 1500);
    h += lati * (40 + 230 * Math.pow(creste(wx / 1200 + 3, wz / 1200, 8), 1.4));
    const fondo = THREE.MathUtils.smoothstep(-z, 1100, 2500);
    h += fondo * (110 + 760 * Math.pow(creste(wx / 1500, wz / 1500, 9), 1.8));
    pos.setXYZ(k, x, h, z);
  }
  g.computeVertexNormals();
  // neve dove il terreno è dolce, roccia dove è ripido; canaloni di roccia e cornici di neve sulle creste
  const nor = g.getAttribute("normal") as THREE.BufferAttribute;
  const col = new Float32Array(pos.count * 3);
  const neve = new THREE.Color("#d3dcea");
  const neveOmbra = new THREE.Color("#9fb0c8");
  const roccia = new THREE.Color("#23262d");
  const rocciaChiara = new THREE.Color("#3b3f47");
  const c = new THREE.Color();
  const r = new THREE.Color();
  for (let k = 0; k < pos.count; k++) {
    const x = pos.getX(k);
    const z = pos.getZ(k);
    const ny = nor.getY(k);
    const macchia = fbm2(x / 90, z / 90, 4);
    const strisce = fbm2(x / 25, z / 160, 3); // canaloni verticali
    r.copy(roccia).lerp(rocciaChiara, macchia);
    const soglia = 0.5 + (macchia - 0.5) * 0.2 + (strisce - 0.5) * 0.14;
    const quantaNeve = THREE.MathUtils.smoothstep(ny, soglia, soglia + 0.16);
    c.copy(neveOmbra).lerp(neve, THREE.MathUtils.smoothstep(ny, 0.75, 0.95));
    r.lerp(c, quantaNeve);
    col.set([r.r, r.g, r.b], k * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
};

const creaLago = () => {
  const forma = new THREE.Shape();
  forma.absellipse(LAGO.cx, -LAGO.cz, LAGO.rx * 1.02, LAGO.rz * 1.02, 0, Math.PI * 2, false, 0);
  const geo = new THREE.ShapeGeometry(forma, 96);
  const ghiaccio = mappaRumore(23, 256, 5, 4).valori;
  const dati = new Uint8Array(256 * 256 * 4);
  for (let k = 0; k < ghiaccio.length; k++) {
    const v = Math.round(ghiaccio[k] * 255);
    dati.set([v, v, v, 255], k * 4);
  }
  const tex = new THREE.DataTexture(dati, 256, 256, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  const r = new Reflector(geo, {
    textureWidth: 1080,
    textureHeight: 1920,
    clipBias: 0.003,
    shader: {
      name: "LagoGhiacciato",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tGhiaccio: { value: tex }, fogColor: { value: FOSCHIA } },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        varying vec3 vMondo;
        varying float vProf;
        void main() {
          vUv = textureMatrix * vec4(position, 1.0);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vMondo = wp.xyz;
          vec4 mv = viewMatrix * wp;
          vProf = -mv.z;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tGhiaccio;
        uniform vec3 fogColor;
        varying vec4 vUv;
        varying vec3 vMondo;
        varying float vProf;
        void main() {
          // neve portata dal vento: macchie allungate in una direzione
          float g = texture2D(tGhiaccio, vMondo.xz * vec2(0.0025, 0.009)).r;
          float g2 = texture2D(tGhiaccio, vMondo.xz * vec2(0.011, 0.04) + 0.3).r;
          float fine = texture2D(tGhiaccio, vMondo.xz * 0.06).r;
          vec4 uv = vUv;
          uv.x += (fine - 0.5) * 0.006 * uv.w;
          vec3 rifl = vec3(0.0);
          for (int i = -3; i <= 3; i++) { vec4 u2 = uv; u2.y += float(i) * 0.0016 * uv.w; rifl += texture2DProj(tDiffuse, u2).rgb; }
          rifl /= 7.0;
          float cosT = abs(normalize(cameraPosition - vMondo).y);
          float fresnel = 0.04 + 0.96 * pow(1.0 - cosT, 5.0);
          float neve = smoothstep(0.66, 0.8, g * 0.75 + g2 * 0.25);
          neve *= smoothstep(70.0, 260.0, vProf); // vicino alla riva il vento ha pulito il ghiaccio
          // crepe nel ghiaccio: linee sottili dove il rumore passa per un valore preciso
          float crepa = (1.0 - smoothstep(0.0, 0.012, abs(texture2D(tGhiaccio, vMondo.xz * 0.018 + 0.7).r - 0.5))) * (1.0 - neve);
          vec3 c = vec3(0.012, 0.022, 0.032) + rifl * mix(0.35, 0.8, fresnel) * (1.0 - neve);
          c += vec3(0.25, 0.32, 0.4) * crepa * 0.35;
          vec3 colNeve = vec3(0.26, 0.31, 0.38) * (0.85 + 0.3 * fine) + rifl * 0.05;
          c = mix(c, colNeve, neve * 0.92);
          float f = 1.0 - exp(-0.00000004 * vProf * vProf);
          gl_FragColor = vec4(mix(c, fogColor, f), 1.0);
        }`,
    },
  });
  r.rotation.x = -Math.PI / 2;
  r.position.y = 0.05;
  return r;
};

const Pini: React.FC = () => {
  const meshes = useMemo(() => {
    const r = generatore(8);
    const pos: { x: number; z: number; s: number }[] = [];
    const prova = (x: number, z: number) => {
      if (dentroLago(x, z) < 1.12) return;
      if (Math.abs(x - 24) < 10 && Math.abs(z + 55) < 10) return; // spazio per la baita
      pos.push({ x, z, s: 0.7 + r() * 0.7 });
    };
    for (let i = 0; i < 6; i++) prova(-19 + r() * 8, 38 + r() * 20);
    for (let i = 0; i < 4; i++) prova(13 + r() * 7, 36 + r() * 18);
    for (let i = 0; i < 14; i++) prova(30 + r() * 30, -80 + r() * 45);
    for (let i = 0; i < 2600 && pos.length < 900; i++) {
      const lato = r() < 0.5 ? -1 : 1;
      prova(lato * (25 + Math.pow(r(), 0.7) * 650), 60 - r() * 1300);
      prova((r() - 0.5) * 1400, -1080 - r() * 250);
    }
    const n = pos.length;
    const mat = new THREE.MeshStandardMaterial({ color: "#142a20", roughness: 0.9 });
    const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.35, 2.5, 6).translate(0, 1.25, 0), new THREE.MeshStandardMaterial({ color: "#2a1d15" }), n);
    const strati = [0, 1, 2].map(() => new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 9), mat, n));
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    pos.forEach((p, i) => {
      const y = 0;
      const s = p.s * 7;
      m.compose(new THREE.Vector3(p.x, y, p.z), q, new THREE.Vector3(p.s, p.s, p.s));
      tronco.setMatrixAt(i, m);
      [
        [2.2, 2.6, 4.2],
        [4.6, 2.0, 3.6],
        [6.8, 1.3, 3.0],
      ].forEach(([alt, rag, h], k) => {
        m.compose(new THREE.Vector3(p.x, y + alt * (s / 7), p.z), q, new THREE.Vector3(rag * (s / 7), h * (s / 7), rag * (s / 7)));
        strati[k].setMatrixAt(i, m);
      });
    });
    return [tronco, ...strati];
  }, []);
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
};

const Baita: React.FC<{ luce: number }> = ({ luce }) => {
  const tetto = useMemo(() => {
    const s = new THREE.Shape([new THREE.Vector2(-3.6, 0), new THREE.Vector2(3.6, 0), new THREE.Vector2(0, 2.6)]);
    return new THREE.ExtrudeGeometry(s, { depth: 6.4, bevelEnabled: false }).translate(0, 0, -3.2);
  }, []);
  return (
    <group position={[24, 0, -55]} rotation={[0, -0.6, 0]}>
      <mesh position={[0, 1.8, 0]}>
        <boxGeometry args={[6, 3.6, 5.6]} />
        <meshStandardMaterial color="#3a2618" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.6, 0]} rotation={[0, Math.PI / 2, 0]} geometry={tetto}>
        <meshStandardMaterial color="#d9e2ee" roughness={0.9} />
      </mesh>
      <mesh position={[1.6, 5.2, -1]}>
        <boxGeometry args={[0.7, 1.6, 0.7]} />
        <meshStandardMaterial color="#3d3a38" />
      </mesh>
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} position={[x, 1.9, 2.81]}>
          <planeGeometry args={[1.1, 1.0]} />
          <meshBasicMaterial color={new THREE.Color("#ffb45e").multiplyScalar(luce)} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, 1.8, 5]} color="#ffb05a" intensity={60 * luce} distance={30} decay={2} />
    </group>
  );
};

// ------------------------------------------------------------------ scena

export const Scena: React.FC<{ cam: Cam; t: number; fase?: number; strati?: number; testo?: THREE.Texture | null; forzaTesto?: number; centroTesto?: [number, number]; forzaAurora?: number }> = ({ cam, t, fase = 0, strati = 0, testo = null, forzaTesto = 0, centroTesto = [0, 0.5], forzaAurora = 1 }) => {
  const { camera, scene } = useThree();
  const cielo = useMemo(() => new THREE.Mesh(new THREE.SphereGeometry(4500, 64, 32), creaCielo()), []);
  useLayoutEffect(() => {
    const u = (cielo.material as THREE.ShaderMaterial).uniforms;
    u.uTesto.value = testo;
    u.uTestoForza.value = testo ? forzaTesto : 0;
    u.uTestoCentro.value.set(...centroTesto);
    u.uForza.value = forzaAurora;
    u.uFase.value = fase;
    u.uStrati.value = strati;
  }, [cielo, testo, forzaTesto, centroTesto, forzaAurora, fase, strati]);
  const terreno = useMemo(creaTerreno, []);
  const luna = useMemo(() => {
    const l = new THREE.DirectionalLight("#b8c8e8", 1.25);
    l.target.position.set(0, 0, -2300);
    l.position.set(-2600, 1500, -1100);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    const o = l.shadow.camera as THREE.OrthographicCamera;
    o.left = -3600;
    o.right = 3600;
    o.top = 2600;
    o.bottom = -2600;
    o.near = 10;
    o.far = 9000;
    l.shadow.bias = -0.0006;
    l.shadow.normalBias = 3;
    return l;
  }, []);
  const lago = useMemo(creaLago, []);
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.position.set(...cam.pos);
    c.fov = cam.fov;
    c.near = 0.5;
    c.far = 9000;
    c.lookAt(...cam.guarda);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    cielo.position.set(...cam.pos);
    cielo.renderOrder = -10;
    (cielo.material as THREE.ShaderMaterial).uniforms.uT.value = t;
    scene.fog = new THREE.FogExp2(FOSCHIA, 0.00016);
  }, [camera, scene, cam, cielo, t]);
  return (
    <>
      <color attach="background" args={[FOSCHIA]} />
      <primitive object={cielo} />
      {/* luce dell'aurora: verde dall'alto, e una luna bassa che disegna le creste */}
      <hemisphereLight args={["#2f8f6a", "#0a1018", 0.3]} />
      <primitive object={luna} />
      <primitive object={luna.target} />
      <mesh geometry={terreno} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.85} />
      </mesh>
      <primitive object={lago} />
      <Pini />
      <Baita luce={2.2} />
    </>
  );
};

export type VersioneAurora = "titolo" | "grezza" | "cielo";

const CAM_LAGO: Cam = { pos: [0, 2.2, 66], guarda: [0, 55, -300], fov: 52 };
const CAM_CIELO: Cam = { pos: [0, 1.7, 70], guarda: [-10, 300, -150], fov: 62 };

export const ProvaAurora: React.FC<{ versione: VersioneAurora }> = ({ versione }) => {
  const cam = versione === "cielo" ? CAM_CIELO : CAM_LAGO;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} flat shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: cam.fov, near: 0.5, far: 9000, position: cam.pos }}>
        <Scena cam={cam} t={20} />
        {versione === "grezza" ? (
          <Effetti tono="neutro" fuoco={0} bloom={0} grana={0} vignetta={0} colore={0} seme={2} />
        ) : (
          <Effetti tono="agx" fuoco={0} bloom={1.0} sogliaBloom={0.75} grana={0.012} vignetta={0.5} esposizione={1.2} seme={2} />
        )}
      </ThreeCanvas>
      {versione === "titolo" && (
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 300 }}>
          <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 112, color: "#fff", letterSpacing: -4, textShadow: "0 6px 40px rgba(0,0,0,0.85)" }}>
            NON È UN VIDEO.
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

const VERSIONI: VersioneAurora[] = ["titolo", "cielo", "grezza"];
export const DURATA_PROVE_AURORA = VERSIONI.length;
export const ProveAurora: React.FC = () => {
  const f = useCurrentFrame();
  return <ProvaAurora key={f} versione={VERSIONI[Math.min(f, VERSIONI.length - 1)]} />;
};
