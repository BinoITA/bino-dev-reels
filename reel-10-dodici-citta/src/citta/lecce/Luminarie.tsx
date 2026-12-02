// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Lecce, versione 3: una galleria di luminarie del Salento lungo una strada bagnata, che in fondo apre su una facciata
// barocca di pietra leccese. Bino è fatto di lampadine su un telaio di legno.
//
// L'accensione è rapida (il montaggio scurisce Napoli solo nell'ultimo quarto di colpo): l'antenna di Bino si accende
// nel fotogramma del colpo 16, Bino è tutto acceso in 0,11 s, gli archi si accendono dal centro dello schermo verso
// i bordi e sono tutti accesi in 0,45 s. La facciata di Santa Croce (SantaCroce.tsx) non scende mai sotto il 20%.
// Dopo: luci che corrono lungo gli archi e sulla cornice di Bino, e a ogni colpo un gioco diverso.
// Tutto si calcola dal tempo, a ogni fotogramma.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { colpo, inColpi } from "../../ancora";
import { generatore, texturaMacchia } from "../../caso";
import { celle } from "../../forma";
import { posaDelColpo } from "../Palco";
import { SantaCroce } from "./SantaCroce";
import type { Momento } from "../tipi";

const SUOLO = -8.5;
const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));

/**
 * Dove guarda la camera in altezza perché i piedi di Bino restino sopra y 1280 dello schermo
 * (la targhetta con il nome finisce a y 1520). Vale per la camera alta di Lecce.
 */
export const centroYLecce = (zoom: number) => 5.3 - 8.15 * zoom * 1.02;

/** Secondi dallo scatto dell'interruttore (colpo 16). Nei lampi è tutto acceso da tempo. */
export const dallInterruttore = (m: Momento) => (m.lampo ? 6 : m.t - m.inizio + 1e-4);

/** Accensione di una lampadina a incandescenza: sale in un attimo, sfarfalla un po', si assesta. */
const accendi = (x: number, sfarfalla = 0) => {
  if (x <= 0) return 0;
  const su = cl(0.4 + x / 0.035); // già quasi accesa nel primo fotogramma (l'antenna si vede sul colpo)
  const picco = 1 + 0.9 * Math.exp(-x / 0.06) * (x > 0.02 ? 1 : 0);
  const tremo = sfarfalla > 0.85 && x < 0.07 ? (Math.sin(x * 160) > 0 ? 1 : 0.2) : 1;
  return su * picco * tremo;
};

// ================================================================================================ dati

type Lampadina = {
  x: number;
  y: number;
  z: number;
  colore: THREE.Color;
  arco: number; // indice dell'arco (0 il più vicino)
  via: number; // 0-1: ordine di accensione dentro l'arco (dai piedi dei pilastri al rosone)
  giro: number; // 0-1: posizione lungo il contorno (per gli inseguimenti)
  rosone: number; // angolo nel rosone (radianti) o -9 se non è nel rosone
  centro: number; // 0-1: distanza dal centro dello schermo (per l'accensione dal centro verso i bordi)
  caso: number;
};

type LampadinaBino = { x: number; y: number; colore: THREE.Color; spenta: boolean; ritardo: number; dist: number; riga: number; giro: number; cornice: boolean; caso: number };

const BIANCO_CALDO = new THREE.Color(1.0, 0.6, 0.22);
/** Il colore di una lampadina spenta: vetro ambra scuro (#3A2A10) al 40% circa. */
const SPENTA = new THREE.Color("#3A2A10");
const AMBRA = new THREE.Color(1.0, 0.36, 0.05);
const BIANCO = new THREE.Color(1.0, 0.84, 0.58);
const ROSSO = new THREE.Color(1.0, 0.12, 0.06);
const AZZURRO = new THREE.Color(0.35, 0.6, 1.0);

/** Gli archi: z, mezza larghezza, altezza dei pilastri, chiave (vertice). */
export const ARCHI = [-12, -26, -40].map((z, i) => ({ z, i, W: 13, hP: 7.5, apice: 21 }));
export const Z_FACCIATA = -62;

/**
 * Quanto è lontana dal centro dello schermo (0 al centro, 1 sul bordo) una lampadina, vista dalla camera alta di
 * Lecce (circa a y 9,3 e z 63,3, che guarda il centro di Bino): serve per accendere gli archi dal centro verso i bordi.
 */
const centroSchermo = (x: number, y: number, z: number) => {
  const d = 63.3 - z;
  const linea = -0.25 + (9.55 * z) / 63.3; // dove passa l'asse della camera a quella profondità
  const rn = Math.hypot(x / d / 0.19, (y - linea) / d / 0.339);
  return cl((rn - 0.3) / 0.9);
};

const arcata = (z: number, i: number, rnd: () => number): Lampadina[] => {
  const out: Lampadina[] = [];
  const W = 13;
  const hP = 7.5;
  const apice = 21;
  const H = apice - hP;
  const cx = (W * W - H * H) / (2 * W); // centro dell'arco destro (sesto acuto se negativo)
  const R = W - cx;
  const thA = Math.acos(cl(-cx / R, -1, 1));
  const metti = (x: number, y: number, col: THREE.Color, via: number, giro: number, rosone = -9) =>
    out.push({ x, y, z, colore: col, arco: i, via: cl(via), giro, rosone, centro: centroSchermo(x, y, z), caso: rnd() });
  const passo = 0.46;

  for (const lato of [-1, 1]) {
    // pilastri: due file verticali e una catena di rombi in mezzo
    const h = hP - SUOLO;
    const n = Math.round(h / passo);
    for (let k = 0; k <= n; k++) {
      const y = SUOLO + (k / n) * h;
      const via = 0.38 * (k / n);
      metti(lato * (W - 0.75), y, BIANCO_CALDO, via, (k / n) * 0.2);
      metti(lato * (W + 0.75), y, BIANCO_CALDO, via, (k / n) * 0.2);
    }
    const nz = Math.round(h / 0.36);
    for (let k = 0; k <= nz; k++) {
      const y = SUOLO + (k / nz) * h;
      const f = ((y - SUOLO) / 1.5) % 1;
      const tri = Math.abs(f - 0.5) * 2 - 0.5;
      metti(lato * (W + tri * 1.1), y, AMBRA, 0.38 * (k / nz), (k / nz) * 0.2);
      metti(lato * (W - tri * 1.1), y, AMBRA, 0.38 * (k / nz), (k / nz) * 0.2);
    }
    // capitello e pinnacolo con la fiamma
    for (let k = -4; k <= 4; k++) metti(lato * W + k * 0.42, hP + 0.3, BIANCO, 0.4, 0.2);
    for (let k = 1; k <= 9; k++) metti(lato * W, hP + 0.3 + k * 0.45, BIANCO_CALDO, 0.4 + k * 0.01, 0.22);
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const r = 0.55 * (1 - 0.45 * Math.sin(a));
      metti(lato * W + Math.cos(a) * r * 0.8, hP + 5.2 + Math.sin(a) * r * 1.3, k % 3 ? BIANCO : ROSSO, 0.5, 0.25);
    }
    // l'arco: due contorni a sesto acuto e una treccia di lampadine in mezzo
    for (const [rr, col] of [
      [R, BIANCO_CALDO],
      [R - 1.4, BIANCO_CALDO],
    ] as [number, THREE.Color][]) {
      const lung = rr * thA;
      const n2 = Math.round(lung / passo);
      for (let k = 0; k <= n2; k++) {
        const th = (k / n2) * thA;
        const x = lato * (cx + Math.cos(th) * rr);
        const y = hP + Math.sin(th) * rr;
        metti(x, y, col, 0.4 + 0.42 * (k / n2), 0.25 + 0.5 * (k / n2));
      }
    }
    const nT = Math.round(((R - 0.7) * thA) / 0.34);
    for (let k = 0; k <= nT; k++) {
      const th = (k / nT) * thA;
      const onda = Math.sin(k * 0.9) * 0.55;
      const rr = R - 0.7 + onda;
      metti(lato * (cx + Math.cos(th) * rr), hP + Math.sin(th) * rr, AMBRA, 0.4 + 0.42 * (k / nT), 0.25 + 0.5 * (k / nT));
    }
    // festoni appesi sotto l'arco interno, con le gocce
    const ri = R - 1.4;
    const nF = 7;
    for (let f = 0; f < nF; f++) {
      const th0 = (f / nF) * thA * 0.96 + 0.04;
      const th1 = ((f + 1) / nF) * thA * 0.96 + 0.04;
      const p0 = new THREE.Vector2(lato * (cx + Math.cos(th0) * ri), hP + Math.sin(th0) * ri);
      const p1 = new THREE.Vector2(lato * (cx + Math.cos(th1) * ri), hP + Math.sin(th1) * ri);
      const corda = p0.distanceTo(p1);
      for (let k = 1; k < 8; k++) {
        const u = k / 8;
        const p = p0.clone().lerp(p1, u);
        metti(p.x, p.y - Math.sin(Math.PI * u) * corda * 0.42, BIANCO, 0.42 + 0.42 * ((f + u) / nF), 0.3 + 0.4 * ((f + u) / nF));
      }
      // goccia appesa
      for (let k = 1; k <= 3; k++) metti(p1.x, p1.y - k * 0.42, AMBRA, 0.45 + 0.42 * ((f + 1) / nF), 0.3);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        metti(p1.x + Math.cos(a) * 0.35, p1.y - 1.75 + Math.sin(a) * 0.5 - 0.2 * Math.max(0, -Math.sin(a)), k % 2 ? BIANCO : ROSSO, 0.48 + 0.42 * ((f + 1) / nF), 0.3);
      }
    }
    // voluta accanto al rosone
    for (let k = 0; k < 26; k++) {
      const u = k / 25;
      const a = u * Math.PI * 2.6;
      const r = 2.3 * (1 - 0.78 * u);
      metti(lato * (4.6 + Math.cos(a) * r), apice + 0.6 + Math.sin(a) * r, BIANCO_CALDO, 0.84 + 0.1 * u, 0.8);
    }
  }
  // il rosone sopra la chiave: anelli, raggi e petali
  const cy = apice + 3.9;
  const anello = (r: number, n: number, col: THREE.Color, via: number) => {
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      metti(Math.cos(a) * r, cy + Math.sin(a) * r, col, via, 0.9, a);
    }
  };
  anello(3.3, 46, BIANCO_CALDO, 1);
  anello(2.2, 30, i % 2 ? AZZURRO : BIANCO, 0.95);
  anello(0.85, 10, ROSSO, 0.9);
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    for (let q = 0; q < 3; q++) {
      const r = 1.15 + q * 0.42;
      metti(Math.cos(a) * r, cy + Math.sin(a) * r, AMBRA, 0.92 + q * 0.02, 0.9, a);
    }
    // petalo tra i due anelli
    const a2 = a + Math.PI / 12;
    metti(Math.cos(a2) * 2.75, cy + Math.sin(a2) * 2.75, BIANCO, 0.97, 0.9, a2);
  }
  // cuspide in cima
  for (let k = 1; k <= 5; k++) metti(0, cy + 3.3 + k * 0.45, BIANCO_CALDO, 1, 0.95);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    metti(Math.cos(a) * 0.6, cy + 6.2 + Math.sin(a) * 0.6, k % 2 ? BIANCO : ROSSO, 1, 1);
  }
  return out;
};

let cache: { archi: Lampadina[]; bino: LampadinaBino[] } | null = null;
const dati = () => {
  if (cache) return cache;
  const rnd = generatore(1959);
  const archi = ARCHI.flatMap((a) => arcata(a.z, a.i, rnd));
  // Bino nei colori delle luminarie (niente verde né giallo del Bino di base): cornice, mani e piedi bianco caldo,
  // corpo ambra, antenna e guance rosse, faccia bianca; un po' di blu negli angoli della cornice e nel bottone
  const COL: Record<string, THREE.Color> = {
    G: new THREE.Color(1.0, 0.74, 0.4),
    K: new THREE.Color(0, 0, 0),
    W: new THREE.Color(1.0, 0.95, 0.86),
    Y: new THREE.Color(1.0, 0.4, 0.05),
    R: new THREE.Color(1.0, 0.1, 0.06),
  };
  const ROSSO_ANTENNA = new THREE.Color(1.0, 0.12, 0.05);
  const BLU = new THREE.Color(0.3, 0.55, 1.0);
  const blu = (r: number, c: number) => ((r === 3 || r === 10) && (c === 1 || c === 14)) || (r === 12 && c === 6);
  const bino: LampadinaBino[] = [];
  for (const { r, c, parte } of celle())
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 2; j++) {
        const x = c - 7.5 + (j - 0.5) * 0.5;
        const y = 8 - r + (i - 0.5) * 0.5;
        const antenna = r <= 1;
        bino.push({
          x,
          y,
          colore: (antenna ? ROSSO_ANTENNA : blu(r, c) ? BLU : COL[parte]).clone(),
          spenta: parte === "K",
          ritardo: antenna ? 0 : 0.012 + 0.068 * ((r - 2) / 14) + rnd() * 0.01, // tutto acceso entro 0,11 s
          dist: Math.hypot(x, y - 1.5),
          riga: r,
          giro: (Math.atan2(y - 1.5, x) / (2 * Math.PI) + 1) % 1,
          cornice: parte === "G" && r >= 3 && r <= 10,
          caso: rnd(),
        });
      }
  cache = { archi, bino };
  return cache;
};

// ================================================================================================ Bino di lampadine

const BinoLampadine: React.FC<{ m: Momento; s: number }> = ({ m, s }) => {
  const { bino } = dati();
  const { lamp, pannello, telaio } = useMemo(() => {
    const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.17, 14, 10), new THREE.MeshBasicMaterial(), bino.length);
    lamp.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(bino.length * 3), 3);
    const o = new THREE.Object3D();
    bino.forEach((d, i) => {
      o.position.set(d.x, d.y, 0.16);
      o.updateMatrix();
      lamp.setMatrixAt(i, o.matrix);
    });
    lamp.frustumCulled = false;
    // pannello scuro con la sagoma di Bino (dietro le lampadine: gli archi non si vedono attraverso)
    const cc = celle();
    const pannello = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 1.0, 0.12), new THREE.MeshStandardMaterial({ color: "#0a0807", roughness: 0.9 }), cc.length);
    // telaio di legno: un listello per ogni lato di cella
    const telaio = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, 0.07, 0.07), new THREE.MeshStandardMaterial({ color: "#d9cdb6", roughness: 0.7 }), cc.length * 2);
    cc.forEach(({ r, c }, i) => {
      o.position.set(c - 7.5, 8 - r, -0.2);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      pannello.setMatrixAt(i, o.matrix);
      o.position.set(c - 7.5, 8 - r + 0.5, -0.08);
      o.updateMatrix();
      telaio.setMatrixAt(i * 2, o.matrix);
      o.position.set(c - 7.5 + 0.5, 8 - r, -0.08);
      o.rotation.set(0, 0, Math.PI / 2);
      o.updateMatrix();
      telaio.setMatrixAt(i * 2 + 1, o.matrix);
    });
    pannello.receiveShadow = true;
    telaio.receiveShadow = true;
    pannello.castShadow = true;
    return { lamp, pannello, telaio };
  }, [bino]);

  useLayoutEffect(() => {
    const col = new THREE.Color();
    const b = inColpi(m.t);
    const bi = Math.floor(b);
    const dt = m.t - colpo(bi);
    const fase = dt / 0.32;
    bino.forEach((d, i) => {
      if (d.spenta) {
        lamp.setColorAt(i, col.setRGB(0.03, 0.02, 0.008));
        return;
      }
      const acc = accendi(s - d.ritardo, d.caso);
      // l'antenna: un lampo bianco sullo scatto
      const scatto = d.riga <= 1 && s >= 0 ? 1 + 2.2 * Math.exp(-s / 0.09) : 1;
      // dopo l'accensione: sulla cornice gruppi di lampadine corrono intorno allo schermo,
      // e a ogni colpo un gioco: onda dal centro (colpi pari) o righe che scendono (colpi dispari)
      let gioco = 1;
      if (s > 0.2 && d.cornice) gioco *= (((d.giro * 14 - m.t * 2.4) % 1) + 1) % 1 < 0.5 ? 1.2 : 0.45;
      if (s > 0.3 && dt >= 0) {
        if (bi % 2 === 0) gioco += 0.9 * Math.exp(-(((d.dist / 13 - fase) / 0.1) ** 2));
        else gioco += 0.8 * Math.exp(-((((d.riga - 1) / 16 - fase * 1.2) / 0.08) ** 2));
      }
      const twinkle = 0.92 + 0.08 * Math.sin(m.t * 9 + d.caso * 40);
      lamp.setColorAt(i, col.copy(d.colore).multiplyScalar(1.9 * acc * scatto * gioco * twinkle));
    });
    lamp.instanceColor!.needsUpdate = true;
  }, [m.t, s, lamp, bino]);

  // il battito del palco (schiacciata e salto sui colpi forti), con il perno sui piedi
  const posa = posaDelColpo(m.t, m.b);
  const sy = posa.schiaccia ?? 1;
  const sx = 1 + (1 - sy) * 0.6;
  return (
    <group position={[0, posa.y ?? 0, 0]}>
      <group position={[0, SUOLO, 0]} scale={[sx, sy, sx]}>
        <group position={[0, -SUOLO, 0]}>
          <primitive object={pannello} />
          <primitive object={telaio} />
          <primitive object={lamp} />
        </group>
      </group>
    </group>
  );
};

// ================================================================================================ la galleria di archi

const Galleria: React.FC<{ m: Momento; s: number }> = ({ m, s }) => {
  const { archi } = dati();
  const { lamp, riflesso } = useMemo(() => {
    const geo = new THREE.SphereGeometry(0.13, 10, 8);
    // trasparenza per lampadina: le spente sono vetro ambra scuro al 40%, così sulla facciata accesa non fanno
    // puntini neri
    geo.setAttribute("aAlpha", new THREE.InstancedBufferAttribute(new Float32Array(archi.length).fill(1), 1));
    const materialeLampadina = () => {
      const mt = new THREE.MeshBasicMaterial({ transparent: true });
      mt.onBeforeCompile = (sh) => {
        sh.vertexShader = sh.vertexShader
          .replace("#include <common>", "#include <common>\nattribute float aAlpha; varying float vAlpha;")
          .replace("#include <begin_vertex>", "#include <begin_vertex>\nvAlpha = aAlpha;");
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float vAlpha;")
          .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vAlpha;");
      };
      mt.customProgramCacheKey = () => "lecce-lampadina-alfa";
      return mt;
    };
    const lamp = new THREE.InstancedMesh(geo, materialeLampadina(), archi.length);
    const riflesso = new THREE.InstancedMesh(geo, materialeLampadina(), archi.length);
    for (const k of [lamp, riflesso]) {
      k.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(archi.length * 3), 3);
      k.frustumCulled = false;
    }
    const o = new THREE.Object3D();
    archi.forEach((d, i) => {
      o.position.set(d.x, d.y, d.z);
      o.scale.setScalar(1 + d.arco * 0.06);
      o.updateMatrix();
      lamp.setMatrixAt(i, o.matrix);
      // riflesso sulla strada bagnata: la stessa lampadina specchiata sotto il suolo
      o.position.set(d.x, 2 * SUOLO - d.y, d.z);
      o.updateMatrix();
      riflesso.setMatrixAt(i, o.matrix);
    });
    return { lamp, riflesso };
  }, [archi]);

  useLayoutEffect(() => {
    const col = new THREE.Color();
    const tmp = new THREE.Color();
    const alfa = lamp.geometry.getAttribute("aAlpha") as THREE.InstancedBufferAttribute;
    const b = inColpi(m.t);
    const bi = Math.floor(b);
    const dt = m.t - colpo(bi);
    // il gioco di questo colpo, contato dall'inizio della città: 0 l'accensione (nei lampi: archi alterni),
    // 1 l'onda che corre dal centro verso i bordi, poi di nuovo archi alterni
    const rel = bi - Math.round(inColpi(m.inizio));
    const tipo = m.lampo ? (rel % 2 === 0 ? 1 : 0) : rel === 1 ? 0 : 1;
    archi.forEach((d, i) => {
      // accensione: dal centro dello schermo verso i bordi, tutta la galleria accesa entro 0,45 s
      const inizio = 0.1 + 0.3 * d.centro;
      const acc = accendi(s - inizio, d.caso);
      // inseguimento che si vede: gruppi di lampadine accese che corrono lungo il contorno (verso la chiave);
      // nei rosoni la luce gira. Parte quando la galleria è tutta accesa.
      const pieno = cl((s - 0.36) / 0.1);
      const passo = (((d.giro * 22 - m.t * 3.2) % 1) + 1) % 1;
      const corsa = d.rosone > -9 ? (Math.cos(d.rosone * 4 - m.t * 7 + d.arco) > 0.2 ? 1.15 : 0.35) : passo < 0.45 ? 1.15 : 0.32;
      const corre = 1 + (corsa - 1) * pieno * 0.85;
      // il gioco sul colpo
      let gioco = 1;
      if (s > 0.36 && dt >= 0) {
        if (tipo === 0) gioco += 1.4 * Math.exp(-(((d.centro - dt / 0.3) / 0.12) ** 2)); // onda dal centro verso i bordi
        else if (tipo === 1) gioco *= (d.arco + Math.floor(b * 2)) % 2 ? 0.22 : 1.35; // archi alterni, cambiano ogni mezzo colpo
        else gioco += 1.1 * Math.exp(-dt / 0.14); // lampo d'insieme
      }
      const k = acc * corre * gioco * (1.55 - 0.12 * d.arco);
      // spente: vetro ambra scuro (#3A2A10 al 40% circa), non puntini neri
      const spenta = 1 - Math.min(1, acc);
      col.copy(d.colore).multiplyScalar(k).add(tmp.copy(SPENTA).multiplyScalar(spenta));
      alfa.setX(i, 1 - 0.6 * spenta);
      lamp.setColorAt(i, col);
      riflesso.setColorAt(i, col.multiplyScalar(0.2));
    });
    lamp.instanceColor!.needsUpdate = true;
    riflesso.instanceColor!.needsUpdate = true;
    alfa.needsUpdate = true;
  }, [m.t, m.inizio, m.lampo, s, lamp, riflesso, archi]);

  // luci vere degli archi (illuminano la strada, i palazzi e la facciata)
  const luci = ARCHI.map((a) => {
    const acc = cl((s - 0.15) / 0.3);
    return <pointLight key={a.i} position={[0, 9, a.z + 1]} intensity={acc * (60 - a.i * 5)} distance={24} decay={1.3} color="#ffb565" />;
  });
  return (
    <group>
      <primitive object={lamp} />
      <primitive object={riflesso} />
      {luci}
    </group>
  );
};

// ================================================================================================ strada, palazzi, facciata, cielo

/** Le chianche bagnate: lastre di pietra con le fughe, pozzanghere più lucide e trasparenti (ci passa il riflesso). */
const materialeStrada = () => {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.35, metalness: 0, transparent: true, envMapIntensity: 0.2 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMondo;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMondo = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vMondo;
        float hs(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float ns(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), f.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), f.x), f.y); }
        float pozza = 0.0;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec2 q = vMondo.xz;
          // file di lastre 2,4 × 1,5, sfalsate
          float fila = floor(q.y / 1.5);
          vec2 l = vec2(q.x / 2.4 + fila * 0.37, q.y / 1.5);
          vec2 id = floor(l); vec2 f = fract(l);
          float fuga = smoothstep(0.0, 0.035, min(min(f.x, 1.0 - f.x) * 2.4, min(f.y, 1.0 - f.y) * 1.5));
          float tono = 0.75 + 0.5 * hs(id);
          vec3 pietra = vec3(0.16, 0.135, 0.105) * tono * (0.85 + 0.3 * ns(q * 3.0));
          pozza = smoothstep(0.52, 0.66, ns(q * 0.22 + 3.0) * 0.7 + ns(q * 0.9) * 0.3) * smoothstep(-70.0, -40.0, vMondo.z);
          diffuseColor.rgb = mix(vec3(0.02, 0.018, 0.015), pietra, fuga) * (1.0 - 0.55 * pozza);
          diffuseColor.a = mix(0.9, 0.62, pozza) * mix(1.0, 0.96, fuga);
        }`,
      )
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(0.6, 0.18, pozza) + 0.3 * smoothstep(-50.0, -80.0, vMondo.z);");
  };
  m.customProgramCacheKey = () => "lecce-strada-v3b";
  return m;
};

/** Pietra leccese: il calcare color miele, poroso. */
const PIETRA = "#caa46c";

/** I palazzi ai lati della strada: muro di pietra con finestre (alcune accese) e balconi. */
const materialePalazzo = () => {
  const m = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.9, metalness: 0 });
  const u = { uAcceso: { value: 0 } };
  m.userData.u = u;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vMondo;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvMondo = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        varying vec3 vMondo;
        uniform float uAcceso;
        float hp(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        vec3 gFinestra = vec3(0.0);`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec2 q = vec2(vMondo.z, vMondo.y + 8.5);
          // un palazzo ogni 14 unità: altezza e tono diversi, cornicione in cima
          float blocco = floor(q.x / 14.0);
          float alt = 15.0 + 9.0 * hp(vec2(blocco, sign(vMondo.x)));
          if (q.y > alt + 0.9) discard;
          float cornicione = step(alt, q.y);
          vec2 cella = vec2(floor(q.x / 4.66), floor(q.y / 5.2));
          vec2 f = vec2(fract(q.x / 4.66), fract(q.y / 5.2));
          float sopra = step(1.0, cella.y) * step(q.y, alt - 1.0);
          float fin = step(0.33, f.x) * step(f.x, 0.67) * step(0.18, f.y) * step(f.y, 0.8) * sopra;
          // piano terra: portoni ad arco
          vec2 pd = vec2((f.x - 0.5) / 0.22, (f.y - 0.55) / 0.36);
          float portone = (1.0 - step(1.0, cella.y)) * step(abs(pd.x), 1.0) * step(f.y, 0.55 + 0.3 * sqrt(max(0.0, 1.0 - pd.x * pd.x))) * step(0.5, hp(cella + 9.1));
          float h = hp(cella + sign(vMondo.x) * 3.1);
          float acceso = step(0.78, h) * uAcceso;
          float persiana = step(h, 0.45) * fin;
          float balcone = smoothstep(0.03, 0.0, abs(f.y - 0.14)) * step(0.27, f.x) * step(f.x, 0.73) * sopra;
          float ombraBalcone = smoothstep(0.08, 0.0, 0.12 - f.y) * step(f.y, 0.12) * step(0.27, f.x) * step(f.x, 0.73) * sopra;
          float fascia = smoothstep(0.025, 0.0, abs(f.y - 0.02)) * step(1.0, cella.y);
          vec3 pietra = vec3(${new THREE.Color(PIETRA)
            .toArray()
            .map((v) => v.toFixed(3))
            .join(", ")});
          pietra *= (0.82 + 0.18 * hp(floor(q * vec2(1.6, 3.0)))) * (0.75 + 0.35 * hp(vec2(blocco, 4.0)));
          vec3 c = pietra * (1.0 + 0.25 * fascia + 0.3 * balcone + 0.25 * cornicione) * (1.0 - 0.5 * ombraBalcone);
          vec3 vetroF = vec3(0.012, 0.01, 0.008);
          vec3 legno = vec3(0.05, 0.075, 0.05) * (0.7 + 0.3 * step(0.5, fract(f.y * 22.0)));
          c = mix(c, mix(vetroF, legno, persiana), fin);
          c = mix(c, vec3(0.02, 0.015, 0.01), portone);
          diffuseColor.rgb = c * diffuse; // il colore del materiale fa da regolatore (al buio quasi nero)
          gFinestra = fin * (1.0 - persiana) * acceso * vec3(1.0, 0.58, 0.26) * 0.6;
        }`,
      )
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += gFinestra;");
  };
  m.customProgramCacheKey = () => "lecce-palazzo-v3d";
  return m;
};

/** Il cielo: blu notte in alto, foschia calda in basso quando la festa è accesa. */
const Cielo: React.FC<{ luce: number }> = ({ luce }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uLuce: { value: 0 } },
        vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `uniform float uLuce; varying vec2 vUv;
          void main() {
            vec3 alto = vec3(0.006, 0.009, 0.03);
            vec3 basso = mix(vec3(0.01, 0.012, 0.03), vec3(0.16, 0.07, 0.025), uLuce);
            vec3 c = mix(basso, alto, smoothstep(0.08, 0.6, vUv.y));
            gl_FragColor = vec4(c, 1.0);
          }`,
        depthWrite: false,
      }),
    [],
  );
  mat.uniforms.uLuce.value = luce;
  return (
    <mesh position={[0, 40, -170]} material={mat}>
      <planeGeometry args={[400, 160]} />
    </mesh>
  );
};

/** Le scintille dell'interruttore: sul colpo 16 schizzano dall'antenna di Bino e ricadono. */
const Scintille: React.FC<{ s: number }> = ({ s }) => {
  const { mesh, dati } = useMemo(() => {
    const rnd = generatore(16);
    const dati = Array.from({ length: 30 }, () => {
      const a = rnd() * Math.PI * 2;
      const v = 5 + rnd() * 11;
      return { vx: Math.cos(a) * v, vy: Math.abs(Math.sin(a)) * v * 0.9 + 3, vz: (rnd() - 0.3) * 6, vita: 0.25 + rnd() * 0.35, s: 0.12 + rnd() * 0.14 };
    });
    const mat = new THREE.MeshBasicMaterial({ map: texturaMacchia(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, dati.length);
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(dati.length * 3), 3);
    mesh.frustumCulled = false;
    return { mesh, dati };
  }, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    dati.forEach((d, i) => {
      const u = s / d.vita;
      if (s < 0 || u > 1) {
        o.position.set(0, 0, -99);
        o.scale.setScalar(0.0001);
        c.setRGB(0, 0, 0);
      } else {
        o.position.set(d.vx * s, 8.0 + d.vy * s - 16 * s * s, 0.6 + d.vz * s);
        o.scale.set(d.s * 4, d.s * 4 * (1 + 2 * (1 - u)), 1);
        c.setRGB(1.0, 0.8, 0.45).multiplyScalar(3.5 * (1 - u) ** 1.5);
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }, [s, mesh, dati]);
  return <primitive object={mesh} />;
};

export const MondoLecce: React.FC<{ m: Momento }> = ({ m }) => {
  const s = dallInterruttore(m);
  const strada = useMemo(() => materialeStrada(), []);
  const palazzo = useMemo(() => materialePalazzo(), []);
  // la facciata: mai sotto il 20% (è illuminata anche prima dello scatto), si accende con gli archi,
  // e sul colpo 18 un colpo di luce in più
  const accesa = cl((s - 0.08) / 0.35);
  // la piazza (facciata e rosone) è accesa e leggibile dal primo fotogramma: con 0,8 s non c'è tempo di aspettarla
  const d15 = m.t - colpo(Math.round(inColpi(m.inizio)) + 1);
  const colpo15 = !m.lampo && d15 >= 0 ? Math.exp(-d15 / 0.2) : 0;
  const luceFacciata = 1 + 0.3 * colpo15;
  const binoAcceso = cl(s / 0.12);
  (palazzo.userData.u as { uAcceso: { value: number } }).uAcceso.value = cl((s - 0.2) / 0.25);
  palazzo.color.setScalar(0.12 + 0.88 * accesa);
  return (
    <>
      <Cielo luce={accesa} />
      <BinoLampadine m={m} s={s} />
      <Scintille s={m.lampo ? -1 : s} />
      <Galleria m={m} s={s} />
      <SantaCroce z={Z_FACCIATA} luce={luceFacciata} vetro={1} />
      {/* strada bagnata */}
      <mesh position={[0, SUOLO, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={strada}>
        <planeGeometry args={[34, 130]} />
      </mesh>
      {/* palazzi ai lati, fino alla piazza */}
      {[-1, 1].map((l) => (
        <mesh key={l} position={[l * 17, 8, -26]} rotation={[0, -l * (Math.PI / 2), 0]} receiveShadow material={palazzo}>
          <planeGeometry args={[72, 34]} />
        </mesh>
      ))}
      {/* la luce di Bino sulla strada e sul telaio */}
      <pointLight position={[0, 3, 4]} intensity={binoAcceso * 18} distance={18} decay={1.5} color="#ffd9a0" />
    </>
  );
};
