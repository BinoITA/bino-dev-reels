// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// I tre colpi di Pisa (37-40), in comune tra la posa di Bino e il turista del mondo, così restano a tempo:
//   colpo 37 (forte, entrata): Bino è già storto al primo fotogramma, va oltre la Torre e si assesta parallelo a lei;
//     accanto a lui un turista piccolo nella posa più famosa di Pisa, "reggo la Torre", ma con le mani su Bino;
//   colpo 38: Bino oscilla, il turista lo segue con le mani;
//   colpo 39: Bino pende sempre di più e crolla sul turista, che piega le gambe, lo regge e lo rispinge: Bino
//     rimbalza e resta appoggiato alle sue mani, più storto della Torre.
import * as THREE from "three";
import { colpo } from "../../ancora";
import type { Momento } from "../tipi";

/** Quanto pende la Torre (radianti, verso sinistra). */
export const PENDE = 0.2;
/** Bino alla fine, retto dal turista: più storto della Torre. */
export const PENDE_RETTO = PENDE * 1.45;
/** Bino è spostato a destra: storto resta in centro e a sinistra c'è posto per il turista. */
export const X_BINO = 2.8;
const SUOLO = -8.5;

const dentroColpo = (m: Momento, b: number) => m.t - colpo(b);
const molla = (d: number) => 1 - Math.exp(-d / 0.06) * Math.cos(d * 20);

/** Il colpo 39: Bino crolla in 0,13 s (accelerando), poi rimbalza sulle mani del turista. */
const T_CROLLA = 0.13;

/** L'inclinazione di Bino (radianti, verso sinistra). */
export const inclinazione = (m: Momento) => {
  let a = PENDE * (0.42 + 0.58 * molla(m.dentro));
  if (m.lampo) return PENDE * (0.75 + 0.25 * molla(m.dentro));
  // colpo 38: un'oscillazione
  const d38 = dentroColpo(m, 38);
  if (d38 > 0) a += 0.3 * PENDE * Math.exp(-d38 / 0.12) * Math.sin(d38 * 28);
  // colpo 39: crolla sulle mani del turista, rimbalza (senza mai attraversarle) e ci si riappoggia
  const d39 = dentroColpo(m, 39);
  if (d39 > 0) {
    const extra = PENDE_RETTO - PENDE;
    if (d39 < T_CROLLA) a += extra * (d39 / T_CROLLA) ** 2;
    else {
      const s = d39 - T_CROLLA;
      a += extra - 0.4 * PENDE * Math.abs(Math.sin(s * 24)) * Math.exp(-s / 0.09);
    }
  }
  return a;
};

/** Quanto il turista fa forza (0-1): piega le gambe quando Bino gli crolla addosso sul colpo 39. */
export const sforzo = (m: Momento) => {
  if (m.lampo) return 0;
  const d39 = dentroColpo(m, 39);
  if (d39 < 0) return 0;
  if (d39 < T_CROLLA) return 0.25 * (d39 / T_CROLLA);
  return 0.25 + 0.75 * Math.exp(-(d39 - T_CROLLA) / 0.16) * (1 - Math.exp(-(d39 - T_CROLLA) / 0.03));
};

/** Un punto del fianco sinistro della testa di Bino (relY = altezza sui piedi, prima di inclinarlo), con Bino storto di a. */
export const bordoBino = (a: number, relY: number, fuori = 0.18) => {
  const x = -6.97 - fuori;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return new THREE.Vector3(x * c - relY * s + X_BINO, SUOLO + x * s + relY * c, 0.25);
};
