// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Torino: il cielo dell'ora blu, le Alpi innevate con il Monviso, la città sotto la collina con le finestre accese
// e la terrazza di pietra di Luserna con la balaustra (la vista dal Monte dei Cappuccini).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { MOLE, Y_CITTA, Z_BALAUSTRA } from "./dati";
import { materialeTO, RUMORE_TO } from "./shader";

/** Rondoni che passano davanti alla Mole: sagome a V che battono le ali (due ali per uccello). */
export const Uccelli: React.FC<{ t: number }> = ({ t }) => {
  const N = 12;
  const { sx, dx, dati } = useMemo(() => {
    const ala = new THREE.PlaneGeometry(1, 0.24);
    ala.translate(0.5, 0, 0);
    const mat = new THREE.MeshBasicMaterial({ color: "#05060c", side: THREE.DoubleSide });
    const sx = new THREE.InstancedMesh(ala, mat, N);
    const dx = new THREE.InstancedMesh(ala, mat, N);
    sx.frustumCulled = false;
    dx.frustumCulled = false;
    const r = generatore(404);
    const dati = Array.from({ length: N }, (_, i) => ({
      x0: -24 + i * 3.4 + r() * 3,
      y: 20 + r() * 11,
      z: -70 - r() * 20,
      v: 15 + r() * 5,
      fase: r() * 6.28,
      ritmo: 15 + r() * 6,
      ap: 1.5 + r() * 0.6,
    }));
    return { sx, dx, dati };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    dati.forEach((b, i) => {
      // lo stormo attraversa il cielo a sinistra della Mole (si ripete)
      const x = b.x0 + ((((t * b.v) % 70) + 70) % 70) - 35;
      const y = b.y + Math.sin(t * 1.3 + b.fase) * 0.8;
      const batte = Math.sin(t * b.ritmo + b.fase);
      for (const [m, verso] of [
        [sx, -1],
        [dx, 1],
      ] as const) {
        o.position.set(x, y, b.z);
        o.rotation.set(0, verso < 0 ? Math.PI : 0, 0.15 + 0.55 * batte);
        o.scale.set(b.ap, 1, 1);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
    });
    sx.instanceMatrix.needsUpdate = true;
    dx.instanceMatrix.needsUpdate = true;
  }, [t, sx, dx, dati]);
  return (
    <>
      <primitive object={sx} />
      <primitive object={dx} />
    </>
  );
};

/** Cielo: blu profondo in alto, più chiaro all'orizzonte, una striscia calda a ovest (a sinistra), poche stelle. */
export const CieloTO: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, uniforms } = useMemo(() => {
    const uniforms = { uT: { value: 0 } };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = wp.xyz - cameraPosition;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uT;
        varying vec3 vDir;
        ${RUMORE_TO}
        void main() {
          vec3 d = normalize(vDir);
          float e = d.y;
          vec3 oriz = vec3(0.16, 0.17, 0.33);
          vec3 mezzo = vec3(0.035, 0.085, 0.25);
          vec3 zenit = vec3(0.008, 0.02, 0.085);
          vec3 c = mix(oriz, mezzo, smoothstep(0.0, 0.09, e));
          c = mix(c, zenit, smoothstep(0.07, 0.3, e));
          // l'ultimo chiarore del tramonto dietro le Alpi, a ovest (sinistra)
          float ovest = smoothstep(0.3, -0.7, d.x);
          c += vec3(0.55, 0.24, 0.16) * exp(-max(e, 0.0) * 22.0) * ovest * 0.7;
          // nuvole sottili che scorrono verso destra, rosa dal lato del tramonto e blu scuro dall'altro
          float az = atan(d.x, -d.z);
          vec2 qn = vec2(az * 9.0 - uT * 0.3, e * 26.0);
          float nub = toF(qn * vec2(1.0, 2.4) + vec2(0.0, 3.0));
          float banda = smoothstep(0.04, 0.09, e) * (1.0 - smoothstep(0.17, 0.26, e));
          float nuvola = smoothstep(0.5, 0.72, nub) * banda;
          vec3 nubCol = mix(vec3(0.09, 0.11, 0.24), vec3(0.45, 0.28, 0.36), smoothstep(0.15, -0.5, d.x));
          c = mix(c, nubCol, nuvola * 0.8);
          // stelle in alto
          vec2 s = vec2(atan(d.z, d.x) * 260.0, e * 260.0);
          vec2 id = floor(s);
          float st = step(0.988, toH(id)) * smoothstep(0.4, 0.1, length(fract(s) - 0.5)) * smoothstep(0.16, 0.3, e);
          c += vec3(0.75, 0.82, 1.0) * st * (0.5 + 0.5 * sin(uT * 4.0 + toH(id + 3.0) * 30.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), mat);
    mesh.renderOrder = -10;
    return { mesh, uniforms };
  }, []);
  uniforms.uT.value = t;
  return <primitive object={mesh} />;
};

/** Le Alpi: una quinta lontana dipinta nello shader (creste, canaloni, neve rosa in alto, foschia in basso). */
export const Alpi: React.FC = () => {
  const mesh = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: /* glsl */ `
        varying vec3 vP;
        void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        varying vec3 vP;
        ${RUMORE_TO}
        float cresta(float x) {
          float h = 18.0 + 30.0 * toF(vec2(x * 0.006, 1.3)) + 14.0 * (1.0 - abs(toN(vec2(x * 0.02, 4.0)) * 2.0 - 1.0));
          // il Monviso: una piramide netta a sinistra
          h += 52.0 * max(0.0, 1.0 - abs(x + 150.0) / 60.0);
          // il Rocciamelone e i 4000 più a nord (a destra), più bassi e lontani
          h += 22.0 * max(0.0, 1.0 - abs(x - 260.0) / 70.0) + 14.0 * max(0.0, 1.0 - abs(x - 120.0) / 45.0);
          return h;
        }
        // il rilievo: costoni che scendono dalle cime (rumore "a creste" allungato in verticale)
        float costoni(vec2 q) {
          float r = 0.0, a = 0.55;
          vec2 p = vec2(q.x * 0.032 + q.y * 0.01, q.y * 0.013);
          for (int k = 0; k < 4; k++) {
            float n = 1.0 - abs(toN(p) * 2.0 - 1.0);
            r += a * n * n;
            p = p * 2.15 + vec2(3.1, 1.7);
            a *= 0.5;
          }
          return r;
        }
        void main() {
          float x = vP.x;
          float y = vP.y;
          float h = cresta(x);
          if (y > h) discard;
          // la normale finta: dai costoni e dalla pendenza della cresta (le facce verso ovest guardano a sinistra)
          float e = 1.2;
          float r0 = costoni(vec2(x, y));
          float rx = costoni(vec2(x + e, y));
          float ry = costoni(vec2(x, y + e));
          float dh = (cresta(x + 2.0) - cresta(x - 2.0)) / 4.0;
          vec3 n = normalize(vec3(-(rx - r0) / e * 26.0 + dh * 0.9 * smoothstep(-20.0, 0.0, y - h), -(ry - r0) / e * 10.0 + 0.35, 1.0));
          // luce: l'ultimo sole basso da ovest (rosa), il cielo blu nelle ombre
          vec3 L = normalize(vec3(-1.0, 0.3, 0.45));
          float sole = max(dot(n, L), 0.0);
          float cielo = 0.55 + 0.45 * n.y;
          // neve in alto, meno sulle pareti ripide; roccia scura sotto
          float ripido = length(n.xy);
          float neve = smoothstep(0.32, 0.52, y / max(h, 1.0) + (r0 - 0.5) * 0.35) * (1.0 - smoothstep(0.75, 1.0, ripido));
          vec3 albedo = mix(vec3(0.2, 0.21, 0.26), vec3(0.92, 0.94, 1.0), neve);
          vec3 c = albedo * (vec3(1.0, 0.56, 0.5) * sole * 0.5 + vec3(0.17, 0.21, 0.42) * cielo * 0.55);
          // un filo di luce lungo la cresta sul lato del sole
          c += vec3(0.9, 0.55, 0.5) * smoothstep(1.5, 0.0, h - y) * smoothstep(0.0, 0.3, -dh + 0.1) * 0.18;
          // foschia blu verso il basso e verso la città
          float neb = 1.0 - smoothstep(h * 0.15, h * 0.85, y);
          c = mix(c, vec3(0.14, 0.16, 0.31), clamp(neb * 0.9 + 0.12, 0.0, 1.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1800, 300), mat);
    m.position.set(0, 0, -1000);
    m.renderOrder = -5;
    return m;
  }, []);
  return <primitive object={mesh} />;
};

const CORPO_CASE = /* glsl */ `
  bool tetto = nl.y > 0.5;
  float sem = toH(base.xz * 0.37);
  vec3 muroCol = mix(vec3(0.42, 0.33, 0.22), vec3(0.55, 0.47, 0.36), sem);
  vec3 tettoCol = mix(vec3(0.22, 0.11, 0.07), vec3(0.17, 0.16, 0.17), step(0.6, toH(base.xz * 0.11)));
  col = tetto ? tettoCol * (0.8 + 0.4 * toN(pw.xz * 0.8)) : muroCol;
  rug = 0.9;
  if (!tetto) {
    float u = abs(nl.x) > 0.5 ? pw.z : pw.x;
    vec2 g = vec2(u / 2.1, (pw.y - ${Y_CITTA.toFixed(1)}) / 2.9);
    vec2 id = floor(g); vec2 f = fract(g);
    float fin = step(0.28, f.x) * step(f.x, 0.72) * step(0.25, f.y) * step(f.y, 0.8) * step(1.0, g.y);
    float accesa = step(0.62, toH(id + base.xz)) ;
    // qualche finestra si accende e si spegne
    accesa = abs(accesa - step(0.985, toH(id * 1.7 + base.xz + floor(uT * 5.0))));
    col = mix(col, vec3(0.03, 0.03, 0.04), fin);
    emis = vec3(1.0, 0.68, 0.34) * fin * accesa * (1.1 + 0.6 * toH(id + 2.0));
  }
  float dist = length(pw - cameraPosition);
  neb = smoothstep(120.0, 900.0, dist) * 0.8 + 0.1;
  nebCol = vec3(0.1, 0.12, 0.26);
`;

/** La città sotto la collina: case basse con i tetti e le finestre accese (tutte in un InstancedMesh). */
export const Citta: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, uniforms } = useMemo(() => {
    const r = generatore(1861);
    const case_: { x: number; z: number; w: number; d: number; h: number }[] = [];
    for (let k = 0; k < 3000 && case_.length < 900; k++) {
      const z = -60 - Math.pow(r(), 1.3) * 700;
      const x = (r() - 0.5) * (220 + (-z) * 1.0);
      if (Math.abs(x - MOLE.x) < 22 && Math.abs(z - MOLE.z) < 22) continue;
      const w = 7 + r() * 9;
      const d = 7 + r() * 9;
      const h = 8 + r() * 7 + (r() < 0.06 ? 8 : 0);
      case_.push({ x, z, w, d, h });
    }
    const uniforms = { uT: { value: 0 } };
    const mat = materialeTO("case", uniforms, "uniform float uT;", CORPO_CASE, { roughness: 0.9, envMapIntensity: 0.2 });
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, case_.length);
    const o = new THREE.Object3D();
    case_.forEach((c, i) => {
      o.position.set(c.x, Y_CITTA + c.h / 2, c.z);
      o.rotation.set(0, (r() - 0.5) * 0.3, 0);
      o.scale.set(c.w, c.h, c.d);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    return { mesh, uniforms };
  }, []);
  uniforms.uT.value = t;
  return <primitive object={mesh} />;
};

const CORPO_TERRAZZA = /* glsl */ `
  // lastre di pietra di Luserna (grigio-beige), posate a correre
  vec2 q = vec2(pw.x / 3.9, pw.z / 2.5);
  q.x += mod(floor(q.y), 2.0) * 0.5;
  vec2 id = floor(q); vec2 f = fract(q);
  float ed = min(min(f.x, 1.0 - f.x) * 3.9, min(f.y, 1.0 - f.y) * 2.5);
  float giunto = smoothstep(0.02, 0.07, ed);
  float lastra = toH(id);
  vec3 pietra = mix(vec3(0.12, 0.12, 0.13), vec3(0.17, 0.165, 0.16), lastra) * (0.88 + 0.16 * toF(pw.xz * 0.9 + id));
  col = mix(vec3(0.05), pietra, giunto);
  rug = mix(1.0, 0.86 + 0.12 * toN(pw.xz * 2.0), giunto);
  alt = giunto * 0.03;
`;

const CORPO_BALAUSTRA = /* glsl */ `
  col = vec3(0.55, 0.51, 0.45) * (0.85 + 0.25 * toN(pw.xy * 1.3 + pw.z));
  rug = 0.85;
  emis = vec3(1.0, 0.75, 0.45) * 0.035;
`;

/** La terrazza sotto Bino (riceve l'ombra) e la balaustra di pietra con i pilastri. */
export const Terrazza: React.FC = () => {
  const gruppo = useMemo(() => {
    const g = new THREE.Group();
    const pav = new THREE.PlaneGeometry(260, 90);
    pav.rotateX(-Math.PI / 2);
    const terrazza = new THREE.Mesh(pav, materialeTO("terrazza", {}, "", CORPO_TERRAZZA, { roughness: 0.7, envMapIntensity: 0.5 }));
    terrazza.position.set(0, -8.5, Z_BALAUSTRA + 45);
    terrazza.receiveShadow = true;
    g.add(terrazza);
    // la città sotto: il suolo scuro tra le case
    const suolo = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#06070b", roughness: 1 }));
    suolo.position.set(0, Y_CITTA, -600);
    g.add(suolo);
    const sasso = materialeTO("balaustra", {}, "", CORPO_BALAUSTRA, { roughness: 0.85 });
    // colonnine a vaso
    const profilo = [
      [0.0, 0],
      [0.42, 0],
      [0.42, 0.18],
      [0.25, 0.3],
      [0.22, 0.55],
      [0.36, 1.05],
      [0.4, 1.35],
      [0.3, 1.75],
      [0.16, 2.05],
      [0.17, 2.25],
      [0.34, 2.35],
      [0.34, 2.5],
      [0.0, 2.5],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const passo = 1.05;
    const xs: number[] = [];
    for (let x = -80; x <= 80; x += passo) if (Math.abs((x + 80) % 12.6) > 1.2) xs.push(x);
    const col = new THREE.InstancedMesh(new THREE.LatheGeometry(profilo, 12), sasso, xs.length);
    const o = new THREE.Object3D();
    xs.forEach((x, i) => {
      o.position.set(x, -8.0, Z_BALAUSTRA);
      o.updateMatrix();
      col.setMatrixAt(i, o.matrix);
    });
    col.castShadow = true;
    g.add(col);
    const zoccolo = new THREE.Mesh(new THREE.BoxGeometry(170, 0.5, 1.3), sasso);
    zoccolo.position.set(0, -8.25, Z_BALAUSTRA);
    g.add(zoccolo);
    const corrimano = new THREE.Mesh(new THREE.BoxGeometry(170, 0.5, 1.4), sasso);
    corrimano.position.set(0, -5.25, Z_BALAUSTRA);
    g.add(corrimano);
    const pilastri = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 3.6, 1.5), sasso, 14);
    for (let k = 0; k < 14; k++) {
      o.position.set(-80 + k * 12.6, -6.7, Z_BALAUSTRA);
      o.updateMatrix();
      pilastri.setMatrixAt(k, o.matrix);
    }
    g.add(pilastri);
    return g;
  }, []);
  return <primitive object={gruppo} />;
};

/** Il lampione torinese in ghisa sulla terrazza, acceso: riempie il lato sinistro e fa una pozza di luce calda per terra. */
export const Lampione: React.FC<{ t: number }> = ({ t }) => {
  const { gruppo, vetro } = useMemo(() => {
    const g = new THREE.Group();
    g.position.set(-11.6, -8.5, -8.5);
    const ghisa = new THREE.MeshStandardMaterial({ color: "#1b231f", metalness: 0.6, roughness: 0.45, envMapIntensity: 0.8 });
    const pezzo = (geo: THREE.BufferGeometry, y: number) => {
      const m = new THREE.Mesh(geo, ghisa);
      m.position.y = y;
      m.castShadow = true;
      g.add(m);
      return m;
    };
    pezzo(new THREE.CylinderGeometry(0.42, 0.62, 1.3, 12), 0.65);
    pezzo(new THREE.CylinderGeometry(0.5, 0.5, 0.18, 12), 1.38);
    pezzo(new THREE.CylinderGeometry(0.17, 0.24, 11.5, 10), 7.2);
    pezzo(new THREE.TorusGeometry(0.28, 0.07, 6, 16).rotateX(Math.PI / 2), 4.2);
    pezzo(new THREE.CylinderGeometry(0.32, 0.18, 0.5, 10), 13.1);
    // la lanterna: vetro acceso a tronco di piramide, tetto e pennacchio
    const vetro = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.62, 1.9, 4, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.0, 0.72, 0.38).multiplyScalar(2.6) }));
    vetro.rotation.y = Math.PI / 4;
    vetro.position.y = 14.3;
    g.add(vetro);
    const tetto = pezzo(new THREE.ConeGeometry(1.25, 1.0, 4), 15.75);
    tetto.rotation.y = Math.PI / 4;
    pezzo(new THREE.SphereGeometry(0.16, 8, 6), 16.4);
    // i montanti della lanterna
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      const m = pezzo(new THREE.BoxGeometry(0.09, 1.95, 0.09), 14.3);
      m.position.x = Math.cos(a) * 0.78;
      m.position.z = Math.sin(a) * 0.78;
    }
    return { gruppo: g, vetro };
  }, []);
  // la fiamma della lanterna tremola appena
  const tremola = 0.92 + 0.05 * Math.sin(t * 13) + 0.03 * Math.sin(t * 31);
  (vetro.material as THREE.MeshBasicMaterial).color.setRGB(1.0, 0.72, 0.38).multiplyScalar(2.6 * tremola);
  return (
    <>
      <primitive object={gruppo} />
      <pointLight position={[-11.6, 5.3, -7.2]} intensity={150 * tremola} distance={34} decay={1.5} color="#ffc27a" />
    </>
  );
};
