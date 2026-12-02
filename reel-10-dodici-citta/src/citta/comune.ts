// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Funzioni GLSL comuni a tutte le città (rumore, Voronoi, lettere, colori delle parti di Bino).
// Le parti di Bino: 0 verde (cornice, mani, piedi), 1 nero (schermo, braccia, gambe), 2 bianco (occhi, sorriso),
// 3 giallo (lampadina, corpo), 4 rosso (guance).

export const GLSL_COMUNE = /* glsl */ `
uniform sampler2D uLettere; // atlante di lettere 8×8 (lettere.ts)
float gAltezza = 0.0; // rilievo del materiale (unità), scritto dalle funzioni faccia_*

float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vrum(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm2(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * vrum(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float bordoCella(vec2 uv) { return min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)); }
// x: distanza dal punto più vicino; y: distanza dal bordo tra due celle (per crepe e scaglie)
vec2 voronoi(vec2 p) {
  vec2 g = floor(p), f = fract(p);
  float d1 = 9.0, d2 = 9.0;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 o = vec2(float(i), float(j));
    vec2 r = o + vec2(h1(g + o), h1(g + o + 5.7)) - f;
    float d = dot(r, r);
    if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
  }
  return vec2(sqrt(d1), sqrt(d2) - sqrt(d1));
}
// una lettera dell'atlante (0-63, vedi CARATTERI in lettere.ts) dentro uv 0-1, dritta (uv.y = 0 in basso)
float lettera(vec2 uv, float quale) {
  float k = floor(mod(quale, 64.0));
  vec2 cella = vec2(mod(k, 8.0), floor(k / 8.0));
  vec2 q = clamp(uv, 0.0, 1.0);
  return texture2D(uLettere, vec2((cella.x + q.x) / 8.0, 1.0 - (cella.y + 1.0 - q.y) / 8.0)).r;
}

bool R(float parte) { return parte > 3.5; }
vec3 coloreParte(float parte) {
  if (parte < 0.5) return vec3(0.247, 0.878, 0.561);
  if (parte < 1.5) return vec3(0.055);
  if (parte < 2.5) return vec3(1.0);
  if (parte < 3.5) return vec3(1.0, 0.851, 0.239);
  return vec3(1.0, 0.42, 0.42);
}
`;

/**
 * Da mettere all'inizio di ogni faccia_*: G K W Y (parte), tinta (colore pixel), e (distanza dal bordo della faccia),
 * d (uv centrato), r e a (polari), p (coordinate continue su tutto Bino: x = colonna, y = -riga).
 */
export const PRELUDIO = /* glsl */ `
  bool G = parte < 0.5, K = parte > 0.5 && parte < 1.5, W = parte > 1.5 && parte < 2.5, Y = parte > 2.5 && parte < 3.5;
  vec3 tinta = coloreParte(parte);
  float e = bordoCella(uv);
  vec2 d = uv - 0.5;
  float r = length(d);
  float a = atan(d.y, d.x);
  vec2 p = cella * vec2(1.0, -1.0) + uv;
`;
