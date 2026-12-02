// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Torino: misure e tempi comuni ai pezzi della scena.
import { colpo } from "../../ancora";
import { clamp, type Momento } from "../tipi";

/** La Mole: dove sta, quanto è alta (la base è nascosta dai tetti). Un pixel di Bino = 1 unità. */
export const MOLE = { x: 41, z: -230, y0: -39.5, H: 110 };
/** Il livello della città sotto la collina (Bino è su una terrazza, come al Monte dei Cappuccini). */
export const Y_CITTA = -26;
/** La balaustra della terrazza. */
export const Z_BALAUSTRA = -21;

/** Finestre di tempo in cui Bino si scioglie (dopo il drop e nel lampo): fuori, nella griglia finale, è intero. */
export const SCIOGLIE = [
  { da: colpo(33) - 0.08, a: colpo(35) + 0.12 },
  { da: colpo(5.5) - 0.08, a: colpo(6) + 0.08 },
];

/** Torino dura due colpi (33-35): il secondo colpo arriva dopo B34 secondi. */
export const B34 = colpo(34) - colpo(33);

const scalino = (x: number) => (x <= 0 ? 0 : 1 - Math.exp(-x / 0.12));
/** Dopo il drop: già un po' sciolto sul primo fotogramma, poi uno scalino su ogni colpo (33 e 34) e una discesa lenta. */
export const scioltoDopo = (d: number) => clamp(0.3 + 0.28 * scalino(d) + 0.27 * scalino(d - B34) + 0.15 * clamp(d / 0.8));

/** Quanto Bino è sciolto (0-1). */
export const sciolto = (m: Momento) => (m.lampo ? 0.6 + 0.25 * clamp(m.dentro / 0.2) : scioltoDopo(m.dentro));

/** Mentre si scioglie Bino si piega un po' a sinistra (lontano dalla Mole), con il perno sui piedi. */
export const piega = (M: number) => 0.075 * clamp((M - 0.45) / 0.55);

/** Le file dal basso (dalla 11 alla 16) si abbassano e si allargano; la testa scende con loro. */
const PERDITA = (r: number, M: number) => 0.6 * M * clamp((r - 10) / 6);

/** Lo scioglimento di un cubetto: spostamento e scala. */
export const sciogli = (r: number, c: number, M: number) => {
  let sotto = 0;
  for (let k = Math.max(r + 1, 11); k <= 16; k++) sotto += PERDITA(k, M);
  const mia = PERDITA(r, M);
  const k = clamp((r - 10) / 6);
  // la pancia cede: dalla riga 9 in giù le file si incurvano verso il basso al centro
  const curva = r <= 13 ? clamp((r - 8) / 4) : clamp((16 - r) / 3);
  const pancia = -0.55 * M * Math.sin((Math.PI * (c + 0.5)) / 16) * curva;
  return {
    dy: -sotto - mia / 2 + pancia,
    dx: (c - 7.5) * 0.05 * M * k,
    sy: 1 - mia,
    sx: 1 + 0.45 * M * k,
  };
};
