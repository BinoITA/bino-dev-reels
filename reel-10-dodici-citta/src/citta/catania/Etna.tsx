// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania: l'Etna (cono sommitale su un vulcano largo, neve in cima, colate di lava che scendono, paesi accesi ai piedi),
// il cielo di notte arrossato dall'eruzione e il suolo: basole di pietra lavica sotto Bino, poi il campo di lava.
import React, { useMemo } from "react";
import * as THREE from "three";
import { altezzaEtna, CRATERE, ETNA } from "./dati";
import { materialeCT, RUMORE_CT } from "./shader";

/** Le colate in GLSL (coordinate locali del vulcano): quanto è lava, quanto è calda, distanza dalla colata più vicina. */
const COLATE = /* glsl */ `
uniform float uDentro; uniform float uT; uniform float uSbuffo;
float colateCT(vec2 xz, out float caldo, out float vicino) {
  float rr = length(xz);
  float th = atan(xz.y, xz.x);
  float tot = 0.0; caldo = 0.0; vicino = 99.0;
  for (int k = 0; k < 5; k++) {
    float fk = float(k);
    float th0 = 1.5708 + (k == 0 ? -0.62 : k == 1 ? -0.24 : k == 2 ? 0.06 : k == 3 ? 0.3 : 0.66);
    float thc = th0 + 0.15 * sin(rr * 0.032 + fk * 1.7) + 0.06 * sin(rr * 0.1 + fk * 4.0) + 0.02 * sin(rr * 0.4 + fk);
    float dth = mod(th - thc + 3.14159, 6.28318) - 3.14159;
    float lat = abs(dth) * rr;
    float L = (k == 2 ? 135.0 : k == 1 ? 95.0 : k == 3 ? 70.0 : k == 0 ? 55.0 : 40.0) + 7.0 * uDentro + 10.0 * clamp(uSbuffo, 0.0, 0.5);
    float fronte = exp(-pow((rr - L + 2.5) / 4.0, 2.0));
    float w = (0.45 + 0.4 * ctH(vec2(fk, 5.0)) + rr * (0.01 + 0.012 * ctH(vec2(fk, 6.0)))) * (1.0 + 0.9 * fronte);
    float lungo = smoothstep(L, L - 3.0, rr) * smoothstep(2.0, 5.0, rr);
    float crosta = smoothstep(0.25, 0.65, ctF(vec2(lat * 0.5 + fk * 7.0, rr * 0.22 - uT * 1.4)));
    float c = smoothstep(w, w * 0.2, lat) * lungo;
    float acceso = c * (0.35 + 0.65 * crosta + 1.3 * fronte) ;
    tot = max(tot, acceso);
    caldo = max(caldo, c * clamp(1.15 - rr / (L + 10.0), 0.0, 1.0));
    vicino = min(vicino, max(lat - w, 0.0) + max(rr - L, 0.0) + (rr < 3.0 ? 99.0 : 0.0));
  }
  return tot;
}
`;

const CORPO_ETNA = /* glsl */ `
  vec2 xz = pl.xz;
  float rr = length(xz);
  float hN = pl.y / ${ETNA.H.toFixed(1)};
  float caldo, vicino;
  float lava = colateCT(xz, caldo, vicino);
  float n = ctF(xz * 0.22);
  float n2 = ctN(xz * 1.3);
  // roccia: basalto scuro, un po' più chiaro sulle creste
  vec3 roccia = mix(vec3(0.03, 0.026, 0.024), vec3(0.075, 0.062, 0.056), n) * (0.8 + 0.4 * n2);
  // neve in cima, dove la pendenza la tiene e la lava non c'è
  float neve = smoothstep(0.52, 0.64, hN + (ctF(xz * 0.07) - 0.5) * 0.3) * smoothstep(0.45, 0.8, nl.y) * (1.0 - smoothstep(0.0, 2.5, -vicino + 2.0) * 0.0);
  neve *= smoothstep(1.0, 4.0, vicino) * (1.0 - smoothstep(0.93, 0.99, hN));
  neve *= smoothstep(0.35, 0.6, ctF(xz * 0.35 + 4.0));
  col = mix(roccia, vec3(0.2, 0.21, 0.27) * (0.85 + 0.2 * n2), neve);
  rug = mix(0.9, 0.55, neve);
  alt = n2 * 0.4;
  // la lava (luce propria) e il bagliore che fa intorno (su neve e roccia)
  vec3 lavaCol = mix(vec3(1.0, 0.13, 0.015), vec3(1.0, 0.45, 0.08), caldo);
  emis = lavaCol * lava * (1.1 + 2.2 * caldo);
  float alone = exp(-vicino / 3.0);
  emis += vec3(1.0, 0.2, 0.04) * alone * (0.05 + 0.12 * neve) * (1.0 - lava);
  col *= 1.0 - 0.8 * lava;
  // il cratere acceso (e il lampo dello sbuffo)
  float lampo = uSbuffo > 0.0 ? exp(-uSbuffo / 0.25) : 0.0;
  emis += vec3(1.0, 0.42, 0.1) * exp(-rr * rr / 22.0) * (2.6 + 9.0 * lampo);
  emis += vec3(1.0, 0.25, 0.05) * exp(-rr / 7.0) * smoothstep(0.88, 0.97, hN) * (0.25 + 1.2 * lampo);
  // i paesi sui fianchi bassi: puntini caldi
  vec2 g = xz / 3.2; vec2 id = floor(g); vec2 f = fract(g) - 0.5 - (vec2(ctH(id + 3.1), ctH(id + 8.4)) - 0.5) * 0.5;
  float paese = step(0.9, ctH(id)) * step(hN, 0.2) * step(70.0, rr) * step(ctN(xz * 0.03), 0.62);
  emis += vec3(1.0, 0.72, 0.38) * paese * smoothstep(0.22, 0.08, length(f)) * (2.2 + 0.8 * sin(uT * 7.0 + ctH(id) * 30.0));
  // foschia rossastra in basso (la pianura di Catania)
  neb = 0.25 + 0.45 * (1.0 - smoothstep(0.0, 0.3, hN));
  nebCol = vec3(0.13, 0.03, 0.02) + vec3(0.1, 0.02, 0.01) * (1.0 - hN);
`;

export const MontagnaEtna: React.FC<{ t: number; dentro: number; sbuffo: number }> = ({ t, dentro, sbuffo }) => {
  const { mesh, uniforms } = useMemo(() => {
    const NR = 110;
    const NA = 260;
    const pos: number[] = [0, altezzaEtna(0, 0), 0];
    for (let i = 1; i <= NR; i++) {
      const r = ETNA.R * Math.pow(i / NR, 1.7);
      for (let j = 0; j < NA; j++) {
        const th = (j / NA) * Math.PI * 2;
        const x = r * Math.cos(th);
        const z = r * Math.sin(th);
        pos.push(x, altezzaEtna(x, z), z);
      }
    }
    const idx: number[] = [];
    for (let j = 0; j < NA; j++) idx.push(0, 1 + ((j + 1) % NA), 1 + j);
    for (let i = 1; i < NR; i++)
      for (let j = 0; j < NA; j++) {
        const a = 1 + (i - 1) * NA + j;
        const b = 1 + (i - 1) * NA + ((j + 1) % NA);
        const c = 1 + i * NA + j;
        const d = 1 + i * NA + ((j + 1) % NA);
        idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const uniforms = { uT: { value: 0 }, uDentro: { value: 0 }, uSbuffo: { value: -1 } };
    const mat = materialeCT("etna", uniforms, COLATE, CORPO_ETNA, { roughness: 0.9 });
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(ETNA.x, ETNA.y0, ETNA.z);
    return { mesh, uniforms };
  }, []);
  uniforms.uT.value = t;
  uniforms.uDentro.value = dentro;
  uniforms.uSbuffo.value = sbuffo;
  return <primitive object={mesh} />;
};

/** Il cielo: notte rossa vicino all'orizzonte, bagliore intorno al cratere, qualche stella in alto. */
export const CieloCT: React.FC<{ t: number; sbuffo: number }> = ({ t, sbuffo }) => {
  const { mesh, uniforms } = useMemo(() => {
    const uniforms = { uT: { value: 0 }, uSbuffo: { value: -1 }, uCima: { value: CRATERE.clone() } };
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
        uniform float uT; uniform float uSbuffo; uniform vec3 uCima;
        varying vec3 vDir;
        ${RUMORE_CT}
        void main() {
          vec3 d = normalize(vDir);
          float e = d.y;
          vec3 c = mix(vec3(0.12, 0.022, 0.012), vec3(0.025, 0.008, 0.016), smoothstep(-0.03, 0.08, e));
          c = mix(c, vec3(0.004, 0.006, 0.02), smoothstep(0.08, 0.26, e));
          vec3 dc = normalize(uCima - cameraPosition);
          float g = max(0.0, dot(d, dc));
          float lampo = uSbuffo > 0.0 ? exp(-uSbuffo / 0.3) : 0.0;
          c += vec3(0.5, 0.11, 0.025) * pow(g, 900.0) * (0.5 + 2.0 * lampo);
          c += vec3(0.16, 0.035, 0.012) * pow(g, 110.0) * (0.6 + 1.5 * lampo);
          // stelle (fisse sulla sfera, poche)
          vec2 s = vec2(atan(d.z, d.x) * 300.0, e * 300.0);
          vec2 id = floor(s);
          float st = step(0.985, ctH(id)) * smoothstep(0.45, 0.1, length(fract(s) - 0.5)) * smoothstep(0.12, 0.25, e);
          c += vec3(0.8, 0.85, 1.0) * st * (0.6 + 0.4 * sin(uT * 3.0 + ctH(id + 2.0) * 20.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), mat);
    mesh.renderOrder = -10;
    return { mesh, uniforms };
  }, []);
  uniforms.uT.value = t;
  uniforms.uSbuffo.value = sbuffo;
  return <primitive object={mesh} />;
};

const CORPO_SUOLO = /* glsl */ `
  vec2 q0 = pw.xz;
  // quanto mondo copre un pixel (a vista radente, in profondità, molto): serve a non disegnare dettagli più fini
  // di un pixel, che diventano righe seghettate
  vec2 fw = fwidth(q0);
  float pix = max(fw.x, fw.y);
  float lontano = smoothstep(-34.0, -60.0, q0.y + (ctF(q0 * 0.05) - 0.5) * 30.0);
  // la sciara sotto Bino: lava appena raffreddata a corde, con le placche e le crepe ancora accese
  float corde = ctFL(vec2(q0.x * 0.45 + ctF(q0 * 0.18) * 2.5, q0.y * 0.8), max(fw.x * 0.45, fw.y * 0.8));
  float pori = smoothstep(0.62, 0.8, ctN(q0 * 7.0)) * (1.0 - smoothstep(0.05, 0.12, pix));
  // crepe storte: le coordinate del Voronoi sono deformate dal rumore (niente reticolo regolare)
  vec2 qw = q0 * 0.26 + vec2(ctF(q0 * 0.09), ctF(q0 * 0.09 + 5.2)) * 2.4;
  vec2 pv = ctV(qw + 1.7);
  float lw = pix * 0.3 + 0.0001;
  float placca = smoothstep(0.015 - lw, 0.07 + lw, pv.y + (ctN(q0 * 3.0) - 0.5) * 0.03 * (1.0 - smoothstep(0.1, 0.3, pix)));
  // lontano le crepe diventano più fini di un pixel: al loro posto un bagliore medio, liscio
  float crepeVisibili = 1.0 - smoothstep(0.12, 0.35, lw);
  float aperta = smoothstep(0.45, 0.7, ctN(q0 * 0.09 + 3.3));
  aperta *= aperta;
  float vicinoBino = 1.0 - smoothstep(6.0, 30.0, length(q0 * vec2(1.0, 1.4)));
  float fessura = mix(0.12, 1.0 - placca, crepeVisibili) * (0.06 + 0.94 * aperta);
  vec3 basola = mix(vec3(0.028, 0.025, 0.024), vec3(0.085, 0.075, 0.07), smoothstep(0.35, 0.75, corde)) * (1.0 - 0.5 * pori);
  basola = mix(basola, vec3(0.012, 0.008, 0.007), (1.0 - placca) * crepeVisibili);
  float rugB = 0.8 - 0.25 * smoothstep(0.5, 0.8, corde);
  float altB = (placca * (0.05 + 0.05 * corde) - pori * 0.02) * (1.0 - smoothstep(0.08, 0.25, pix));
  vec3 emisB = mix(vec3(0.9, 0.08, 0.01), vec3(1.0, 0.42, 0.06), smoothstep(0.03, 0.0, pv.y) * crepeVisibili) * fessura * (0.5 + 0.9 * vicinoBino) * (0.8 + 0.7 * uPulsa);
  // campo di lava raffreddata, con qualche crepa ancora accesa
  float n = ctFL(q0 * 0.12, pix * 0.12);
  vec3 campo = vec3(0.03, 0.025, 0.023) * (0.6 + 0.9 * n);
  vec2 v = ctV(q0 * 0.045 + 3.0);
  float lw2 = pix * 0.045 * 1.2;
  float crepa = smoothstep(0.06 + lw2, 0.0, v.y) * mix(0.25, 1.0, 1.0 - smoothstep(0.03, 0.08, lw2)) * step(0.45, ctN(q0 * 0.02 + 7.0)) * smoothstep(-40.0, -90.0, q0.y);
  col = mix(basola, campo, lontano);
  rug = mix(rugB, 0.95, lontano);
  alt = mix(altB, n * 0.6 * (1.0 - smoothstep(0.5, 2.0, pix)), lontano);
  emis = vec3(1.0, 0.22, 0.03) * crepa * (0.9 + 0.4 * sin(uT * 4.0 + v.x * 20.0)) + emisB * (1.0 - lontano);
  // foschia verso il vulcano
  neb = smoothstep(-40.0, -260.0, q0.y) * 0.75;
  nebCol = vec3(0.12, 0.028, 0.018);
`;

export const SuoloCT: React.FC<{ t: number; pulsa: number }> = ({ t, pulsa }) => {
  const { mesh, uniforms } = useMemo(() => {
    const uniforms = { uT: { value: 0 }, uPulsa: { value: 0 } };
    const mat = materialeCT("suolo", uniforms, "uniform float uT; uniform float uPulsa;", CORPO_SUOLO, { roughness: 0.6, envMapIntensity: 0.6 });
    const g = new THREE.PlaneGeometry(1000, 700, 1, 1);
    g.rotateX(-Math.PI / 2);
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(0, -8.5, -250);
    mesh.receiveShadow = true;
    return { mesh, uniforms };
  }, []);
  uniforms.uT.value = t;
  uniforms.uPulsa.value = pulsa;
  return <primitive object={mesh} />;
};
