// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Venezia (versione 3, quarto giro): Bino di vetro di Murano vero, di tre quarti, davanti al Canal Grande all'ora blu.
// Il vetro si deve VEDERE: trasmissione piena, colori chiari e trasparenti (le luci del canale passano e si piegano dentro
// i cubetti), più scuri solo sui bordi spessi, riflessi interni, poca luce "dipinta". Cornice di rubino con qualche
// scaglia di foglia d'oro, corpo di cobalto con le murrine millefiori (fiorellini di vetro a cerchi), guance a murrina,
// lampadina d'ambra, occhi di lattimo. Il vetro è anche più spesso e disperde i colori (VetroVero in venezia/Canale.tsx).
// Il mondo è in venezia/Canale.tsx. Colpi (dalla scaletta): l'acqua sale sull'ingresso, un colpo dopo l'acqua alta
// arriva ai piedi di Bino (Bino fa un saltello e ricade nell'acqua), la gondola con il gondoliere passa dietro.
import { loadFont as carica } from "@remotion/google-fonts/CinzelDecorative";
import { PRELUDIO } from "./comune";
import type { Citta } from "./tipi";
import { cameraVenezia, GIRA_VENEZIA, MondoVenezia, POS_LUCE_VENEZIA, saltoVenezia } from "./venezia/Canale";

const { fontFamily: cinzelDec } = carica("normal", { weights: ["700"], subsets: ["latin"] });

export const VENEZIA: Citta = {
  id: 5,
  chiave: "venezia",
  luogo: "VENEZIA",
  glsl: /* glsl */ `
// una murrina millefiori: un fiorellino di vetro (petali tondi su un fondo colorato, cuore giallo), q centrato, raggio rr
vec3 venMurrina(vec2 q, float rr, float seme, out float dentro) {
  float d0 = length(q) / rr;
  float an = atan(q.y, q.x) + seme * 6.0;
  dentro = 1.0 - smoothstep(0.9, 1.0, d0);
  float k = floor(seme * 5.0);
  vec3 fondo = k < 1.0 ? vec3(0.1, 0.25, 0.85) : k < 2.0 ? vec3(0.85, 0.12, 0.2) : k < 3.0 ? vec3(0.05, 0.5, 0.35) : k < 4.0 ? vec3(0.45, 0.1, 0.6) : vec3(0.1, 0.25, 0.85);
  vec3 petalo = k < 1.0 ? vec3(1.0) : k < 2.0 ? vec3(1.0, 0.95, 0.6) : k < 3.0 ? vec3(1.0, 0.7, 0.85) : k < 4.0 ? vec3(1.0) : vec3(1.0, 0.6, 0.3);
  float np = 5.0 + floor(h1(vec2(seme, 2.0)) * 3.0);
  float profilo = 0.42 + 0.42 * pow(abs(cos(an * np * 0.5)), 0.6); // petali tondi
  float pet = 1.0 - smoothstep(profilo - 0.08, profilo, d0);
  vec3 c = fondo;
  c = mix(c, petalo, pet);
  c = mix(c, vec3(1.0, 0.82, 0.15), 1.0 - smoothstep(0.16, 0.22, d0));   // cuore giallo
  c = mix(c, vec3(0.98), smoothstep(0.86, 0.9, d0));                       // filo bianco intorno
  return c;
}
vec3 faccia_venezia(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  vec3 c;
  lucido = 1.0;
  // ogni cubetto è un blocchetto bombato: fa da lente e piega le luci che ha dietro
  float cupola = 1.0 - dot(d, d) * 3.2;
  gAltezza = 0.12 * cupola;
  // bollicine d'aria
  vec2 bq = uv * 3.0;
  vec2 bi = floor(bq);
  vec2 bo = vec2(h1(cella * 3.1 + bi), h1(cella * 7.3 + bi + 0.5)) - 0.5;
  float br = length(fract(bq) - 0.5 - bo * 0.5);
  float bolla = step(0.66, h1(cella + bi * 1.7)) * (1.0 - smoothstep(0.06, 0.1, br)) * smoothstep(0.02, 0.05, br);
  // riflessi interni: la luce che entra rimbalza sulle facce interne e accende il bordo opposto (in basso a destra),
  // più forte su alcuni cubetti che su altri (dipende da come cade la luce, non è un disegno uguale per tutti)
  float spigolo = 1.0 - smoothstep(0.0, 0.08, e);
  float lama = (1.0 - smoothstep(0.0, 0.16, min(1.0 - uv.x, uv.y))) * smoothstep(0.35, 0.9, h1(cella + 0.37));
  // foglia d'oro: poche scaglie, solo nella cornice
  vec2 vo = voronoi(p * 1.5 + 3.0);
  float foglia = smoothstep(0.64, 0.7, fbm2(p * 0.5 + 7.0)) * smoothstep(0.008, 0.025, vo.y);
  float luccica = pow(0.5 + 0.5 * sin(t * 5.0 + h1(floor(p * 1.5)) * 30.0), 6.0);
  vec3 oro = vec3(1.0, 0.64, 0.16) * (0.85 + 0.3 * vrum(p * 6.0));
  bool lampadina = Y && cella.y < 1.5;
  float spesso = smoothstep(0.08, 0.5, r); // al centro il vetro è sottile e chiaro, sui bordi spesso e carico
  if (G) {
    // ambra: miele chiaro al centro, più carico sui bordi spessi, con qualche scaglia di foglia d'oro
    c = mix(vec3(1.0, 0.88, 0.55), vec3(0.95, 0.45, 0.05), spesso);
    c = mix(c, oro, foglia);
    // un filo di luce diffusa dentro il vetro spesso (il vetro di Murano di sera "brilla" da dentro)
    luce = 0.16 + spigolo * 0.1 + lama * 0.3 + foglia * (0.2 + 0.7 * luccica);
  } else if (K) {
    // schermo: vetro fumé quasi nero (la faccia deve leggersi), con qualche riflesso
    c = vec3(0.03, 0.04, 0.09);
    luce = lama * 0.05;
  } else if (W) {
    c = vec3(0.97, 0.97, 0.95);
    luce = 0.9;
    lucido = 0.85;
    gAltezza = 0.05 * cupola;
  } else if (lampadina) {
    // la lampadina: rubino che brilla (l'unico rosso)
    c = mix(vec3(1.0, 0.35, 0.3), vec3(0.75, 0.04, 0.08), spesso);
    luce = 0.5 + lama * 0.3;
  } else if (Y) {
    // acquamare: vetro azzurro-verde chiaro e trasparente, con dentro qualche murrina millefiori (sfumata, sotto il vetro)
    c = mix(vec3(0.72, 1.0, 0.96), vec3(0.08, 0.6, 0.64), spesso);
    luce = 0.13 + spigolo * 0.1 + lama * 0.3;
    float s = h1(cella * 1.37 + 4.0);
    if (s > 0.66) {
      vec2 centro = vec2(0.5) + (vec2(h1(cella + 9.1), h1(cella + 3.3)) - 0.5) * 0.25;
      float dentro;
      vec3 mu = venMurrina(uv - centro, 0.24 + 0.12 * h1(cella + 6.6), h1(cella + 2.2), dentro);
      c = mix(c, mix(c, mu, 0.75), dentro);
      luce += dentro * 0.22;
    }
  } else {
    // guance: una murrina grande
    float dentro;
    c = venMurrina(d, 0.42, 0.1, dentro);
    c = mix(vec3(0.9, 0.2, 0.3), c, dentro);
    luce = 0.35 + dentro * 0.15;
  }
  c = mix(c, vec3(1.0), bolla * 0.45 * (K ? 0.4 : 1.0));
  luce += bolla * 0.2;
  return c;
}
`,
  Mondo: MondoVenezia,
  // di tre quarti; sull'acqua alta un saltello per non bagnarsi (ricade nell'acqua dopo 0,34 s, con lo spruzzo)
  posa: (m) => ({ giraY: GIRA_VENEZIA, y: saltoVenezia(m) }),
  stile: {
    vetro: 1.0,
    tono: "agx",
    esposizione: 1.05,
    bloom: 0.75,
    sogliaBloom: 1.0,
    // luce principale da dietro a sinistra (il vetro si accende in controluce, l'ombra viene verso di noi)
    luce: 2.2,
    coloreLuce: "#ffd2a0",
    posLuce: POS_LUCE_VENEZIA,
    controluce: 2.6,
    coloreControluce: "#ffc890",
    ambiente: 1.0,
    grana: 0.014,
    camera: cameraVenezia,
  },
  titolo: { fontFamily: cinzelDec, fontSize: 92, color: "#e9f4ff", letterSpacing: 4, textShadow: "0 0 22px #6fb6ff, 0 0 50px #2f7bff" },
};
