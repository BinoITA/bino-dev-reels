// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Milano (versione 3, quarto giro): Bino è tutto un tabellone delle partenze. Ogni cubetto è una paletta nera a ribalta
// (cassa, taglio orizzontale, perni); la faccia è fatta di palette bianche, la pancia è un display piatto con le lettere
// gialle grandi. Le lettere sono disegnate nello shader con un carattere a tratti (stile tabellone di stazione): restano
// dritte e nette a qualsiasi grandezza (l'atlante di lettere ingrandito tremolava). Dietro: il Duomo (milano/Duomo.tsx).
// La battuta:
//   ingresso (colpo 26, con le palette)  faccia contenta, sulla pancia ROMA / 18:45
//   colpo forte 28                       tutte le palette scattano (prima la pancia, poi la faccia, in 0,15 s):
//                                        sulla pancia RITARDO enorme (lettere di circa 115 px), faccia seccata "- -"
//   fino al colpo 29                     RITARDO e la faccia seccata restano fermi e leggibili (Palermo entra con un taglio)
// Nei lampi prima del drop: faccia contenta e ROMA / 18:45. Nel ricapitolo finale (lampi dopo il colpo 40): RITARDO.
import { CAM, colpo } from "../ancora";
import { PRELUDIO } from "./comune";
import { MondoMilano } from "./milano/Duomo";
import { clamp, type Citta } from "./tipi";

const T28 = colpo(28);
const DURATA = 0.08; // una paletta che cade: 2-3 fotogrammi
export const GIRA_MILANO = 0.33; // Bino di tre quarti (19°)

/** La pancia (display): righe 11-14, colonne 3-12. */
const ePancia = (r: number, c: number) => r >= 11 && r <= 14 && c >= 3 && c <= 12;
/** Quando scatta ogni paletta dopo il colpo 28: prima la pancia, poi un'onda veloce verso l'alto e il basso. */
const ritardo = (r: number, c: number) => (ePancia(r, c) ? 0.004 * (r - 11) + 0.002 * ((c * 7) % 5) : 0.006 * Math.abs(r - 12.5) + 0.002 * ((c * 7) % 5));
/** Quanto è girata la paletta (radianti): mezzo giro sul colpo 28, accelera e si ferma di colpo (clac). */
const giro = (t: number, r: number, c: number) => {
  const p = clamp((t - T28 - ritardo(r, c)) / DURATA);
  return Math.PI * p * p;
};

/** Il carattere del tabellone: lettere a tratti dritti con gli angoli smussati, in un riquadro 0,6 x 1 (y in su). */
const CARATTERE = /* glsl */ `
float milSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
#define S(a, b) d = min(d, milSeg(p, a, b))
float milGlifo(vec2 p, int g) {
  float d = 1e3;
  if (g == 0) { // R
    S(vec2(0.06, 0.0), vec2(0.06, 1.0)); S(vec2(0.06, 1.0), vec2(0.42, 1.0)); S(vec2(0.42, 1.0), vec2(0.54, 0.88));
    S(vec2(0.54, 0.88), vec2(0.54, 0.64)); S(vec2(0.54, 0.64), vec2(0.42, 0.52)); S(vec2(0.42, 0.52), vec2(0.06, 0.52));
    S(vec2(0.3, 0.52), vec2(0.54, 0.0));
  } else if (g == 1) { // I
    S(vec2(0.3, 0.0), vec2(0.3, 1.0));
  } else if (g == 2) { // T
    S(vec2(0.02, 1.0), vec2(0.58, 1.0)); S(vec2(0.3, 1.0), vec2(0.3, 0.0));
  } else if (g == 3) { // A
    S(vec2(0.05, 0.0), vec2(0.05, 0.78)); S(vec2(0.05, 0.78), vec2(0.24, 1.0)); S(vec2(0.24, 1.0), vec2(0.36, 1.0));
    S(vec2(0.36, 1.0), vec2(0.55, 0.78)); S(vec2(0.55, 0.78), vec2(0.55, 0.0)); S(vec2(0.05, 0.42), vec2(0.55, 0.42));
  } else if (g == 4) { // D
    S(vec2(0.06, 0.0), vec2(0.38, 0.0)); S(vec2(0.38, 0.0), vec2(0.54, 0.16)); S(vec2(0.54, 0.16), vec2(0.54, 0.84));
    S(vec2(0.54, 0.84), vec2(0.38, 1.0)); S(vec2(0.38, 1.0), vec2(0.06, 1.0)); S(vec2(0.06, 1.0), vec2(0.06, 0.0));
  } else if (g == 5) { // O
    S(vec2(0.18, 0.0), vec2(0.42, 0.0)); S(vec2(0.42, 0.0), vec2(0.54, 0.12)); S(vec2(0.54, 0.12), vec2(0.54, 0.88));
    S(vec2(0.54, 0.88), vec2(0.42, 1.0)); S(vec2(0.42, 1.0), vec2(0.18, 1.0)); S(vec2(0.18, 1.0), vec2(0.06, 0.88));
    S(vec2(0.06, 0.88), vec2(0.06, 0.12)); S(vec2(0.06, 0.12), vec2(0.18, 0.0));
  } else if (g == 6) { // M
    S(vec2(0.04, 0.0), vec2(0.04, 1.0)); S(vec2(0.04, 1.0), vec2(0.3, 0.48)); S(vec2(0.3, 0.48), vec2(0.56, 1.0));
    S(vec2(0.56, 1.0), vec2(0.56, 0.0));
  } else if (g == 7) { // 1
    S(vec2(0.12, 0.8), vec2(0.36, 1.0)); S(vec2(0.36, 1.0), vec2(0.36, 0.0));
  } else if (g == 8) { // 8
    S(vec2(0.16, 0.0), vec2(0.44, 0.0)); S(vec2(0.44, 0.0), vec2(0.55, 0.11)); S(vec2(0.55, 0.11), vec2(0.55, 0.42));
    S(vec2(0.55, 0.42), vec2(0.45, 0.52)); S(vec2(0.45, 0.52), vec2(0.15, 0.52)); S(vec2(0.15, 0.52), vec2(0.05, 0.42));
    S(vec2(0.05, 0.42), vec2(0.05, 0.11)); S(vec2(0.05, 0.11), vec2(0.16, 0.0));
    S(vec2(0.15, 0.52), vec2(0.08, 0.6)); S(vec2(0.08, 0.6), vec2(0.08, 0.9)); S(vec2(0.08, 0.9), vec2(0.18, 1.0));
    S(vec2(0.18, 1.0), vec2(0.42, 1.0)); S(vec2(0.42, 1.0), vec2(0.52, 0.9)); S(vec2(0.52, 0.9), vec2(0.52, 0.6));
    S(vec2(0.52, 0.6), vec2(0.45, 0.52));
  } else if (g == 9) { // 4
    S(vec2(0.44, 0.0), vec2(0.44, 1.0)); S(vec2(0.44, 1.0), vec2(0.04, 0.34)); S(vec2(0.04, 0.34), vec2(0.58, 0.34));
  } else if (g == 10) { // 5
    S(vec2(0.54, 1.0), vec2(0.08, 1.0)); S(vec2(0.08, 1.0), vec2(0.08, 0.56)); S(vec2(0.08, 0.56), vec2(0.42, 0.56));
    S(vec2(0.42, 0.56), vec2(0.54, 0.44)); S(vec2(0.54, 0.44), vec2(0.54, 0.12)); S(vec2(0.54, 0.12), vec2(0.42, 0.0));
    S(vec2(0.42, 0.0), vec2(0.06, 0.0));
  } else { // :
    d = min(length(p - vec2(0.3, 0.25)), length(p - vec2(0.3, 0.75))) - 0.02;
  }
  return d;
}
#undef S
`;

// le parole, come indici del carattere: R I T A D O M 1 8 4 5 :
const GLIFO: Record<string, number> = { R: 0, I: 1, T: 2, A: 3, D: 4, O: 5, M: 6, "1": 7, "8": 8, "4": 9, "5": 10, ":": 11 };
const arr = (nome: string, s: string) => `const int ${nome}[${s.length}] = int[${s.length}](${[...s].map((ch) => GLIFO[ch]).join(", ")});`;

export const MILANO: Citta = {
  id: 8,
  chiave: "milano",
  luogo: "MILANO",
  glsl: /* glsl */ `
const float MIL_T28 = ${T28.toFixed(4)};
const float MIL_DUR = ${DURATA.toFixed(3)};
${arr("MIL_ROMA", "ROMA")}
${arr("MIL_ORA", "18:45")}
${arr("MIL_RIT", "RITARDO")}
${CARATTERE}
float milRitardo(float r, float c) {
  bool pancia = r > 10.5 && r < 14.5 && c > 2.5 && c < 12.5;
  return pancia ? 0.004 * (r - 11.0) + 0.002 * mod(c * 7.0, 5.0) : 0.006 * abs(r - 12.5) + 0.002 * mod(c * 7.0, 5.0);
}
// distanza (in unità di cubetto) dalla parola scritta nella pancia. P: x 0-10, y 0-4 dal basso.
// x0 = inizio della prima casella, passo = larghezza di una casella, lg = larghezza della lettera, y0 e H = base e altezza
float milDistanza(vec2 P, float x0, float passo, float lg, float y0, float H, int n, int quale) {
  float k = floor((P.x - x0) / passo);
  if (k < 0.0 || k > float(n - 1)) return 1e3;
  vec2 q = vec2((P.x - x0 - k * passo - (passo - lg) * 0.5) / lg * 0.6, (P.y - y0) / H);
  int i = int(k);
  int g = quale == 0 ? MIL_ROMA[min(i, 3)] : quale == 1 ? MIL_ORA[min(i, 4)] : MIL_RIT[min(i, 6)];
  return milGlifo(q, g) * H;
}
vec3 faccia_milano(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  float riga = cella.y;
  float col = cella.x;
  bool pancia = riga > 10.5 && riga < 14.5 && col > 2.5 && col < 12.5;
  bool schermo = riga > 3.5 && riga < 9.5 && col > 1.5 && col < 13.5;
  bool lampada = riga < 1.5 && col > 6.5 && col < 8.5;
  // dopo il colpo 28 (quando la paletta è a metà giro) cambia tutto; dopo il giro si vede il retro del cubetto,
  // quindi da qui in poi si decide tutto da riga e colonna, non dalla parte
  bool dopo = t > MIL_T28 + milRitardo(riga, col) + 0.7071 * MIL_DUR;
  // i fianchi dei cubetti sono la cassa nera della paletta (si vedono perché Bino è di tre quarti)
  if (abs(vNorObj.z) < 0.6) {
    lucido = 0.45;
    return vec3(0.022) + vec3(0.05) * (1.0 - smoothstep(0.0, 0.08, min(uv.y, 1.0 - uv.y)));
  }
  vec3 nero = vec3(0.03) * (0.9 + 0.2 * vrum(uv * vec2(3.0, 9.0) + cella * 3.7));
  lucido = 0.55;
  if (pancia) {
    // il display: piatto, nero uniforme, fessure sottili, lettere gialle dritte che passano sopra più palette
    vec2 P = vec2(col - 3.0 + uv.x, 14.0 - riga + uv.y);
    float dd;
    float w;
    if (!dopo) {
      float d1 = milDistanza(P, 0.4, 2.3, 1.2, 2.2, 1.6, 4, 0);
      float d2 = milDistanza(P, 0.2, 1.92, 1.08, 0.18, 1.6, 5, 1);
      dd = min(d1, d2);
      w = 0.09 * 1.6;
    } else {
      dd = milDistanza(P, 0.0, 10.0 / 7.0, 1.3, 0.72, 2.56, 7, 2);
      w = 0.078 * 2.56;
    }
    float aa = fwidth(dd) * 0.9 + 0.004;
    float segno = 1.0 - smoothstep(w - aa, w + aa, dd);
    vec3 c = mix(vec3(0.025), vec3(1.0, 0.8, 0.14), segno);
    luce = segno * 0.5;
    float fessura = smoothstep(0.006, 0.02, e);
    c = mix(vec3(0.006), c, mix(1.0, fessura, 0.85 * (1.0 - segno)));
    gAltezza = 0.0;
    return c;
  }
  float segno = 0.0;
  vec3 colSegno = vec3(0.95, 0.94, 0.9);
  if (schermo) {
    // la faccia: contenta prima, seccata "- -" dopo
    bool bianco;
    if (!dopo) bianco = W;
    else bianco = (riga > 5.5 && riga < 6.5 && ((col > 2.5 && col < 6.5) || (col > 8.5 && col < 12.5))) || (riga > 8.5 && col > 6.5 && col < 10.5);
    segno = bianco ? 1.0 : 0.0;
    if (!dopo && R(parte)) { segno = 1.0; colSegno = vec3(0.92, 0.15, 0.12); }
  } else if (lampada) {
    segno = 1.0;
    colSegno = vec3(1.0, 0.78, 0.12);
    luce = 0.2;
  }
  // la paletta: metà alta un filo più chiara, metà bassa più scura (prende la luce di sbieco)
  bool sopra = uv.y > 0.5;
  vec3 c = mix(nero, colSegno, segno) * (sopra ? 1.06 : 0.86);
  float filo = (1.0 - smoothstep(0.0, 0.035, uv.y - 0.5)) * step(0.5, uv.y);
  c += vec3(0.14) * filo;
  float carta = smoothstep(0.03, 0.065, e);
  float taglio = smoothstep(0.006, 0.018, abs(uv.y - 0.5));
  float perno = 1.0 - smoothstep(0.022, 0.034, length(vec2(min(uv.x, 1.0 - uv.x) - 0.03, uv.y - 0.5)));
  // il bordo di alluminio della cassa: disegna la sagoma di Bino anche sul fondo scuro
  float alluminio = (1.0 - smoothstep(0.0, 0.025, e)) * 0.5;
  c = mix(vec3(0.012), c, carta * taglio);
  c = mix(c, vec3(0.5, 0.52, 0.56), alluminio);
  c = mix(c, vec3(0.45), perno * 0.7);
  gAltezza = 0.025 * carta - 0.02 * (1.0 - taglio);
  return c;
}
`,
  Mondo: MondoMilano,
  posa: (m) => (m.lampo ? { giraY: GIRA_MILANO } : { giraY: GIRA_MILANO, perCella: (r, c, _p, o) => (o.rotation.x += giro(m.t, r, c)) }),
  stile: {
    tono: "neutro",
    esposizione: 1.0,
    bloom: 0.6,
    sogliaBloom: 0.95,
    luce: 2.6,
    coloreLuce: "#fff1de",
    posLuce: [-6, 18, 30],
    controluce: 2.4,
    coloreControluce: "#a9c2ff",
    ambiente: 0.6,
    grana: 0.014,
    bokeh: 3.0,
    giro: 0.045,
    zoom: [0.8, 0.85],
    // il centro guardato più in basso: Bino sale sullo schermo (piedi sopra y 1300, sopra la targhetta), il fondo resta
    camera: () => ({ centro: [0, CAM.guardaY - 1.3, 0] }),
  },
  titolo: { fontFamily: "Arial", fontSize: 92, color: "#ffffff" },
};
