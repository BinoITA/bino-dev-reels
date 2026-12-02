// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Pisa (12/12, colpi 37-40, l'ultima città prima della griglia). Bino è di marmo bianco come la Torre: il corpo è
// fatto di loggette ad archetto vere (il vano rientra ed è in ombra, le colonnine sono tonde), la cornice ha le fasce
// grigie del Duomo, lo schermo è marmo verde scuro lucidato, la lampadina è la cella campanaria con la campana.
// Dietro: il prato dei Miracoli all'ora d'oro, la Torre che pende, un pezzo del Duomo. Il colpo di scena (coreografia.ts):
// sul 37 entra già storto e si mette parallelo alla Torre, sul 38 oscilla, sul 39 crolla e lo regge un turista nella
// posa più famosa di Pisa ("reggo la Torre").
import { loadFont as carica } from "@remotion/google-fonts/Cinzel";
import { PRELUDIO } from "./comune";
import { CAM3 } from "./Palco";
import { inclinazione, X_BINO } from "./pisa/coreografia";
import { MondoPisa } from "./pisa/Mondo";
import type { Citta } from "./tipi";

const { fontFamily: cinzel } = carica("normal", { weights: ["700"], subsets: ["latin"] });

export const PISA: Citta = {
  id: 13,
  chiave: "pisa",
  luogo: "PISA",
  glsl: /* glsl */ `
// una loggetta su una faccia: arco a tutto sesto su due colonnine. profondo = quanto rientra il vano (0,08 aperta,
// 0,02 arcata cieca); campana = 1 per la cella campanaria. Scrive il rilievo in gAltezza.
vec3 loggia_pi(vec2 uv, vec3 marmo, float profondo, float campana) {
  vec2 d = uv - 0.5;
  float ax = abs(d.x);
  float semi = 0.25;
  float imposta = 0.04;
  float base = -0.33;
  float ra = length(vec2(d.x, d.y - imposta));
  float arco = imposta + sqrt(max(semi * semi - d.x * d.x, 0.0));
  float dentro = step(ax, semi) * step(base, d.y) * step(d.y, arco);
  float colonna = step(semi, ax) * step(ax, semi + 0.085) * step(base, d.y) * step(d.y, imposta);
  float capitello = step(semi - 0.02, ax) * step(ax, semi + 0.11) * step(abs(d.y - imposta + 0.02), 0.03);
  float archivolto = step(semi, ra) * step(ra, semi + 0.065) * step(imposta, d.y);
  float davanzale = step(d.y, base) * step(base - 0.07, d.y);
  float cornice = step(0.41, d.y);
  float h = -profondo * dentro;
  h += 0.035 * colonna * cos((ax - semi - 0.0425) / 0.0425 * 1.3);
  h += 0.02 * archivolto + 0.025 * capitello + 0.025 * davanzale + 0.025 * cornice;
  gAltezza = h;
  vec3 c = marmo;
  c *= 1.0 + 0.06 * colonna + 0.05 * capitello;
  // il vano è in ombra: più buio in alto, sotto l'arco; colore dell'ombra azzurrino
  float buio = mix(0.42, 0.16, smoothstep(base, arco, d.y));
  vec3 ombra = marmo * vec3(0.62, 0.7, 0.86) * buio;
  c = mix(c, profondo > 0.05 ? ombra : marmo * 0.82, dentro);
  // filo d'ombra sotto l'archivolto e sopra il davanzale
  c *= 1.0 - 0.25 * step(arco - 0.03, d.y) * step(d.y, arco) * step(ax, semi);
  if (campana > 0.5) {
    // la campana di bronzo appesa nel vano
    float y = d.y + 0.02;
    float largo = mix(0.07, 0.17, smoothstep(0.16, -0.2, y));
    float bronzo = step(ax, largo) * step(-0.22, y) * step(y, 0.17);
    vec3 b = vec3(0.5, 0.33, 0.12) * (0.75 + 0.5 * smoothstep(0.0, -largo, d.x));
    c = mix(c, b, bronzo);
    gAltezza += 0.05 * bronzo * (1.0 - ax / max(largo, 0.01));
  }
  return c;
}

vec3 faccia_pisa(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  float riga = cella.y;
  float v1 = fbm2(p * 0.9 + 3.0);
  float vena = smoothstep(0.035, 0.0, abs(fbm2(p * vec2(1.1, 0.6) + vec2(v1 * 2.4, 1.0)) - 0.5));
  vec3 marmo = vec3(0.92, 0.89, 0.82) * (0.93 + 0.1 * v1) * (1.0 - 0.3 * vena);
  if (K) {
    // marmo verde scuro di Prato, lucidato: lo schermo, le braccia e le gambe
    lucido = 0.72;
    return vec3(0.012, 0.03, 0.026) * (0.8 + 0.5 * v1) + vec3(0.035, 0.05, 0.045) * vena;
  }
  if (W) {
    // occhi e sorriso: marmo statuario, il più bianco, appena bombato
    lucido = 0.78;
    gAltezza = 0.045 * smoothstep(0.0, 0.22, e);
    return vec3(1.0, 0.99, 0.96) * (0.96 + 0.04 * v1);
  }
  if (R(parte)) {
    // guance di rosso di Verona
    lucido = 0.85;
    gAltezza = 0.03 * smoothstep(0.0, 0.2, e);
    return vec3(0.7, 0.17, 0.12) * (0.8 + 0.4 * v1) + vec3(0.2, 0.1, 0.08) * vena;
  }
  lucido = 0.5;
  if (G) {
    // cornice, mani e piedi: due archetti ciechi e le fasce grigie del Duomo sopra e sotto
    vec2 u2 = vec2(fract(uv.x * 2.0), uv.y * 1.35 - 0.12);
    vec3 c = loggia_pi(u2, marmo, 0.02, 0.0);
    float fascia = step(uv.y, 0.12) + step(0.88, uv.y);
    c = mix(c, vec3(0.3, 0.33, 0.33) * (0.85 + 0.3 * v1), fascia);
    gAltezza += 0.02 * fascia;
    return c;
  }
  // corpo e lampadina: loggette aperte; la lampadina è la cella campanaria con la campana
  return loggia_pi(uv, marmo, 0.085, riga < 1.5 ? 1.0 : 0.0);
}
`,
  Mondo: MondoPisa,
  stile: {
    // ora d'oro: sole basso da sinistra (la stessa direzione di SOLE in pisa/glsl.ts), controluce caldo sul bordo
    luce: 3.1,
    coloreLuce: "#ffcd94",
    posLuce: [-27, 11.4, 14.6],
    controluce: 2.4,
    coloreControluce: "#ffe6c2",
    ambiente: 0.26,
    riempimento: 0.22,
    bokeh: 1.3,
    rangeFuoco: 16,
    bloom: 0.55,
    sogliaBloom: 0.9,
    vignetta: 0.42,
    giro: 0.05,
    // camera bassa, dal prato: la Torre incombe (le altre città sono quasi tutte frontali)
    alto: -0.07,
    zoom: [0.76, 0.8],
    // la camera guarda un po' più in basso: Bino sale sullo schermo e i piedi restano sopra la targhetta
    camera: () => ({ centro: [0, CAM3.guardaY - 1.7, 0] }),
  },
  // il nome pende come Bino e la Torre (verso sinistra)
  titolo: { fontFamily: cinzel, fontSize: 136, color: "#ffffff", letterSpacing: 10, textShadow: "0 6px 0 #3e4a57, 0 0 26px rgba(10,30,60,0.45)", transform: "rotate(-9deg)" },
  // il colpo di scena dei tre colpi (vedi pisa/coreografia.ts)
  posa: (m) => ({ inclina: inclinazione(m), x: X_BINO }),
};
