// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Numeri "a caso" ma sempre uguali a parità di seme: ogni render dà la stessa città.
import * as THREE from "three";

export const generatore = (seme: number) => {
  let a = seme >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Rumore "a nuvola" ripetibile (si può affiancare senza giunture), da 0 a 1. */
export const mappaRumore = (seme: number, lato = 256, ottave = 5, base = 4) => {
  const r = generatore(seme);
  const griglie = Array.from({ length: ottave }, (_, o) => {
    const n = base << o;
    return { n, v: Float32Array.from({ length: n * n }, () => r()) };
  });
  const liscia = (t: number) => t * t * (3 - 2 * t);
  const out = new Float32Array(lato * lato);
  let min = Infinity;
  let max = -Infinity;
  for (let y = 0; y < lato; y++) {
    for (let x = 0; x < lato; x++) {
      let s = 0;
      let amp = 1;
      let tot = 0;
      for (const g of griglie) {
        const fx = (x / lato) * g.n;
        const fy = (y / lato) * g.n;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = liscia(fx - x0);
        const ty = liscia(fy - y0);
        const i = (xx: number, yy: number) => g.v[((yy % g.n) * g.n + (xx % g.n)) | 0];
        const a0 = i(x0, y0) + (i(x0 + 1, y0) - i(x0, y0)) * tx;
        const a1 = i(x0, y0 + 1) + (i(x0 + 1, y0 + 1) - i(x0, y0 + 1)) * tx;
        s += (a0 + (a1 - a0) * ty) * amp;
        tot += amp;
        amp *= 0.5;
      }
      const v = s / tot;
      out[y * lato + x] = v;
      min = Math.min(min, v);
      max = Math.max(max, v);
    }
  }
  for (let k = 0; k < out.length; k++) out[k] = (out[k] - min) / (max - min);
  return { lato, valori: out };
};

/** Texture in scala di grigi da una mappa di rumore (con una curva per cambiarne il contrasto). */
export const texturaRumore = (seme: number, curva: (v: number) => number = (v) => v, lato = 256) => {
  const { valori } = mappaRumore(seme, lato);
  const dati = new Uint8Array(lato * lato * 4);
  for (let k = 0; k < valori.length; k++) {
    const v = Math.max(0, Math.min(255, Math.round(curva(valori[k]) * 255)));
    dati[k * 4] = v;
    dati[k * 4 + 1] = v;
    dati[k * 4 + 2] = v;
    dati[k * 4 + 3] = v;
  }
  const t = new THREE.DataTexture(dati, lato, lato, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};

/** Macchia morbida (per riflessi e aloni): gaussiana ellittica, bianca su nero. */
export const texturaMacchia = (lato = 128) => {
  const dati = new Uint8Array(lato * lato * 4);
  for (let y = 0; y < lato; y++) {
    for (let x = 0; x < lato; x++) {
      const u = (x + 0.5) / lato - 0.5;
      const v = (y + 0.5) / lato - 0.5;
      const g = Math.exp(-(u * u + v * v) * 18);
      const k = (y * lato + x) * 4;
      const c = Math.round(g * 255);
      dati[k] = c;
      dati[k + 1] = c;
      dati[k + 2] = c;
      dati[k + 3] = c;
    }
  }
  const t = new THREE.DataTexture(dati, lato, lato, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};
