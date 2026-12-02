// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La scaletta della versione 3: 48 colpi del brano "eye of ra" (19,3 s), poi il loop.
// Colpi contati da 0; un colpo dura 0,406 s. Il drop (entra il basso) è il colpo 8.
// Colpi forti di basso: 8, 11, 12, 13, 16, 21, 24, 28, 29, 32, 36, 37, 40 (inizio della seconda frase, come il drop), 43, 44, 45.

export type Passaggio = "taglio" | "drop" | "diagonale" | "diagonale2" | "buio" | "acqua" | "iride" | "righe" | "lava";

/** Prima del drop: lampi con taglio secco, ogni città piena dal suo colpo al colpo della successiva. */
export const LAMPI: { chiave: string; b: number }[] = [
  { chiave: "napoli", b: 0 }, // fotogramma 0, con il gancio "12 CITTÀ ITALIANE. C'È LA TUA?"
  { chiave: "lecce", b: 1 },
  { chiave: "venezia", b: 2 },
  { chiave: "pisa", b: 3 },
  { chiave: "catania", b: 4 },
  { chiave: "milano", b: 4.5 },
  { chiave: "palermo", b: 5 },
  { chiave: "torino", b: 5.5 },
  { chiave: "firenze", b: 6 },
  { chiave: "roma", b: 6.5 },
  { chiave: "bologna", b: 7 },
  { chiave: "pixel", b: 7.5 }, // Bino in pixel, al buio: la tensione prima del drop
];
export const FINE_LAMPI = 8;

/** Dopo il drop: le 12 città in ordine (01/12 … 12/12), dal colpo b per n colpi, con il passaggio d'ingresso. */
export const SCALETTA: { chiave: string; b: number; n: number; passaggio: Passaggio; nota: string }[] = [
  { chiave: "ravenna", b: 8, n: 3, passaggio: "drop", nota: "il drop: le tessere si posano, la faccia si legge entro 5 fotogrammi" },
  { chiave: "napoli", b: 11, n: 3, passaggio: "diagonale", nota: "entra sul colpo forte 11; sul 12 Bino viene lanciato e gira come la pasta della pizza, ricade sul 13" },
  { chiave: "lecce", b: 14, n: 2, passaggio: "buio", nota: "Napoli si spegne negli ultimi 3 fotogrammi, interruttore sul 14, tutto acceso in mezzo secondo" },
  { chiave: "venezia", b: 16, n: 3, passaggio: "acqua", nota: "l'acqua sale sul colpo forte 16 e porta Venezia; sul 17 l'acqua alta arriva ai piedi di Bino; la gondola passa tra il 18 e il 19" },
  { chiave: "firenze", b: 19, n: 3, passaggio: "diagonale2", nota: "colpo forte sul 21: i piccioni si alzano, Bino stupito" },
  { chiave: "roma", b: 22, n: 4, passaggio: "iride", nota: "sul colpo forte 24 Bino inciampa sul sampietrino e cade; a terra con > < e le stelline; si rialza entro il 25,5" },
  { chiave: "milano", b: 26, n: 3, passaggio: "righe", nota: "entra con le palette; ROMA 18:45 fino al 28; sul colpo forte 28 il tabellone scatta: RITARDO e faccia scocciata" },
  { chiave: "palermo", b: 29, n: 2, passaggio: "taglio", nota: "taglio secco sul colpo, così RITARDO si legge fino all'ultimo; adesivo grande in alto: si dice arancinA" },
  { chiave: "catania", b: 31, n: 2, passaggio: "lava", nota: "la lava sale; l'Etna sbuffa sul colpo 32; l'adesivo di Palermo viene sbarrato e arriva: no, si dice arancinO" },
  { chiave: "torino", b: 33, n: 2, passaggio: "taglio", nota: "due colpi: deve essere chiaro subito" },
  { chiave: "bologna", b: 35, n: 2, passaggio: "taglio", nota: "due colpi; colpo forte sul 36: una fetta di mortadella cade davanti" },
  { chiave: "pisa", b: 37, n: 3, passaggio: "taglio", nota: "entra sul colpo forte 37: Bino pende come la torre" },
];
/** Dal colpo forte 40: i 12 Bino di nuovo, mezzo colpo ciascuno (modo "lampo", con la targhetta), sotto l'invito a mandarlo. */
export const B_RICAPITOLO = 40;
/** Dal 46 Napoli con il gancio, uguale al fotogramma 0: il loop non ha stacchi. */
export const B_CHIUSURA = 46;
export const B_GRIGLIA = B_RICAPITOLO; // (la griglia su carta non si usa più nel montaggio)
export const B_FINE = 48;
