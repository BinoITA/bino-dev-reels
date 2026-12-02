// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania: misure e tempi comuni ai pezzi della scena.
import * as THREE from "three";
import { colpo } from "../../ancora";

/** Il colpo forte 32: l'Etna sbuffa. */
export const T_SBUFFO = colpo(32);
/** Fino a quando la cenere resta su Bino (poi la griglia finale lo vuole pulito). */
export const T_FINE_CENERE = colpo(33) + 0.12;

/** L'Etna: centro della base, altezza e raggio (un pixel di Bino = 1 unità). */
// il cono sta a sinistra e in basso: in alto (y 230-440 dello schermo) il montaggio mette i due adesivi del derby
export const ETNA = { x: -34, y0: -8.7, z: -300, H: 47, R: 290 };

// rumore ripetibile in JavaScript (per la forma del vulcano)
const fr = (x: number) => x - Math.floor(x);
const h2 = (x: number, y: number) => fr(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const vn = (x: number, y: number) => {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  let fx = x - ix;
  let fy = y - iy;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  const a = h2(ix, iy);
  const b = h2(ix + 1, iy);
  const c = h2(ix, iy + 1);
  const d = h2(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
};
export const fbmJS = (x: number, y: number, ottave = 4) => {
  let s = 0;
  let a = 0.5;
  for (let k = 0; k < ottave; k++) {
    s += a * vn(x, y);
    x = x * 2.03 + 1.7;
    y = y * 2.03 + 3.1;
    a *= 0.5;
  }
  return s;
};

/** Coni secondari sui fianchi (l'Etna ne ha centinaia): x, z locali, altezza, raggio. */
const CONI = [
  { x: 40, z: 70, h: 4.5, r: 8 },
  { x: -55, z: 95, h: 3.5, r: 9 },
  { x: 85, z: 120, h: 3, r: 10 },
  { x: -95, z: 60, h: 4, r: 11 },
  { x: 15, z: 140, h: 2.6, r: 8 },
  { x: -20, z: 55, h: 3.2, r: 6 },
  { x: 120, z: 40, h: 3.5, r: 12 },
  { x: -140, z: 110, h: 2.5, r: 12 },
];

/** Altezza del vulcano sopra la base nel punto locale (x, z). */
export const altezzaEtna = (x: number, z: number) => {
  const { H, R } = ETNA;
  const r = Math.hypot(x, z);
  const th = Math.atan2(z, x);
  const u = Math.max(0, 1 - r / R);
  // fianchi larghi e concavi + il cono sommitale ripido + il cratere
  let h = H * 0.8 * Math.pow(u, 1.9);
  h += H * 0.2 * Math.pow(Math.max(0, 1 - r / 42), 1.3);
  h -= 3.4 * Math.exp(-(r * r) / (2 * 2.8 * 2.8));
  // solchi e creste che scendono dalla cima (rumore sul cerchio: niente giunture)
  const g = fbmJS(Math.cos(th) * 5 + 11, Math.sin(th) * 5 + r * 0.03) - 0.5;
  h += g * 7 * Math.min(1, r / 25) * Math.pow(u, 0.8);
  h += (fbmJS(x * 0.08, z * 0.08) - 0.5) * 2.2 * u;
  for (const c of CONI) h += c.h * Math.exp(-((x - c.x) ** 2 + (z - c.z) ** 2) / (c.r * c.r));
  return Math.max(0, h);
};

/** Il cratere nel mondo (da qui escono le fontane e il pennacchio). */
export const CRATERE = new THREE.Vector3(ETNA.x, ETNA.y0 + altezzaEtna(0, 0) + 0.8, ETNA.z);
