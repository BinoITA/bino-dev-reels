// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Torino: il cioccolato intorno a Bino. I gianduiotti con la forma vera (prisma a barchetta rovesciata, cresta
// arrotondata, punte inclinate) nella carta dorata, uno scartato; la pozza di cioccolato che si allarga sotto
// Bino e le gocce che cadono dalle file che colano.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { sciogli } from "./dati";
import { materialeTO } from "./shader";

/** Il gianduiotto: una superficie ad altezza sopra un rettangolo (lungo x), con la cresta e le punte inclinate. */
const geometriaGianduiotto = (L = 2.8, W = 1.45, H = 1.28) => {
  const NX = 56;
  const NZ = 30;
  const k = 0.09;
  const smin = (a: number, b: number) => -k * Math.log(Math.exp(-a / k) + Math.exp(-b / k));
  const alt = (x: number, z: number) => {
    const traverso = 1 - Math.abs(z) / (W / 2);
    const lungo = (L / 2 - Math.abs(x)) / 0.75;
    const s = Math.max(0, smin(traverso, Math.min(1.25, lungo)));
    // cresta tonda e fianchi appena bombati
    return H * Math.pow(Math.min(1, s), 0.65);
  };
  const pos: number[] = [];
  const uv: number[] = [];
  for (let j = 0; j <= NZ; j++)
    for (let i = 0; i <= NX; i++) {
      const x = (i / NX - 0.5) * L;
      const z = (j / NZ - 0.5) * W;
      pos.push(x, alt(x, z), z);
      uv.push(i / NX, j / NZ);
    }
  const idx: number[] = [];
  for (let j = 0; j < NZ; j++)
    for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i;
      const b = a + 1;
      const c = a + NX + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** Carta dorata: metallo con le pieghe (rilievo a creste), qualche scintilla. */
const CORPO_CARTA = /* glsl */ `
  vec2 q = pl.xz * 2.6 + pl.y * 1.5 + base.xz;
  float pieghe = toF(q) * 0.6 + abs(toN(q * 2.3) - 0.5) * 0.8;
  alt = pieghe * 0.022;
  col = vec3(0.95, 0.72, 0.32) * (0.75 + 0.35 * toN(q * 1.7));
  met = 1.0;
  rug = 0.16 + 0.14 * toN(q * 3.0);
`;
/** Gianduia: cioccolato al latte con le nocciole, lucido. */
const CORPO_GIANDUIA = /* glsl */ `
  col = vec3(0.3, 0.155, 0.07) * (0.9 + 0.15 * toN(pl.xz * 9.0));
  rug = 0.22;
  alt = toN(pl.xz * 14.0) * 0.004;
`;

/** I gianduiotti a terra: due incartati, uno scartato sulla sua carta aperta. */
export const Gianduiotti: React.FC = () => {
  const gruppo = useMemo(() => {
    const g = new THREE.Group();
    const geo = geometriaGianduiotto();
    const carta = materialeTO("carta", {}, "", CORPO_CARTA, { metalness: 1, roughness: 0.3, envMapIntensity: 1.6 });
    const gianduia = materialeTO("gianduia", {}, "", CORPO_GIANDUIA, { roughness: 0.25, envMapIntensity: 1.0 });
    const metti = (mat: THREE.Material, x: number, z: number, ry: number, scala = 1) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, -8.5, z);
      m.rotation.y = ry;
      m.scale.setScalar(scala);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    };
    metti(carta, -8.9, 3.6, 0.12, 1.35);
    metti(carta, 7.0, 6.2, 0.7, 1.3);
    // due più vicini alla camera, negli angoli in basso (il primo piano non resta vuoto)
    metti(carta, -9.6, 10.5, -0.4, 1.25);
    metti(carta, 5.4, 11.5, 0.25, 1.15);
    // la carta aperta (un foglio stropicciato) e sopra il gianduiotto scartato
    const foglio = new THREE.PlaneGeometry(3.6, 2.8, 30, 24);
    foglio.rotateX(-Math.PI / 2);
    const p = foglio.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const z = p.getZ(i);
      const bordo = Math.max(Math.abs(x) / 1.8, Math.abs(z) / 1.4);
      p.setY(i, 0.04 + 0.09 * Math.sin(x * 7.1 + z * 3.3) * Math.sin(z * 6.7 - x * 2.1) + 0.35 * Math.pow(bordo, 4));
    }
    foglio.computeVertexNormals();
    const f = new THREE.Mesh(foglio, carta);
    f.position.set(-6.6, -8.5, 7.4);
    f.rotation.y = -0.35;
    f.scale.setScalar(1.45);
    f.receiveShadow = true;
    g.add(f);
    metti(gianduia, -6.6, 7.4, -0.35, 1.3);
    g.children[g.children.length - 1].position.y = -8.43;
    return g;
  }, []);
  return <primitive object={gruppo} />;
};

/** La pozza di cioccolato sotto Bino: un disco a lobi, lucido, che si allarga mentre Bino si scioglie. */
export const Pozza: React.FC<{ M: number }> = ({ M }) => {
  const mesh = useMemo(() => {
    const sh = new THREE.Shape();
    const N = 90;
    for (let k = 0; k <= N; k++) {
      const a = (k / N) * Math.PI * 2;
      const r = 1 + 0.16 * Math.sin(3 * a + 1) + 0.09 * Math.sin(5 * a + 2) + 0.06 * Math.sin(9 * a + 0.5) + 0.12 * Math.max(0, Math.cos(a));
      if (k === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    const g = new THREE.ShapeGeometry(sh, 2);
    g.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(0.16, 0.075, 0.035), roughness: 0.1, envMapIntensity: 1.2 });
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    return m;
  }, []);
  const R = 3.2 + 4.2 * M;
  mesh.scale.set(R * 1.25, 1, R * 0.7);
  mesh.position.set(0, -8.47, 0.8);
  return <primitive object={mesh} />;
};

const FONDENTE = new THREE.Color(0.055, 0.024, 0.012);
const BIANCO = new THREE.Color(0.9, 0.82, 0.66);
const LATTE = new THREE.Color(0.36, 0.18, 0.075);

/** Le fasce di cioccolato che si raccolgono su un bordo: riga, da che lato (sopra/sotto), colonne, colore per colonna. */
const FASCE: { r: number; lato: "sopra" | "sotto"; c: number; col: THREE.Color }[] = [
  // lo schermo fondente (e il sorriso bianco) cola sulla cornice dorata in basso
  ...Array.from({ length: 12 }, (_, k) => ({ r: 10, lato: "sopra" as const, c: k + 2, col: k + 2 >= 6 && k + 2 <= 9 ? BIANCO : FONDENTE })),
  // il corpo al latte cola sotto la pancia
  ...Array.from({ length: 10 }, (_, k) => ({ r: 14, lato: "sotto" as const, c: k + 3, col: LATTE })),
];

/** Le dita che scendono dalle fasce: riga e lato della fascia, colonna (con la virgola), lunghezza piena, larghezza, colore. */
const DITA: { r: number; lato: "sopra" | "sotto"; c: number; L: number; w: number; col: THREE.Color }[] = [
  { r: 10, lato: "sopra", c: 2.4, L: 1.0, w: 1.0, col: FONDENTE },
  { r: 10, lato: "sopra", c: 3.6, L: 2.1, w: 1.15, col: FONDENTE },
  { r: 10, lato: "sopra", c: 4.9, L: 0.75, w: 0.9, col: FONDENTE },
  { r: 10, lato: "sopra", c: 6.6, L: 1.15, w: 1.05, col: BIANCO },
  { r: 10, lato: "sopra", c: 8.4, L: 1.8, w: 1.1, col: BIANCO },
  { r: 10, lato: "sopra", c: 10.2, L: 2.6, w: 1.2, col: FONDENTE },
  { r: 10, lato: "sopra", c: 11.5, L: 1.0, w: 0.95, col: FONDENTE },
  { r: 10, lato: "sopra", c: 12.7, L: 1.55, w: 1.05, col: FONDENTE },
  { r: 12, lato: "sotto", c: 1.2, L: 1.3, w: 1.0, col: FONDENTE },
  { r: 12, lato: "sotto", c: 13.8, L: 0.95, w: 0.95, col: FONDENTE },
  { r: 14, lato: "sotto", c: 3.7, L: 1.2, w: 1.0, col: LATTE },
  { r: 14, lato: "sotto", c: 5.1, L: 2.1, w: 1.15, col: LATTE },
  { r: 14, lato: "sotto", c: 6.9, L: 0.9, w: 0.95, col: LATTE },
  { r: 14, lato: "sotto", c: 8.7, L: 1.6, w: 1.05, col: LATTE },
  { r: 14, lato: "sotto", c: 10.3, L: 2.4, w: 1.2, col: LATTE },
  { r: 14, lato: "sotto", c: 11.8, L: 1.0, w: 0.95, col: LATTE },
];

/** Il bordo (sopra o sotto) di un cubetto sciolto, nel sistema di Bino. */
const bordo = (r: number, c: number, lato: "sopra" | "sotto", M: number) => {
  const st = sciogli(r, Math.round(c), M);
  const y = 8 - r + st.dy + (lato === "sopra" ? st.sy / 2 : -st.sy / 2);
  return { x: c - 7.5 + st.dx, y };
};

/**
 * Le colature di cioccolato sul davanti di Bino, come la glassa che cola: una fascia lungo il bordo e le dita tonde
 * che scendono e si allungano mentre Bino si scioglie; dal corpo le gocce cadono nella pozza.
 * Seguono i cubetti sciolti e il battito del palco (salto e schiacciata).
 */
export const Colature: React.FC<{ t: number; M: number; by: number; sq: number; inclina: number }> = ({ t, M, by, sq, inclina }) => {
  const { fasce, dita, gocce } = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.1, envMapIntensity: 1.4 });
    const fasce = new THREE.InstancedMesh(new RoundedBoxGeometry(1.08, 0.5, 0.34, 3, 0.15), mat, FASCE.length);
    const dito = new THREE.CapsuleGeometry(0.24, 1, 8, 14);
    dito.translate(0, -0.74, 0);
    const dita = new THREE.InstancedMesh(dito, mat, DITA.length);
    const gocce = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 12, 9), mat, DITA.length);
    for (const m of [fasce, dita, gocce]) {
      m.frustumCulled = false;
      m.castShadow = true;
    }
    FASCE.forEach((f, i) => fasce.setColorAt(i, f.col));
    DITA.forEach((d, i) => {
      dita.setColorAt(i, d.col);
      gocce.setColorAt(i, d.col);
    });
    return { fasce, dita, gocce };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const sx = 1 + (1 - sq) * 0.6;
    // dal sistema di Bino al mondo: perno della schiacciata sui piedi, poi il salto
    const ci = Math.cos(inclina);
    const si = Math.sin(inclina);
    const mondo = (x: number, y: number) => {
      const X = x * sx;
      const Y = (y + 8.5) * sq;
      return [X * ci - Y * si, -8.5 + X * si + Y * ci + by] as const;
    };
    const cresce = Math.pow(Math.min(1, Math.max(0, (M - 0.2) / 0.8)), 0.75);
    const z = 0.56;
    FASCE.forEach((f, i) => {
      const b = bordo(f.r, f.c, f.lato, M);
      const [x, y] = mondo(b.x, b.y - (f.lato === "sopra" ? 0.12 : -0.02));
      o.position.set(x, y, z);
      o.rotation.set(0, 0, inclina);
      o.scale.set(1, (0.45 + 0.55 * cresce) * sq, 1);
      o.updateMatrix();
      fasce.setMatrixAt(i, o.matrix);
    });
    // le dita pendono dritte (la gravità non si piega con Bino)
    o.rotation.set(0, 0, 0);
    DITA.forEach((d, i) => {
      const b = bordo(d.r, d.c, d.lato, M);
      const topL = b.y - (d.lato === "sopra" ? 0.12 : -0.02);
      const L = Math.min(d.L * cresce, topL + 8.3);
      const [x, top] = mondo(b.x, topL);
      o.position.set(x, top, z + 0.02);
      o.scale.set(d.w, Math.max(0.05, (L + 0.25) / 1.48) * sq, d.w * 0.8);
      o.updateMatrix();
      dita.setMatrixAt(i, o.matrix);
      // dal corpo una goccia si stacca dalla punta e cade nella pozza
      const fine = top - (L + 0.25) * sq;
      const a = (((t / 0.34 + d.c * 0.29) % 1) + 1) % 1;
      const yG = fine - 0.25 - 0.5 * 30 * (a * 0.34) * (a * 0.34);
      const cade = d.r === 14 && M > 0.3 && yG > -8.4;
      o.position.set(x, cade ? yG : -500, z);
      o.scale.set(0.9, 1.3, 0.9);
      o.updateMatrix();
      gocce.setMatrixAt(i, o.matrix);
    });
    for (const m of [fasce, dita, gocce]) m.instanceMatrix.needsUpdate = true;
  }, [t, M, by, sq, inclina, fasce, dita, gocce]);
  return (
    <>
      <primitive object={fasce} />
      <primitive object={dita} />
      <primitive object={gocce} />
    </>
  );
};
