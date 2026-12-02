// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Torino (10/12, un colpo solo: 33-34). Bino di cioccolato: schermo fondente, occhi e sorriso di cioccolato bianco,
// corpo al latte, cornice, mani e piedi nella carta dorata dei gianduiotti; ogni cubetto è un quadretto con lo smusso.
// Dietro, la Mole Antonelliana illuminata all'ora blu, sopra i tetti della città, con le Alpi e il Monviso in fondo:
// la vista dalla terrazza del Monte dei Cappuccini. Colpo di scena: Bino si scioglie (le file in basso si abbassano,
// si allargano e colano, le gocce cadono in una pozza che si allarga), già visibile dal primo fotogramma.
import { loadFont as carica } from "@remotion/google-fonts/DancingScript";
import React from "react";
import { colpo } from "../ancora";
import { CAM3, posaDelColpo } from "./Palco";
import { PRELUDIO } from "./comune";
import { Colature, Gianduiotti, Pozza } from "./torino/Cioccolato";
import { B34, piega, SCIOGLIE, sciogli, sciolto } from "./torino/dati";
import { Mole } from "./torino/Mole";
import { Alpi, CieloTO, Citta, Lampione, Terrazza, Uccelli } from "./torino/Paesaggio";
import { liscio, type Citta as TipoCitta, type Momento, type Posa } from "./tipi";

const { fontFamily: dancing } = carica("normal", { weights: ["700"], subsets: ["latin"] });

const MondoTorino: React.FC<{ m: Momento }> = ({ m }) => {
  const M = sciolto(m);
  // dove sono i piedi di Bino adesso (il palco lo fa saltare e schiacciare): le gocce partono da lì
  const battito = posaDelColpo(m.t, m.b);
  return (
    <>
      <CieloTO t={m.t} />
      <Alpi />
      <Citta t={m.t} />
      <Mole t={m.t} />
      <Uccelli t={m.t} />
      <Terrazza />
      <Lampione t={m.t} />
      <Gianduiotti />
      <Pozza M={M} />
      <Colature t={m.t} M={M} by={battito.y ?? 0} sq={battito.schiaccia ?? 1} inclina={piega(M)} />
      {/* luce calda da vetrina su Bino, da davanti e in basso: fa brillare il cioccolato */}
      <pointLight position={[-9, 9, 14]} intensity={80} distance={42} decay={1.5} color="#ffcf9a" />
    </>
  );
};

const posaTorino = (m: Momento): Posa => {
  const M = sciolto(m);
  return {
    inclina: piega(M),
    perCella: (r, c, _parte, o) => {
      const s = sciogli(r, c, M);
      o.position.x += s.dx;
      o.position.y += s.dy;
      o.scale.x *= s.sx;
      o.scale.y *= s.sy;
      o.scale.z *= s.sx;
    },
  };
};

/** Contorno pieno di 6 px fatto con le ombre (16 direzioni) + ombra sotto: il titolo oro si legge su qualsiasi fondo. */
const contorno = (px: number, colore: string) =>
  Array.from({ length: 16 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2;
    return `${(Math.cos(a) * px).toFixed(1)}px ${(Math.sin(a) * px).toFixed(1)}px 0 ${colore}`;
  }).join(", ");

const [S0, S1] = SCIOGLIE;
const f4 = (x: number) => x.toFixed(4);

export const TORINO: TipoCitta = {
  id: 10,
  chiave: "torino",
  luogo: "TORINO",
  glsl: /* glsl */ `
float scalino_torino(float x) { return x <= 0.0 ? 0.0 : 1.0 - exp(-x / 0.12); }
float sciolto_torino(float t) {
  if (t > ${f4(S0.da)} && t < ${f4(S0.a)}) {
    float d = max(0.0, t - ${f4(colpo(33))});
    return clamp(0.3 + 0.28 * scalino_torino(d) + 0.27 * scalino_torino(d - ${f4(B34)}) + 0.15 * clamp(d / 0.8, 0.0, 1.0), 0.0, 1.0);
  }
  if (t > ${f4(S1.da)} && t < ${f4(S1.a)}) return 0.6 + 0.25 * clamp((t - ${f4(colpo(5.5))}) / 0.2, 0.0, 1.0);
  // il ricapitolo finale (colpi 40-46): Torino torna per mezzo colpo, già sciolta
  if (t > ${f4(colpo(40) - 0.05)} && t < ${f4(colpo(46) + 0.05)}) return 0.78;
  return 0.0;
}
vec3 faccia_torino(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  // quanto è sciolta questa fila (dalla 11 in giù)
  float M = sciolto_torino(t);
  float bagnato = M * clamp((cella.y - 10.0) / 6.0, 0.0, 1.0);
  if (G || parte > 3.5) {
    // carta stagnola dorata (rossa sulle guance), stropicciata: pieghe in rilievo e riflessi a scatti
    vec2 q = uv * 3.2 + cella * 1.37;
    float pieghe = vrum(q) * 0.55 + abs(vrum(q * 2.6 + 3.0) - 0.5) * 0.9;
    float riflesso = pow(clamp(vrum(q * 1.7 + 9.0) * 1.25 - 0.1, 0.0, 1.0), 4.0);
    vec3 oro = parte > 3.5 ? vec3(0.62, 0.05, 0.06) : vec3(0.62, 0.42, 0.1);
    gAltezza = pieghe * 0.06;
    lucido = 0.93;
    luce = (0.12 + 1.5 * riflesso);
    return oro * (0.75 + 0.5 * pieghe);
  }
  // quadretti di cioccolato: piano in mezzo e smusso ai bordi (sciolti: lo smusso sparisce e diventano lucidi)
  float smusso = smoothstep(0.0, 0.17, e);
  gAltezza = smusso * 0.07 * (1.0 - bagnato);
  vec3 c = K ? vec3(0.055, 0.024, 0.012) : W ? vec3(0.93, 0.85, 0.68) : vec3(0.36, 0.18, 0.075);
  c *= 0.92 + 0.1 * vrum(p * 6.0);
  lucido = mix(0.82, 1.0, bagnato);
  // rivoli che colano sulle file sciolte
  float rivo = smoothstep(0.16, 0.04, abs(fract(uv.x * 2.0 + h1(cella) * 3.0) - 0.5)) * smoothstep(0.0, 0.9, 1.0 - uv.y + 0.3 * h1(cella + 1.0));
  c = mix(c, c * 0.72, rivo * bagnato);
  gAltezza += rivo * bagnato * 0.03;
  luce = W ? 0.08 : 0.0;
  return c;
}
`,
  Mondo: MondoTorino,
  posa: posaTorino,
  stile: {
    tono: "neutro",
    esposizione: 1.05,
    bloom: 0.55,
    sogliaBloom: 1.0,
    luce: 1.15,
    coloreLuce: "#ffdcb0",
    posLuce: [-16, 20, 30],
    controluce: 2.0,
    coloreControluce: "#ffcf8f",
    ambiente: 0.42,
    bokeh: 1.1,
    zoom: [0.8, 0.84],
    sfondo: "#050a1c",
    // la camera parte con la Mole a destra e scivola appena verso sinistra (la Mole resta tutta nel quadro)
    // Bino un po' più in alto (i piedi sopra y 1300: la targhetta è salita); la Mole è più bassa dello stesso tanto
    camera: (m) => ({
      giro: m.lampo ? -0.01 - 0.03 * liscio(m.avanti) : 0.02 - 0.06 * liscio(m.avanti),
      centro: [0, CAM3.guardaY - 1.4, 0],
    }),
  },
  titolo: {
    fontFamily: dancing,
    fontSize: 138,
    color: "#ffd772",
    textShadow: `${contorno(6, "#2a1105")}, ${contorno(3, "#2a1105")}, 0 11px 0 #170802, 0 0 34px rgba(0,0,0,0.7)`,
  },
};
