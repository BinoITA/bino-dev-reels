// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La mortadella in GLSL, usata sia da Bino (faccia_bologna) sia dalla fetta che cade sul colpo 36.
// Usa h1, vrum e fbm2 di comune.ts (GLSL_COMUNE).

export const GLSL_MORTADELLA = /* glsl */ `
// un quadretto di grasso per cella di una griglia (scala in unità), girato e storto: distanza dal bordo (negativa dentro)
float lardello_bo(vec2 q, float scala, float prob, float semeL, float grande) {
  vec2 s = q / scala;
  vec2 id = floor(s);
  vec2 f = fract(s) - 0.5;
  if (h1(id + semeL) > prob) return 1.0;
  vec2 c = (vec2(h1(id + 7.3 + semeL), h1(id + 1.9 + semeL)) - 0.5) * 0.34;
  float ang = (h1(id + 5.5 + semeL) - 0.5) * 1.5;
  float cs = cos(ang), sn = sin(ang);
  vec2 g = mat2(cs, -sn, sn, cs) * (f - c);
  vec2 dim = vec2(0.15 + 0.14 * h1(id + 9.1), 0.12 + 0.12 * h1(id + 2.2)) * grande;
  float rr = 0.45 * min(dim.x, dim.y);
  vec2 dd = abs(g) - dim + rr;
  return (length(max(dd, 0.0)) + min(max(dd.x, dd.y), 0.0) - rr) * scala;
}
// un pistacchio (ellisse) ogni tanto; pelle = macchie della buccia viola
float pistacchio_bo(vec2 q, out float pelle) {
  vec2 s = q / 1.7;
  vec2 id = floor(s);
  vec2 f = fract(s) - 0.5;
  pelle = 0.0;
  if (h1(id + 31.0) > 0.55) return 1.0;
  vec2 c = (vec2(h1(id + 3.3), h1(id + 8.8)) - 0.5) * 0.44;
  float ang = h1(id + 4.4) * 6.28;
  vec2 g = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * (f - c);
  pelle = smoothstep(0.5, 0.8, vrum(g * 18.0 + id * 3.0)) * step(0.0, g.x + 0.03);
  return (length(g / vec2(0.15, 0.1)) - 1.0) * 0.1 * 1.7;
}
// la fetta: carne rosa con la grana dell'impasto, quadretti di grasso, pistacchi e pepe.
// scuro = 1 per la carne più scura (la cornice di Bino); h = rilievo; g = quanto grasso.
vec3 mortadella_bo(vec2 p, float scuro, out float h, out float g) {
  float grana = vrum(p * 24.0);
  float macchie = fbm2(p * 1.2 + 4.0);
  vec3 carne = vec3(0.92, 0.41, 0.5) * (0.9 + 0.16 * macchie) * (0.97 + 0.05 * grana);
  carne *= 1.0 - 0.06 * step(0.95, h1(floor(p * 17.0)));
  carne *= mix(vec3(1.0), vec3(0.8, 0.62, 0.64), scuro);
  float l1 = lardello_bo(p, 0.95, 0.72, 0.0, 1.0) + (vrum(p * 6.0) - 0.5) * 0.06;
  float l2 = lardello_bo(p + vec2(0.37, 0.61), 0.52, 0.42, 11.0, 0.75) + (vrum(p * 9.0) - 0.5) * 0.04;
  float lg = min(l1, l2);
  float grasso = smoothstep(0.015, -0.015, lg);
  float cuore = smoothstep(0.0, -0.07, lg);
  float orlo = smoothstep(0.06, 0.0, abs(lg)) * (1.0 - grasso);
  // il grasso è bianco al centro e appena rosato sul bordo, dove si vede la carne sotto
  vec3 bianco = mix(vec3(0.96, 0.76, 0.74), vec3(0.98, 0.93, 0.87), cuore) * (0.95 + 0.05 * vrum(p * 38.0));
  float pelle;
  float sp = pistacchio_bo(p, pelle);
  float pist = smoothstep(0.01, -0.01, sp);
  vec3 verde = mix(vec3(0.16, 0.42, 0.03), vec3(0.42, 0.62, 0.1), smoothstep(-0.08, 0.0, sp)) * (0.9 + 0.15 * vrum(p * 30.0));
  verde = mix(verde, vec3(0.3, 0.06, 0.1), pelle * 0.85);
  float pepe = step(0.96, h1(floor(p * 6.0) + 2.0)) * smoothstep(0.08, 0.05, length(fract(p * 6.0) - 0.5));
  vec3 c = mix(carne, carne * vec3(1.04, 0.86, 0.88), orlo);
  c = mix(c, bianco, grasso);
  c = mix(c, verde, pist);
  c = mix(c, vec3(0.05, 0.03, 0.03), pepe * (1.0 - grasso) * (1.0 - pist));
  h = 0.003 * grana + 0.016 * grasso + 0.035 * pist * smoothstep(0.0, -0.06, sp);
  g = grasso;
  return c;
}
`;
