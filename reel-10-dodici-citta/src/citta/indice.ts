// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Tutte le città della versione 3, per chiave. L'ordine dopo il drop è in scaletta.ts.
import { BOLOGNA } from "./bologna";
import { CATANIA } from "./catania";
import { FIRENZE } from "./firenze";
import { LECCE } from "./lecce";
import { MILANO } from "./milano";
import { NAPOLI } from "./napoli";
import { PALERMO } from "./palermo";
import { PISA } from "./pisa";
import { PIXEL } from "./pixel";
import { RAVENNA } from "./ravenna";
import { ROMA } from "./roma";
import { TORINO } from "./torino";
import { VENEZIA } from "./venezia";
import type { Citta } from "./tipi";

export const CITTA: Record<string, Citta> = {
  pixel: PIXEL,
  ravenna: RAVENNA,
  napoli: NAPOLI,
  lecce: LECCE,
  venezia: VENEZIA,
  firenze: FIRENZE,
  roma: ROMA,
  milano: MILANO,
  palermo: PALERMO,
  catania: CATANIA,
  torino: TORINO,
  bologna: BOLOGNA,
  pisa: PISA,
};
