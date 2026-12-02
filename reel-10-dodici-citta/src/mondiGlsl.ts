// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Le 12 città italiane come shader (versione 2, dopo la revisione): la faccia di un cubetto di Bino (faccia)
// e lo sfondo (sfondo). Tutto procedurale. Le parti di Bino: 0 verde, 1 nero, 2 bianco, 3 giallo, 4 rosso.
// Regola: ogni città si deve riconoscere in mezzo secondo anche senza il nome, e la faccia di Bino si deve leggere.

export const MONDI = [
  { id: 0, nome: "PIXEL", luogo: "" },
  { id: 1, nome: "MOSAICO", luogo: "RAVENNA" },
  { id: 2, nome: "LUMINARIE", luogo: "LECCE" },
  { id: 3, nome: "LIMONI E MAIOLICA", luogo: "AMALFI" },
  { id: 4, nome: "MARMO", luogo: "CARRARA" },
  { id: 5, nome: "VETRO DI MURANO", luogo: "VENEZIA" },
  { id: 6, nome: "MARMI DEL DUOMO", luogo: "FIRENZE" },
  { id: 7, nome: "SAMPIETRINI", luogo: "ROMA" },
  { id: 8, nome: "TABELLONE", luogo: "MILANO" },
  { id: 9, nome: "LAVA DELL'ETNA", luogo: "CATANIA" },
  { id: 10, nome: "CIOCCOLATO", luogo: "TORINO" },
  { id: 11, nome: "CODICE", luogo: "BINO.DEV" },
  { id: 12, nome: "PIZZA", luogo: "NAPOLI" },
  { id: 13, nome: "TORRE", luogo: "PISA" },
] as const;

export const GLSL_MONDI = /* glsl */ `
uniform sampler2D uLettere; // atlante di lettere 8×8 per il tabellone di Milano
float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vrum(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h1(i), h1(i + vec2(1.0, 0.0)), f.x), mix(h1(i + vec2(0.0, 1.0)), h1(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm2(vec2 p) { float a = 0.5, s = 0.0; for (int k = 0; k < 5; k++) { s += a * vrum(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }
float bordoCella(vec2 uv) { return min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)); }
// distanza dal bordo delle celle di Voronoi (per crepe e scaglie)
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
float lettera(vec2 uv, float quale) {
  float k = floor(mod(quale, 64.0));
  vec2 cella = vec2(mod(k, 8.0), floor(k / 8.0));
  vec2 st = (cella + clamp(uv, 0.0, 1.0)) / 8.0;
  return texture2D(uLettere, vec2(st.x, 1.0 - st.y)).r;
}

bool R(float parte) { return parte > 3.5; }
vec3 coloreParte(float parte) {
  if (parte < 0.5) return vec3(0.247, 0.878, 0.561);
  if (parte < 1.5) return vec3(0.055);
  if (parte < 2.5) return vec3(1.0);
  if (parte < 3.5) return vec3(1.0, 0.851, 0.239);
  return vec3(1.0, 0.42, 0.42);
}

// la faccia di un cubetto: colore, luce propria (luce) e lucentezza (0 opaco, 1 specchio)
vec3 faccia(float mondo, vec2 uv, vec2 cella, float parte, float t, out float luce, out float lucido) {
  luce = 0.0;
  lucido = 0.3;
  bool G = parte < 0.5, K = parte > 0.5 && parte < 1.5, W = parte > 1.5 && parte < 2.5, Y = parte > 2.5 && parte < 3.5;
  vec3 tinta = coloreParte(parte);
  float e = bordoCella(uv);
  vec2 d = uv - 0.5;
  float r = length(d);
  float a = atan(d.y, d.x);
  vec2 p = cella * vec2(1.0, -1.0) + uv; // coordinate continue su tutto Bino

  if (mondo < 0.5) { // PIXEL
    return tinta * (0.86 + 0.14 * smoothstep(0.0, 0.1, e));
  }
  if (mondo < 1.5) { // RAVENNA: tessere di vetro e oro
    vec2 g = uv * 3.0; vec2 id = floor(g); vec2 f = fract(g);
    float j = h1(cella * 3.0 + id);
    float tessera = smoothstep(0.03, 0.08, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)) + (j - 0.5) * 0.03);
    vec3 b = G ? vec3(0.06, 0.48, 0.3) : K ? vec3(0.02, 0.04, 0.16) : W ? vec3(0.95, 0.93, 0.86) : Y ? vec3(0.95, 0.7, 0.2) : vec3(0.75, 0.15, 0.12);
    lucido = Y ? 0.95 : 0.75;
    luce = Y ? 0.35 * pow(max(0.0, sin(t * 3.0 + j * 40.0)), 16.0) : 0.0;
    return mix(vec3(0.06, 0.05, 0.05), b * (0.82 + 0.36 * j), tessera);
  }
  if (mondo < 2.5) { // LECCE: una lampadina per cella sul telaio bianco
    vec3 l = G ? vec3(0.35, 1.0, 0.55) : K ? vec3(0.0) : W ? vec3(1.0, 0.92, 0.75) : Y ? vec3(1.0, 0.68, 0.22) : vec3(1.0, 0.22, 0.18);
    float bulbo = smoothstep(0.24, 0.17, r);
    float alone = exp(-r * r * 16.0) * 0.6;
    float telaio = 1.0 - smoothstep(0.025, 0.05, e);
    luce = K ? 0.0 : bulbo * 3.5 + alone * 0.6;
    lucido = 0.5;
    return vec3(0.02) + vec3(0.6, 0.58, 0.54) * telaio * 0.3 + l * (bulbo + alone * 0.5);
  }
  if (mondo < 3.5) { // AMALFI: maiolica smaltata bianca, blu cobalto, verde, e i limoni
    vec3 smalto = vec3(0.97, 0.96, 0.91);
    vec3 cobalto = vec3(0.04, 0.16, 0.55);
    vec3 limone = vec3(1.0, 0.86, 0.1);
    vec3 foglia = vec3(0.1, 0.5, 0.18);
    lucido = 0.97;
    float filo = smoothstep(0.03, 0.0, abs(e - 0.06));
    if (K) return mix(cobalto, smalto, smoothstep(0.07, 0.05, r) * 0.6 + filo * 0.15);
    if (W) return mix(smalto, cobalto, filo * 0.5);
    if (Y) { // un limone con la foglia
      vec2 q = d * mat2(0.85, -0.53, 0.53, 0.85);
      float lim = smoothstep(0.02, 0.0, length(q * vec2(1.0, 1.55)) - 0.3 + 0.07 * pow(abs(q.x) * 3.2, 4.0));
      float fo = smoothstep(0.02, 0.0, length((d - vec2(0.2, 0.24)) * mat2(0.7, -0.7, 0.7, 0.7) * vec2(1.0, 2.4)) - 0.13);
      vec3 c = mix(smalto, limone * (0.9 + 0.15 * (0.5 - q.y)), lim);
      return mix(mix(c, foglia, fo), cobalto, filo * 0.5);
    }
    if (G) { // foglia su fondo bianco
      float fo = smoothstep(0.02, 0.0, length(d * mat2(0.7, -0.7, 0.7, 0.7) * vec2(1.0, 2.3)) - 0.32);
      return mix(mix(smalto, foglia, fo), cobalto, filo * 0.5);
    }
    return mix(vec3(0.85, 0.3, 0.12), smalto, smoothstep(0.08, 0.06, r));
  }
  if (mondo < 4.5) { // CARRARA: marmo bianco con vene grigie; lo schermo in Bardiglio grigio-azzurro
    float n = fbm2(p * 0.45);
    float vena = pow(1.0 - abs(sin((p.x * 0.5 + p.y * 0.8) * 0.9 + n * 6.0)), 9.0);
    float vena2 = pow(1.0 - abs(sin((p.x * -0.6 + p.y * 0.3) * 2.2 + n * 4.0)), 22.0);
    lucido = 0.82;
    if (K) return mix(vec3(0.3, 0.32, 0.36), vec3(0.16, 0.17, 0.2), vena) * (0.9 + 0.15 * n);
    vec3 bianco = vec3(0.95, 0.945, 0.93) * (0.96 + 0.05 * n);
    vec3 c = mix(bianco, vec3(0.56, 0.58, 0.63), clamp(vena * 0.75 + vena2 * 0.4, 0.0, 1.0));
    return c;
  }
  if (mondo < 5.5) { // VENEZIA: vetro di Murano colorato con una murrina al centro
    vec3 vetro = G ? vec3(0.1, 0.75, 0.4) : K ? vec3(0.02, 0.05, 0.2) : W ? vec3(0.92, 0.95, 1.0) : Y ? vec3(1.0, 0.62, 0.08) : vec3(0.85, 0.05, 0.12);
    float rr = r * 2.0;
    float stella = smoothstep(0.04, 0.0, rr - (0.3 + 0.1 * cos(a * 6.0)));
    float anello = smoothstep(0.05, 0.0, abs(rr - 0.55));
    vec3 c = vetro;
    c = mix(c, vec3(1.0), stella * (K ? 0.0 : 0.7));
    c = mix(c, vetro * 0.4 + 0.25, anello * (K ? 0.0 : 0.6));
    lucido = 1.0;
    luce = K ? 0.0 : 0.25;
    return c;
  }
  if (mondo < 6.5) { // FIRENZE: pannelli di marmo bianco con le cornici verdi e il rombo rosa
    vec3 bianco = vec3(0.95, 0.94, 0.9);
    vec3 verde = vec3(0.06, 0.28, 0.2);
    vec3 rosa = vec3(0.88, 0.6, 0.58);
    float cornice = 1.0 - smoothstep(0.1, 0.13, e);
    float rombo = smoothstep(0.02, 0.0, abs(d.x) + abs(d.y) - 0.26);
    lucido = 0.75;
    if (K) return mix(verde * 0.6, verde * 1.3, rombo);
    vec3 fondo = W ? bianco : G ? mix(bianco, verde, 0.15) : Y ? mix(bianco, rosa, 0.35) : rosa;
    vec3 c = mix(fondo, verde, cornice);
    return mix(c, G ? verde : rosa, rombo * (W ? 0.0 : 0.85));
  }
  if (mondo < 7.5) { // ROMA: sampietrini posati a coda di pavone, fughe chiare
    vec2 q = p * vec2(1.0, 1.0) * 1.6;
    float riga = floor(q.y);
    vec2 cc = vec2(q.x - mod(riga, 2.0) * 0.5, q.y);
    vec2 g = floor(cc), f = fract(cc);
    float arco = length(f - vec2(0.5, 0.0));
    float fila = fract(arco * 3.0);
    float j = h1(g + floor(arco * 3.0));
    float sasso = smoothstep(0.0, 0.12, fila) * smoothstep(1.0, 0.85, fila) * smoothstep(0.0, 0.08, f.x) * smoothstep(1.0, 0.92, f.x);
    vec3 basalto = vec3(0.17, 0.165, 0.16) * (0.75 + 0.5 * j);
    vec3 s = K ? basalto * 0.55 : mix(basalto, tinta, 0.45);
    lucido = 0.4;
    return mix(vec3(0.68, 0.64, 0.58), s, sasso);
  }
  if (mondo < 8.5) { // MILANO: palette nere del tabellone con le lettere bianche (gialle sul corpo)
    float taglio = smoothstep(0.015, 0.0, abs(uv.y - 0.5));
    float bordo = 1.0 - smoothstep(0.03, 0.07, e);
    float quale = floor(h1(cella + floor(t * 2.5) * 0.13) * 40.0);
    float l = lettera((uv - 0.12) / 0.76, quale);
    vec3 paletta = W ? vec3(0.95) : vec3(0.035);
    vec3 segno = W ? vec3(0.04) : Y ? vec3(1.0, 0.8, 0.15) : G ? vec3(0.3, 0.95, 0.55) : R(parte) ? vec3(1.0, 0.35, 0.3) : vec3(0.85);
    if (K) l *= 0.55;
    vec3 c = mix(paletta, segno, l * (W ? 0.0 : 1.0));
    lucido = 0.35;
    luce = l * (K ? 0.0 : 0.15);
    return mix(c, vec3(0.0), taglio * 0.85 + bordo * 0.7);
  }
  if (mondo < 9.5) { // CATANIA: roccia lavica con le crepe di lava accesa
    vec2 v = voronoi(p * 2.2 + 3.0);
    float crepa = smoothstep(0.08, 0.0, v.y);
    float calore = W ? 1.0 : Y ? 0.75 : G ? 0.35 : K ? 0.08 : 0.55;
    vec3 roccia = vec3(0.07, 0.05, 0.045) * (0.7 + 0.6 * vrum(p * 9.0));
    vec3 lava = mix(vec3(1.0, 0.25, 0.03), vec3(1.0, 0.85, 0.4), calore);
    float pulsa = 0.75 + 0.25 * sin(t * 5.0 + h1(floor(p * 2.2)) * 6.0);
    float lago = W ? 1.0 : Y ? 0.55 : 0.0; // occhi e corpo sono lava fusa
    float acceso = clamp(crepa * calore * 1.4 + lago * smoothstep(0.35, 0.0, v.x * 0.6), 0.0, 1.0);
    luce = acceso * 2.6 * pulsa;
    lucido = 0.35;
    return mix(roccia, lava, acceso);
  }
  if (mondo < 10.5) { // TORINO: cioccolato (fondente, al latte, bianco) e i gianduiotti nella carta dorata
    float smusso = smoothstep(0.0, 0.14, e);
    float luceSmusso = smoothstep(0.14, 0.0, e) * (d.y > 0.0 ? 0.25 : -0.2);
    lucido = 0.9;
    if (G) { // carta dorata stropicciata
      float pieghe = vrum(uv * 9.0 + cella * 3.0);
      luce = 0.12 * pow(pieghe, 6.0);
      return vec3(0.85, 0.64, 0.25) * (0.7 + 0.5 * pieghe);
    }
    vec3 c = K ? vec3(0.1, 0.05, 0.025) : W ? vec3(0.95, 0.9, 0.78) : Y ? vec3(0.48, 0.27, 0.12) : vec3(0.75, 0.1, 0.12);
    return c * (0.85 + 0.15 * smusso) + luceSmusso * c;
  }
  if (mondo > 12.5) { // PISA: marmo bianco con le loggette della torre
    float n = fbm2(p * 0.5);
    vec3 bianco = vec3(0.95, 0.94, 0.9) * (0.95 + 0.06 * n);
    vec2 q = vec2(abs(d.x), d.y);
    float vano = step(q.x, 0.2) * step(d.y, 0.12) * step(-0.38, d.y) + smoothstep(0.2, 0.19, length(vec2(d.x, d.y - 0.12)));
    float colonna = step(abs(abs(d.x) - 0.32), 0.04) * step(d.y, 0.2);
    lucido = 0.6;
    if (K) return mix(vec3(0.32, 0.33, 0.36), vec3(0.08), clamp(vano, 0.0, 1.0)) * (0.9 + 0.1 * n);
    vec3 c = mix(bianco, vec3(0.28, 0.27, 0.27), clamp(vano, 0.0, 1.0) * (W ? 0.0 : 0.85));
    return mix(c, bianco * 1.05, colonna * (W ? 0.0 : 1.0));
  }
  if (mondo > 11.5) { // NAPOLI: basilico, olive, mozzarella, cornicione, salame
    float n = fbm2(p * 2.0);
    vec3 pomodoro = vec3(0.72, 0.1, 0.06) * (0.85 + 0.3 * n);
    lucido = 0.55;
    if (G) {
      vec2 q = d * mat2(0.8, -0.6, 0.6, 0.8);
      float fo = smoothstep(0.02, 0.0, length(q * vec2(1.0, 2.1)) - 0.36);
      return mix(pomodoro, vec3(0.1, 0.48, 0.16) * (0.8 + 0.3 * n), fo);
    }
    if (K) {
      float oliva = smoothstep(0.03, 0.0, abs(r - 0.25) - 0.1);
      return mix(pomodoro * 0.5, vec3(0.04, 0.035, 0.03), oliva * 0.9 + 0.35);
    }
    if (W) return mix(vec3(0.98, 0.96, 0.92), vec3(0.9, 0.85, 0.74), n * 0.6);
    if (Y) {
      float bruciato = smoothstep(0.62, 0.72, fbm2(p * 3.0 + 5.0));
      return mix(vec3(0.93, 0.7, 0.36) * (0.85 + 0.25 * n), vec3(0.2, 0.12, 0.06), bruciato);
    }
    float salame = smoothstep(0.02, 0.0, r - 0.36);
    return mix(pomodoro, vec3(0.62, 0.08, 0.06) + 0.25 * step(0.82, vrum(uv * 18.0)), salame);
  }
  // CODICE: righe di codice che si scrivono, nel verde della pagina
  vec2 g = vec2(uv.x * 6.0, uv.y * 4.0);
  vec2 id = floor(g); vec2 f = fract(g);
  float c = step(0.25, h1(id + cella * 13.0 + floor(t * 6.0) * 0.37)) * step(0.15, f.y) * step(f.y, 0.75) * step(0.1, f.x) * step(f.x, 0.85);
  vec3 verde = W ? vec3(1.0) : K ? vec3(0.08, 0.32, 0.2) : mix(tinta, vec3(0.25, 0.88, 0.56), 0.35);
  luce = c * (K ? 0.6 : 1.6);
  lucido = 0.3;
  return (K ? vec3(0.012) : tinta * 0.22) + verde * c;
}

// lo sfondo di ogni città, in pixel dello schermo (q.x 0-1080, q.y 0-1920 dall'alto)
vec3 sfondo(float mondo, vec2 q, float t) {
  vec2 u = q / vec2(1080.0, 1920.0);
  vec3 c = vec3(0.04);
  if (mondo < 0.5) {
    c = mix(vec3(0.07, 0.075, 0.09), vec3(0.025), length(u - vec2(0.5, 0.45)) * 1.4);
  } else if (mondo < 1.5) { // cielo blu lapislazzuli di Galla Placidia, con stelle d'oro a otto punte
    vec2 g = q / 20.0; vec2 id = floor(g); vec2 f = fract(g);
    float j = h1(id);
    float tessera = smoothstep(0.04, 0.1, min(min(f.x, 1.0 - f.x), min(f.y, 1.0 - f.y)));
    vec2 s = q / 170.0; vec2 sid = floor(s); vec2 sf = fract(s) - 0.5;
    float aa = atan(sf.y, sf.x);
    float stella = step(length(sf), 0.1 + 0.14 * pow(abs(cos(aa * 4.0)), 6.0)) * step(0.4, h1(sid + 5.0));
    vec3 blu = vec3(0.02, 0.06, 0.28) * (0.75 + 0.5 * j);
    c = mix(vec3(0.03), mix(blu, vec3(0.95, 0.72, 0.25) * (0.8 + 0.4 * j), stella), tessera);
  } else if (mondo < 2.5) { // notte in piazza (gli archi veri sono in 3D)
    c = mix(vec3(0.03, 0.035, 0.09), vec3(0.01, 0.012, 0.03), u.y);
  } else if (mondo < 3.5) { // AMALFI: piastrelle con i limoni, blu e bianche
    vec2 g = q / 150.0; vec2 id = floor(g); vec2 f = fract(g) - 0.5;
    float lim = smoothstep(0.02, 0.0, length(f * mat2(0.85, -0.53, 0.53, 0.85) * vec2(1.0, 1.6)) - 0.24);
    float fo = smoothstep(0.02, 0.0, length((f - vec2(0.17, 0.2)) * mat2(0.7, -0.7, 0.7, 0.7) * vec2(1.0, 2.5)) - 0.1);
    vec3 base = mod(id.x + id.y, 2.0) < 1.0 ? vec3(0.04, 0.16, 0.55) : vec3(0.97, 0.96, 0.91);
    c = mix(mix(base, vec3(1.0, 0.86, 0.1), lim), vec3(0.1, 0.5, 0.18), fo);
    c *= 0.5;
  } else if (mondo < 4.5) { // CARRARA: la cava, a gradoni bianchi sotto il cielo
    float cielo = smoothstep(0.33, 0.28, u.y);
    float gradone = floor((u.y - 0.3) * 9.0);
    float fy = fract((u.y - 0.3) * 9.0);
    float taglio = step(0.93, fract(u.x * (3.0 + gradone * 0.7) + h1(vec2(gradone, 1.0))));
    vec3 marmo = vec3(0.88, 0.88, 0.86) * (0.78 + 0.22 * smoothstep(0.0, 0.3, fy)) * (1.0 - 0.35 * taglio) * (0.9 + 0.1 * vrum(q * 0.05));
    c = mix(marmo * 0.7, mix(vec3(0.2, 0.42, 0.78), vec3(0.5, 0.68, 0.9), u.y * 3.0), cielo);
    c *= 0.48;
  } else if (mondo < 5.5) { // VENEZIA: canale di notte, riflessi e pali a strisce
    float acqua = smoothstep(0.42, 0.45, u.y);
    vec3 cielo = mix(vec3(0.02, 0.03, 0.08), vec3(0.08, 0.06, 0.12), u.y * 2.0);
    float onde = 0.5 + 0.5 * sin(q.y * 0.12 + sin(q.x * 0.02 + t * 1.5) * 2.0);
    vec3 riflessi = vec3(1.0, 0.7, 0.35) * pow(vrum(vec2(q.x * 0.03, q.y * 0.004 + t * 0.3)), 6.0) * onde * 1.4;
    c = mix(cielo, vec3(0.01, 0.04, 0.08) + riflessi, acqua);
    for (int k = 0; k < 2; k++) { // pali da ormeggio bianchi e rossi
      float x0 = k == 0 ? 120.0 : 960.0;
      float palo = step(abs(q.x - x0), 18.0) * step(700.0, q.y);
      float strisce = step(0.5, fract(q.y / 70.0 + 0.25 * float(k)));
      c = mix(c, mix(vec3(0.85, 0.82, 0.78), vec3(0.7, 0.08, 0.08), strisce) * 0.6, palo);
    }
  } else if (mondo < 6.5) { // FIRENZE: la facciata a pannelli bianchi, verdi e rosa
    vec2 g = q / vec2(120.0, 180.0); vec2 f = fract(g) - 0.5;
    float cornice = step(0.38, max(abs(f.x), abs(f.y)));
    float rombo = step(abs(f.x) * 1.5 + abs(f.y), 0.25);
    c = mix(vec3(0.92, 0.91, 0.87), vec3(0.06, 0.28, 0.2), cornice);
    c = mix(c, vec3(0.86, 0.58, 0.56), rombo);
    c *= 0.3;
  } else if (mondo < 7.5) { // ROMA: sampietrini a coda di pavone, grandi
    vec2 qq = q / 110.0;
    float riga = floor(qq.y);
    vec2 cc = vec2(qq.x - mod(riga, 2.0) * 0.5, qq.y);
    vec2 f = fract(cc);
    float arco = length(f - vec2(0.5, 0.0));
    float fila = fract(arco * 5.0);
    float sasso = smoothstep(0.0, 0.1, fila) * smoothstep(1.0, 0.88, fila);
    vec3 basalto = vec3(0.16, 0.155, 0.15) * (0.75 + 0.5 * h1(floor(cc) + floor(arco * 5.0)));
    c = mix(vec3(0.55, 0.52, 0.47), basalto, sasso) * 0.6;
  } else if (mondo < 8.5) { // MILANO: il tabellone delle partenze
    vec2 g = vec2(q.x / 56.0, q.y / 86.0); vec2 id = floor(g); vec2 f = fract(g);
    float pal = step(0.06, f.x) * step(f.x, 0.94) * step(0.06, f.y) * step(f.y, 0.94);
    float riga = mod(id.y, 3.0);
    float l = lettera((f - 0.1) / 0.8, floor(h1(id + floor(t * 2.0) * step(1.5, riga)) * 40.0)) * step(0.5, h1(vec2(id.y, 9.0)) + 0.3);
    c = mix(vec3(0.0), vec3(0.04), pal) + vec3(1.0, 0.9, 0.6) * l * 0.55;
    c *= 1.0 - step(abs(f.y - 0.5), 0.012) * 0.7;
  } else if (mondo < 9.5) { // CATANIA: l'Etna che fuma e le colate
    float profilo = 0.55 - 0.18 * (1.0 - abs(u.x - 0.5) * 2.2) + 0.02 * vrum(vec2(u.x * 10.0, 1.0));
    float monte = step(profilo, u.y);
    vec3 cielo = mix(vec3(0.25, 0.04, 0.02), vec3(0.04, 0.01, 0.01), u.y * 1.6);
    vec3 roccia = vec3(0.04, 0.03, 0.03);
    float colata = 0.0;
    for (int k = 0; k < 2; k++) {
      float x0 = k == 0 ? 0.16 : 0.86;
      colata += smoothstep(0.025, 0.0, abs(u.x - x0 + sin(u.y * 12.0 + float(k)) * 0.025) - 0.006) * monte * smoothstep(profilo, profilo + 0.05, u.y);
    }
    float fumo = fbm2(vec2(u.x * 4.0, u.y * 3.0 - t * 0.2)) * smoothstep(0.38, 0.1, u.y) * smoothstep(0.3, 0.0, abs(u.x - 0.5 - (0.38 - u.y) * 0.5));
    c = mix(cielo, roccia, monte) + vec3(1.0, 0.35, 0.05) * colata * 1.5 + vec3(0.35, 0.2, 0.18) * fumo * 0.6;
    c += vec3(1.0, 0.5, 0.1) * step(0.997, h1(floor(q / 4.0) + floor(t * 6.0))) * (1.0 - monte);
  } else if (mondo < 10.5) { // TORINO: gianduiotti nella carta dorata
    vec2 g = q / vec2(150.0, 110.0); vec2 id = floor(g + vec2(mod(floor(g.y), 2.0) * 0.5, 0.0)); vec2 f = fract(g + vec2(mod(floor(g.y), 2.0) * 0.5, 0.0)) - 0.5;
    float giandu = step(abs(f.x), 0.38 - (f.y + 0.5) * 0.12) * step(abs(f.y), 0.36);
    float pieghe = vrum(q * 0.06 + id * 3.0);
    c = mix(vec3(0.12, 0.06, 0.03), vec3(0.85, 0.64, 0.25) * (0.6 + 0.6 * pieghe), giandu) * 0.55;
  } else if (mondo > 12.5) { // PISA: cielo e prato dei Miracoli
    float prato = smoothstep(0.74, 0.76, u.y);
    c = mix(mix(vec3(0.35, 0.6, 0.9), vec3(0.75, 0.86, 0.97), u.y * 1.3), vec3(0.15, 0.42, 0.12) * (0.8 + 0.3 * vrum(q * 0.05)), prato);
    c *= 0.6;
  } else if (mondo > 11.5) { // NAPOLI: tovaglia a quadretti
    vec2 g = floor(q / 64.0);
    float a1 = mod(g.x, 2.0), a2 = mod(g.y, 2.0);
    vec3 rosso = vec3(0.75, 0.06, 0.06), bianco = vec3(0.97, 0.96, 0.93);
    c = a1 + a2 < 0.5 ? rosso : a1 + a2 > 1.5 ? bianco : mix(rosso, bianco, 0.5);
    c *= (0.93 + 0.07 * vrum(q * 0.3)) * 0.68;
  } else { // CODICE: un editor con i numeri di riga
    float riga = floor(q.y / 30.0);
    float col = floor(q.x / 15.0);
    float lungh = 10.0 + h1(vec2(riga, 1.0)) * 50.0;
    float rientro = floor(h1(vec2(riga, 2.0)) * 4.0) * 2.0;
    float car = step(rientro + 5.0, col) * step(col, rientro + 5.0 + lungh) * step(0.3, h1(vec2(col, riga))) * step(0.2, fract(q.y / 30.0)) * step(fract(q.y / 30.0), 0.7);
    float numero = step(col, 3.0) * step(0.2, fract(q.y / 30.0)) * step(fract(q.y / 30.0), 0.7) * step(0.5, h1(vec2(col, riga + 7.0)));
    c = vec3(0.012, 0.016, 0.014) + vec3(0.25, 0.88, 0.56) * car * 0.28 + vec3(0.4) * numero * 0.12;
  }
  return c;
}
`;
