// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Le cose vive: i piccioni sulla terrazza (beccano, poi si alzano in volo tutti insieme), gli stormi lontani
// (piccioni a Firenze, storni a Roma) e il pulviscolo dorato nella luce. Tutto calcolato dal tempo, senza caso.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { texturaPunto } from "./procedurale";

const liscia = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ------------------------------------------------------------------------------------------------ il piccione

/** Ala piatta: apertura lungo +x, corda lungo −z, origine sulla spalla. */
const geometriaAla = (verso: number) => {
  const p = [
    [0, 0.25],
    [0.45, 0.22],
    [0.95, 0.02],
    [1.35, -0.5],
    [0.9, -0.42],
    [0.5, -0.5],
    [0.05, -0.38],
  ];
  const pos: number[] = [0, 0, 0];
  p.forEach(([x, z]) => pos.push(x * verso, 0, z));
  const idx: number[] = [];
  for (let i = 1; i < p.length; i++) idx.push(0, i, i + 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

type PezziPiccione = { radice: THREE.Group; corpo: THREE.Group; testa: THREE.Group; alaD: THREE.Group; alaS: THREE.Group };

const creaPiccione = (mats: Record<string, THREE.Material>): PezziPiccione => {
  const radice = new THREE.Group();
  const corpo = new THREE.Group();
  radice.add(corpo);
  const m = (g: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], sc: [number, number, number] = [1, 1, 1], rot: [number, number, number] = [0, 0, 0], padre: THREE.Object3D = corpo) => {
    const x = new THREE.Mesh(g, mat);
    x.position.set(...pos);
    x.scale.set(...sc);
    x.rotation.set(...rot);
    x.castShadow = true;
    padre.add(x);
    return x;
  };
  const sfera = new THREE.SphereGeometry(0.5, 16, 12);
  m(sfera, mats.corpo, [0, 0.58, -0.05], [0.84, 0.8, 1.45], [-0.22, 0, 0]);
  m(sfera, mats.collo, [0, 0.86, 0.36], [0.6, 0.66, 0.6]);
  const testa = new THREE.Group();
  testa.position.set(0, 0.92, 0.4);
  corpo.add(testa);
  m(sfera, mats.testa, [0, 0.22, 0.14], [0.42, 0.42, 0.46], [0, 0, 0], testa);
  m(new THREE.ConeGeometry(0.045, 0.2, 6), mats.becco, [0, 0.2, 0.42], [1, 1, 1], [Math.PI / 2, 0, 0], testa);
  m(sfera, mats.occhio, [0.15, 0.27, 0.24], [0.08, 0.08, 0.08], [0, 0, 0], testa);
  m(sfera, mats.occhio, [-0.15, 0.27, 0.24], [0.08, 0.08, 0.08], [0, 0, 0], testa);
  m(new THREE.BoxGeometry(0.4, 0.06, 0.62), mats.coda, [0, 0.5, -0.82], [1, 1, 1], [0.25, 0, 0]);
  const zampa = new THREE.CylinderGeometry(0.035, 0.035, 0.34, 5);
  m(zampa, mats.zampe, [0.12, 0.17, 0.02]);
  m(zampa, mats.zampe, [-0.12, 0.17, 0.02]);
  const alaD = new THREE.Group();
  alaD.position.set(0.26, 0.78, 0.15);
  corpo.add(alaD);
  m(geometriaAla(1), mats.ali, [0, 0, 0], [1, 1, 1], [0, 0, 0], alaD);
  const alaS = new THREE.Group();
  alaS.position.set(-0.26, 0.78, 0.15);
  corpo.add(alaS);
  m(geometriaAla(-1), mats.ali, [0, 0, 0], [1, 1, 1], [0, 0, 0], alaS);
  return { radice, corpo, testa, alaD, alaS };
};

export type Piccione = {
  pos: [number, number, number];
  yaw: number; // verso dove guarda (0 = verso la camera)
  fase: number; // 0-1, per non beccare tutti insieme
  volo: [number, number, number]; // direzione del volo (non normalizzata)
  ritardo: number; // s dopo il colpo
  scala?: number;
  veloce?: number; // moltiplica lo spostamento in volo (quelli vicini alla camera devono attraversare l'inquadratura)
};

/** I piccioni: beccano fino a tVolo, poi si alzano tutti, sbattendo le ali. */
export const Piccioni: React.FC<{ t: number; tVolo: number; lista: Piccione[] }> = ({ t, tVolo, lista }) => {
  const { g, pezzi } = useMemo(() => {
    const mats = {
      corpo: new THREE.MeshStandardMaterial({ color: "#8b909b", roughness: 0.85 }),
      collo: new THREE.MeshPhysicalMaterial({ color: "#5c7a70", roughness: 0.45, iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 600] }),
      testa: new THREE.MeshStandardMaterial({ color: "#7c8290", roughness: 0.8 }),
      becco: new THREE.MeshStandardMaterial({ color: "#2e2b2b", roughness: 0.6 }),
      occhio: new THREE.MeshStandardMaterial({ color: "#e0662a", roughness: 0.3, emissive: "#3a1000" }),
      coda: new THREE.MeshStandardMaterial({ color: "#5b6069", roughness: 0.85 }),
      zampe: new THREE.MeshStandardMaterial({ color: "#c45a66", roughness: 0.7 }),
      ali: new THREE.MeshStandardMaterial({ color: "#9ba1ab", roughness: 0.85, side: THREE.DoubleSide }),
    };
    const g = new THREE.Group();
    const pezzi = lista.map(() => {
      const p = creaPiccione(mats);
      g.add(p.radice);
      return p;
    });
    return { g, pezzi };
  }, [lista]);

  useLayoutEffect(() => {
    lista.forEach((d, i) => {
      const p = pezzi[i];
      const s = d.scala ?? 1.25;
      const tt = t - tVolo - d.ritardo;
      p.radice.scale.setScalar(s);
      if (tt < 0) {
        // a terra: becca (la testa scende di scatto e risale), ogni tanto un passettino
        const ciclo = (t * 1.7 + d.fase) % 1;
        const becca = ciclo < 0.35 ? Math.sin((Math.PI * ciclo) / 0.35) : 0;
        p.testa.rotation.set(0.95 * becca, 0, 0);
        p.corpo.rotation.set(0.28 * becca, 0, 0);
        const passetto = Math.floor(t * 1.7 + d.fase) * 0.12;
        p.radice.position.set(d.pos[0] + Math.sin(d.yaw) * passetto, d.pos[1], d.pos[2] + Math.cos(d.yaw) * passetto);
        p.radice.rotation.set(0, d.yaw, 0);
        // ali chiuse sul dorso
        p.alaD.rotation.set(0.15, Math.PI / 2 - 0.05, 0.12);
        p.alaS.rotation.set(0.15, -Math.PI / 2 + 0.05, -0.12);
        p.alaD.scale.setScalar(0.78);
        p.alaS.scale.setScalar(0.78);
      } else {
        // in volo: si apre, sale accelerando, ali che battono forte
        const apre = liscia(0, 0.07, tt);
        const v = new THREE.Vector3(...d.volo);
        const k = d.veloce ?? 1;
        const pos = new THREE.Vector3(...d.pos).addScaledVector(v, k * (5 * tt + 34 * tt * tt));
        pos.y += k * (7 * tt + 38 * tt * tt);
        p.radice.position.copy(pos);
        const yaw = Math.atan2(v.x, v.z);
        p.radice.rotation.set(0, d.yaw + (yaw - d.yaw) * liscia(0, 0.15, tt), 0);
        p.corpo.rotation.set(-0.55 * apre, 0, 0);
        p.testa.rotation.set(-0.2 * apre, 0, 0);
        const batti = Math.sin(tt * Math.PI * 2 * 9.5 + d.fase * 6) * 1.15;
        p.alaD.rotation.set(0, (Math.PI / 2 - 0.05) * (1 - apre) + 0.12 * apre, batti * apre);
        p.alaS.rotation.set(0, (-Math.PI / 2 + 0.05) * (1 - apre) - 0.12 * apre, -batti * apre);
        p.alaD.scale.setScalar(0.78 + 0.32 * apre);
        p.alaS.scale.setScalar(0.78 + 0.32 * apre);
      }
    });
  }, [t, tVolo, lista, pezzi]);

  return <primitive object={g} />;
};

// ------------------------------------------------------------------------------------------------ stormi lontani

/** Un uccellino lontano: una "V" di due triangoli; batte le ali scalando in altezza. */
const geometriaV = () => {
  const g = new THREE.BufferGeometry();
  const v = [
    // ala sinistra e ala destra (le punte salgono e scendono con la scala in y)
    0, 0, 0.22, -0.5, 0.32, -0.12, 0, 0, -0.18,
    0, 0, 0.22, 0, 0, -0.18, 0.5, 0.32, -0.12,
    // il corpo, in piedi, così si vede anche di taglio
    0, 0.07, 0.25, 0, -0.07, 0.25, 0, 0, -0.3,
  ];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
};

export type Volo = (i: number, t: number, out: THREE.Vector3, dir: THREE.Vector3) => { batti: number; scala: number };

/** Uno stormo di n uccelli. muovi(i, t) mette la posizione e la direzione di volo dell'uccello i. */
export const Stormo: React.FC<{ n: number; t: number; muovi: Volo; colore?: string; apertura?: number }> = ({ n, t, muovi, colore = "#231f1c", apertura = 1 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.InstancedMesh(geometriaV(), new THREE.MeshBasicMaterial({ color: colore, side: THREE.DoubleSide }), n);
    m.frustumCulled = false;
    return m;
  }, [n, colore]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const p = new THREE.Vector3();
    const d = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const { batti, scala } = muovi(i, t, p, d);
      o.position.copy(p);
      o.lookAt(p.x + d.x, p.y + d.y, p.z + d.z);
      o.scale.set(apertura * scala, scala * batti, scala);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [mesh, n, t, muovi, apertura]);
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------------------------------------ pulviscolo

const PULV_VERT = /* glsl */ `
uniform float uT; uniform float uPx; uniform vec3 uMin; uniform vec3 uMax;
attribute vec4 aSeme;
varying float vLuce;
void main() {
  vec3 dim = uMax - uMin;
  vec3 p = uMin + aSeme.xyz * dim;
  // sale piano e ondeggia; quando esce dall'alto rientra dal basso
  p.y = uMin.y + mod(p.y - uMin.y + uT * (0.35 + 0.4 * aSeme.w), dim.y);
  p.x += 0.8 * sin(uT * (0.5 + aSeme.w) + aSeme.w * 40.0);
  p.z += 0.6 * cos(uT * (0.4 + aSeme.w * 0.7) + aSeme.x * 30.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float dimens = 0.06 + 0.16 * fract(aSeme.w * 13.7);
  gl_PointSize = max(1.5, dimens * uPx / -mv.z);
  // scintilla quando gira verso la luce
  vLuce = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uT * (3.0 + 4.0 * aSeme.w) + aSeme.y * 50.0), 3.0);
}
`;
const PULV_FRAG = /* glsl */ `
uniform sampler2D uMacchia; uniform vec3 uColore;
varying float vLuce;
void main() {
  float a = texture2D(uMacchia, gl_PointCoord).a;
  gl_FragColor = vec4(uColore * vLuce * a, a);
}
`;

/** Granelli di polvere che brillano nella luce bassa. */
export const Pulviscolo: React.FC<{ t: number; n?: number; min: [number, number, number]; max: [number, number, number]; colore: string; seme?: number; forza?: number }> = ({
  t,
  n = 260,
  min,
  max,
  colore,
  seme = 5,
  forza = 1,
}) => {
  const { punti, u } = useMemo(() => {
    const rnd = generatore(seme);
    const a = new Float32Array(n * 4);
    for (let i = 0; i < n * 4; i++) a[i] = rnd();
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute("aSeme", new THREE.BufferAttribute(a, 4));
    const u = {
      uT: { value: 0 },
      uPx: { value: 1920 / (2 * Math.tan((17.5 * Math.PI) / 180)) },
      uMin: { value: new THREE.Vector3(...min) },
      uMax: { value: new THREE.Vector3(...max) },
      uMacchia: { value: texturaPunto() },
      uColore: { value: new THREE.Color(colore).multiplyScalar(forza) },
    };
    const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: PULV_VERT, fragmentShader: PULV_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const punti = new THREE.Points(g, m);
    punti.frustumCulled = false;
    return { punti, u };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, seme, colore, forza]);
  u.uT.value = t;
  return <primitive object={punti} />;
};

export { liscia };
