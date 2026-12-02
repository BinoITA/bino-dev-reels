// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il Duomo di Firenze fatto di codice: la Cupola del Brunelleschi (otto vele di coppi a "quinto acuto", otto costoloni
// bianchi, la lanterna con la palla dorata), il tamburo con gli occhi, le tribune, la navata; il campanile di Giotto
// e la torre di Palazzo Vecchio. Misure interne in metri veri (più o meno), poi tutto scalato.
import React, { useMemo } from "react";
import * as THREE from "three";
import { materiale, vec3 } from "./procedurale";

// marmi (sRGB → lineare)
export const MARMI = /* glsl */ `
const vec3 BIANCO = ${vec3("#ece6d8")};
const vec3 VERDE = ${vec3("#24402f")};
const vec3 ROSA = ${vec3("#d39a88")};
const vec3 COTTO = ${vec3("#b4623c")};
vec3 marmo(vec2 q) {
  float n = fbm3(q * 0.35);
  return BIANCO * (0.93 + 0.1 * n);
}
`;

// ------------------------------------------------------------------------------------------------ la cupola

/** Profilo a quinto acuto: raggio (all'angolo dell'ottagono) e altezza, dalla base alla lanterna. */
const profiloCupola = (R: number, H: number, rCima: number, n: number) => {
  const Rc = 1.6 * R;
  const hMax = Math.sqrt(Rc * Rc - (Rc - R + rCima) ** 2);
  const k = H / hMax;
  return Array.from({ length: n + 1 }, (_, i) => {
    const h = (hMax * i) / n;
    return { r: R - Rc + Math.sqrt(Rc * Rc - h * h), h: h * k };
  });
};

/** Le otto vele: facce piane in orizzontale (sezioni ottagonali), curve in verticale. */
const geometriaVele = (R: number, H: number, rCima: number, a0: number) => {
  const prof = profiloCupola(R, H, rCima, 56);
  const pos: number[] = [];
  const nor: number[] = [];
  const idx: number[] = [];
  const c8 = Math.cos(Math.PI / 8);
  for (let f = 0; f < 8; f++) {
    const aA = a0 + (f * Math.PI) / 4;
    const aB = aA + Math.PI / 4;
    const am = aA + Math.PI / 8;
    const base = pos.length / 3;
    prof.forEach((p, i) => {
      const j0 = Math.max(0, i - 1);
      const j1 = Math.min(prof.length - 1, i + 1);
      const drdh = (prof[j1].r - prof[j0].r) / (prof[j1].h - prof[j0].h);
      const ny = -drdh * c8;
      const L = Math.hypot(1, ny);
      for (const a of [aA, aB]) {
        pos.push(p.r * Math.sin(a), p.h, p.r * Math.cos(a));
        nor.push(Math.sin(am) / L, ny / L, Math.cos(am) / L);
      }
    });
    for (let i = 0; i < prof.length - 1; i++) {
      const a = base + i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return { g, prof };
};

const GLSL_COPPI = /* glsl */ `
${MARMI}
uniform float uH; uniform float uA0;
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float a = atan(po.x, po.z) - uA0;
  float fa = a / (3.14159265 / 4.0);
  float s = fract(fa);                        // 0-1 attraverso la vela
  float faccia = floor(fa);
  float y = po.y;
  // file di coppi che salgono e convergono verso la lanterna
  float col = s * 22.0;
  float fc = fract(col);
  float riga = y / 1.15 + (mod(floor(col), 2.0)) * 0.5;
  float fr = fract(riga);
  float id = hh(vec2(floor(col) + faccia * 40.0, floor(riga)));
  float dorso = sin(3.14159 * fc);            // il coppo è un mezzo cilindro
  float sovrap = smoothstep(0.0, 0.18, fr);   // l'orlo del coppo sopra fa ombra
  gAlt = 0.22 * dorso * (0.75 + 0.25 * sovrap);
  vec3 c = COTTO * (0.72 + 0.42 * id) * (0.82 + 0.18 * dorso) * (0.78 + 0.22 * sovrap);
  // qualche coppo più scuro o più chiaro (rifatti in epoche diverse), patina che scende dalla lanterna
  c = mix(c, ${vec3("#7d3f27")}, step(0.93, id) * 0.6);
  c = mix(c, ${vec3("#d08a62")}, step(id, 0.05) * 0.5);
  float alto = clamp(y / uH, 0.0, 1.0);
  c *= 0.92 + 0.12 * fbm3(vec2(s * 3.0 + faccia * 7.0, y * 0.05));
  c = mix(c, c * ${vec3("#8a7a70")} * 1.6, smoothstep(0.75, 1.0, alto) * 0.25);
  // i bordi delle vele vicino ai costoloni: una fascia di marmo bianco sottile
  float bordo = min(s, 1.0 - s);
  c = mix(c, BIANCO * 0.92, 1.0 - passo(0.025, bordo));
  // i finestrini delle scale interne (piccoli, in file)
  float fin = linea(s - 0.5, 0.012) * linea(fract(y / 9.0) - 0.5, 0.05) * step(0.15, alto) * step(alto, 0.8);
  c = mix(c, vec3(0.03), fin);
  gRuv = 0.78 - 0.1 * dorso;
  return c;
}
`;

const GLSL_MARMO_LISCIO = /* glsl */ `
${MARMI}
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float n = fbm3(pm.xy * 0.8 + pm.z * 0.3);
  gRuv = 0.55;
  return BIANCO * (0.88 + 0.14 * n);
}
`;

// tamburo: marmo bianco, specchiature verdi e un grande occhio per faccia
const GLSL_TAMBURO = /* glsl */ `
${MARMI}
uniform float uA0; uniform float uH;
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float a = atan(po.x, po.z) - uA0;
  float s = fract(a / (3.14159265 / 4.0)) - 0.5;   // -0.5..0.5 sulla faccia
  float y = po.y / uH + 0.5;                          // 0-1 in altezza
  vec3 c = marmo(pm.xy);
  // specchiature: cornici verdi rettangolari ai lati dell'occhio
  vec2 q = vec2(s, y - 0.5);
  float r = length(q * vec2(1.0, 0.607));
  float occhio = 1.0 - passo(0.15, r);
  float cornice = linea(r - 0.185, 0.025);
  float pann = linea(abs(s) - 0.44, 0.012) + linea(abs(y - 0.5) - 0.4, 0.015) * step(abs(s), 0.44);
  c = mix(c, VERDE, clamp(pann + cornice, 0.0, 1.0));
  c = mix(c, ${vec3("#141a20")}, occhio);
  gAlt = -0.4 * occhio + 0.1 * cornice;
  gRuv = mix(0.55, 0.2, occhio);
  // fasce orizzontali in alto e in basso
  c = mix(c, VERDE, linea(y - 0.06, 0.02) + linea(y - 0.94, 0.02));
  return c;
}
`;

// lanterna: marmo bianco con le finestre alte e strette
const GLSL_LANTERNA = /* glsl */ `
${MARMI}
uniform float uH;
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  float a = atan(po.x, po.z);
  float s = fract(a / (3.14159265 / 4.0) + 0.5) - 0.5;
  float y = po.y / uH + 0.5;
  float fin = (1.0 - passo(0.16, abs(s))) * step(0.12, y) * step(y, 0.82);
  float punta = step(0.82, y) * (1.0 - passo(0.16 - (y - 0.82) * 1.6, abs(s))) * step(y, 0.92);
  vec3 c = marmo(pm.xy * 3.0);
  float f = max(fin, punta);
  gAlt = -0.3 * f;
  return mix(c, ${vec3("#120f0d")}, f);
}
`;

// tetti a coppi semplici (tribune e navata), coordinate dal mondo
export const GLSL_TETTO = /* glsl */ `
${MARMI}
uniform float uScala;
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  vec2 q = po.xz / uScala;
  float col = (po.x + po.z * 0.3) * 1.6;
  float dorso = sin(3.14159 * fract(col));
  float id = hh(floor(vec2(col, po.y * 2.0 + po.z * 0.7)));
  gAlt = 0.06 * dorso;
  gRuv = 0.8;
  return COTTO * (0.75 + 0.35 * id) * (0.85 + 0.15 * dorso);
}
`;

// pareti a fasce di marmo (navata, tribune): bianco con lesene e fasce verdi, finestre gotiche
const GLSL_PARETI = /* glsl */ `
${MARMI}
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  vec2 q = vec2(abs(nm.x) > 0.5 ? po.z : po.x, po.y);
  vec3 c = marmo(q);
  float les = linea(fract(q.x / 7.5) - 0.5, 0.06);
  float fas = linea(fract(q.y / 9.0) - 0.5, 0.05);
  c = mix(c, VERDE, clamp(les + fas, 0.0, 1.0) * 0.9);
  // pannelli rosa piccoli tra le lesene
  vec2 cel = vec2(fract(q.x / 7.5), fract(q.y / 9.0));
  float rosa = (1.0 - passo(0.18, abs(cel.x - 0.5))) * (1.0 - passo(0.2, abs(cel.y - 0.5))) * step(0.5, hh(floor(q / vec2(7.5, 9.0))));
  c = mix(c, ROSA, rosa * 0.8);
  gRuv = 0.6;
  return c;
}
`;

/** La cupola intera con tamburo, tribune e lanterna. Origine al suolo, al centro dell'ottagono. Misure in metri. */
export const Cupola: React.FC<{ uT: number }> = () => {
  const oggetti = useMemo(() => {
    const g = new THREE.Group();
    const A0 = -Math.PI / 8; // una faccia guarda verso +z (sud)
    const BASE = 55; // la cupola parte dal tamburo a 55 m
    const R = 27;
    const H = 34;
    const R_CIMA = 3.4;

    // vele
    const { g: gv, prof } = geometriaVele(R, H, R_CIMA, A0);
    const vele = new THREE.Mesh(gv, materiale({ nome: "fi-coppi", glsl: GLSL_COPPI, uniforms: { uH: { value: H }, uA0: { value: A0 } }, ruvido: 0.75, env: 0.2 }));
    vele.position.y = BASE;
    g.add(vele);

    // costoloni: nastri bianchi in rilievo sugli spigoli
    const marmoLiscio = materiale({ nome: "fi-marmo-liscio", glsl: GLSL_MARMO_LISCIO, ruvido: 0.55, env: 0.3 });
    for (let k = 0; k < 8; k++) {
      const a = A0 + (k * Math.PI) / 4;
      const punti = prof.map((p) => new THREE.Vector3((p.r + 0.35) * Math.sin(a), p.h + BASE, (p.r + 0.35) * Math.cos(a)));
      const curva = new THREE.CatmullRomCurve3(punti);
      const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 48, 0.95, 6, false), marmoLiscio);
      g.add(tubo);
    }

    // tamburo con gli occhi, cornice sopra e sotto
    const H_TAMB = 13;
    const tamburo = new THREE.Mesh(
      new THREE.CylinderGeometry(R + 0.9, R + 0.9, H_TAMB, 8, 1, true, A0, Math.PI * 2),
      materiale({ nome: "fi-tamburo", glsl: GLSL_TAMBURO, uniforms: { uA0: { value: A0 }, uH: { value: H_TAMB } }, ruvido: 0.55, piatto: true }),
    );
    tamburo.position.y = BASE - H_TAMB / 2;
    g.add(tamburo);
    for (const [y, rr, hh] of [
      [BASE + 0.5, R + 1.9, 1.6],
      [BASE - H_TAMB, R + 1.6, 1.2],
    ] as const) {
      const corn = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, hh, 8, 1, false, A0, Math.PI * 2), marmoLiscio);
      corn.position.y = y;
      g.add(corn);
    }

    // base ottagonale delle tribune e tre absidi con le loro cupolette
    const pareti = materiale({ nome: "fi-pareti", glsl: GLSL_PARETI, ruvido: 0.6, piatto: true });
    const tetto = materiale({ nome: "fi-tetto", glsl: GLSL_TETTO, uniforms: { uScala: { value: 1 } }, ruvido: 0.8 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(R + 3, R + 3, 20, 8, 1, false, A0, Math.PI * 2), pareti);
    base.position.y = BASE - H_TAMB - 10;
    g.add(base);
    const tettoBase = new THREE.Mesh(new THREE.CylinderGeometry(R + 1.2, R + 4.5, 3, 8, 1, false, A0, Math.PI * 2), tetto);
    tettoBase.position.y = BASE - H_TAMB - 0.5;
    g.add(tettoBase);
    for (const ang of [Math.PI / 2, 0, Math.PI]) {
      // abside (est, sud, nord): mezzo prisma a 5 facce con la cupoletta di coppi
      const d = R + 8;
      const ab = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 30, 10, 1, false, ang - Math.PI / 2, Math.PI), pareti);
      ab.position.set(Math.sin(ang) * d, 15, Math.cos(ang) * d);
      g.add(ab);
      const cupoletta = new THREE.Mesh(new THREE.SphereGeometry(13.4, 10, 6, ang - Math.PI / 2, Math.PI, 0, Math.PI / 2), tetto);
      cupoletta.scale.y = 0.62;
      cupoletta.position.set(Math.sin(ang) * d, 30, Math.cos(ang) * d);
      g.add(cupoletta);
    }

    // lanterna: anello, corpo ottagonale con finestre, contrafforti, cono, palla d'oro, croce
    const yL = BASE + H;
    const anello = new THREE.Mesh(new THREE.CylinderGeometry(R_CIMA + 0.9, R_CIMA + 1.4, 1.6, 8, 1, false, A0, Math.PI * 2), marmoLiscio);
    anello.position.y = yL + 0.4;
    g.add(anello);
    const H_LAN = 9.5;
    const corpo = new THREE.Mesh(
      new THREE.CylinderGeometry(3.0, 3.2, H_LAN, 8, 1, false, A0, Math.PI * 2),
      materiale({ nome: "fi-lanterna", glsl: GLSL_LANTERNA, uniforms: { uH: { value: H_LAN } }, ruvido: 0.5, piatto: true }),
    );
    corpo.position.y = yL + 1.2 + H_LAN / 2;
    g.add(corpo);
    for (let k = 0; k < 8; k++) {
      const a = A0 + (k * Math.PI) / 4;
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 7.5, 2.6), marmoLiscio);
      sp.position.set(Math.sin(a) * 4.1, yL + 4.6, Math.cos(a) * 4.1);
      sp.rotation.y = a;
      sp.rotation.x = 0;
      g.add(sp);
    }
    const capp = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 3.6, 1.0, 8, 1, false, A0, Math.PI * 2), marmoLiscio);
    capp.position.y = yL + 1.2 + H_LAN + 0.4;
    g.add(capp);
    const cono = new THREE.Mesh(new THREE.ConeGeometry(3.0, 9.0, 8, 1, false, A0), marmoLiscio);
    cono.position.y = yL + 1.2 + H_LAN + 0.9 + 4.5;
    g.add(cono);
    const oro = new THREE.MeshStandardMaterial({ color: "#f0b54a", metalness: 1, roughness: 0.22, envMapIntensity: 1.4, emissive: "#6b3c08", emissiveIntensity: 0.35 });
    const yPalla = yL + 1.2 + H_LAN + 0.9 + 9.0 + 1.0;
    const palla = new THREE.Mesh(new THREE.SphereGeometry(1.35, 20, 14), oro);
    palla.position.y = yPalla;
    g.add(palla);
    const croceV = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.0, 0.35), oro);
    croceV.position.y = yPalla + 3.0;
    g.add(croceV);
    const croceO = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.35, 0.35), oro);
    croceO.position.y = yPalla + 3.6;
    g.add(croceO);

    // navata verso ovest (−x): navata centrale alta e navate laterali, tetti a capanna
    const nav = new THREE.Group();
    const lun = 52;
    const centrale = new THREE.Mesh(new THREE.BoxGeometry(lun, 38, 20), pareti);
    centrale.position.set(-R - 2 - lun / 2, 19, 0);
    nav.add(centrale);
    for (const zz of [-15.5, 15.5]) {
      const lat = new THREE.Mesh(new THREE.BoxGeometry(lun, 27, 11), pareti);
      lat.position.set(-R - 2 - lun / 2, 13.5, zz);
      nav.add(lat);
      const fald = new THREE.Mesh(new THREE.BoxGeometry(lun, 0.8, 12.6), tetto);
      fald.position.set(-R - 2 - lun / 2, 29.2, zz);
      fald.rotation.x = Math.sign(zz) * 0.32;
      nav.add(fald);
    }
    for (const zz of [-1, 1]) {
      const fald = new THREE.Mesh(new THREE.BoxGeometry(lun, 0.8, 12.2), tetto);
      fald.position.set(-R - 2 - lun / 2, 41.6, zz * 5.4);
      fald.rotation.x = zz * 0.55;
      nav.add(fald);
    }
    g.add(nav);

    g.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });
    return g;
  }, []);
  return <primitive object={oggetti} />;
};

// ------------------------------------------------------------------------------------------------ il campanile

// facce del campanile: livelli, fasce bianche, verdi e rosa, bifore e la trifora in alto
const GLSL_CAMPANILE = /* glsl */ `
${MARMI}
uniform float uL; uniform float uH;
// dentro un arco a sesto acuto: centro della base (cx, y0), larghezza w, altezza dei piedritti h
float arcoAcuto(vec2 q, float cx, float y0, float w, float h) {
  vec2 d = vec2(q.x - cx, q.y - y0);
  if (d.y < 0.0) return 0.0;
  if (d.y < h) return 1.0 - passo(w * 0.5, abs(d.x));
  vec2 t = vec2(d.x, d.y - h);
  float a = length(t + vec2(w * 0.5, 0.0)) - w;
  float b = length(t - vec2(w * 0.5, 0.0)) - w;
  return 1.0 - passo(0.0, max(a, b));
}
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  // u lungo la faccia (0-1), y in metri dal suolo
  float u = (abs(nm.x) > 0.5 ? po.z : po.x) / uL + 0.5;
  if (abs(nm.y) > 0.5) { gRuv = 0.7; return BIANCO * 0.8; }
  float y = po.y + uH * 0.5;
  vec3 c = marmo(vec2(u * uL, y));
  float buio = 0.0;
  // fasce orizzontali tra i livelli
  float liv[6]; liv[0] = 4.5; liv[1] = 15.5; liv[2] = 27.0; liv[3] = 39.0; liv[4] = 51.0; liv[5] = 79.0;
  float fasce = 0.0;
  for (int k = 0; k < 6; k++) fasce += linea(y - liv[k], 0.45) + linea(y - liv[k] - 1.3, 0.25);
  // pannelli: cornici verdi e riquadri rosa nei due livelli bassi
  float cx = fract(u * 4.0) - 0.5;
  if (y > liv[0] && y < liv[2]) {
    float yy = fract((y - liv[0]) / 5.6) - 0.5;
    float cornice = linea(abs(cx) - 0.4, 0.025) * step(abs(yy), 0.42) + linea(abs(yy) - 0.42, 0.04) * step(abs(cx), 0.4);
    float rosa = (1.0 - passo(0.3, abs(cx))) * (1.0 - passo(0.3, abs(yy)));
    c = mix(c, ROSA, rosa * 0.9);
    fasce += cornice;
    // i rilievi esagonali del primo livello: tondi scuri
    float tondo = linea(length(vec2(cx, yy * 1.4)) - 0.18, 0.03) * step(y, liv[1]);
    fasce += tondo;
  }
  // bifore (due per faccia) al terzo e al quarto livello, trifora alta in cima
  vec2 q = vec2(u * uL, y);
  if (y > liv[2] + 2.0 && y < liv[4]) {
    float y0 = y < liv[3] ? liv[2] + 2.0 : liv[3] + 2.0;
    float w1 = arcoAcuto(q, uL * 0.29, y0, 3.2, 6.0) + arcoAcuto(q, uL * 0.71, y0, 3.2, 6.0);
    buio = max(buio, w1);
    // colonnina in mezzo alla bifora
    float col1 = linea(q.x - uL * 0.29, 0.14) + linea(q.x - uL * 0.71, 0.14);
    buio *= 1.0 - clamp(col1, 0.0, 1.0) * step(q.y, y0 + 6.5);
    // cornice della finestra
    fasce += (arcoAcuto(q, uL * 0.29, y0 - 0.4, 4.4, 6.4) + arcoAcuto(q, uL * 0.71, y0 - 0.4, 4.4, 6.4)) * (1.0 - w1) * 0.9;
  }
  if (y > liv[4] + 2.5) {
    float w2 = arcoAcuto(q, uL * 0.5, liv[4] + 3.0, 7.6, 17.0);
    float col2 = linea(q.x - uL * 0.5 + 1.25, 0.14) + linea(q.x - uL * 0.5 - 1.25, 0.14);
    w2 *= 1.0 - clamp(col2, 0.0, 1.0) * step(q.y, liv[4] + 20.5);
    buio = max(buio, w2);
    fasce += arcoAcuto(q, uL * 0.5, liv[4] + 2.4, 9.2, 17.6) * (1.0 - w2) * 0.9;
  }
  // nei livelli alti: lesene verdi ai lati e riquadri rosa sopra le finestre
  if (y > liv[2]) {
    float uu = min(u, 1.0 - u);                     // 0 allo spigolo, 0,5 al centro
    float yy = fract((y - liv[2]) / 4.0);
    float pannello = (1.0 - passo(0.035, abs(uu - 0.145))) * step(0.12, yy) * step(yy, 0.88);
    c = mix(c, ROSA, pannello * (1.0 - buio));
    fasce += (linea(uu - 0.1, 0.012) + linea(uu - 0.19, 0.012)) * (1.0 - buio);
  }
  c = mix(c, VERDE, clamp(fasce, 0.0, 1.0) * 0.92);
  c = mix(c, ${vec3("#0d0a09")}, buio);
  gAlt = -0.6 * buio;
  gRuv = mix(0.6, 0.95, buio);
  return c;
}
`;

export const Campanile: React.FC = () => {
  const g = useMemo(() => {
    const L = 12.2;
    const H = 81;
    const g = new THREE.Group();
    const mat = materiale({ nome: "fi-campanile", glsl: GLSL_CAMPANILE, uniforms: { uL: { value: L }, uH: { value: H } }, ruvido: 0.6 });
    const fusto = new THREE.Mesh(new THREE.BoxGeometry(L, H, L), mat);
    fusto.position.y = H / 2;
    g.add(fusto);
    // contrafforti ottagonali agli spigoli
    const marmo = materiale({ nome: "fi-campanile-spigoli", glsl: GLSL_PARETI, ruvido: 0.6, piatto: true });
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      for (const _ of [0]) {
        void _;
        const c = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, H, 8), marmo);
        c.position.set((sx * L) / 2, H / 2, (sz * L) / 2);
        g.add(c);
      }
    // coronamento sporgente con il parapetto
    const liscio = materiale({ nome: "fi-marmo-liscio", glsl: GLSL_MARMO_LISCIO, ruvido: 0.55, env: 0.3 });
    const corona = new THREE.Mesh(new THREE.BoxGeometry(L + 1.8, 1.6, L + 1.8), liscio);
    corona.position.y = H + 0.8;
    g.add(corona);
    const mensole = new THREE.Mesh(new THREE.BoxGeometry(L + 1.0, 1.2, L + 1.0), mat);
    mensole.position.y = H - 0.5;
    g.add(mensole);
    const parapetto = new THREE.Mesh(new THREE.BoxGeometry(L + 1.6, 1.3, L + 1.6), liscio);
    parapetto.position.y = H + 2.2;
    g.add(parapetto);
    return g;
  }, []);
  return <primitive object={g} />;
};

// ------------------------------------------------------------------------------------------------ Palazzo Vecchio

const GLSL_PIETRAFORTE = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  vec2 q = vec2(abs(nm.x) > 0.5 ? pm.z : pm.x, pm.y);
  float riga = floor(q.y / 0.9);
  vec2 b = vec2(q.x / 1.8 + 0.5 * mod(riga, 2.0), q.y / 0.9);
  float id = hh(floor(b));
  float fuga = 1.0 - passo(0.04, min(fract(b.x), fract(b.y)));
  vec3 c = ${vec3("#b39066")} * (0.78 + 0.3 * id) * (0.9 + 0.15 * fbm3(q * 0.4));
  gRuv = 0.9;
  return mix(c, c * 0.55, fuga * 0.6);
}
`;

export const PalazzoVecchio: React.FC = () => {
  const g = useMemo(() => {
    const g = new THREE.Group();
    const pietra = materiale({ nome: "fi-pietraforte", glsl: GLSL_PIETRAFORTE, ruvido: 0.9, piatto: true });
    const scuro = new THREE.MeshStandardMaterial({ color: "#2a1c14", roughness: 0.9 });
    const add = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material = pietra) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y, z);
      g.add(b);
      return b;
    };
    const merli = (w: number, d: number, y: number, x0: number, z0: number, passoM = 2.2) => {
      for (let x = -w / 2 + 0.7; x <= w / 2 - 0.5; x += passoM) {
        add(1.2, 2.2, 0.9, x0 + x, y, z0 + d / 2 - 0.45);
        add(1.2, 2.2, 0.9, x0 + x, y, z0 - d / 2 + 0.45);
      }
      for (let z = -d / 2 + 0.7; z <= d / 2 - 0.5; z += passoM) {
        add(0.9, 2.2, 1.2, x0 + w / 2 - 0.45, y, z0 + z);
        add(0.9, 2.2, 1.2, x0 - w / 2 + 0.45, y, z0 + z);
      }
    };
    // il palazzo: blocco, ballatoio sporgente, merli
    add(40, 33, 34, 0, 16.5, 0);
    add(42.4, 4.2, 36.4, 0, 35, 0);
    merli(42.4, 36.4, 38.2, 0, 0);
    // la torre di Arnolfo: fusto, ballatoio merlato, cella campanaria con quattro pilastri, cupolino e asta
    const tx = -4;
    const tz = 14;
    add(7.6, 34, 7.6, tx, 37 + 17, tz);
    add(10.4, 5, 10.4, tx, 73.5, tz);
    merli(10.4, 10.4, 77.1, tx, tz, 1.9);
    for (const [sx, sz] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      add(1.4, 8, 1.4, tx + sx * 2.9, 80.5, tz + sz * 2.9);
    add(7.8, 1.6, 7.8, tx, 85.2, tz);
    const cup = new THREE.Mesh(new THREE.ConeGeometry(3.4, 5.5, 8), pietra);
    cup.position.set(tx, 88.6, tz);
    g.add(cup);
    add(0.35, 6, 0.35, tx, 94, tz, scuro);
    // orologio
    const oro = new THREE.Mesh(new THREE.CircleGeometry(2.0, 24), new THREE.MeshStandardMaterial({ color: "#1d2a52", roughness: 0.6, emissive: "#0c1028" }));
    oro.position.set(tx, 64, tz + 3.85);
    g.add(oro);
    return g;
  }, []);
  return <primitive object={g} />;
};
