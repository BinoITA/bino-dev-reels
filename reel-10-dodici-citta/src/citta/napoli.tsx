// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Napoli (02/12, colpi 12-16; e il fotogramma 0 del video). Bino è una pizza vera: cornicione gonfio con le bolle
// e le macchie bruciate a leopardo, schermo di pomodoro scuro e lucido, occhi e sorriso di mozzarella fusa,
// guance di pomodorino, pancia di margherita con il basilico. Dietro: il forno a legna acceso, la finestra sul
// Vesuvio all'imbrunire, la tovaglia a quadri e la farina che vola nella luce.
// Colpo di scena: sul colpo 13 Bino viene lanciato in aria e gira come la pasta della pizza, ricade sul 14.
import { loadFont as carica } from "@remotion/google-fonts/DancingScript";
import { useThree } from "@react-three/fiber";
import React from "react";
import * as THREE from "three";
import { CAM, colpo } from "../ancora";
import { ALTO_NAPOLI, Forno } from "./napoli/Forno";
import { Lampada } from "./napoli/Lampada";
import { Polvere, Sbuffo } from "./napoli/Polvere";
import { Stanza } from "./napoli/Stanza";
import { PRELUDIO } from "./comune";
import type { Citta, Momento, Posa } from "./tipi";

const { fontFamily: dancing } = carica("normal", { weights: ["700"], subsets: ["latin"] });

// il lancio della pizza: parte sul colpo forte 12, ricade sul colpo forte 13 (Napoli dura dai colpi 11 al 14)
const T_LANCIO = colpo(12);
const T_ATTERRA = colpo(13);
const VOLO = T_ATTERRA - T_LANCIO;
const ALTEZZA = 9.5;
const facile = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const liscia = (a: number, b: number, x: number) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/** Quanto è in alto il centro di Bino (unità) durante il lancio. */
const quotaLancio = (t: number) => {
  const k = (t - T_LANCIO) / VOLO;
  return k > 0 && k < 1 ? ALTEZZA * 4 * k * (1 - k) : 0;
};

/** Il lampo del fotogramma 0 (colpi 0-1): il primo fotogramma resta quello di sempre (il loop ci torna sopra),
 * poi Bino si carica (fotogrammi 2-3) e fa un saltello. */
const posaLampo = (m: Momento): Posa => {
  const d = m.t - m.inizio;
  if (d < 0.05) return {};
  if (d < 0.13) return { schiaccia: 1 - 0.1 * Math.sin((((d - 0.05) / 0.08) * Math.PI) / 2) };
  const k = Math.min(1, (d - 0.13) / 0.27);
  return { y: 2.8 * Math.sin(Math.PI * k), schiaccia: 1 + 0.07 * Math.sin(Math.PI * k) - 0.1 * Math.max(0, 1 - k * 5), inclina: 0.05 * Math.sin(2 * Math.PI * k) };
};
/** Quanto si ravviva il fuoco: nel lampo dal terzo fotogramma, dopo il drop quando Bino viene lanciato. */
const vampata = (m: Momento) => {
  if (m.lampo) {
    const d = m.t - m.inizio;
    // (nel ricapitolo finale il lampo può partire molto dopo: la vampata si spegne entro un secondo)
    return d < 0.04 ? 0 : Math.min(1, (d - 0.04) / 0.08) * (1 - 0.3 * Math.min(1, Math.max(0, (d - 0.2) / 0.2))) * (1 - Math.min(1, Math.max(0, (d - 0.6) / 0.3)));
  }
  return m.t < T_LANCIO ? 0 : Math.exp(-(m.t - T_LANCIO) / 0.45) * Math.min(1, (m.t - T_LANCIO) / 0.06);
};

/**
 * Il giro del pizzaiolo: sul colpo 12 Bino parte, si sdraia quasi orizzontale come un disco di pasta (inclinato
 * verso la camera, così la pizza si vede), gira su sé stesso due volte attorno all'asse verticale e si raddrizza
 * per ricadere in piedi sul colpo 13.
 */
const posaNapoli = (m: Momento): Posa => {
  if (m.lampo) return posaLampo(m);
  const t = m.t;
  // si carica: un attimo schiacciato prima del lancio
  if (t >= T_LANCIO - 0.1 && t < T_LANCIO) {
    const k = (t - (T_LANCIO - 0.1)) / 0.1;
    return { schiaccia: 1 - 0.13 * Math.sin((k * Math.PI) / 2), battito: false };
  }
  if (t >= T_LANCIO && t < T_ATTERRA) {
    const k = (t - T_LANCIO) / VOLO;
    // sdraiato (rotazione attorno all'asse x, perno sui piedi): 0 → 60° → 0
    const th = -1.05 * (liscia(0.0, 0.3, k) - liscia(0.72, 1.0, k));
    const sy = 1 + 0.08 * Math.exp(-k * 10) - 0.06 * Math.sin(Math.PI * k);
    // il centro di Bino resta sull'asse e sale con il lancio (compensa il perno sui piedi)
    const H = quotaLancio(t);
    const y = H + 8.5 - 8.5 * sy * Math.cos(th);
    const z = -8.5 * sy * Math.sin(th) - 1.5 * Math.sin(Math.PI * k);
    return { y, z, avanti: th, ruota: -4 * Math.PI * facile(k), schiaccia: sy, battito: false };
  }
  // ricade: schiacciata forte e rimbalzo (niente salto automatico del colpo 13)
  if (t >= T_ATTERRA && t < T_ATTERRA + 0.35) {
    const d = t - T_ATTERRA;
    return { schiaccia: 1 - 0.2 * Math.exp(-d / 0.07) * Math.cos(d * 26), battito: false };
  }
  return {};
};

// i cubetti: il cornicione gonfio e in avanti, il sugo più in basso, la mozzarella sopra il sugo
const BASILICO = new Set(["12,7"]);
const perCella = (r: number, c: number, parte: number, o: THREE.Object3D) => {
  const crosta = (parte === 0 && !BASILICO.has(`${r},${c}`)) || (parte === 3 && r <= 1) || (parte === 1 && r === 2);
  const schermo = parte === 1 && r >= 4 && r <= 9;
  const arti = parte === 1 && r >= 11;
  if (crosta) {
    // pasta che lievita: cubetti un po' storti, più gonfi, a altezze diverse
    const h = (k: number) => {
      const x = Math.sin(r * 12.9898 + c * 78.233 + k * 37.719) * 43758.5453;
      return x - Math.floor(x) - 0.5;
    };
    o.scale.set(1.12 + 0.04 * h(1), 1.12 + 0.04 * h(2), 1.35 + 0.25 * h(3));
    o.position.z += 0.2 + 0.07 * h(4);
    o.rotation.x += 0.07 * h(5);
    o.rotation.y += 0.07 * h(6);
    o.rotation.z += 0.03 * h(7);
  } else if (schermo || parte === 4) {
    o.scale.set(1.065, 1.065, 0.9);
    o.position.z -= 0.05;
  } else if (parte === 2) {
    o.scale.set(1.065, 1.065, 1.0);
    o.position.z += 0.05;
  } else if (arti) {
    o.scale.set(1.02, 1.02, 1.1);
    o.position.z += 0.05;
  } else {
    o.scale.set(1.065, 1.065, 1.0);
  }
};

const GLSL_NAPOLI = /* glsl */ `
const vec2 NAP_W[14] = vec2[14](vec2(4.0, 5.0), vec2(5.0, 5.0), vec2(10.0, 5.0), vec2(11.0, 5.0), vec2(3.0, 6.0), vec2(6.0, 6.0), vec2(9.0, 6.0), vec2(12.0, 6.0), vec2(5.0, 8.0), vec2(10.0, 8.0), vec2(6.0, 9.0), vec2(7.0, 9.0), vec2(8.0, 9.0), vec2(9.0, 9.0));
// distanza (unità) dalla mozzarella degli occhi e del sorriso
float nap_distW(vec2 p) {
  float d = 9.0;
  for (int i = 0; i < 14; i++) {
    vec2 c = NAP_W[i];
    vec2 q = max(max(vec2(c.x, -c.y) - p, p - vec2(c.x + 1.0, 1.0 - c.y)), 0.0);
    d = min(d, length(q));
  }
  return d;
}
vec3 nap_vor(vec2 p) {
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
// il cornicione: dorato, gonfio (rigonfiamenti morbidi con la cima bruciata), leopardato a gruppi, un velo di farina
vec3 nap_crosta(vec2 p, float bruno, inout float lucido) {
  float n = fbm2(p * 1.1 + 0.3);
  vec3 c = mix(vec3(0.27, 0.1, 0.02), vec3(0.56, 0.27, 0.065), n);
  float gonfio = smoothstep(0.38, 0.82, fbm2(p * 0.95 + 3.1));
  c = mix(c, vec3(0.2, 0.07, 0.018), clamp(gonfio * 0.5 + bruno, 0.0, 1.0));
  c = mix(c, vec3(0.6, 0.4, 0.19), smoothstep(0.3, 0.0, gonfio) * 0.3);
  // leopardatura: bollicine bruciate, rade, di misure diverse, con l'alone marrone
  vec2 pw = p + 0.08 * vec2(vrum(p * 9.0), vrum(p * 9.0 + 4.0));
  vec3 vl = nap_vor(pw * 3.0 + 11.0);
  float gruppo = smoothstep(0.35, 0.7, fbm2(p * 0.7 + 1.0)) * 0.5 + gonfio * 0.5;
  float sceglie = step(0.7 - 0.3 * gruppo, vl.z);
  float rl = 0.17 + 0.22 * fract(vl.z * 17.3) * fract(vl.z * 5.1 + 0.3); // nello spazio delle celle (×3)
  float dl = vl.x * (0.8 + 0.45 * vrum(pw * 16.0));
  float alone = sceglie * smoothstep(rl * 2.1, rl * 0.85, dl);
  float macchia = sceglie * smoothstep(rl, rl * 0.55, dl);
  c = mix(c, vec3(0.13, 0.04, 0.01), alone * 0.85);
  c = mix(c, vec3(0.03, 0.013, 0.007), macchia * 0.92);
  // due o tre bolle grandi bruciate in cima
  vec3 vb = nap_vor(p * 0.55 + 7.7);
  float big = step(0.62, vb.z) * smoothstep(0.32, 0.1, vb.x * (0.85 + 0.3 * vrum(p * 5.0)));
  c = mix(c, vec3(0.035, 0.016, 0.008), big * 0.9);
  // farina: velo opaco chiaro nelle valli
  float farina = smoothstep(0.5, 0.85, fbm2(p * 2.4 + 2.0)) * (1.0 - macchia) * (1.0 - gonfio) * 0.35;
  c = mix(c, vec3(0.5, 0.46, 0.4), farina);
  gAltezza = 0.16 * gonfio * gonfio + 0.08 * big + 0.03 * macchia + 0.02 * fbm2(p * 5.0);
  lucido = 0.1 + 0.08 * gonfio * (1.0 - farina);
  return c;
}
// il pomodoro: rosso scuro e lucido, più chiaro dove è sottile, origano
vec3 nap_sugo(vec2 p, float chiaro, inout float lucido) {
  float n = fbm2(p * 1.6 + 2.0);
  vec3 c = mix(vec3(0.15, 0.008, 0.003), vec3(0.34, 0.025, 0.006), n);
  c = mix(c, vec3(0.55, 0.1, 0.015), smoothstep(0.6, 0.85, fbm2(p * 2.7 + 9.0)) * 0.4);
  c *= 1.0 + chiaro;
  vec2 g = p * 11.0;
  float sp = step(0.955, h1(floor(g))) * smoothstep(0.45, 0.15, length(fract(g) - 0.5));
  c = mix(c, vec3(0.025, 0.03, 0.008), sp * 0.85);
  gAltezza = 0.03 * fbm2(p * 2.4);
  lucido = 0.74;
  return c;
}
// la mozzarella fusa: bianca e lucida, spessa al centro, rosata dove è sottile sul sugo
vec3 nap_mozz(vec2 p, float spessore, inout float lucido) {
  float n = fbm2(p * 3.0);
  vec3 c = mix(vec3(0.78, 0.74, 0.62), vec3(0.95, 0.93, 0.86), n);
  float oro = smoothstep(0.7, 0.88, fbm2(p * 3.6 + 5.0));
  c = mix(c, vec3(0.72, 0.46, 0.17), oro * 0.4);
  c = mix(vec3(0.55, 0.16, 0.1), c, smoothstep(0.0, 0.55, spessore));
  gAltezza = 0.07 * spessore + 0.012 * n;
  lucido = 0.55;
  return c;
}
// una foglia di basilico (forma, venatura, curva): ritorna quanto copre
float nap_foglia(vec2 p, vec2 c, float an, float lung, inout vec3 col, inout float lucido) {
  vec2 q = p - c;
  q = mat2(cos(an), sin(an), -sin(an), cos(an)) * q / lung;
  float x = q.x + 0.5;
  float w = 0.3 * pow(max(sin(3.1416 * clamp(x, 0.0, 1.0)), 0.0), 0.75) * (1.0 - 0.3 * x);
  float dentro = smoothstep(0.015, -0.015, abs(q.y) - w) * step(0.0, x) * step(x, 1.0);
  if (dentro <= 0.0) return 0.0;
  float vena = smoothstep(0.022, 0.0, abs(q.y)) * smoothstep(0.02, 0.1, x);
  float lat = smoothstep(0.05, 0.0, abs(fract((x - abs(q.y) * 1.3) * 7.0) - 0.5) - 0.42) * smoothstep(0.03, 0.12, abs(q.y));
  vec3 f = mix(vec3(0.02, 0.13, 0.01), vec3(0.06, 0.3, 0.025), smoothstep(0.0, w + 0.001, w - abs(q.y)) * 0.7 + 0.3 * vrum(p * 8.0));
  f = mix(f, vec3(0.1, 0.36, 0.06), vena * 0.6 + lat * 0.25);
  f *= 1.0 - 0.45 * smoothstep(0.6, 0.0, w - abs(q.y)) * smoothstep(0.75, 1.0, x); // la punta un po' cotta
  col = mix(col, f, dentro);
  gAltezza = mix(gAltezza, 0.12 + 0.05 * (1.0 - (q.y * q.y) / (w * w + 0.001)) - 0.02 * vena, dentro);
  lucido = mix(lucido, 0.66, dentro);
  return dentro;
}

vec3 faccia_napoli(vec2 uv, vec2 cella, float parte, float t, inout float luce, inout float lucido) {
  ${PRELUDIO}
  float col_ = cella.x, riga = cella.y;
  bool corpo = riga > 10.5 && riga < 14.5 && (Y || (G && abs(col_ - 7.0) < 0.5) || (W && abs(col_ - 8.0) < 0.5));
  bool schermo = K && riga > 3.5 && riga < 9.5;
  bool arti = K && riga > 10.5;
  vec3 c;
  if (corpo) {
    // la pancia: margherita, pomodoro vivo con quattro chiazze di mozzarella fusa e il basilico
    c = nap_sugo(p, 1.3, lucido);
    float mz = 0.0;
    vec3 bl[5] = vec3[5](vec3(5.0, -12.7, 1.25), vec3(9.6, -10.9, 1.0), vec3(11.7, -13.4, 0.95), vec3(8.5, -11.6, 0.75), vec3(3.9, -10.5, 0.6));
    for (int i = 0; i < 5; i++) {
      float dd = length(p - bl[i].xy) / bl[i].z + 0.3 * (vrum(p * 3.0 + float(i)) - 0.5);
      mz = max(mz, smoothstep(1.0, 0.8, dd) * smoothstep(1.05, 0.35, dd));
    }
    if (W) mz = max(mz, 0.9);
    if (mz > 0.0) {
      float lm = lucido;
      vec3 m = nap_mozz(p, mz, lm);
      c = mix(c, m, smoothstep(0.0, 0.3, mz));
      lucido = mix(lucido, lm, smoothstep(0.0, 0.3, mz));
    }
    nap_foglia(p, vec2(6.4, -10.8), 0.25, 1.8, c, lucido);
    nap_foglia(p, vec2(10.0, -13.1), 2.7, 1.7, c, lucido);
    nap_foglia(p, vec2(7.3, -11.7), -1.0, 1.25, c, lucido);
    return c;
  }
  if (schermo) {
    c = nap_sugo(p, 0.0, lucido);
    // la mozzarella degli occhi cola un po' sul sugo intorno
    float dw = nap_distW(p) + 0.09 * (vrum(p * 5.0) - 0.5);
    float cola = smoothstep(0.2, 0.08, dw);
    if (cola > 0.0) {
      float lm = lucido;
      vec3 m = nap_mozz(p, cola * 0.7, lm);
      c = mix(c, m, cola);
      lucido = mix(lucido, lm, cola);
    }
    // il bordo del sugo vicino al cornicione è più cotto
    float bordo = min(min(p.x - 2.0, 14.0 - p.x), min(-3.0 - p.y, p.y + 9.0));
    c *= mix(0.55, 1.0, smoothstep(0.0, 0.35, bordo));
    return c;
  }
  if (W) {
    // spessa e morbida, senza smussi: la forma la danno le colate sul sugo intorno
    return nap_mozz(p, 0.8 + 0.2 * vrum(p * 2.0), lucido);
  }
  if (parte > 3.5) {
    // la guancia: un pomodorino intero, rosso e lucido, sul sugo
    float rq = length(d * vec2(1.0, 1.1));
    vec3 s = nap_sugo(p, 0.0, lucido);
    vec3 pom = mix(vec3(0.85, 0.07, 0.02), vec3(0.45, 0.02, 0.008), smoothstep(0.0, 0.42, length(d - vec2(-0.08, 0.1))));
    float dentro = smoothstep(0.43, 0.39, rq);
    c = mix(s, pom, dentro);
    // il picciolo verde
    float pic = smoothstep(0.07, 0.03, length((d - vec2(0.04, 0.3)) * vec2(1.0, 1.8)));
    c = mix(c, vec3(0.05, 0.2, 0.02), pic * dentro);
    gAltezza = 0.12 * sqrt(max(0.0, 1.0 - rq * rq / 0.17)) * dentro;
    lucido = mix(lucido, 0.85, dentro);
    return c;
  }
  if (G && abs(col_ - 7.0) < 0.5 && abs(riga - 12.0) < 0.5) return nap_sugo(p, 1.4, lucido);
  // cornicione (cornice, mani, piedi, antenna); braccia e gambe più cotte
  float bruno = arti ? 0.45 : (K ? 0.3 : 0.0);
  c = nap_crosta(p, bruno, lucido);
  return c;
}
`;

/**
 * Lampo (fotogramma 0): al primo fotogramma la camera è quella del palco (il loop ci torna sopra identico),
 * poi spinge verso Bino. Dopo il drop: inquadratura diversa dal fotogramma 0, più bassa e più vicina, appena
 * girata da destra così la finestra con il Vesuvio resta in alto a sinistra; Bino più in alto (piedi sopra
 * y 1300, sopra la targhetta); la camera segue un po' Bino quando vola.
 */
export const DOPO_NAPOLI = { giro: 0.06, alto: 0.17, zoom: 0.9, su: -1.6 };
const cameraNapoli = (m: Momento) => {
  if (m.lampo) {
    const k = Math.min(1, Math.max(0, (m.t - m.inizio - 0.03) / 0.37));
    return { zoom: 0.8 + 0.13 * (1 - (1 - k) * (1 - k)) };
  }
  const e = 0.5 * m.avanti + 0.5 * m.avanti * m.avanti * (3 - 2 * m.avanti);
  const D = DOPO_NAPOLI;
  return {
    giro: D.giro - 0.06 * e,
    alto: D.alto,
    zoom: D.zoom + 0.03 * e,
    centro: [0, CAM.guardaY + D.su + 0.3 * quotaLancio(m.t), 0] as [number, number, number],
  };
};

/** Un faro bianco caldo da dietro a sinistra, stretto su Bino (solo dopo il drop: il fotogramma 0 non cambia). */
const Bordo: React.FC<{ t: number }> = ({ t }) => {
  const luce = React.useMemo(() => {
    const s = new THREE.SpotLight("#fff0dc", 900, 70, 0.3, 0.5, 1.4);
    s.position.set(-13, 21, -14);
    s.target.position.set(-1, 3, 0);
    return s;
  }, []);
  // durante il lancio la pizza guarda in su e il faro la colpiva in pieno (un fotogramma rosa slavato): si abbassa
  const inVolo = Math.min(1, Math.max(0, (t - (T_LANCIO - 0.06)) / 0.06)) * Math.min(1, Math.max(0, (T_ATTERRA + 0.02 - t) / 0.08));
  luce.intensity = 900 * (1 - 0.9 * inVolo);
  return (
    <>
      <primitive object={luce} />
      <primitive object={luce.target} />
    </>
  );
};

const MondoNapoli: Citta["Mondo"] = ({ m }) => {
  const t = m.t;
  // durante il lancio la pizza, lucida, si inclina verso il soffitto e rifletteva l'ambiente chiaro (un fotogramma
  // rosa slavato): per il tempo del volo i riflessi dell'ambiente scendono (il palco li reimposta a ogni fotogramma)
  const { scene } = useThree();
  if (!m.lampo) {
    const inVolo = Math.min(1, Math.max(0, (t - (T_LANCIO - 0.04)) / 0.05)) * Math.min(1, Math.max(0, (T_ATTERRA + 0.04 - t) / 0.1));
    scene.environmentIntensity *= 1 - 0.85 * inVolo;
  }
  return (
    <>
      <Stanza t={t} dopo={!m.lampo} />
      <Forno t={t} vampata={vampata(m)} scintille={m.lampo ? m.inizio + 0.05 : T_LANCIO} dopo={!m.lampo} />
      {/* farina che galleggia nella luce calda (nel lampo una folata: al fotogramma 0 è identica, poi corre) */}
      <Polvere n={260} seme={7} scatola={[-22, 22, -9, 24, -18, 26]} vento={m.lampo ? [6, 2.2, 3] : [0.5, 0.35, 0.2]} dim={3.6} colore="#ffe2b8" alfa={0.55} t={t} additivo luccica={0.5} luce={1.6} morbido={0.2} />
      {/* qualche granello vicino alla camera, sfocato */}
      <Polvere n={14} seme={8} scatola={[-14, 14, -8, 16, 32, 46]} vento={[0.4, 0.3, 0]} dim={34} colore="#ffd7a0" alfa={0.16} t={t} additivo luccica={0.3} luce={1.2} />
      {/* nel lampo: sbuffo di farina quando Bino stacca i piedi per il saltello */}
      {m.lampo ? (
        <>
          <Sbuffo n={36} seme={18} centro={[0, -7.8, 0.5]} raggio={[9, 3.5, 6]} su={0.7} t={t} t0={m.inizio + 0.13} vita={0.6} dim={64} colore="#efe4d4" alfa={0.2} luce={1.0} />
          <Sbuffo n={200} seme={19} centro={[0, -7.9, 0.5]} raggio={[10, 4, 6]} su={0.7} t={t} t0={m.inizio + 0.13} vita={0.6} dim={9} colore="#f6eee2" alfa={0.7} luce={1.1} />
        </>
      ) : null}
      {/* il lancio: sbuffo di farina quando parte (12), farina che vola via dal disco che gira, sbuffo quando ricade (13) */}
      {!m.lampo ? (
        <>
          <Sbuffo n={40} seme={16} centro={[0, -8.4, 0.5]} raggio={[10, 3, 6]} su={0.7} t={t} t0={T_LANCIO} vita={1.1} dim={70} colore="#efe4d4" alfa={0.08} luce={1.0} />
          <Sbuffo n={44} seme={17} centro={[0, -8.0, 0.5]} raggio={[13, 3, 7]} su={0.5} t={t} t0={T_ATTERRA} vita={1.1} dim={80} colore="#efe4d4" alfa={0.18} luce={1.0} />
          <Sbuffo n={240} seme={13} centro={[0, -8.3, 0.5]} raggio={[11, 3, 7]} su={0.6} t={t} t0={T_LANCIO} vita={1.0} dim={9} colore="#f6eee2" alfa={0.4} luce={1.1} />
          <Sbuffo n={160} seme={14} centro={[0, quotaLancio(T_LANCIO + VOLO * 0.45), 1]} raggio={[16, 4, 12]} su={0.0} t={t} t0={T_LANCIO + VOLO * 0.45} vita={0.8} dim={5} colore="#fff4e4" alfa={0.6} luce={1.2} />
          <Sbuffo n={260} seme={15} centro={[0, -8.2, 0.5]} raggio={[13, 3.2, 8]} su={0.4} t={t} t0={T_ATTERRA} vita={1.0} dim={10} colore="#f6eee2" alfa={0.7} luce={1.1} />
          {/* il bordo caldo da dietro a sinistra che stacca Bino dal rosso del forno */}
          <Bordo t={t} />
        </>
      ) : null}
      <Lampada t={t} />
    </>
  );
};

export const NAPOLI: Citta = {
  id: 12,
  chiave: "napoli",
  luogo: "NAPOLI",
  glsl: GLSL_NAPOLI,
  Mondo: MondoNapoli,
  posa: (m) => ({ ...posaNapoli(m), perCella }),
  stile: {
    tono: "neutro",
    alto: ALTO_NAPOLI,
    luce: 2.3,
    coloreLuce: "#ffdcb4",
    posLuce: [-13, 30, 20],
    controluce: 2.4,
    coloreControluce: "#ff9a4c",
    ambiente: 0.22,
    bloom: 0.6,
    sogliaBloom: 0.9,
    bokeh: 2.6,
    rangeFuoco: 22,
    vignetta: 0.45,
    sfondo: "#070403",
    camera: cameraNapoli,
  },
  titolo: { fontFamily: dancing, fontSize: 130, color: "#ffffff", textShadow: "4px 4px 0 #c4160f, -4px 4px 0 #c4160f, 4px -4px 0 #c4160f, -4px -4px 0 #c4160f, 0 8px 0 #7a0c08", transform: "rotate(-4deg)" },
};
