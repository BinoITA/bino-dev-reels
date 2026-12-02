// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Torino: la Mole Antonelliana illuminata all'ora blu. Proporzioni del monumento vero (167,5 m → 110 unità):
// edificio di base con le finestre e il colonnato, cupola alta a base quadrata con costole e finestrelle,
// terrazzino, tempietto a due piani di colonne, guglia sottilissima con i ballatoi e la stella in cima.
import React, { useMemo } from "react";
import * as THREE from "three";
import { pulsazione } from "../../ancora";
import { MOLE } from "./dati";
import { materialeTO } from "./shader";

const TESTA = /* glsl */ `uniform float uT; uniform vec3 uOrig;`;

/** Pietra illuminata dai fari: edificio di base (finestre ad arco), cornici, tempietto, guglia. */
const CORPO_PIETRA = /* glsl */ `
  vec3 q = pw - uOrig;
  bool muro = abs(nl.y) < 0.5;
  float u = abs(nl.x) > 0.5 ? q.z : q.x;
  vec3 pietra = vec3(0.6, 0.55, 0.47) * (0.85 + 0.25 * toN(vec2(u, q.y) * 0.7));
  col = pietra;
  rug = 0.85;
  // i fari dal basso: luce calda, più forte in basso su ogni piano e sulla guglia
  float faro = 0.5 + 0.5 * smoothstep(75.0, 0.0, q.y);
  emis = vec3(1.0, 0.7, 0.4) * 0.14 * faro;
  if (q.y > 70.0) emis = vec3(1.0, 0.9, 0.75) * (0.42 + 0.25 * smoothstep(72.0, 108.0, q.y));
  if (muro && q.y < 21.6) {
    // finestre ad arco dell'edificio di base, alcune accese
    vec2 g = vec2(u / 3.2 + 0.5, (q.y - 0.8) / 5.2);
    vec2 id = floor(g); vec2 f = fract(g);
    float arco = length(vec2((f.x - 0.5) / 0.19, (f.y - 0.62) / 0.16));
    float fin = step(0.31, f.x) * step(f.x, 0.69) * step(0.14, f.y) * (f.y < 0.62 ? 1.0 : step(arco, 1.0));
    float accesa = step(0.4, toH(id + vec2(floor(q.x + q.z), 3.0)));
    col = mix(col, vec3(0.04, 0.035, 0.03), fin);
    emis = mix(emis, vec3(1.0, 0.66, 0.3) * 1.5 * accesa, fin);
    // fascia tra un piano e l'altro
    float fascia = step(fract((q.y - 0.8) / 5.2), 0.06);
    col *= 1.0 - 0.25 * fascia;
  }
`;

/** La cupola: lastre grigie, costole chiare agli spigoli e al centro, fasce orizzontali, file di finestrelle. */
const CORPO_CUPOLA = /* glsl */ `
  float s = uvq.x, v = uvq.y;
  float spigolo = smoothstep(0.045, 0.02, min(s, 1.0 - s));
  float mezzo = smoothstep(0.022, 0.01, abs(s - 0.5)) + smoothstep(0.014, 0.006, abs(abs(s - 0.5) - 0.25)) * 0.7;
  float costola = clamp(spigolo + mezzo, 0.0, 1.0);
  float fascia = smoothstep(0.462, 0.48, abs(fract(v * 7.0) - 0.5));
  // finestrelle solo su una fascia sì e una no, e non accanto alle costole
  vec2 g = vec2(s * 12.0, v * 16.0);
  vec2 id = floor(g); vec2 f = fract(g);
  float fin = step(0.34, f.x) * step(f.x, 0.66) * step(0.22, f.y) * step(f.y, 0.78) * (1.0 - costola) * step(0.08, v) * step(v, 0.9) * step(0.5, mod(id.y, 2.0));
  // lastre di piombo grigio-azzurro (scure), costole e fasce di pietra chiara
  vec3 lastra = vec3(0.19, 0.2, 0.23) * (0.85 + 0.3 * toN(g * 0.7));
  col = mix(lastra, vec3(0.66, 0.6, 0.5), max(costola, fascia));
  col = mix(col, vec3(0.02), fin * 0.9);
  rug = mix(0.42, 0.8, max(costola, fascia));
  alt = costola * 0.25 + fascia * 0.12;
  // i fari dal basso: la luce calda sale e sfuma, le costole e le fasce brillano, le lastre restano scure
  float faro = pow(clamp(1.0 - v, 0.0, 1.0), 1.6);
  emis = vec3(1.0, 0.68, 0.38) * (0.05 + 0.17 * faro) + vec3(1.0, 0.76, 0.48) * (0.14 + 0.22 * faro) * max(costola, fascia * 0.6);
  emis += fin * step(0.72, toH(id + 7.0)) * vec3(1.0, 0.7, 0.35) * 1.3;
`;

/** La cupola a base quadrata: 4 facce curve (il profilo si stringe un po' bombato), con le uv per costole e finestre. */
const geometriaCupola = (y0: number, alto: number, w0: number, w1: number) => {
  const NU = 24;
  const NV = 40;
  const largo = (v: number) => w0 - (w0 - w1) * Math.pow(v, 1.3);
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let f = 0; f < 4; f++) {
    const ang = (f * Math.PI) / 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const base = pos.length / 3;
    for (let j = 0; j <= NV; j++) {
      const v = j / NV;
      const w = largo(v);
      for (let i = 0; i <= NU; i++) {
        const s = i / NU;
        const x0 = (s * 2 - 1) * w;
        const z0 = w;
        // rotazione intorno all'asse y
        pos.push(x0 * ca + z0 * sa, y0 + v * alto, -x0 * sa + z0 * ca);
        uv.push(s, v);
      }
    }
    for (let j = 0; j < NV; j++)
      for (let i = 0; i < NU; i++) {
        const a = base + j * (NU + 1) + i;
        const b = a + 1;
        const c = a + NU + 1;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};

/** La stella a cinque punte in cima alla guglia. */
const geometriaStella = (r: number) => {
  const sh = new THREE.Shape();
  for (let k = 0; k < 10; k++) {
    const a = Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 === 0 ? r : r * 0.42;
    if (k === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false });
  g.translate(0, 0, -0.15);
  return g;
};

export const Mole: React.FC<{ t: number }> = ({ t }) => {
  const { gruppo, uniforms, stella } = useMemo(() => {
    const g = new THREE.Group();
    g.position.set(MOLE.x, MOLE.y0, MOLE.z);
    // la Mole guarda un po' verso la camera (si vedono due facce della cupola)
    g.rotation.y = -0.5;
    const uniforms = { uT: { value: 0 }, uOrig: { value: new THREE.Vector3(MOLE.x, MOLE.y0, MOLE.z) } };
    const pietra = materialeTO("mole-pietra", uniforms, TESTA, CORPO_PIETRA, { roughness: 0.85, envMapIntensity: 0.3 });
    const cupola = materialeTO("mole-cupola", uniforms, TESTA, CORPO_CUPOLA, { roughness: 0.6, envMapIntensity: 0.4 });
    const interno = new THREE.MeshStandardMaterial({ color: "#2a1e14", emissive: new THREE.Color(1.0, 0.68, 0.36).multiplyScalar(0.55), roughness: 1 });
    const scatola = (w: number, h: number, d: number, y: number, mat: THREE.Material = pietra) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.y = y + h / 2;
      g.add(m);
    };
    const colonne = (mezzo: number, perLato: number, r: number, h: number, y: number) => {
      const n = perLato * 4;
      const ist = new THREE.InstancedMesh(new THREE.CylinderGeometry(r, r * 1.08, h, 10), pietra, n);
      const o = new THREE.Object3D();
      let k = 0;
      for (let f = 0; f < 4; f++)
        for (let i = 0; i < perLato; i++) {
          const s = -mezzo + ((i + 0.5) / perLato) * 2 * mezzo;
          const [x, z] = f === 0 ? [s, mezzo] : f === 1 ? [mezzo, -s] : f === 2 ? [-s, -mezzo] : [-mezzo, s];
          o.position.set(x, y + h / 2, z);
          o.updateMatrix();
          ist.setMatrixAt(k++, o.matrix);
        }
      g.add(ist);
    };
    // edificio di base
    scatola(30, 22, 30, 0);
    scatola(31.2, 0.9, 31.2, 21.6);
    // il colonnato dell'ultimo piano (dentro è acceso)
    scatola(25, 6.6, 25, 22.5, interno);
    colonne(14.6, 11, 0.5, 6.6, 22.5);
    scatola(31.6, 1.0, 31.6, 29.1);
    scatola(27.5, 1.6, 27.5, 30.1);
    // la cupola a base quadrata
    const cup = new THREE.Mesh(geometriaCupola(31.7, 24.6, 13.3, 4.7), cupola);
    g.add(cup);
    // terrazzino e tempietto a due piani
    scatola(11.4, 0.7, 11.4, 56.3);
    scatola(6.2, 7.2, 6.2, 57, interno);
    colonne(4.3, 4, 0.3, 7.2, 57);
    scatola(9.6, 0.7, 9.6, 64.2);
    scatola(4.2, 5.0, 4.2, 64.9, interno);
    colonne(3.0, 3, 0.22, 5.0, 64.9);
    scatola(6.6, 0.6, 6.6, 69.9);
    // attacco della guglia (piramide tronca) e la guglia sottile con i ballatoi
    const attacco = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 3.0, 3.2, 4, 1), pietra);
    attacco.rotation.y = Math.PI / 4;
    attacco.position.y = 70.5 + 1.6;
    g.add(attacco);
    const guglia = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.95, 35, 8, 1), pietra);
    guglia.position.y = 73.7 + 17.5;
    g.add(guglia);
    [
      [80, 1.45],
      [87.5, 1.15],
      [95, 0.85],
      [101, 0.6],
    ].forEach(([y, r]) => {
      const anello = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.35, 12), pietra);
      anello.position.y = y;
      g.add(anello);
    });
    const stella = new THREE.Mesh(geometriaStella(1.9), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.8, 0.42).multiplyScalar(3) }));
    stella.position.y = 110.6;
    stella.rotation.y = 0.38;
    g.add(stella);
    return { gruppo: g, uniforms, stella };
  }, []);
  uniforms.uT.value = t;
  // la stella pulsa a tempo
  (stella.material as THREE.MeshBasicMaterial).color.setRGB(1.0, 0.8, 0.42).multiplyScalar(2.6 + 2.4 * pulsazione(t, 0.15));
  return <primitive object={gruppo} />;
};
