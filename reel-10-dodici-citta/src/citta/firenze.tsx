// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Firenze (05/12, colpi 23-25). Bino è fatto dei marmi veri del Duomo: bianco di Carrara venato, filetti di verde
// di Prato (lo schermo è di serpentino lucido), riquadri di rosa di Maremma, la palla dorata della lanterna come
// antenna. Sta su una terrazza di pietra serena sopra l'Oltrarno, all'ora d'oro: dietro la Cupola del Brunelleschi,
// il campanile di Giotto e la torre di Palazzo Vecchio sul mare di tetti; veli di foschia, pulviscolo nella luce;
// in primo piano i vasi con gli iris e i gerani. Sul colpo forte 21 uno stormo di piccioni esplode da sotto la
// terrazza e sale davanti alla Cupola, e Bino fa la faccia stupita.
import { loadFont as carica } from "@remotion/google-fonts/Cinzel";
import { CAM, colpo } from "../ancora";
import { PRELUDIO } from "./comune";
import { Campanile, Cupola, PalazzoVecchio } from "./firenze/Duomo";
import { CieloFirenze, Colline, SUOLO_CITTA, Tetti, Velo } from "./firenze/Paesaggio";
import { Colombi } from "./firenze/Colombi";
import { Terrazza } from "./firenze/Terrazza";
import { Pulviscolo, liscia } from "./firenze/Uccelli";
import { Vasi } from "./firenze/Vasi";
import type { Citta } from "./tipi";

const { fontFamily: cinzel } = carica("normal", { weights: ["700"], subsets: ["latin"] });

/** Il colpo forte di Firenze: i piccioni si alzano. */
const T_VOLO = colpo(21);
/** La camera guarda un po' più in basso del centro di Bino: i piedi restano sopra y 1300 (la targhetta è salita). */
const CENTRO: [number, number, number] = [0, CAM.guardaY - 1.45, 0];

// dove stanno i monumenti (unità del mondo; Bino è all'origine, il suolo della città è a y = -19)
const SCALA = 1.58; // unità per metro
const DUOMO: [number, number, number] = [34, SUOLO_CITTA, -570];
const CAMPANILE: [number, number, number] = [-49, SUOLO_CITTA, -518];
const PALAZZO: [number, number, number] = [-76, SUOLO_CITTA, -420];
const VUOTI = [
  { x: DUOMO[0], z: DUOMO[2], r: 62 },
  { x: DUOMO[0] - 55, z: DUOMO[2] - 12, r: 42 },
  { x: CAMPANILE[0], z: CAMPANILE[2], r: 16 },
  { x: PALAZZO[0], z: PALAZZO[2], r: 38 },
];

const MondoFirenze: Citta["Mondo"] = ({ m }) => {
  return (
    <>
      <fog attach="fog" args={["#efc597", 300, 1950]} />
      <hemisphereLight args={["#a9bde6", "#6b5038", 0.3]} />
      <CieloFirenze t={m.t} />
      <Colline />
      <Tetti vuoti={VUOTI} />
      <group position={DUOMO} scale={SCALA} rotation={[0, -0.3, 0]}>
        <Cupola uT={m.t} />
      </group>
      <group position={CAMPANILE} scale={SCALA * 1.12} rotation={[0, -0.3, 0]}>
        <Campanile />
      </group>
      <group position={PALAZZO} scale={SCALA * 0.82} rotation={[0, 0.2, 0]}>
        <PalazzoVecchio />
      </group>
      <Velo t={m.t} pos={[0, -30, -320]} dim={[900, 34]} colore="#f6d2a6" forza={0.5} seme={1} />
      <Velo t={m.t} pos={[0, -24, -680]} dim={[1400, 60]} colore="#f3c99c" forza={0.45} seme={4} />
      <Velo t={m.t} pos={[0, -10, -1050]} dim={[2000, 90]} colore="#f1c597" forza={0.55} seme={7} />
      <Terrazza />
      <Vasi t={m.t} />
      {/* nei lampi (anche nel ricapitolo finale) lo stormo non parte */}
      <Colombi t={m.t} tVolo={m.lampo ? 1e9 : T_VOLO} />
      <Pulviscolo t={m.t} n={140} min={[-26, -9, -5]} max={[26, 6, 22]} colore="#ffcf8a" forza={0.9} />
    </>
  );
};

export const FIRENZE: Citta = {
  id: 6,
  chiave: "firenze",
  luogo: "FIRENZE",
  glsl: /* glsl */ `
// marmi del Duomo (prefisso fi_ per non scontrarsi con le altre città)
vec3 fi_bianco(vec2 q) {
  float n = fbm2(q * 0.9 + 3.1);
  float t1 = abs(sin((q.x * 0.55 + q.y * 0.35) * 2.4 + fbm2(q * 0.7) * 6.5));
  float t2 = abs(sin((q.x * -0.25 + q.y * 0.8) * 3.3 + fbm2(q * 1.9 + 7.0) * 4.0));
  float vena = 1.0 - smoothstep(0.0, 0.07, t1);
  float vena2 = 1.0 - smoothstep(0.0, 0.03, t2);
  vec3 c = vec3(0.86, 0.83, 0.77) * (0.95 + 0.07 * n);
  return mix(c, vec3(0.48, 0.48, 0.5), vena * 0.32 + vena2 * 0.22);
}
vec3 fi_verde(vec2 q) {
  float n = fbm2(q * 2.2);
  vec2 v = voronoi(q * 2.6 + n);
  float crepa = 1.0 - smoothstep(0.0, 0.045, v.y);
  vec3 c = mix(vec3(0.008, 0.03, 0.018), vec3(0.03, 0.085, 0.05), n);
  return mix(c, vec3(0.16, 0.3, 0.2), crepa * 0.55);
}
vec3 fi_rosa(vec2 q) {
  float n = fbm2(q * 1.6 + 9.0);
  float vena = 1.0 - smoothstep(0.0, 0.06, abs(sin(q.x * 1.4 + q.y * 0.9 + n * 6.0)));
  vec3 c = mix(vec3(0.6, 0.27, 0.22), vec3(0.75, 0.4, 0.33), n);
  return mix(c, vec3(0.88, 0.75, 0.68), vena * 0.45);
}
float fi_rett(vec2 q, vec2 c, vec2 h) { vec2 d = abs(q - c) - h; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }

// sul colpo 24, mentre i piccioni volano via: occhi tondi e bocca a O
bool fi_uguale(float a, float b) { return abs(a - b) < 0.4; }
bool fi_stupito(vec2 c) {
  float x = c.x, y = c.y;
  bool o1 = (fi_uguale(y, 4.0) || fi_uguale(y, 6.0)) && (fi_uguale(x, 4.0) || fi_uguale(x, 5.0) || fi_uguale(x, 10.0) || fi_uguale(x, 11.0));
  bool o2 = fi_uguale(y, 5.0) && (fi_uguale(x, 3.0) || fi_uguale(x, 6.0) || fi_uguale(x, 9.0) || fi_uguale(x, 12.0));
  bool b = (fi_uguale(y, 8.0) || fi_uguale(y, 9.0)) && (fi_uguale(x, 7.0) || fi_uguale(x, 8.0));
  return o1 || o2 || b;
}

// verde di Prato più chiaro e venato (cornice, mani, piedi): si stacca dallo schermo, quasi nero
vec3 fi_prato(vec2 q) {
  float n = fbm2(q * 1.8 + 2.0);
  vec2 v = voronoi(q * 2.2 + n * 1.3);
  float vena = 1.0 - smoothstep(0.0, 0.05, v.y);
  vec3 c = mix(vec3(0.02, 0.075, 0.045), vec3(0.045, 0.14, 0.085), n);
  return mix(c, vec3(0.3, 0.45, 0.36), vena * 0.5);
}

vec3 faccia_firenze(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  lucido = 0.85;
  // fughe scure tra i cubetti (#1E2B22): la faccia si legge come un disegno, non come una scacchiera
  float fuga = 1.0 - smoothstep(0.05, 0.08, e);
  vec3 FUGA = vec3(0.013, 0.024, 0.016);
  bool schermo = cella.y > 3.5 && cella.y < 9.5 && cella.x > 1.5 && cella.x < 13.5 && !R(parte);
  // quali pixel dello schermo sono accesi: la faccia di sempre, o quella stupita sul colpo 24
  bool acceso = W && schermo;
  if (schermo && t > ${T_VOLO.toFixed(3)} && t < ${(T_VOLO + 0.6).toFixed(3)}) acceso = fi_stupito(cella);
  if (acceso) {
    // occhi e sorriso: marmo bianco pieno, che fa luce
    lucido = 0.6;
    luce = 0.55;
    return mix(vec3(1.0, 0.985, 0.95), FUGA, fuga * 0.8);
  }
  if (schermo) {
    // lo schermo: serpentino quasi nero, lucido
    lucido = 0.8;
    return mix(fi_verde(p) * 0.45, FUGA, fuga);
  }
  // antenna: la palla di rame dorato della lanterna
  if (Y && cella.y < 1.5) {
    float n = fbm2(p * 3.0);
    lucido = 0.95;
    luce = 0.12;
    return mix(mix(vec3(0.8, 0.5, 0.13), vec3(1.0, 0.76, 0.32), n), FUGA, fuga * 0.6);
  }
  // pancia: fasce bianche e verdi come i fianchi del Duomo, con una piccola rosetta rosa al centro
  if (cella.y > 10.5 && cella.y < 14.5 && cella.x > 2.5 && cella.x < 12.5) {
    bool verde = mod(cella.y, 2.0) < 0.5; // righe 12 e 14 verdi, 11 e 13 bianche
    vec3 c = verde ? fi_prato(p) : fi_bianco(p);
    vec2 dq = p - vec2(8.0, -12.0);
    float rr = length(dq);
    float aa = atan(dq.y, dq.x);
    float petali = 0.62 * (0.86 + 0.14 * cos(aa * 8.0));
    float rosa = 1.0 - smoothstep(petali - 0.02, petali + 0.02, rr);
    float anello = (1.0 - smoothstep(0.03, 0.05, abs(rr - 0.74)));
    float bottone = 1.0 - smoothstep(0.14, 0.17, rr);
    c = mix(c, fi_bianco(p * 2.0), anello);
    c = mix(c, fi_rosa(p * 1.4), rosa);
    c = mix(c, vec3(0.8, 0.52, 0.18), bottone);
    lucido = 0.85;
    return mix(c, FUGA, fuga * (1.0 - rosa) * (1.0 - anello));
  }
  if (R(parte)) { luce = 0.12; return mix(fi_rosa(p), FUGA, fuga * 0.7); }
  if (K) { lucido = 0.8; return mix(fi_verde(p) * 0.45, FUGA, fuga); }
  // cornice, mani e piedi: verde di Prato con un filetto bianco sottile a metà cornice
  vec3 c = fi_prato(p);
  if (cella.y > 2.5 && cella.y < 10.5) {
    float sd = fi_rett(p, vec2(8.0, -6.0), vec2(6.5, 3.5));
    float filetto = 1.0 - smoothstep(0.035, 0.05, abs(sd));
    c = mix(c, fi_bianco(p * 1.7) * 0.9, filetto);
  }
  return mix(c, FUGA, fuga);
}
`,
  Mondo: MondoFirenze,
  posa: (m) => {
    // sul colpo 24 Bino si gira un poco a guardare i piccioni che volano via
    const g = m.lampo ? 0 : liscia(T_VOLO, T_VOLO + 0.14, m.t);
    return { giraY: 0.16 * g };
  },
  stile: {
    tono: "aces",
    esposizione: 1.0,
    bloom: 0.5,
    sogliaBloom: 0.88,
    vignetta: 0.38,
    grana: 0.014,
    bokeh: 2.4,
    rangeFuoco: 18,
    luce: 4.6,
    coloreLuce: "#ffbb7a",
    posLuce: [-42, 20, 20],
    controluce: 2.3,
    coloreControluce: "#ffcf96",
    ambiente: 0.16,
    sfondo: "#efc597",
    giro: 0.035,
    alto: 0.065,
    // nel modo "dopo" la camera gira da sinistra verso destra e si avvicina (circa 300 px di parallasse sulla Cupola)
    camera: (m) => {
      if (m.lampo) return { centro: CENTRO };
      const e = 0.5 * m.avanti + 0.5 * liscia(0, 1, m.avanti);
      return { giro: -0.075 + 0.12 * e, zoom: 0.78 + 0.1 * e, centro: CENTRO };
    },
  },
  titolo: { fontFamily: cinzel, fontSize: 104, color: "#ffffff", letterSpacing: 8, textShadow: "3px 3px 0 #0f4a34, -3px 3px 0 #0f4a34, 3px -3px 0 #0f4a34, -3px -3px 0 #0f4a34, 0 6px 0 #0f4a34" },
};
