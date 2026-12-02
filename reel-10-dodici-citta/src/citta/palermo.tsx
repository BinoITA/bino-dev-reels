// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Palermo (08/12, colpi 29-31, solo 0,81 s; e un lampo di 6 fotogrammi prima del drop). Bino è un'arancina:
// crosta di pangrattato fritto dorata, granulosa e in rilievo; lo schermo è l'arancina tagliata (riso allo
// zafferano intorno, ragù con i piselli al centro), occhi e sorriso di formaggio filante, guance di sugo.
// Dietro: San Cataldo con le tre cupole rosse al tramonto, le palme, Monte Pellegrino, le balàte per terra;
// il vapore caldo sale dalla testa. Adesivo: "si dice arancinA" (subito dopo Catania risponde "arancinO").
import type * as THREE from "three";
import { CAM } from "../ancora";
import { fontTitolo } from "../stile";
import { PRELUDIO } from "./comune";
import { MondoPalermo } from "./palermo/Mondo";
import { ALTO_PALERMO } from "./palermo/SanCataldo";
import type { Citta } from "./tipi";

const GLSL_PALERMO = /* glsl */ `
vec3 pal_vor(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(h1(g + o), h1(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; id = h1(g + o + 13.1); } else if (d < d2) d2 = d;
  }
  return vec3(sqrt(d1), sqrt(d2) - sqrt(d1), id);
}
// la crosta: pangrattato fritto, dorato e lucido d'olio; grumi morbidi, briciole fini in rilievo,
// qualche briciola più scura (più fritta) e qualcuna chiara
vec3 pal_crosta(vec2 p, float scuro, inout float lucido) {
  float grumi = fbm2(p * 2.6 + 3.0);
  float zone = fbm2(p * 0.9 + 1.0);
  vec3 c = mix(vec3(0.62, 0.26, 0.035), vec3(0.95, 0.56, 0.1), smoothstep(0.3, 0.75, grumi));
  c = mix(c, vec3(0.36, 0.12, 0.015), smoothstep(0.55, 0.8, zone) * 0.55);
  vec3 v = pal_vor(p * 7.0);
  float bric = 1.0 - smoothstep(0.0, 0.55, v.x);
  float fessura = smoothstep(0.0, 0.08, v.y);
  c *= 0.82 + 0.25 * bric * fessura;
  c = mix(c, vec3(0.22, 0.07, 0.01), step(0.9, v.z) * bric * 0.7);
  c = mix(c, vec3(1.0, 0.75, 0.3), step(v.z, 0.06) * bric * 0.5);
  c *= 1.0 - scuro;
  gAltezza = 0.09 * smoothstep(0.3, 0.8, grumi) + 0.025 * bric * fessura;
  lucido = 0.35 + 0.3 * bric * smoothstep(0.4, 0.8, grumi);
  return c;
}
const vec2 PAL_W[14] = vec2[14](vec2(4.0, 5.0), vec2(5.0, 5.0), vec2(10.0, 5.0), vec2(11.0, 5.0), vec2(3.0, 6.0), vec2(6.0, 6.0), vec2(9.0, 6.0), vec2(12.0, 6.0), vec2(5.0, 8.0), vec2(10.0, 8.0), vec2(6.0, 9.0), vec2(7.0, 9.0), vec2(8.0, 9.0), vec2(9.0, 9.0));
float pal_distW(vec2 p) {
  float d = 9.0;
  for (int i = 0; i < 14; i++) {
    vec2 c = PAL_W[i];
    vec2 q = max(max(vec2(c.x, -c.y) - p, p - vec2(c.x + 1.0, 1.0 - c.y)), 0.0);
    d = min(d, length(q));
  }
  return d;
}
vec3 pal_formaggio(vec2 p, float spessore, inout float lucido) {
  float fili = 0.5 + 0.5 * sin(p.y * 40.0 + 4.0 * vrum(p * vec2(2.0, 9.0)));
  vec3 c = mix(vec3(0.84, 0.76, 0.52), vec3(0.98, 0.95, 0.84), 0.6 + 0.4 * fili);
  c = mix(vec3(0.5, 0.2, 0.06), c, smoothstep(0.0, 0.5, spessore));
  gAltezza = 0.05 * spessore + 0.012 * fili;
  lucido = 0.62;
  return c;
}
// il riso allo zafferano: chicchi allungati, orientati a caso
vec3 pal_riso(vec2 p, inout float lucido) {
  vec2 g = floor(p * 5.0), f = fract(p * 5.0);
  float best = 9.0, id = 0.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 cc = g + o;
    float h = h1(cc * 1.31 + 0.7);
    vec2 r = o + vec2(h1(cc), h1(cc + 5.7)) * 0.8 + 0.1 - f;
    float an = h * 6.283;
    vec2 rr = mat2(cos(an), -sin(an), sin(an), cos(an)) * r;
    float d = length(rr * vec2(1.0, 2.3));
    if (d < best) { best = d; id = h; }
  }
  float chicco = smoothstep(0.52, 0.34, best);
  vec3 c = mix(vec3(0.6, 0.27, 0.015), vec3(0.98, 0.62, 0.07), id);
  c = mix(vec3(0.32, 0.12, 0.008), c, chicco);
  gAltezza = 0.035 * chicco;
  lucido = 0.42;
  return c;
}
// il ragù con i piselli
vec3 pal_ragu(vec2 p, inout float lucido) {
  vec3 v = pal_vor(p * 6.0);
  vec3 c = mix(vec3(0.16, 0.03, 0.008), vec3(0.38, 0.08, 0.02), v.z);
  c *= 0.7 + 0.45 * smoothstep(0.0, 0.35, v.y);
  vec3 vp = pal_vor(p * 1.5 + 4.0);
  float pis = step(0.6, vp.z) * smoothstep(0.25, 0.2, vp.x);
  vec3 verde = vec3(0.12, 0.4, 0.03) * (0.65 + 0.6 * smoothstep(0.25, 0.0, vp.x - 0.06));
  c = mix(c, verde, pis);
  gAltezza = 0.02 * v.y + 0.08 * pis * sqrt(max(0.0, 1.0 - vp.x * vp.x / 0.0625));
  lucido = mix(0.62, 0.8, pis);
  return c;
}

vec3 faccia_palermo(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  float riga = cella.y;
  bool schermo = K && riga > 3.5 && riga < 9.5;
  if (schermo) {
    // l'arancina tagliata: il riso intorno, il cuore di ragù al centro
    vec2 q = (p - vec2(8.0, -6.0)) / vec2(6.3, 3.4);
    float rq = length(q) + 0.12 * (vrum(p * 2.2) - 0.5);
    float cuore = smoothstep(0.86, 0.74, rq);
    float l1 = lucido, l2 = lucido;
    vec3 c = mix(pal_riso(p, l1), pal_ragu(p, l2), cuore);
    lucido = mix(l1, l2, cuore);
    // verso la crosta il riso è un po' più cotto
    float bordo = min(min(p.x - 2.0, 14.0 - p.x), min(-3.0 - p.y, p.y + 9.0));
    c *= mix(0.55, 1.0, smoothstep(0.0, 0.3, bordo));
    // il formaggio degli occhi e del sorriso cola un po' intorno
    float dw = pal_distW(p) + 0.08 * (vrum(p * 5.0) - 0.5);
    float cola = smoothstep(0.18, 0.07, dw);
    if (cola > 0.0) {
      float lf = lucido;
      vec3 f = pal_formaggio(p, cola * 0.7, lf);
      c = mix(c, f, cola);
      lucido = mix(lucido, lf, cola);
    }
    return c;
  }
  if (W && riga < 10.5) return pal_formaggio(p, 0.85, lucido); // formaggio filante
  if (parte > 3.5) {
    // guancia: una goccia di sugo di pomodoro lucido
    float rq = length(d);
    vec3 s = pal_ragu(p, lucido);
    vec3 pom = mix(vec3(0.75, 0.07, 0.02), vec3(0.45, 0.03, 0.01), smoothstep(0.0, 0.4, rq));
    float dentro = smoothstep(0.45, 0.4, rq + 0.05 * (vrum(uv * 9.0) - 0.5));
    gAltezza = 0.08 * dentro * (1.0 - rq * rq * 4.0);
    lucido = mix(lucido, 0.85, dentro);
    return mix(s, pom, dentro);
  }
  // crosta: cornice, corpo, mani, piedi, antenna; braccia e gambe più fritte
  float scuro = K ? 0.3 : (Y && riga > 10.5 ? 0.05 : 0.0);
  return pal_crosta(p, scuro, lucido);
}
`;

// i cubetti: la crosta gonfia e un po' irregolare, il taglio dell'arancina più in dentro
const perCella = (r: number, c: number, parte: number, o: THREE.Object3D) => {
  const schermo = (parte === 1 && r >= 4 && r <= 9) || (parte === 2 && r <= 9) || parte === 4;
  const h = (k: number) => {
    const x = Math.sin(r * 12.9898 + c * 78.233 + k * 37.719) * 43758.5453;
    return x - Math.floor(x) - 0.5;
  };
  if (schermo) {
    o.scale.set(1.065, 1.065, 0.85);
    o.position.z -= 0.12;
  } else {
    o.scale.set(1.1 + 0.03 * h(1), 1.1 + 0.03 * h(2), 1.3 + 0.15 * h(3));
    o.position.z += 0.12 + 0.05 * h(4);
    o.rotation.x += 0.05 * h(5);
    o.rotation.y += 0.05 * h(6);
  }
};

export const PALERMO: Citta = {
  id: 14,
  chiave: "palermo",
  luogo: "PALERMO",
  glsl: GLSL_PALERMO,
  Mondo: MondoPalermo,
  posa: () => ({ perCella }),
  stile: {
    tono: "neutro",
    luce: 2.6,
    coloreLuce: "#ffbe7a",
    posLuce: [18, 26, 22],
    controluce: 0.9, // il bordo freddo lo fa il faro dietro Bino (Mondo.tsx): così la strada resta scura
    coloreControluce: "#8E7CFF",
    ambiente: 0.28,
    bloom: 0.7,
    sogliaBloom: 0.92,
    bokeh: 2.4,
    rangeFuoco: 24,
    vignetta: 0.42,
    giro: 0.02, // la città dura 0,8 s: la camera gira pochissimo, le cupole restano al loro posto
    // Bino un po' più in alto (piedi sopra y 1300, sopra la targhetta)
    camera: () => ({ centro: [0, CAM.guardaY - 1.3, 0] as [number, number, number] }),
    alto: ALTO_PALERMO, // più bassa: la testa di Bino sul cielo viola
    sfondo: "#1a0c18",
  },
  titolo: { fontFamily: fontTitolo, fontWeight: 700, fontSize: 110, color: "#ffd27a", textShadow: "0 6px 0 #7a2a08" },
  adesivo: "si dice arancinA",
};
