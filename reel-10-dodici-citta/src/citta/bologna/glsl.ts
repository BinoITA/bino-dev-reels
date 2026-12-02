// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Bologna: pezzi di shader comuni al mondo (cielo, strada, palazzi, torri). La luce è "dipinta" nello shader:
// sole basso di sera da sinistra, cielo dell'ora blu, nebbiolina calda in lontananza.

export const GLSL_BO = /* glsl */ `
float bh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float bn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bh(i), bh(i + vec2(1.0, 0.0)), f.x), mix(bh(i + vec2(0.0, 1.0)), bh(i + vec2(1.0, 1.0)), f.x), f.y);
}
float bf(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 4; k++) { s += a * bn(p); p = p * 2.07 + 1.3; a *= 0.5; } return s; }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

// sole basso di sera, da sinistra e un po' davanti
const vec3 SOLE = normalize(vec3(-0.78, 0.2, 0.42));
vec3 coloreSole() { return lin(vec3(1.0, 0.62, 0.36)) * 2.6; }
vec3 coloreCielo() { return lin(vec3(0.36, 0.42, 0.62)) * 0.9; }
vec3 coloreTerra() { return lin(vec3(0.42, 0.26, 0.2)) * 0.5; }

// il cielo dell'ora blu: pesca all'orizzonte, lilla, blu, quasi notte in alto
vec3 cieloBo(vec3 d, float t) {
  float el = d.y;
  // all'orizzonte: rosa spento (dietro Bino resta scuro), il bagliore arancio solo dal lato del sole
  vec3 c = mix(lin(vec3(0.78, 0.5, 0.48)), lin(vec3(0.62, 0.48, 0.66)), smoothstep(-0.02, 0.07, el));
  c = mix(c, lin(vec3(0.34, 0.42, 0.66)), smoothstep(0.06, 0.17, el));
  c = mix(c, lin(vec3(0.1, 0.14, 0.32)), smoothstep(0.14, 0.42, el));
  float s = max(dot(normalize(vec3(d.x, max(d.y, 0.0), d.z)), normalize(vec3(-0.9, 0.0, 0.25))), 0.0);
  c += lin(vec3(1.0, 0.55, 0.3)) * pow(s, 4.0) * 0.8 * (1.0 - smoothstep(0.0, 0.2, el));
  if (el > 0.0) {
    vec2 q = d.xz / (el + 0.06) * 0.9 + vec2(t * 0.06, 0.0);
    float n = bf(q * vec2(0.5, 1.4));
    float nuvola = smoothstep(0.5, 0.75, n) * smoothstep(0.015, 0.08, el) * (1.0 - smoothstep(0.25, 0.4, el));
    vec3 cn = mix(lin(vec3(1.0, 0.6, 0.5)), lin(vec3(0.45, 0.38, 0.55)), smoothstep(0.04, 0.2, el));
    c = mix(c, cn * 1.1, nuvola * 0.75);
  }
  return c;
}

// foschia della sera: più lontano, più colore del cielo basso
vec3 foschia(vec3 c, vec3 w) {
  float dist = length(w - cameraPosition);
  float k = min(1.0 - exp(-max(dist - 110.0, 0.0) * 0.003), 0.7);
  vec3 f = mix(lin(vec3(0.42, 0.33, 0.44)), lin(vec3(0.42, 0.42, 0.62)), smoothstep(5.0, 50.0, w.y));
  return mix(c, f, k);
}
`;
