// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Lecce (03/12, colpi 14-16, 0,8 s): le luminarie del Salento. Bino è fatto di lampadine nei colori delle luminarie
// (bianco caldo, ambra, rosso, un po' di blu); dietro, una galleria di archi e rosoni di luce lungo una strada bagnata
// che in fondo apre sulla facciata di Santa Croce in pietra leccese, accesa e leggibile dal primo fotogramma.
// Sul colpo 14 scatta l'interruttore: l'antenna nel fotogramma del colpo, Bino tutto acceso in 0,11 s, gli archi dal
// centro verso i bordi entro 0,45 s; sul colpo 15 l'onda di luce corre dal centro verso i bordi.
// Nei lampi prima del drop è già tutto acceso. Il mondo è in lecce/Luminarie.tsx.
// La funzione faccia_lecce serve per la griglia finale (12 Bino piccoli).
import { loadFont as carica } from "@remotion/google-fonts/Monoton";
import { colpo, inColpi } from "../ancora";
import { PRELUDIO } from "./comune";
import { centroYLecce, MondoLecce } from "./lecce/Luminarie";
import { clamp, liscio, type Citta } from "./tipi";

const { fontFamily: monoton } = carica("normal", { weights: ["400"], subsets: ["latin"] });

export const LECCE: Citta = {
  id: 2,
  chiave: "lecce",
  luogo: "LECCE",
  binoProprio: true,
  glsl: /* glsl */ `
vec3 faccia_lecce(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  // Le lampadine nei colori delle luminarie, come nel video: cornice, mani e piedi bianco caldo, corpo ambra,
  // antenna e guance rosse, faccia bianca, un po' di blu negli angoli della cornice e nel bottone.
  // 2×2 lampadine accese per faccia: il pannello prende il colore della luce, le lampadine sono più chiare al centro,
  // il telaio è scuro. Colori chiari più un po' di luce propria: si legge accesa anche senza bagliore.
  // Le K sono lampadine spente, ambra scuro.
  bool antenna = cella.y < 1.5;
  bool blu = ((abs(cella.y - 3.0) < 0.5 || abs(cella.y - 10.0) < 0.5) && (abs(cella.x - 1.0) < 0.5 || abs(cella.x - 14.0) < 0.5))
    || (abs(cella.y - 12.0) < 0.5 && abs(cella.x - 6.0) < 0.5);
  vec3 l = blu ? vec3(0.25, 0.5, 1.0)
    : G ? vec3(1.0, 0.72, 0.36)
    : W ? vec3(1.0, 0.96, 0.88)
    : (Y && antenna) ? vec3(1.0, 0.12, 0.05)
    : Y ? vec3(1.0, 0.42, 0.04)
    : vec3(1.0, 0.1, 0.06);
  vec2 g2 = uv * 2.0;
  vec2 q = fract(g2) - 0.5;
  vec2 id = floor(g2);
  float rr = length(q);
  float bulbo = smoothstep(0.3, 0.22, rr);
  float nucleo = smoothstep(0.17, 0.05, rr);
  float fuga = smoothstep(0.0, 0.07, min(min(fract(g2.x), 1.0 - fract(g2.x)), min(fract(g2.y), 1.0 - fract(g2.y))));
  float telaio = 1.0 - smoothstep(0.03, 0.07, e);
  float j = h1(cella * 2.0 + id);
  // un inseguimento lento lungo le diagonali, come le luminarie vere
  float corre = 0.85 + 0.15 * sin(t * 6.0 - (cella.x + cella.y) * 0.9 + j);
  if (K) {
    lucido = 0.3;
    luce = 0.0;
    return vec3(0.02, 0.016, 0.01) + vec3(0.12, 0.085, 0.035) * bulbo + vec3(0.5, 0.47, 0.42) * telaio * 0.2;
  }
  vec3 c = mix(l * 0.4, mix(l, vec3(1.0), 0.5 * nucleo), bulbo);
  c *= mix(0.45, 1.0, fuga);
  c = mix(c, vec3(0.12, 0.1, 0.08), telaio * 0.7);
  lucido = 0.2;
  luce = (0.2 + 0.4 * bulbo + 0.5 * nucleo) * corre;
  return c;
}
`,
  Mondo: MondoLecce,
  stile: {
    luce: 0.14,
    riempimento: 0,
    coloreLuce: "#8ea4ff",
    posLuce: [-24, 30, 14],
    controluce: 0,
    ambiente: 0.05,
    bloom: 1.0,
    sogliaBloom: 0.6,
    bokeh: 1.2,
    rangeFuoco: 50,
    sfondo: "#020309",
    vignetta: 0.45,
    camera: (m) => {
      // camera alta: la galleria converge sopra la testa di Bino e sopra di lui c'è il rosone di Santa Croce;
      // il centro scende con lo zoom perché i piedi di Bino restino sopra la targhetta (y 1280)
      if (m.lampo) {
        const zoom = 0.8 + 0.02 * clamp(m.avanti);
        return { giro: 0.06 - 0.04 * clamp(m.avanti), alto: 0.15, zoom, centro: [0, centroYLecce(zoom), 0] };
      }
      // una spinta continua che si vede (circa +9% in 0,8 s) e un giro, più un piccolo colpo di camera a ogni colpo
      const e = liscio(m.avanti);
      const dt = m.t - colpo(Math.floor(inColpi(m.t)));
      const battito = dt >= 0 ? Math.exp(-dt / 0.09) : 0;
      const zoom = (0.8 + 0.07 * e) * (1 + 0.018 * battito);
      return { giro: 0.08 - 0.14 * e, alto: 0.15 - 0.02 * e, zoom, centro: [0, centroYLecce(zoom), 0] };
    },
  },
  titolo: { fontFamily: monoton, fontSize: 112, color: "#ffd27a", letterSpacing: 6, textShadow: "0 0 18px #ffb347, 0 0 50px #ff9a2a" },
};
