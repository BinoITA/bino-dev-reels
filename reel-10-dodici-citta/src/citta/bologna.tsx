// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Bologna (11/12, colpi 35-37, colpo forte sul 36). Bino è una fetta di mortadella appena tagliata: carne rosa lucida,
// quadretti di grasso bianco, pistacchi verdi e qualche grano di pepe; lo schermo è scuro e gli occhi e il sorriso sono
// di grasso. È girato di tre quarti, verso la fetta gigante che cade sul colpo 36 e gli atterra accanto.
// Dietro: una strada con i portici che finisce sulle Due Torri, all'ora blu, con un raggio di sole che prende Bino.
import { loadFont as carica } from "@remotion/google-fonts/AlfaSlabOne";
import { colpo } from "../ancora";
import { MondoBologna } from "./bologna/Mondo";
import { GLSL_MORTADELLA } from "./bologna/mortadella";
import { PRELUDIO } from "./comune";
import { CAM3 } from "./Palco";
import { liscio, type Citta } from "./tipi";

const { fontFamily: alfa } = carica("normal", { weights: ["400"], subsets: ["latin"] });

/** Le celle dei due cuori (stessa forma di cuore_bo nello shader). */
const CUORE = ["0 1 0 1 0", "1 1 1 1 1", "0 1 1 1 0", "0 0 1 0 0"].map((r) => r.split(" ").map(Number));
const nelCuore = (r: number, c: number) => {
  const cc = c < 7.5 ? c - 2 : c - 9;
  const rr = r - 4;
  return rr >= 0 && rr < 4 && cc >= 0 && cc < 5 && CUORE[rr][cc] === 1;
};

export const BOLOGNA: Citta = {
  id: 15,
  chiave: "bologna",
  luogo: "BOLOGNA",
  glsl: /* glsl */ `
${GLSL_MORTADELLA}

// il riflesso della fetta appena tagliata: una striscia di luce che attraversa Bino in diagonale,
// a metà del primo colpo dopo il drop (t = 14,29 s) e nel lampo (t = 2,917 s: 13 periodi prima)
float lucentezza_bo(vec2 p, float t) {
  float fase = fract((t - 14.29) / 0.8748 + 0.5) - 0.5;
  float s = p.x * 0.8 - p.y * 0.55 - (6.6 + fase * 56.0);
  return exp(-s * s * 0.12);
}

// gli occhi a cuore: due cuori 5×4 sullo schermo (colonne 2-6 e 9-13, righe 4-7) al posto degli occhi ad arco
float cuore_bo(vec2 cella) {
  float c = floor(cella.x + 0.5), r = floor(cella.y + 0.5);
  float cc = c < 7.5 ? c - 2.0 : c - 9.0;
  float rr = r - 4.0;
  if (cc < -0.5 || cc > 4.5 || rr < -0.5 || rr > 3.5) return 0.0;
  if (rr < 0.5) return (abs(cc - 1.0) < 0.5 || abs(cc - 3.0) < 0.5) ? 1.0 : 0.0;
  if (rr < 1.5) return 1.0;
  if (rr < 2.5) return (cc > 0.5 && cc < 3.5) ? 1.0 : 0.0;
  return abs(cc - 2.0) < 0.5 ? 1.0 : 0.0;
}
// quando ha gli occhi a cuore: dall'atterraggio della fetta (colpo 36, 14,49 s) in poi (nel lampo prima del drop no: non si rovina la battuta)
bool cuori_bo(float t) { return t > 14.47; }

vec3 faccia_bologna(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  float riga = cella.y;
  // Bino vede la fetta: gli occhi diventano due cuori rossi (gli occhi ad arco di prima si spengono)
  if (cuori_bo(t) && (K || W) && riga > 3.5 && riga < 7.5) {
    if (cuore_bo(cella) > 0.5) {
      lucido = 0.9;
      luce = 0.35;
      gAltezza = 0.05 * smoothstep(0.0, 0.22, e);
      return vec3(1.0, 0.06, 0.14) * (0.9 + 0.2 * smoothstep(0.5, 0.0, r));
    }
    if (W) return vec3(0.05, 0.008, 0.012);
  }
  float grana = vrum(p * 24.0);
  float macchie = fbm2(p * 1.2 + 4.0);

  // pistacchio intero per la lampadina dell'antenna e per il bottone sulla pancia
  bool pistacchioIntero = (Y && riga < 1.5) || (G && riga > 11.5 && riga < 12.5);
  if (pistacchioIntero) {
    // il gheriglio: verde acceso, più chiaro al centro, con la pellicina viola solo sui bordi
    float buccia = smoothstep(0.5, 0.7, vrum(p * 4.0 + 1.3)) * smoothstep(0.16, 0.04, e);
    vec3 v = mix(vec3(0.1, 0.34, 0.02), vec3(0.44, 0.68, 0.1), smoothstep(0.02, 0.3, e) * (0.75 + 0.25 * vrum(p * 7.0)));
    v = mix(v, vec3(0.3, 0.06, 0.1), buccia);
    lucido = 0.55;
    gAltezza = 0.03 * smoothstep(0.0, 0.25, e) + 0.01 * vrum(p * 14.0);
    return v;
  }
  if (K) {
    // lo schermo e le braccia: carne stagionata scura, lucida, appena venata
    float vena = smoothstep(0.03, 0.0, abs(fbm2(p * 2.2 + 9.0) - 0.5));
    lucido = 0.86;
    gAltezza = 0.004 * grana;
    return vec3(0.05, 0.008, 0.012) * (0.85 + 0.3 * macchie) + vec3(0.04, 0.012, 0.014) * vena;
  }
  if (W) {
    // occhi e sorriso: grasso bianco, gonfio e lucido
    lucido = 0.86;
    luce = 0.06 + lucentezza_bo(p, t) * 0.25;
    gAltezza = 0.05 * smoothstep(0.0, 0.22, e) + 0.004 * vrum(p * 40.0);
    return vec3(0.97, 0.9, 0.82) * (0.94 + 0.06 * vrum(p * 30.0));
  }
  if (R(parte)) {
    lucido = 0.72;
    gAltezza = 0.02 * smoothstep(0.0, 0.25, e);
    return vec3(0.95, 0.16, 0.24) * (0.9 + 0.12 * grana);
  }

  // la carne con il grasso e i pistacchi; la cornice, le mani e i piedi sono più scuri, come il bordo della fetta
  float h, grasso;
  vec3 c = mortadella_bo(p, G ? 1.0 : 0.0, h, grasso);
  gAltezza = h;
  lucido = 0.72 + 0.12 * grasso;
  luce = 0.05 * grasso + 0.02; // il grasso è un po' traslucido, la carne appena
  float lu = lucentezza_bo(p, t);
  c = mix(c, vec3(1.0, 0.9, 0.88), lu * 0.22);
  luce += lu * 0.25;
  return c;
}
`,
  Mondo: MondoBologna,
  stile: {
    luce: 2.9,
    coloreLuce: "#ffd6b0",
    posLuce: [-26, 12, 19],
    controluce: 1.7,
    coloreControluce: "#9db8ff",
    ambiente: 0.26,
    bloom: 0.7,
    sogliaBloom: 0.9,
    bokeh: 2.0,
    vignetta: 0.45,
    giro: 0.07,
    alto: 0.13, // un po' più dall'alto delle altre città: si guarda giù nella strada coi portici
    zoom: [0.8, 0.86],
    // la camera guarda un po' più in basso: Bino sale sullo schermo e i piedi restano sopra la targhetta
    camera: () => ({ centro: [0, CAM3.guardaY - 1.5, 0] }),
  },
  // la reazione: mentre la fetta cade Bino si gira di tre quarti verso di lei; quando atterra (colpo 36) gli vengono
  // gli occhi a cuore, che battono a ogni colpo. Nei lampi è già girato e innamorato.
  posa: (m) => {
    const t36 = colpo(36);
    // nei lampi prima del drop niente battuta (non si rovina): Bino normale, senza fetta e senza cuori
    const primaDelDrop = m.lampo && m.t < colpo(8);
    const gira = primaDelDrop ? 0 : m.lampo ? 1 : liscio((m.t - (t36 - 0.34)) / 0.2);
    const innamorato = (m.lampo && !primaDelDrop) || m.t >= t36 - 0.01;
    const dt = m.t - t36;
    const batte = innamorato ? Math.exp(-Math.max(0, dt) / 0.12) * (m.lampo ? 0 : 1) + 0.4 * Math.exp(-(((m.t * 147.66) / 60) % 1) / 0.25) : 0;
    return {
      giraY: -0.06 - 0.38 * gira,
      x: 1.2,
      perCella: innamorato
        ? (r, c, _p, o) => {
            if (!nelCuore(r, c)) return;
            o.position.z += 0.35 * batte;
            o.scale.multiplyScalar(1 + 0.22 * batte);
          }
        : undefined,
    };
  },
  titolo: {
    fontFamily: alfa,
    fontSize: 118,
    color: "#d8432a",
    letterSpacing: 4,
    textShadow: "4px 4px 0 #fff1dc, -4px 4px 0 #fff1dc, 4px -4px 0 #fff1dc, -4px -4px 0 #fff1dc, 0 5px 0 #fff1dc, 0 -5px 0 #fff1dc, 5px 0 0 #fff1dc, -5px 0 0 #fff1dc, 0 13px 0 #5a160c",
  },
};
