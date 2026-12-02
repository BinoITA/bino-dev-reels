// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La pizzeria intorno al forno: il muro di fondo con la finestra sul Vesuvio all'imbrunire (il golfo, le luci
// della costa che tremolano), il tavolo con la tovaglia a quadri rossi e bianchi infarinata sotto i piedi di Bino.
import React, { useMemo } from "react";
import * as THREE from "three";
import { aSchermo, luminoso, materiale } from "./attrezzi";
import { ALTO_NAPOLI, BOCCA } from "./Forno";

// ---------------------------------------------------------------- misure
export const Z_MURO = -40;
const Z_FUORI = -230;
// la finestra sullo schermo (px): a sinistra dell'antenna, sopra lo schermo di Bino
const F_PX = { x0: 26, x1: 410, y0: 340, y1: 690 };
const fa = aSchermo(F_PX.x0, F_PX.y1, Z_MURO, 0.84, ALTO_NAPOLI);
const fb = aSchermo(F_PX.x1, F_PX.y0, Z_MURO, 0.84, ALTO_NAPOLI);
export const FINESTRA = { x0: fa.x, x1: fb.x, y0: fa.y, y1: fb.y };
const centroFuori = aSchermo((F_PX.x0 + F_PX.x1) / 2, (F_PX.y0 + F_PX.y1) / 2 + 20, Z_FUORI, 0.84, ALTO_NAPOLI);
const larghezzaFuori = aSchermo(F_PX.x1, 500, Z_FUORI, 0.84, ALTO_NAPOLI).x - aSchermo(F_PX.x0, 500, Z_FUORI, 0.84, ALTO_NAPOLI).x;

const GLSL_MURO = /* glsl */ `
uniform vec4 uFinestra; // x0 x1 y0 y1
uniform vec3 uFuoco; // dove sta la bocca del forno
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  if (pm.x > uFinestra.x && pm.x < uFinestra.y && pm.y > uFinestra.z && pm.y < uFinestra.w) discard;
  vec2 q = pm.xy;
  // intonaco vecchio e scuro, caldo, con macchie e crepe
  float n = n_f(q * 0.18) * 0.7 + 0.3 * n_f(q * 0.9);
  vec3 col = mix(vec3(0.022, 0.015, 0.011), vec3(0.065, 0.045, 0.032), n);
  vec3 v = n_vor(q * 0.35);
  col *= 1.0 - 0.4 * smoothstep(0.04, 0.0, v.y) * step(0.6, n_v(q * 0.2));
  gRuvido = 0.92;
  gAlt = 0.08 * n;
  // il riflesso del fuoco sul muro (luce che rimbalza)
  float dd = length((q - uFuoco.xy) * vec2(0.9, 1.1));
  gEmiss = vec3(0.5, 0.15, 0.03) * 0.22 * exp(-dd * 0.1) * (0.85 + 0.15 * sin(t * 11.0));
  return col;
}`;

// il panorama fuori dalla finestra: cielo all'imbrunire, il Vesuvio con il Somma, il golfo e le luci
const GLSL_FUORI = /* glsl */ `
uniform vec2 uC; uniform float uS;
float vesuvio(float x) {
  // visto dal golfo: il Somma a sinistra (cresta lunga, più bassa e frastagliata), la sella,
  // il Gran Cono a destra più alto con la cima tronca; le pendici scendono larghe fino al mare
  float somma = 0.25 * pow(max(1.0 - abs(x + 0.17) / 0.62, 0.0), 1.7);
  somma += 0.012 * (n_v(vec2(x * 55.0, 2.0)) - 0.5) * step(abs(x + 0.17), 0.3);
  float cono = 0.31 * pow(max(1.0 - abs(x - 0.12) / 0.6, 0.0), 2.2);
  cono = min(cono, 0.285 - 0.012 * smoothstep(0.035, 0.0, abs(x - 0.12)));
  float pendici = 0.075 * exp(-abs(x + 0.02) * 2.2);
  return max(max(somma, cono), pendici);
}
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 q = (pm.xy - uC) / uS; // la finestra va da -0,5 a 0,5 in x
  float mare = -0.2;
  // cielo
  float h = q.y - mare;
  vec3 cielo = mix(vec3(1.0, 0.42, 0.22), vec3(0.45, 0.22, 0.4), smoothstep(0.0, 0.32, h));
  cielo = mix(cielo, vec3(0.06, 0.07, 0.22), smoothstep(0.25, 0.85, h));
  cielo += vec3(1.4, 0.6, 0.25) * exp(-h * 12.0) * 0.5;
  // due strisce di nuvole accese dal tramonto
  float nuv = smoothstep(0.55, 0.85, n_f(vec2(q.x * 3.0 + t * 0.02, q.y * 14.0)));
  cielo = mix(cielo, vec3(1.0, 0.45, 0.4), nuv * smoothstep(0.1, 0.3, h) * smoothstep(0.6, 0.35, h) * 0.6);
  // stelline in alto
  vec2 sg = floor(q * 90.0);
  cielo += vec3(0.9) * step(0.993, n_h(sg)) * smoothstep(0.35, 0.7, h) * (0.6 + 0.4 * sin(t * 4.0 + n_h(sg) * 50.0));
  vec3 c = cielo;
  // il Vesuvio: sagoma blu-viola, un po' più chiara sul lato del tramonto
  float v = vesuvio(q.x) + mare;
  if (q.y < v) {
    float alto = clamp((q.y - mare) / 0.3, 0.0, 1.0);
    c = mix(vec3(0.05, 0.045, 0.1), vec3(0.16, 0.09, 0.17), alto);
    c += vec3(0.5, 0.2, 0.12) * smoothstep(0.012, 0.0, v - q.y) * 0.6; // bordo accesso dal cielo
    // foschia ai piedi
    c = mix(c, vec3(0.32, 0.16, 0.22), smoothstep(0.08, 0.0, q.y - mare) * 0.55);
    // paesi accesi sulle pendici basse
    vec2 g = floor(vec2(q.x * 120.0, q.y * 160.0));
    float paese = step(0.95, n_h(g)) * smoothstep(0.09, 0.01, q.y - mare) * step(mare + 0.004, q.y);
    c += vec3(2.2, 1.3, 0.5) * paese * (0.6 + 0.4 * sin(t * 6.0 + n_h(g + 3.0) * 40.0));
  }
  // il golfo: acqua scura con il riflesso del cielo e delle luci della costa
  if (q.y < mare) {
    float prof = mare - q.y;
    float onda = n_v(vec2(q.x * 30.0, prof * 220.0 - t * 1.2));
    c = mix(vec3(0.35, 0.16, 0.18), vec3(0.03, 0.04, 0.09), smoothstep(0.0, 0.12, prof)) * (0.7 + 0.5 * onda);
    vec2 g = floor(vec2(q.x * 120.0, 1.0));
    float luce = step(0.82, n_h(g)) * smoothstep(0.5, 0.0, abs(fract(q.x * 120.0) - 0.5) * 3.0);
    c += vec3(1.6, 0.9, 0.35) * luce * smoothstep(0.08, 0.0, prof) * onda * (0.6 + 0.4 * sin(t * 5.0 + g.x));
    // la costa: una fila di luci sull'acqua
    float riva = smoothstep(0.006, 0.0, abs(q.y - mare + 0.004));
    c += vec3(2.4, 1.5, 0.6) * riva * step(0.6, n_h(floor(vec2(q.x * 200.0, 7.0)))) * (0.7 + 0.3 * sin(t * 7.0 + q.x * 300.0));
  }
  return vec4(c, 1.0);
}`;

const GLSL_TOVAGLIA = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  vec2 q = pm.xz;
  // pieghe della stoffa
  float pieghe = n_f(q * vec2(0.09, 0.14) + 3.0);
  vec2 w = q + 0.35 * vec2(n_v(q * 0.11), n_v(q * 0.11 + 7.0));
  // quadretti: righe rosse sopra il bianco (dove si incrociano, rosso pieno)
  float L = 2.6;
  vec2 g = fract(w / L);
  vec2 aa = fwidth(w / L) * 1.2;
  vec2 rig = smoothstep(vec2(0.5) - aa, vec2(0.5) + aa, g) * smoothstep(vec2(1.0), vec2(1.0) - aa, g);
  float rosso = (rig.x + rig.y) * 0.5;
  vec3 bianco = vec3(0.46, 0.42, 0.36);
  vec3 ross = vec3(0.3, 0.014, 0.011);
  vec3 col = mix(bianco, ross, rosso);
  // trama del tessuto
  float filo = 0.5 + 0.5 * sin(w.x * 22.0) * sin(w.y * 22.0);
  col *= 0.88 + 0.12 * filo;
  // farina: chiazze intorno ai piedi di Bino e granelli sparsi
  float dB = length(q * vec2(1.0, 1.6));
  float farina = smoothstep(0.42, 0.7, n_f(q * 0.35 + 1.3)) * smoothstep(16.0, 4.0, dB);
  farina = max(farina, smoothstep(0.86, 0.95, n_v(q * 2.2)) * 0.6);
  col = mix(col, vec3(0.55, 0.52, 0.47), clamp(farina, 0.0, 1.0) * 0.85);
  // la luce cade su Bino: la tovaglia si spegne verso i bordi e verso la camera
  float pozza = exp(-dot(q * vec2(0.055, 0.07), q * vec2(0.055, 0.07)));
  col *= mix(0.16, 1.0, pozza);
  gAlt = 0.18 * pieghe + 0.006 * filo + 0.02 * farina;
  gRuvido = 0.92;
  return col;
}`;

export const Stanza: React.FC<{ t: number; dopo?: boolean }> = ({ t, dopo = false }) => {
  const parti = useMemo(() => {
    const muro = materiale("napoli-muro", GLSL_MURO, { roughness: 0.9 }, {
      uFinestra: { value: new THREE.Vector4(FINESTRA.x0, FINESTRA.x1, FINESTRA.y0, FINESTRA.y1) },
      uFuoco: { value: new THREE.Vector3(BOCCA.x, BOCCA.y + BOCCA.alta * 0.5, 0) },
    });
    const fuori = luminoso(GLSL_FUORI, {}, { uC: { value: new THREE.Vector2(centroFuori.x, centroFuori.y) }, uS: { value: larghezzaFuori } });
    const tovaglia = materiale("napoli-tovaglia", GLSL_TOVAGLIA, { roughness: 0.92 });
    const legno = new THREE.MeshStandardMaterial({ color: "#1d3326", roughness: 0.55, metalness: 0 });
    const marmo = new THREE.MeshStandardMaterial({ color: "#b9b2a6", roughness: 0.3, metalness: 0 });
    const intonaco = new THREE.MeshStandardMaterial({ color: "#4a3324", roughness: 0.95 });
    return { muro, fuori, tovaglia, legno, marmo, intonaco };
  }, []);
  parti.muro.u.uT.value = t;
  parti.fuori.u.uT.value = t;

  const { x0, x1, y0, y1 } = FINESTRA;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const fw = x1 - x0;
  const fh = y1 - y0;
  const sp = 3; // spessore del muro
  const tel = 0.55; // telaio
  return (
    <group>
      {/* muro di fondo con il buco della finestra */}
      <mesh material={parti.muro.mat} position={[0, 10, Z_MURO]} receiveShadow>
        <planeGeometry args={[220, 120]} />
      </mesh>
      {/* lo spessore del muro intorno alla finestra */}
      <mesh material={parti.intonaco} position={[cx, y1 + 0.01, Z_MURO - sp / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[fw, sp]} />
      </mesh>
      <mesh material={parti.intonaco} position={[x0 - 0.01, cy, Z_MURO - sp / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[sp, fh]} />
      </mesh>
      <mesh material={parti.intonaco} position={[x1 + 0.01, cy, Z_MURO - sp / 2]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[sp, fh]} />
      </mesh>
      {/* il davanzale di marmo */}
      <mesh material={parti.marmo} position={[cx, y0 - 0.25, Z_MURO - sp / 2 + 0.6]} castShadow receiveShadow>
        <boxGeometry args={[fw + 1.6, 0.5, sp + 1.2]} />
      </mesh>
      {/* il telaio verde con la croce */}
      {[
        [cx, y1 - tel / 2, fw, tel],
        [cx, y0 + tel / 2, fw, tel],
        [x0 + tel / 2, cy, tel, fh],
        [x1 - tel / 2, cy, tel, fh],
        [cx, cy, tel * 0.7, fh],
        [cx, y0 + fh * 0.62, fw, tel * 0.7],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} material={parti.legno} position={[x, y, Z_MURO - sp + 0.5]} castShadow>
          <boxGeometry args={[w, h, 0.5]} />
        </mesh>
      ))}
      {/* fuori: il golfo e il Vesuvio */}
      <mesh material={parti.fuori.mat} position={[centroFuori.x, centroFuori.y, Z_FUORI]}>
        <planeGeometry args={[larghezzaFuori * 3, larghezzaFuori * 3]} />
      </mesh>
      {/* una luce fredda dell'imbrunire che entra dalla finestra */}
      <spotLight position={[cx, cy, Z_MURO - 6]} angle={0.55} penumbra={0.8} intensity={dopo ? 15 : 45} distance={120} decay={1.5} color="#8fa6ff" />
      {/* il tavolo con la tovaglia */}
      <mesh material={parti.tovaglia.mat} position={[0, -8.5, 10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 62, 1, 1]} />
      </mesh>
      {/* il bordo del tavolo verso il forno (la tovaglia scende) */}
      <mesh material={parti.tovaglia.mat} position={[0, -12.5, -21]} receiveShadow>
        <planeGeometry args={[120, 8]} />
      </mesh>
    </group>
  );
};
