// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Pisa: pezzi di shader comuni al mondo (cielo, prato, marmo). Ora d'oro: sole basso da sinistra, luce calda sul marmo,
// ombre lunghe; cielo da #F2B46A all'orizzonte a #5E7FC8 in alto, un po' più scuro dietro Bino perché il bianco si stacchi.

export const GLSL_PI = /* glsl */ `
float ph(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float pn(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(ph(i), ph(i + vec2(1.0, 0.0)), f.x), mix(ph(i + vec2(0.0, 1.0)), ph(i + vec2(1.0, 1.0)), f.x), f.y);
}
float pf(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * pn(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
vec3 lin(vec3 c) { return pow(c, vec3(2.2)); }

// sole basso (circa 20 gradi) da sinistra e un po' davanti: la stessa direzione della luce di Bino (posLuce)
const vec3 SOLE = normalize(vec3(-0.83, 0.35, 0.45));
vec3 coloreSole() { return lin(vec3(1.0, 0.76, 0.5)) * 2.7; }
vec3 coloreCielo() { return lin(vec3(0.56, 0.62, 0.86)) * 0.5; }
vec3 coloreTerra() { return lin(vec3(0.55, 0.45, 0.28)) * 0.36; }

// cielo dell'ora d'oro: #F2B46A all'orizzonte, #5E7FC8 in alto; bagliore dal lato del sole; più scuro dietro Bino
vec3 cieloPi(vec3 d, float t) {
  float el = d.y;
  // la sfumatura si fa in sRGB (poi si linearizza): in lineare il passaggio dall'arancio al blu diventa grigio-lilla
  vec3 orizzonte = vec3(0.949, 0.706, 0.416);
  vec3 alto = vec3(0.369, 0.498, 0.784);
  float k = pow(smoothstep(-0.01, 0.3, el), 0.75);
  vec3 c = lin(mix(orizzonte, alto, k));
  c = mix(c, lin(alto) * 0.8, smoothstep(0.32, 0.7, el));
  // bagliore del sole basso a sinistra
  vec3 dh = normalize(vec3(d.x, max(d.y, 0.0), d.z));
  float s = max(dot(dh, normalize(vec3(-0.88, 0.0, 0.48))), 0.0);
  c += lin(vec3(1.0, 0.72, 0.4)) * pow(s, 6.0) * 0.9 * (1.0 - smoothstep(0.0, 0.3, el));
  // dietro Bino (verso -z, al centro) il cielo basso è più scuro e più rosa: il marmo bianco si stacca
  float dietro = exp(-pow(d.x / 0.3, 2.0)) * step(d.z, 0.0) * (1.0 - smoothstep(0.03, 0.3, el));
  c *= 1.0 - 0.4 * dietro;
  if (el > 0.0) {
    // cumuli bassi: la pancia lilla, il bordo acceso d'oro dal sole
    vec2 q = d.xz / (el + 0.2) * 1.7 + vec2(t * 0.16, 0.03 * t);
    float n = pf(q * 0.8 + 3.0) - 0.12 * pn(q * 3.1);
    float bordo = smoothstep(0.5, 0.6, n);
    float denso = smoothstep(0.54, 0.75, n);
    float fascia = smoothstep(0.015, 0.06, el) * (1.0 - smoothstep(0.17, 0.3, el));
    vec3 luce = lin(vec3(1.0, 0.8, 0.56)) * 1.25;
    vec3 pancia = lin(vec3(0.62, 0.5, 0.58));
    float sopra = pf(q * 0.8 + 3.0 + vec2(0.08, 0.05));
    vec3 cn = mix(pancia, luce, smoothstep(-0.05, 0.08, n - sopra) * 0.7 + 0.3 * (1.0 - denso));
    c = mix(c, cn, bordo * fascia * 0.9);
  }
  return c;
}

// ombra delle nuvole sul terreno lontano (1 = in ombra): chiazze morbide che scorrono col vento
float ombraNuvole(vec2 xz, float t) {
  float n = pf(xz * 0.011 + vec2(t * 0.16, 0.03));
  return smoothstep(0.47, 0.6, n);
}

// foschia calda dell'ora d'oro
vec3 foschia(vec3 c, vec3 w) {
  float dist = length(w - cameraPosition);
  float k = min(1.0 - exp(-max(dist - 110.0, 0.0) * 0.003), 0.6);
  return mix(c, lin(vec3(0.93, 0.76, 0.6)), k);
}

// marmo bianco caldo con le venature grigie sottili
vec3 marmoPi(vec2 q) {
  float v = pf(q * 0.35);
  float vena = smoothstep(0.03, 0.0, abs(pf(q * vec2(0.5, 0.25) + v * 2.0) - 0.5));
  return lin(vec3(0.93, 0.9, 0.84)) * (0.9 + 0.12 * v) * (1.0 - 0.25 * vena);
}
`;
