// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Palermo al tramonto: il cielo arancio e viola, Monte Pellegrino in controluce, San Cataldo con le cupole rosse,
// le palme che ondeggiano, i gabbiani, le luci della città che si accendono, le balàte di pietra lucida per terra
// e il vapore caldo che sale dall'arancina (Bino).
import React, { useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { aSchermo, luminoso, materiale } from "../napoli/attrezzi";
import { posaDelColpo } from "../Palco";
import type { Momento } from "../tipi";
import { Arancine } from "./Arancina";
import { Cassetta } from "./Cassetta";
import { Palma } from "./Palma";
import { ALTO_PALERMO, SanCataldo } from "./SanCataldo";

const A = ALTO_PALERMO;
const sch = (x: number, y: number, z: number) => aSchermo(x, y, z, 0.84, A);
const ORIZZONTE = 960 + (Math.tan(-A) / Math.tan(((15 / 0.84) * Math.PI) / 180)) * 960; // circa 1110 px
const Z_CIELO = -420;
const Z_MONTE = -280;
const cieloC = sch(540, ORIZZONTE, Z_CIELO);
const scalaCielo = sch(540, 0, Z_CIELO).y - cieloC.y; // unità dall'orizzonte alla cima dello schermo
const monteC = sch(400, ORIZZONTE, Z_MONTE);
const scalaMonte = sch(540, 0, Z_MONTE).y - monteC.y;

// il cielo: dal viola in alto all'arancio, il bagliore del sole appena tramontato a destra, nuvole accese
const GLSL_CIELO = /* glsl */ `
uniform vec3 uC; uniform float uS;
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 q = (pm.xy - uC.xy) / uS; // 0 all'orizzonte, 1 in cima allo schermo; x circa -0,6..0,6
  float h = q.y;
  vec3 c = mix(vec3(1.25, 0.58, 0.2), vec3(0.62, 0.2, 0.32), smoothstep(0.0, 0.1, h));
  c = mix(c, vec3(0.3, 0.12, 0.4), smoothstep(0.08, 0.32, h));
  c = mix(c, vec3(0.07, 0.05, 0.2), smoothstep(0.35, 0.95, h));
  // il sole appena sotto l'orizzonte, a destra
  vec2 s = vec2(0.42, -0.02);
  float ds = length((q - s) * vec2(1.0, 1.6));
  c += vec3(2.4, 1.3, 0.45) * exp(-ds * 5.5) + vec3(0.6, 0.2, 0.05) * exp(-ds * 1.6);
  // nuvole a strisce, accese di rosa e oro dal basso
  float nv = n_f(vec2(q.x * 2.2 + t * 0.015, q.y * 9.0 + 0.3 * n_v(q * 4.0)));
  float nuvola = smoothstep(0.52, 0.72, nv) * smoothstep(0.04, 0.14, h) * smoothstep(0.55, 0.3, h);
  vec3 cn = mix(vec3(1.1, 0.42, 0.42), vec3(0.32, 0.13, 0.36), smoothstep(0.1, 0.5, h));
  c = mix(c, cn, nuvola * 0.6);
  // sotto l'orizzonte: il mare del golfo, scuro, con la scia del sole
  if (h < 0.0) {
    float pr = -h;
    float onda = n_v(vec2(q.x * 60.0, pr * 400.0 - t * 2.0));
    c = mix(vec3(0.55, 0.22, 0.3), vec3(0.08, 0.04, 0.14), smoothstep(0.0, 0.05, pr)) * (0.75 + 0.4 * onda);
    c += vec3(2.0, 0.9, 0.3) * exp(-abs(q.x - 0.42) * 9.0) * smoothstep(0.65, 0.9, onda) * exp(-pr * 15.0);
    return vec4(c, 1.0);
  }
  // le prime stelle
  vec2 sg = floor(q * 260.0);
  c += vec3(0.6) * step(0.9993, n_h(sg)) * smoothstep(0.75, 1.0, h) * (0.6 + 0.4 * sin(t * 5.0 + n_h(sg + 1.0) * 60.0));
  return vec4(c, 1.0);
}`;

// Monte Pellegrino: la sagoma del promontorio, viola nella foschia, con il bordo acceso e le luci ai piedi
const GLSL_MONTE = /* glsl */ `
uniform vec3 uC; uniform float uS;
float profilo(float x) {
  // il promontorio: parete ripida sul mare a sinistra, cima larga e massiccia con qualche gobba,
  // poi una discesa lunga verso la città a destra
  float sale = smoothstep(-0.74, -0.6, x);
  float cima = 0.5 + 0.02 * sin(x * 15.0 + 1.0) + 0.012 * n_v(vec2(x * 30.0, 1.0));
  // un gradone a metà discesa, come il profilo visto dal porto
  float scende = 1.0 - 0.45 * smoothstep(0.0, 0.18, x) - 0.35 * smoothstep(0.32, 0.62, x);
  return sale * cima * scende;
}
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 q = (pm.xy - uC.xy) / uS;
  float p = profilo(q.x);
  if (q.y > p || q.y < -0.01) discard;
  float alto = clamp(q.y / p, 0.0, 1.0);
  vec3 c = mix(vec3(0.24, 0.1, 0.24), vec3(0.17, 0.08, 0.21), alto);
  // la parete di calcare: strati orizzontali e canaloni, accesa di rosa dove guarda il tramonto
  float strati = 0.5 + 0.5 * sin(q.y * 140.0 + 6.0 * n_v(q * vec2(8.0, 2.0)));
  c *= 0.8 + 0.25 * n_f(vec2(q.x * 30.0, q.y * 4.0)) + 0.1 * strati;
  float parete = smoothstep(-0.55, -0.68, q.x - 0.06 * q.y) * step(-0.75, q.x);
  c = mix(c, vec3(0.62, 0.28, 0.3) * (0.85 + 0.2 * strati), parete * smoothstep(0.0, 0.3, q.y) * 0.8);
  c += vec3(0.7, 0.3, 0.2) * smoothstep(0.01, 0.0, p - q.y) * 0.45;
  c = mix(c, vec3(0.9, 0.42, 0.3), smoothstep(0.12, 0.0, q.y) * 0.45); // foschia sul mare
  // le luci della città ai piedi
  vec2 g = floor(vec2(q.x * 150.0, q.y * 120.0));
  float luce = step(0.94, n_h(g)) * smoothstep(0.09, 0.0, q.y);
  c += vec3(2.6, 1.6, 0.6) * luce * (0.55 + 0.45 * sin(t * 6.0 + n_h(g + 2.0) * 50.0));
  return vec4(c, 1.0);
}`;

// le balàte: grandi lastre di pietra calcarea lisciate dai passi, che riflettono il cielo
const GLSL_BALATE = /* glsl */ `
vec3 superficie(vec3 pm, vec3 pl, vec3 nm, vec2 uv, float t) {
  // le lastre sono posate di sbieco rispetto alla strada
  vec2 q = mat2(0.866, -0.5, 0.5, 0.866) * pm.xz;
  vec2 qq = pm.xz;
  float P = 3.4;
  float fila = floor(q.y / P);
  float off = n_h(vec2(fila, 2.0)) * 7.0;
  float lun = 5.0 + 2.5 * n_h(vec2(fila, 9.0));
  vec2 g = vec2((q.x + off) / lun, q.y / P);
  vec2 id = floor(g); vec2 fr = fract(g);
  vec2 bb = min(fr, 1.0 - fr) * vec2(lun, P);
  float bordo = min(bb.x, bb.y);
  float giunto = smoothstep(0.03, 0.12, bordo);
  float k = n_h(id + 7.0);
  vec3 col = mix(vec3(0.075, 0.066, 0.058), vec3(0.14, 0.12, 0.1), k) * (0.7 + 0.4 * n_f(q * 0.7 + k * 10.0));
  // macchie di usura e qualche crepa
  col *= 1.0 - 0.25 * smoothstep(0.55, 0.8, n_f(q * 1.7 + k * 3.0));
  vec3 cr = n_vor(q * 0.6 + k * 5.0);
  col *= 1.0 - 0.5 * smoothstep(0.03, 0.0, cr.y) * step(0.75, n_h(id + 3.0));
  col = mix(vec3(0.04, 0.035, 0.03), col, giunto);
  // consumate: il centro della lastra più liscio e lucido
  gRuvido = mix(0.95, 0.75, smoothstep(0.1, 0.8, bordo) * (0.6 + 0.4 * k));
  gAlt = 0.035 * smoothstep(0.0, 0.25, bordo) + 0.02 * n_f(q * 3.0);
  // la luce cade su Bino, la strada si spegne verso i bordi
  float pozza = exp(-dot(qq * vec2(0.05, 0.065), qq * vec2(0.05, 0.065)));
  col *= mix(0.16, 1.0, pozza);
  return col;
}`;

// il vapore caldo che sale: veli che si arricciano e svaniscono in alto
const GLSL_VAPORE = /* glsl */ `
uniform float uSeme;
vec4 colore(vec3 pm, vec2 uv, float t) {
  vec2 p = uv;
  float sale = t * 1.6 + uSeme;
  float curva = 0.18 * sin(p.y * 4.0 - sale * 1.7 + uSeme) * p.y;
  float n = n_f(vec2((p.x + curva) * 3.0 + uSeme, p.y * 2.2 - sale));
  float filo = smoothstep(0.42, 0.0, abs(p.x - 0.5 + curva - 0.08 * (n - 0.5)) - 0.02 - 0.12 * p.y);
  float a = filo * smoothstep(0.42, 0.78, n) * smoothstep(0.0, 0.04, p.y) * smoothstep(1.0, 0.3, p.y);
  return vec4(vec3(1.0, 0.93, 0.86), a * 0.45);
}`;

/** I gabbiani: due ali che battono, in volo attraverso il cielo. */
const Gabbiani: React.FC<{ t: number; t0: number }> = ({ t, t0 }) => {
  const dati = useMemo(() => {
    const rnd = generatore(5);
    const mat = new THREE.MeshBasicMaterial({ color: "#1a0e14", side: THREE.DoubleSide });
    const ala = new THREE.BufferGeometry();
    ala.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1.4, 0.15, -0.25, 0.2, 0, 0.45, 1.4, 0.15, -0.25, 2.3, -0.25, 0.1, 0.2, 0, 0.45], 3));
    ala.computeVertexNormals();
    const uccelli = Array.from({ length: 6 }, (_, i) => {
      const z = -120 - rnd() * 80;
      const a = sch(60 + rnd() * 900, 420 + rnd() * 220, z);
      return { x0: a.x, y0: a.y, z, v: 6 + rnd() * 5, fase: rnd() * 6.28, scala: 1.4 + rnd() * 0.8, i };
    });
    return { mat, ala, uccelli };
  }, []);
  return (
    <>
      {dati.uccelli.map((u) => {
        const battito = 0.55 * Math.sin(t * 9 + u.fase);
        const giro = 90;
        const x = u.x0 - giro / 2 + ((((u.v * (t - t0) + giro / 2) % giro) + giro) % giro);
        const y = u.y0 + 0.8 * Math.sin(t * 1.5 + u.fase);
        return (
          <group key={u.i} position={[x, y, u.z]} scale={u.scala}>
            <mesh geometry={dati.ala} material={dati.mat} rotation={[0, 0, battito]} />
            <mesh geometry={dati.ala} material={dati.mat} rotation={[0, Math.PI, battito]} />
          </group>
        );
      })}
    </>
  );
};

export const MondoPalermo: React.FC<{ m: Momento }> = ({ m }) => {
  const t = m.t;
  const parti = useMemo(() => {
    const cielo = luminoso(GLSL_CIELO, {}, { uC: { value: cieloC }, uS: { value: scalaCielo } });
    const monte = luminoso(GLSL_MONTE, {}, { uC: { value: monteC }, uS: { value: scalaMonte } });
    const balate = materiale("palermo-balate", GLSL_BALATE, { roughness: 0.5, envMapIntensity: 0.15 });
    const vapori = [0, 1, 2, 3].map((i) => luminoso(GLSL_VAPORE, { trasparente: true, lato: THREE.DoubleSide }, { uSeme: { value: i * 2.3 + 0.7 } }));
    // due fari freddi da dietro, a destra e a sinistra, stretti su Bino: disegnano il bordo viola
    // sui fianchi dei cubetti senza accendere la strada né le arancine
    const bordi = [-1, 1].map((lato) => {
      const s = new THREE.SpotLight("#8E7CFF", 650, 60, 0.3, 0.5, 1.4);
      s.position.set(lato * 15, 11, -13);
      s.target.position.set(lato * 2, 1, 0);
      return s;
    });
    return { cielo, monte, balate, vapori, bordi };
  }, []);
  for (const x of [parti.cielo, parti.monte, parti.balate, ...parti.vapori]) x.u.uT.value = t;
  // palme: una grande a sinistra davanti, una più lontana a destra dietro la chiesa
  const pSx = sch(70, 1250, -24);
  const pDx = sch(1060, 1180, -34);
  // il vapore esce dalla lampadina-antenna e segue Bino quando salta
  const sy = posaDelColpo(m.t, m.b).y ?? 0;
  // l'arancina vera a sinistra dei piedi, davanti e a fuoco
  const RA = 2.2;
  const intera: [number, number, number] = [sch(95, 1300, 10).x, -8.5 + RA * 1.02, 10];
  const tagliata: [number, number, number] = [sch(240, 1300, 16).x, -8.5 + RA * 0.5, 16];
  const zC = 27;
  const cassetta: [number, number, number] = [sch(940, 1500, zC).x, -8.5, zC];
  return (
    <>
      <mesh material={parti.cielo.mat} position={[cieloC.x, cieloC.y + scalaCielo * 0.3, Z_CIELO]}>
        <planeGeometry args={[scalaCielo * 4, scalaCielo * 3]} />
      </mesh>
      <mesh material={parti.monte.mat} position={[monteC.x, monteC.y + scalaMonte * 0.3, Z_MONTE]}>
        <planeGeometry args={[scalaMonte * 3, scalaMonte * 1.6]} />
      </mesh>
      <SanCataldo />
      <Palma pos={[pSx.x, -8.5, -24]} alta={33} seme={3} t={t} vento={1.2} />
      <Palma pos={[pDx.x, -8.5, -34]} alta={34} seme={8} t={t} vento={1} />
      <Gabbiani t={t} t0={m.inizio} />
      {/* le balàte */}
      <mesh material={parti.balate.mat} position={[0, -8.5, -40]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 230]} />
      </mesh>
      {/* il vapore che sale dalla lampadina-antenna di Bino */}
      {[
        [0.1, 1.0, 2.6, 6.5],
        [-0.5, 1.5, 2.2, 5.5],
        [0.6, 0.6, 2.4, 6.0],
        [-0.1, 2.0, 3.0, 7.5],
      ].map(([x, z, w, h], i) => (
        <mesh key={i} material={parti.vapori[i].mat} position={[x, 8.0 + sy + h / 2, z]} scale={[w, h, 1]}>
          <planeGeometry args={[1, 1]} />
        </mesh>
      ))}
      <Arancine t={t} R={RA} tagliata={tagliata} intera={intera} />
      <Cassetta pos={cassetta} rot={-0.35} />
      {/* la luce fredda da dietro che disegna il bordo di Bino */}
      {parti.bordi.map((b, i) => (
        <group key={i}>
          <primitive object={b} />
          <primitive object={b.target} />
        </group>
      ))}
      <pointLight position={[0, 7, -5]} intensity={90} distance={16} decay={1.8} color="#8E7CFF" />
      {/* la luce calda del tramonto che rimbalza da destra sulla strada */}
      <pointLight position={[24, 4, -6]} intensity={40} distance={60} decay={1.5} color="#ff9a55" />
    </>
  );
};
