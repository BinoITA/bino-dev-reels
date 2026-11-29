// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il generatore della città: strade, fiume, ponti, palazzi, lampioni e auto. Tutto da un numero (il "seme").
import { generatore } from "./caso";

/** Un blocco di un palazzo. "gruppo" è l'indice della base: base, gradoni e antenna salgono insieme fino a "cima". */
export type Pezzo = { x: number; z: number; y: number; w: number; d: number; h: number; seme: number; tinta: number; gruppo: number; cima: number };
export type Luce = { x: number; y: number; z: number; tipo: "caldo" | "led" | "rosso" | "faro" | "stop"; dir?: [number, number] };
export type Ponte = { z: number; x0: number; x1: number };

export const FIUME_MEZZA_LARGHEZZA = 34;
/** Il fiume cambia con il seme (il 7 è quello della città principale). */
const faseFiume = (seme: number) => (seme === 7 ? 0 : ((Math.sin(seme * 12.9898) * 43758.5453) % 1) * 6);
export const fiumeX = (z: number, seme = 7) => 30 + 115 * Math.sin((z + 300) / 310 + faseFiume(seme)) + 25 * Math.sin(z / 97 + 2 * faseFiume(seme));

/** Altezza di un piano, uguale a quella usata dallo shader delle finestre. */
export const altezzaPiano = (seme: number) => 3.2 + 0.7 * ((seme * 7.1) % 1);
export const larghezzaColonna = (seme: number) => 1.7 + 0.9 * ((seme * 13.7) % 1);

/** Metà della larghezza visibile alla profondità z (con un margine): fuori non serve generare niente. */
export const vista = (z: number) => 200 + 0.3 * (700 - z);

export const CENTRO = { x: 10, z: -650 };
const centroDi = (seme: number) => (seme === 7 ? CENTRO : { x: CENTRO.x + ((seme * 37) % 9) * 30 - 120, z: CENTRO.z + ((seme * 53) % 7) * 60 - 180 });

export const generaCitta = (seme: number) => {
  const r = generatore(seme);
  const centro = centroDi(seme);
  const pezzi: Pezzo[] = [];
  const luci: Luce[] = [];
  const ponti: Ponte[] = [];

  // --- strade: righe parallele all'asse z (vie "lunghe") e all'asse x (traverse), larghezze diverse
  const vieX: { x: number; mezza: number }[] = [];
  for (let x = -900, k = 0; x < 900; k++) {
    const mezza = k % 4 === 0 ? 9 : 5 + r() * 1.5;
    vieX.push({ x, mezza });
    x += 34 + r() * 26;
  }
  const vieZ: { z: number; mezza: number }[] = [];
  for (let z = 180, k = 0; z > -2900; k++) {
    const mezza = k % 5 === 0 ? 10 : 5 + r() * 1.5;
    vieZ.push({ z, mezza });
    z -= 38 + r() * 34;
  }

  const nelFiume = (x: number, z: number, margine = 0) => Math.abs(x - fiumeX(z, seme)) < FIUME_MEZZA_LARGHEZZA + margine;

  // --- isolati e palazzi
  for (let i = 0; i < vieX.length - 1; i++) {
    for (let j = 0; j < vieZ.length - 1; j++) {
      const x0 = vieX[i].x + vieX[i].mezza;
      const x1 = vieX[i + 1].x - vieX[i + 1].mezza;
      const z0 = vieZ[j].z - vieZ[j].mezza;
      const z1 = vieZ[j + 1].z + vieZ[j + 1].mezza;
      if (x1 - x0 < 8 || z0 - z1 < 8) continue;
      // fuori dall'inquadratura: inutile generarli
      const zc = (z0 + z1) / 2;
      const larghezzaVista = vista(zc);
      if (Math.abs((x0 + x1) / 2) > larghezzaVista + 60) continue;
      if (r() < 0.05) continue; // piazza o parco
      const nx = Math.max(1, Math.min(3, Math.round((x1 - x0) / 22)));
      const nz = Math.max(1, Math.min(3, Math.round((z0 - z1) / 24)));
      for (let a = 0; a < nx; a++) {
        for (let b = 0; b < nz; b++) {
          const lx0 = x0 + ((x1 - x0) * a) / nx + 1;
          const lx1 = x0 + ((x1 - x0) * (a + 1)) / nx - 1;
          const lz0 = z0 - ((z0 - z1) * b) / nz - 1;
          const lz1 = z0 - ((z0 - z1) * (b + 1)) / nz + 1;
          const rientro = r() < 0.3 ? r() * 3 : 0;
          const w = lx1 - lx0 - rientro;
          const d = lz0 - lz1 - rientro;
          if (w < 5 || d < 5) continue;
          const x = (lx0 + lx1) / 2;
          const z = (lz0 + lz1) / 2;
          if (nelFiume(x - w / 2, z, 9) || nelFiume(x + w / 2, z, 9) || nelFiume(x, z, 9)) continue;
          const dist = Math.hypot(x - centro.x, (z - centro.z) * 0.8);
          const hmax = 16 + 175 * Math.exp(-((dist / 300) ** 2)) + 45 * Math.exp(-((dist / 750) ** 2));
          const s = r();
          const piano = altezzaPiano(s);
          let h = 8 + hmax * (0.18 + 0.82 * r() ** 1.9);
          h = Math.max(2, Math.round(h / piano)) * piano + 1.2;
          const gruppo = pezzi.length;
          pezzi.push({ x, z, y: 0, w, d, h, seme: s, tinta: r(), gruppo, cima: h });
          // gradoni e antenne sui palazzi alti
          if (h > 70 && r() < 0.65) {
            const k = 0.62 + r() * 0.2;
            const h2 = Math.round((h * (0.12 + r() * 0.22)) / piano) * piano + 1.2;
            pezzi.push({ x, z, y: h, w: w * k, d: d * k, h: h2, seme: s, tinta: r(), gruppo, cima: h + h2 });
            if (h > 100 && r() < 0.8) {
              const ha = 10 + r() * 24;
              pezzi.push({ x, z, y: h + h2, w: 0.9, d: 0.9, h: ha, seme: s, tinta: 0.1, gruppo, cima: h + h2 + ha });
              luci.push({ x, y: h + h2 + ha + 0.5, z, tipo: "rosso" });
            }
          } else if (h > 90 && r() < 0.5) {
            luci.push({ x: x + w / 2 - 1, y: h + 0.6, z: z + d / 2 - 1, tipo: "rosso" });
          }
        }
      }
    }
  }

  // --- lampioni lungo le strade (due lati), non sull'acqua
  const passo = 27;
  for (const v of vieX) {
    if (Math.abs(v.x) > 900) continue;
    for (let z = 170; z > -2900; z -= passo + r() * 4) {
      const larghezzaVista = vista(z);
      if (Math.abs(v.x) > larghezzaVista + 40) continue;
      for (const lato of [-1, 1]) {
        const x = v.x + lato * (v.mezza - 1.2);
        if (nelFiume(x, z, 4)) continue;
        luci.push({ x, y: 7, z, tipo: r() < 0.22 ? "led" : "caldo" });
      }
    }
  }
  for (const v of vieZ) {
    for (let x = -900; x < 900; x += passo + r() * 4) {
      const larghezzaVista = vista(v.z);
      if (Math.abs(x) > larghezzaVista + 40) continue;
      for (const lato of [-1, 1]) {
        const z = v.z + lato * (v.mezza - 1.2);
        if (nelFiume(x, z, 4)) continue;
        luci.push({ x, y: 7, z, tipo: r() < 0.22 ? "led" : "caldo" });
      }
    }
  }

  // --- lungofiume illuminato e ponti
  for (let z = 190; z > -2900; z -= 17) {
    for (const lato of [-1, 1]) {
      luci.push({ x: fiumeX(z, seme) + lato * (FIUME_MEZZA_LARGHEZZA + 2.5), y: 5, z, tipo: "caldo" });
    }
  }
  for (const zp of [-175, -690, -1240]) {
    const xc = fiumeX(zp, seme);
    const ponte = { z: zp, x0: xc - FIUME_MEZZA_LARGHEZZA - 14, x1: xc + FIUME_MEZZA_LARGHEZZA + 14 };
    ponti.push(ponte);
    for (let x = ponte.x0; x <= ponte.x1; x += 8) {
      luci.push({ x, y: 11.5, z: zp - 7.5, tipo: "caldo" });
      luci.push({ x, y: 11.5, z: zp + 7.5, tipo: "caldo" });
    }
  }

  // --- auto: coppie di fari (bianchi) e stop (rossi) sulle strade
  for (let k = 0; k < 2200; k++) {
    const suX = r() < 0.55;
    if (suX) {
      const v = vieX[Math.floor(r() * vieX.length)];
      const z = 170 - r() * 3000;
      const larghezzaVista = vista(z);
      if (Math.abs(v.x) > larghezzaVista + 20 || nelFiume(v.x, z, 3)) continue;
      const verso = r() < 0.5 ? 1 : -1;
      const x = v.x + verso * v.mezza * 0.4;
      luci.push({ x, y: 0.8, z, tipo: verso > 0 ? "faro" : "stop", dir: [0, verso] });
    } else {
      const v = vieZ[Math.floor(r() * vieZ.length)];
      const x = -900 + r() * 1800;
      const larghezzaVista = vista(v.z);
      if (Math.abs(x) > larghezzaVista + 20 || nelFiume(x, v.z, 3)) continue;
      const verso = r() < 0.5 ? 1 : -1;
      const tipo = r() < 0.5 ? "faro" : "stop";
      luci.push({ x, y: 0.8, z: v.z + verso * v.mezza * 0.4, tipo, dir: [tipo === "faro" ? 1 : -1, 0] });
    }
  }

  // ogni pezzo conosce la cima del suo palazzo
  for (const p of pezzi) pezzi[p.gruppo].cima = Math.max(pezzi[p.gruppo].cima, p.y + p.h);
  for (const p of pezzi) p.cima = pezzi[p.gruppo].cima;

  return { pezzi, luci, ponti };
};

/** Il segmento da a a b attraversa la scatola del pezzo p? (test per vedere se una finestra è nascosta) */
const attraversa = (a: [number, number, number], b: [number, number, number], p: Pezzo) => {
  const min = [p.x - p.w / 2, p.y, p.z - p.d / 2];
  const max = [p.x + p.w / 2, p.y + p.h, p.z + p.d / 2];
  let t0 = 0;
  let t1 = 1;
  for (let k = 0; k < 3; k++) {
    const d = b[k] - a[k];
    if (Math.abs(d) < 1e-9) {
      if (a[k] < min[k] || a[k] > max[k]) return false;
      continue;
    }
    let ta = (min[k] - a[k]) / d;
    let tb = (max[k] - a[k]) / d;
    if (ta > tb) [ta, tb] = [tb, ta];
    t0 = Math.max(t0, ta);
    t1 = Math.min(t1, tb);
    if (t0 > t1) return false;
  }
  return true;
};

/**
 * La finestra che resta accesa a mezzanotte: su un palazzo alto vicino al centro, sulla faccia verso la camera (+z),
 * scelta in modo che dalla camera si veda davvero (nessun altro palazzo davanti).
 */
export const trovaSpeciale = (dati: ReturnType<typeof generaCitta>, camera: [number, number, number] = [-80, 560, 700]) => {
  const candidati = dati.pezzi
    .map((p, i) => ({ p, i, s: p.h - Math.hypot(p.x - 20, p.z + 640) * 0.9 }))
    .filter((c) => c.p.y === 0 && c.p.h > 60)
    .sort((a, b) => b.s - a.s);
  for (const { p, i } of candidati) {
    const ph = altezzaPiano(p.seme);
    const cw = larghezzaColonna(p.seme);
    for (const quota of [0.8, 0.88, 0.7]) {
      const piano = Math.floor((p.h * quota) / ph);
      const colonna = Math.floor((p.x + p.w * 0.1) / cw);
      const punto: [number, number, number] = [(colonna + 0.5) * cw, (piano + 0.5) * ph, p.z + p.d / 2 + 0.05];
      const nascosta = dati.pezzi.some((q, j) => j !== i && attraversa(camera, punto, q));
      if (!nascosta) return { indice: i, piano, colonna, p, punto };
    }
  }
  throw new Error("nessuna finestra visibile");
};
