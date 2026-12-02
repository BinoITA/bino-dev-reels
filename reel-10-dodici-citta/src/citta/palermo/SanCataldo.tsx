// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// San Cataldo (Palermo, XII secolo): un blocco arabo-normanno di pietra dorata con gli archi ciechi a sesto acuto
// e le finestrelle, la merlatura in cima e le tre cupolette rosse sui tamburi. Al tramonto prende la luce da destra.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aSchermo, materiale, unitaPerPx } from "../napoli/attrezzi";

/** La camera di Palermo sta più in basso: la testa di Bino si staglia sul cielo viola e sul monte. */
export const ALTO_PALERMO = -0.05;
export const Z_CHIESA = -86;
const UPX = unitaPerPx(Z_CHIESA, 0.84, ALTO_PALERMO); // unità per pixel a quella distanza
const LARGO = 560 * UPX; // lato lungo (verso la camera): circa 560 px sullo schermo
const PROFONDO = LARGO * 0.45;
// a destra della testa: le cupole cadono tra y 520 e 640, sotto l'adesivo che il montaggio mette in alto
const cimaPx = { x: 840, y: 600 }; // (il palco poi sposta tutto in su di circa 60 px, Bino compreso: vedi camera in palermo.tsx)
const cima = aSchermo(cimaPx.x, cimaPx.y, Z_CHIESA + PROFONDO / 2, 0.84, ALTO_PALERMO);
export const CHIESA = { x: cima.x, yCima: cima.y, altezza: 40, z: Z_CHIESA };
const R_CUPOLA = 82 * UPX; // circa 165 px di diametro: le cupole rosse sono il segno di Palermo
const PASSO_CUPOLE = 172 * UPX;

const GLSL_PIETRA = /* glsl */ `
// (le misure qui sotto sono per una facciata larga 30: q è riscalato)
uniform vec3 uBlocco; // centro x, quota della cima, larghezza
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // coordinate sulla facciata: x lungo il muro, y in altezza dalla cima (negativa verso il basso)
  float fronte = step(0.5, abs(nm.z));
  vec2 q = vec2(fronte > 0.5 ? pm.x - uBlocco.x : pm.z - ${Z_CHIESA.toFixed(2)}, pm.y - uBlocco.y) * (30.0 / uBlocco.z);
  // conci di arenaria a file
  float fila = floor(q.y / 0.75);
  vec2 g = vec2(q.x / (1.7 + 0.5 * n_h(vec2(fila, 3.0))) + n_h(vec2(fila, 1.0)) * 7.0, q.y / 0.75);
  vec2 id = floor(g); vec2 fr = fract(g);
  float giunto = smoothstep(0.0, 0.06, min(min(fr.x, 1.0 - fr.x), min(fr.y, 1.0 - fr.y)));
  float k = n_h(id);
  vec3 col = mix(vec3(0.52, 0.33, 0.15), vec3(0.7, 0.48, 0.24), k) * (0.8 + 0.3 * n_f(q * 0.8));
  col = mix(vec3(0.22, 0.13, 0.06), col, 0.75 + 0.25 * giunto);
  gAlt = 0.03 * giunto;
  // archi ciechi a sesto acuto: tre sul lato lungo, due sul corto
  float n = fronte > 0.5 ? 3.0 : 2.0;
  float L = fronte > 0.5 ? 30.0 : 13.5;
  float passo = L / n;
  float xa = mod(q.x + L * 0.5, passo) - passo * 0.5;
  float wa = passo * 0.36; // mezza luce dell'arco
  float imposta = -9.0; // dove parte la curva
  float r = wa * 1.6;
  vec2 c1 = vec2(wa - r, imposta), c2 = vec2(-wa + r, imposta);
  float dentroArco;
  if (q.y < imposta) dentroArco = step(abs(xa), wa);
  else dentroArco = step(length(vec2(xa, q.y) - c1), r) * step(length(vec2(xa, q.y) - c2), r);
  dentroArco *= step(-17.5, q.y) * step(abs(q.x), L * 0.5 - 0.6);
  // il bordo dell'arco in rilievo
  float bordo = 0.0;
  if (q.y < imposta) bordo = smoothstep(0.35, 0.0, abs(abs(xa) - wa));
  else bordo = smoothstep(0.35, 0.0, abs(max(length(vec2(xa, q.y) - c1), length(vec2(xa, q.y) - c2)) - r));
  bordo *= step(-17.5, q.y);
  col *= 1.0 - 0.38 * dentroArco;
  gAlt += -0.25 * dentroArco + 0.1 * bordo;
  // la finestrella in alto dentro l'arco
  float fy = imposta + 1.6;
  float fin = step(abs(xa), 0.42) * step(abs(q.y - fy), 1.1) + step(length(vec2(xa, q.y - fy - 1.1)), 0.42);
  col = mix(col, vec3(0.02, 0.015, 0.012), clamp(fin, 0.0, 1.0) * dentroArco);
  // in basso l'ombra delle case davanti: il sole basso illumina solo la parte alta
  float sole = smoothstep(-3.6, -1.6, q.y + 0.8 * (n_v(q * 0.3) - 0.5));
  col = mix(col * vec3(0.16, 0.13, 0.22), col, sole);
  // cornice sotto la merlatura
  float cornice = smoothstep(0.25, 0.0, abs(q.y + 0.9));
  col = mix(col, vec3(0.6, 0.42, 0.22), cornice * 0.6);
  gAlt += 0.08 * cornice;
  gRuvido = 0.85;
  return col;
}`;

const GLSL_CUPOLA = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec3 d = normalize(pl);
  // intonaco rosso (cocciopesto), un po' consumato e chiazzato
  float n = n_f(d.xz * 6.0 + d.y * 3.0);
  vec3 col = mix(vec3(0.42, 0.05, 0.03), vec3(0.62, 0.1, 0.05), n);
  col = mix(col, vec3(0.3, 0.07, 0.05), smoothstep(0.6, 0.8, n_f(d.xz * 14.0)) * 0.5);
  gAlt = 0.02 * n;
  gRuvido = 0.7;
  return col;
}`;

const GLSL_TAMBURO = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  float an = atan(pl.z, pl.x);
  vec3 col = vec3(0.6, 0.4, 0.2) * (0.8 + 0.3 * n_f(vec2(an * 4.0, pl.y * 2.0)));
  // quattro finestrelle a sesto acuto
  float k = abs(fract(an / 6.2832 * 4.0 + 0.125) - 0.5);
  float fin = step(k, 0.06) * step(abs(pl.y + 0.1), 0.42);
  col = mix(col, vec3(0.03, 0.02, 0.015), fin);
  gAlt = -0.1 * fin;
  gRuvido = 0.85;
  return col;
}`;

export const SanCataldo: React.FC = () => {
  const parti = useMemo(() => {
    const pietra = materiale("palermo-pietra", GLSL_PIETRA, { roughness: 0.85 }, { uBlocco: { value: new THREE.Vector3(CHIESA.x, CHIESA.yCima, LARGO) } });
    const cupola = materiale("palermo-cupola", GLSL_CUPOLA, { roughness: 0.7 });
    const tamburo = materiale("palermo-tamburo", GLSL_TAMBURO, { roughness: 0.85 });
    // merlatura: dentini sul bordo del tetto, tutt'intorno
    const merli: [number, number][] = [];
    const passo = 26 * UPX;
    for (let x = -LARGO / 2 + 0.6; x <= LARGO / 2 - 0.5; x += passo) {
      merli.push([x, PROFONDO / 2 - 0.3]);
      merli.push([x, -PROFONDO / 2 + 0.3]);
    }
    for (let z = -PROFONDO / 2 + 0.6 + passo; z <= PROFONDO / 2 - 0.6; z += passo) {
      merli.push([-LARGO / 2 + 0.3, z]);
      merli.push([LARGO / 2 - 0.3, z]);
    }
    const gMerlo = new THREE.BoxGeometry(passo * 0.5, passo * 0.75, passo * 0.45);
    const mMerli = new THREE.InstancedMesh(gMerlo, pietra.mat, merli.length);
    const o = new THREE.Object3D();
    merli.forEach(([x, z], i) => {
      o.position.set(x, passo * 0.37, z);
      o.updateMatrix();
      mMerli.setMatrixAt(i, o.matrix);
    });
    mMerli.castShadow = true;
    return { pietra, cupola, tamburo, mMerli };
  }, []);
  const { x, yCima, altezza, z } = CHIESA;
  const R = R_CUPOLA;
  return (
    <group position={[x, yCima, z]}>
      <mesh material={parti.pietra.mat} position={[0, -altezza / 2, 0]} receiveShadow>
        <boxGeometry args={[LARGO, altezza, PROFONDO]} />
      </mesh>
      <primitive object={parti.mMerli} />
      {[-1, 0, 1].map((i) => (
        <group key={i} position={[i * PASSO_CUPOLE, 0, 0]}>
          {/* tamburo con le finestrelle, poi la cupoletta rossa */}
          <mesh material={parti.tamburo.mat} position={[0, R * 0.32, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[R * 1.04, R * 1.1, R * 0.64, 40]} />
          </mesh>
          <mesh material={parti.cupola.mat} position={[0, R * 0.64, 0]} castShadow receiveShadow>
            <sphereGeometry args={[R, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
