// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania (09/12, colpi 31-33). Bino di pietra lavica: cornice di basalto con le crepe accese, schermo di ossidiana,
// occhi e sorriso di lava fusa, corpo di lava con le placche di crosta; la lava pulsa a tempo e sale dai piedi alla testa.
// Dietro l'Etna innevato in eruzione: fontane di lava, colate che scendono, pennacchio di cenere, paesi accesi ai piedi.
// Davanti: le basole di pietra lavica delle strade di Catania, scintille che salgono e l'arancino a punta.
// Colpo di scena sul colpo 32 (forte): l'Etna sbuffa (lampo, bombe di lava, nuvola che si gonfia), la terra trema,
// l'arancino sbuffa anche lui e la cenere cade su Bino. Versione del quarto giro: l'esplosione riempie il terzo alto
// dello schermo (colonna di lava, palla di fuoco, ventaglio di bombe) e le bombe cadono intorno a Bino, con la scossa.
import { loadFont as carica } from "@remotion/google-fonts/Bungee";
import React from "react";
import { colpo, PASSO, pulsazione } from "../ancora";
import { CAM3 } from "./Palco";
import { Arancino } from "./catania/Arancino";
import { CRATERE, T_FINE_CENERE, T_SBUFFO } from "./catania/dati";
import { CieloCT, MontagnaEtna, SuoloCT } from "./catania/Etna";
import { BombeVicine, Colonna, scossaCatania } from "./catania/Esplosione";
import { Fontane, Pennacchio, Scintille } from "./catania/Fuoco";
import { PRELUDIO } from "./comune";
import type { Citta, Momento, Posa } from "./tipi";

const { fontFamily: bungee } = carica("normal", { weights: ["400"], subsets: ["latin"] });

/**
 * Secondi dallo sbuffo dell'Etna. Dopo il drop: dal colpo 32. Nei lampi prima del drop: niente. Nel ricapitolo finale
 * (lampo con t oltre i 10 s, mezzo colpo per città): l'esplosione è già al massimo sul primo fotogramma.
 */
const tsDi = (m: Momento) => (!m.lampo ? m.t - T_SBUFFO : m.t > 10 ? m.dentro + 0.14 : -1);
const ricapitolo = (m: Momento) => m.lampo && m.t > 10;

const MondoCatania: React.FC<{ m: Momento }> = ({ m }) => {
  const sbuffo = tsDi(m);
  const lampo = sbuffo > 0 ? Math.exp(-sbuffo / 0.18) : 0;
  const tremola = 0.85 + 0.1 * Math.sin(m.t * 17) + 0.05 * Math.sin(m.t * 41);
  return (
    <>
      <CieloCT t={m.t} sbuffo={sbuffo} />
      <MontagnaEtna t={m.t} dentro={m.dentro} sbuffo={sbuffo} />
      <SuoloCT t={m.t} pulsa={pulsazione(m.t, 0.14)} />
      <Fontane t={m.t} ts={sbuffo} />
      <Pennacchio t={m.t} ts={sbuffo} />
      <Colonna t={m.t} ts={sbuffo} />
      <Scintille t={m.t} ts={sbuffo} />
      <BombeVicine ts={sbuffo} />
      {/* l'arancino a punta accanto al piede sinistro di Bino, sullo stesso piano (a fuoco); nei lampi prima del drop no */}
      {m.lampo && !ricapitolo(m) ? null : <Arancino t={m.t} ts={sbuffo} pos={ARANCINO} />}
      {/* la luce della lava da sotto e davanti (sale con la lava dell'ingresso) */}
      <pointLight position={[0, -6.6, 7]} intensity={60 * tremola * (1 + 0.8 * lampo)} distance={34} decay={1.6} color="#ff4a14" />
      {/* il cratere illumina il pennacchio e la cima */}
      <pointLight position={[CRATERE.x, CRATERE.y + 6, CRATERE.z + 14]} intensity={380 * (1 + 4 * lampo)} distance={260} decay={1.4} color="#ff6a26" />
      {/* il lampo dello sbuffo arriva anche su Bino: da davanti a sinistra (da dietro accendeva le facce di sopra dei
          cubetti come strisce arancioni); sempre montata, così il numero di luci non cambia tra un fotogramma e l'altro */}
      <directionalLight position={[-30, 18, 40]} intensity={2.4 * lampo} color="#ff8a3a" />
    </>
  );
};

/** Di quanto la camera guarda più in basso (in unità): Bino sale sullo schermo di circa 60 px. */
const ALZA = 1.4;

/** Dove sta l'arancino: a sinistra del piede di Bino, un passo avanti. */
const ARANCINO: [number, number, number] = [-7.9, -8.5, 2.2];
/** Bino di tre quarti (17°): si vedono i fianchi dei cubetti, cioè che è fatto di cubi veri. */
const TRE_QUARTI = -0.3;

/** Dopo lo sbuffo la terra trema: i cubetti di Bino ballano per un attimo. */
const posaCatania = (m: Momento): Posa => {
  if (m.lampo) return { giraY: TRE_QUARTI };
  const ts = m.t - T_SBUFFO;
  if (ts <= 0 || ts > 0.45) return { giraY: TRE_QUARTI };
  const k = Math.exp(-ts / 0.12);
  return {
    giraY: TRE_QUARTI,
    x: Math.sin(m.f * 2.7) * 0.18 * k,
    perCella: (r, c, _parte, o) => {
      const h = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453;
      const j = h - Math.floor(h);
      o.position.x += Math.sin(m.f * 3.1 + j * 20) * 0.05 * k;
      o.position.y += Math.cos(m.f * 2.3 + j * 13) * 0.05 * k;
      o.rotation.z += (j - 0.5) * 0.22 * k;
    },
  };
};

const T31 = colpo(31).toFixed(4);
const T4 = colpo(4).toFixed(4);

export const CATANIA: Citta = {
  id: 9,
  chiave: "catania",
  luogo: "CATANIA",
  glsl: /* glsl */ `
vec3 roccia_catania(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido, bool G, bool K, bool W, bool Y, vec2 p, vec2 d, float r) {
  // il battito della lava: a ogni colpo un'onda di luce sale dai piedi alla testa
  float fase = t > 6.0 ? (t - ${T31}) / ${PASSO.toFixed(4)} : (t - ${T4}) / ${PASSO.toFixed(4)};
  float h = clamp((p.y + 16.0) / 17.0, 0.0, 1.0);
  float onda = exp(-fract(fase - h * 0.45) * 3.2);
  float pulsa = 0.55 + 0.75 * onda;
  float n = fbm2(p * 1.7);
  vec2 v = voronoi(p * 0.75 + 7.0);
  float crepa = smoothstep(0.05, 0.0, v.y + (vrum(p * 6.0) - 0.5) * 0.03);
  float pori = smoothstep(0.62, 0.82, vrum(p * 8.0 + 3.0));
  if (G) {
    // basalto grigio scuro con i pori e poche crepe rosse accese
    vec3 basalto = mix(vec3(0.07, 0.066, 0.064), vec3(0.15, 0.14, 0.135), n) * (1.0 - 0.6 * pori);
    float acc = crepa * (0.6 + 0.4 * vrum(p * 3.0 + t));
    luce = acc * 1.5 * pulsa;
    lucido = 0.2;
    gAltezza = (1.0 - crepa) * 0.07 - pori * 0.03;
    return mix(basalto, mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.38, 0.05), acc), acc);
  }
  if (K) {
    // ossidiana: vetro vulcanico nero lucido, con le onde della frattura
    float conc = sin(length(d - vec2(0.3, 0.25)) * 18.0 + cella.x * 2.0) * 0.5 + 0.5;
    gAltezza = conc * 0.008;
    lucido = 0.72;
    luce = 0.0;
    return vec3(0.014, 0.013, 0.016);
  }
  if (W) {
    // lava fusa, giallo vivo: occhi e sorriso
    float flusso = fbm2(p * 2.2 + vec2(0.0, -t * 0.8));
    vec3 c = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.82, 0.42), smoothstep(0.35, 0.65, flusso));
    luce = 1.35 * (0.8 + 0.4 * onda);
    lucido = 0.5;
    gAltezza = flusso * 0.03;
    return c;
  }
  if (Y) {
    // lava che scorre con le placche di crosta nera (scendono piano)
    vec2 vv = voronoi(p * 1.4 + vec2(0.0, t * 0.7));
    float placca = smoothstep(0.03, 0.13, vv.y + (vrum(p * 6.0) - 0.5) * 0.04);
    float brace = smoothstep(0.25, 0.75, fbm2(p * 2.0 + vec2(0.0, t * 0.5)));
    vec3 lava = mix(vec3(1.0, 0.36, 0.03), vec3(1.0, 0.66, 0.16), 0.5 * onda + 0.5 * smoothstep(0.08, 0.0, vv.y));
    vec3 crosta = mix(vec3(0.07, 0.035, 0.025), vec3(0.62, 0.08, 0.015), brace * (1.0 - smoothstep(0.0, 0.35, vv.x - 0.15)));
    luce = (1.0 - placca) * 1.5 * pulsa + placca * brace * 0.55 * pulsa;
    gAltezza = placca * 0.08;
    lucido = mix(0.55, 0.2, placca);
    return mix(lava, crosta, placca);
  }
  // guance: braci
  float braci = smoothstep(0.3, 0.7, fbm2(p * 5.0 + t * 0.4));
  luce = (0.6 + 0.5 * braci) * pulsa;
  gAltezza = braci * 0.03;
  return mix(vec3(0.55, 0.04, 0.02), vec3(1.0, 0.16, 0.04), braci);
}
vec3 faccia_catania(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  vec3 col = roccia_catania(uv, cella, parte, t, luce, lucido, G, K, W, Y, p, d, r);
  // la cenere dello sbuffo (solo durante Catania: nella griglia finale Bino è pulito)
  float tc = t - ${T_SBUFFO.toFixed(4)};
  if (tc > 0.06 && t < ${T_FINE_CENERE.toFixed(4)}) {
    float cresce = smoothstep(0.06, 0.34, tc);
    float alto = smoothstep(-11.0, 0.5, p.y);
    float sopra = smoothstep(0.3, 0.95, uv.y);
    float macchie = fbm2(p * 6.0 + 11.0) * 0.75 + vrum(p * 21.0) * 0.25;
    // la cenere si posa sulla roccia fredda (cornice, schermo); sulla lava accesa brucia: occhi e sorriso restano puliti
    float fredda = G || K ? 1.0 : 0.25;
    float soglia = cresce * fredda * (0.16 + 0.3 * alto + 0.3 * sopra * alto);
    float cenere = smoothstep(soglia, soglia - 0.06, macchie);
    col = mix(col, vec3(0.3, 0.285, 0.275) * (0.8 + 0.35 * vrum(p * 30.0)), cenere);
    luce *= 1.0 - 0.9 * cenere;
    lucido = mix(lucido, 0.04, cenere);
    gAltezza += cenere * 0.035;
  }
  return col;
}
`,
  Mondo: MondoCatania,
  posa: posaCatania,
  stile: {
    tono: "neutro",
    esposizione: 1.0,
    bloom: 0.55,
    sogliaBloom: 1.0,
    luce: 0.9,
    coloreLuce: "#9fb2ff",
    posLuce: [-18, 26, 24],
    controluce: 2.1,
    coloreControluce: "#ff5a22",
    ambiente: 0.22,
    bokeh: 1.0,
    giro: 0.05,
    // Bino un po' più in alto (i piedi sopra y 1300, la targhetta è salita) e la scossa dello sbuffo e delle bombe
    camera: (m) => {
      const k = scossaCatania(tsDi(m));
      return { centro: [Math.sin(m.f * 2.9) * 0.55 * k, CAM3.guardaY - ALZA + Math.cos(m.f * 3.7) * 0.45 * k, 0] };
    },
    sfondo: "#0a0204",
  },
  titolo: { fontFamily: bungee, fontSize: 104, color: "#ffcf3a", textShadow: "0 0 20px #ff5a14, 0 0 50px #ff2a00, 0 5px 0 #5a1000" },
  adesivo: "no, si dice arancinO",
};
