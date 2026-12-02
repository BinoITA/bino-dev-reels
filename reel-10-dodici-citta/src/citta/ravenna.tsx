// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Ravenna (01/12, colpi 8-11): il drop. Bino è un mosaico vero, tutto oro e lapislazzuli (niente verde), tessere in
// rilievo dentro una lunetta con il cielo blu notte di Galla Placidia e le stelle d'oro a otto punte in cerchi.
// Il mondo è in ravenna/Mosaico.tsx. Colpo forte sul 10 (sull'11 entra Napoli).
// Sul colpo 8 la camera parte vicina e si allarga, l'oro si accende, una raffica di tessere passa davanti all'obiettivo
// e la faccia si legge entro pochi fotogrammi. La funzione faccia_ravenna serve per la griglia finale (12 Bino piccoli).
import { loadFont as carica } from "@remotion/google-fonts/Cinzel";
import { colpo } from "../ancora";
import { PRELUDIO } from "./comune";
import { COLPO_FORTE, dalDrop, MosaicoRavenna, vistaRavenna, ZoccoloECandele } from "./ravenna/Mosaico";
import type { Citta } from "./tipi";

const { fontFamily: cinzel } = carica("normal", { weights: ["700"], subsets: ["latin"] });

const MondoRavenna: Citta["Mondo"] = ({ m }) => {
  const s = dalDrop(m);
  const flash = s >= 0 ? Math.exp(-s / 0.18) : 0;
  const d10 = m.t - colpo(COLPO_FORTE);
  const botta = !m.lampo && d10 >= 0 ? Math.exp(-d10 / 0.14) : 0;
  return (
    <>
      <MosaicoRavenna m={m} />
      <ZoccoloECandele m={m} />
      {/* luce calda da davanti: si accende sul drop e sul colpo forte, fa brillare l'oro */}
      <pointLight position={[3, 2, 28]} intensity={(s < 0 ? 30 : 90) * (1 + 0.5 * flash + 0.25 * botta)} distance={80} decay={1.2} color="#ffe2b0" />
    </>
  );
};

export const RAVENNA: Citta = {
  id: 1,
  chiave: "ravenna",
  luogo: "RAVENNA",
  binoProprio: true,
  glsl: /* glsl */ `
vec3 faccia_ravenna(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  // Tutto oro e lapislazzuli, come nel video: cornice d'oro chiaro, schermo di lapislazzuli con le pagliuzze d'oro,
  // faccia di madreperla, guance rosse, corpo d'oro più scuro con le gemme. 3×3 tessere per faccia, un po' storte;
  // la malta è il colore della tessera scurito, così in piccolo le parti si leggono come macchie piene.
  // Colori saturi e scuri perché la griglia è illuminata forte e senza bagliore.
  vec2 g = uv * 3.0; vec2 id = floor(g); vec2 f = fract(g);
  float j = h1(cella * 3.17 + id);
  float j2 = h1(cella * 1.91 + id + 7.3);
  vec2 sp = (vec2(j, j2) - 0.5) * 0.08;
  float bordo = min(min(f.x - sp.x, 1.0 - f.x + sp.x), min(f.y - sp.y, 1.0 - f.y + sp.y));
  float tessera = smoothstep(0.04, 0.1, bordo);
  bool centrale = id.x > 0.5 && id.x < 1.5 && id.y > 0.5 && id.y < 1.5;
  bool gemma = Y && cella.y > 10.5 && centrale && mod(cella.x + cella.y, 2.0) < 0.5;
  bool pagliuzza = K && j2 > 0.975;
  bool oro = G || (Y && !gemma) || pagliuzza;
  vec3 b;
  if (G) b = mix(vec3(0.55, 0.36, 0.06), vec3(1.0, 0.8, 0.32), pow(j, 0.8));
  else if (pagliuzza) b = vec3(0.9, 0.66, 0.2);
  else if (K) b = mix(vec3(0.02, 0.05, 0.3), vec3(0.06, 0.12, 0.55), j);
  else if (W) b = mix(vec3(0.86, 0.84, 0.8), vec3(0.98, 0.96, 0.93), j) + vec3(0.04, -0.02, 0.03) * (j2 - 0.5);
  else if (gemma) b = mod(cella.x + cella.y, 4.0) < 0.5 ? vec3(0.62, 0.03, 0.06) : vec3(0.95, 0.93, 0.88);
  else if (Y) b = mix(vec3(0.3, 0.15, 0.01), vec3(0.88, 0.52, 0.06), pow(j, 0.8));
  else b = mix(vec3(0.5, 0.03, 0.02), vec3(0.8, 0.1, 0.05), j);
  // l'oro: una tessera su quattro prende la luce, e un luccichio che passa
  float lampo = pow(max(0.0, sin(t * 2.6 + j * 37.0 + cella.x * 0.4 - cella.y * 0.3)), 10.0);
  float scintilla = step(0.75, j2);
  // poco lucido (i riflessi bianchi dell'ambiente sbiadirebbero l'oro): la luce la danno le tessere che brillano
  lucido = oro ? 0.5 : K ? 0.55 : 0.4;
  luce = oro ? 0.1 + 0.9 * scintilla + 1.4 * lampo : W ? 0.05 : K ? 0.05 : 0.0;
  // ogni tessera è un po' inclinata: il rilievo dà un riflesso diverso a ciascuna
  gAltezza = tessera * (0.035 + 0.02 * ((f.x - 0.5) * (j - 0.5) + (f.y - 0.5) * (j2 - 0.5)));
  return mix(b * 0.3 + vec3(0.012), b, tessera);
}
`,
  Mondo: MondoRavenna,
  stile: {
    luce: 0.9,
    controluce: 0,
    bloom: 0.45,
    sogliaBloom: 1.05,
    ambiente: 0.4,
    vignetta: 0.5,
    rangeFuoco: 16,
    bokeh: 6,
    camera: vistaRavenna,
  },
  titolo: { fontFamily: cinzel, fontSize: 108, color: "#f3d27a", letterSpacing: 10, textShadow: "0 4px 0 #6b4e10, 0 0 40px #f3d27a88" },
};
