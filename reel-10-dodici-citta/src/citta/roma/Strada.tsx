// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Roma al tramonto: il cielo (sole basso dietro il Colosseo), i sampietrini veri (cubetti di basalto posati a 45°,
// con il dorso consumato e lucido) vicino a Bino e, più in là, la stessa strada disegnata nello shader.
// Uno dei sampietrini sporge: è quello su cui Bino inciampa.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { materiale, materialeCielo, vec3 } from "../firenze/procedurale";

export const SUOLO = -8.5;
/** Direzione del sole (dalla scena verso il sole): basso, alle spalle della camera a sinistra (a ovest). */
export const SOLE = new THREE.Vector3(-44, 22, 16).normalize();

// ------------------------------------------------------------------------------------------------ cielo

const GLSL_CIELO = /* glsl */ `
uniform float uT; uniform vec3 uSole;
vec3 cielo(vec3 d) {
  float h = d.y;
  float s = max(dot(d, uSole), 0.0);
  // il cielo a est al tramonto: foschia calda in basso, la fascia rosa (di Venere), poi azzurro e blu
  vec3 orizz = ${vec3("#f2b48f")};
  vec3 rosa = ${vec3("#ec9aa0")};
  vec3 lilla = ${vec3("#a59ac4")};
  vec3 azzurro = ${vec3("#6f8cc2")};
  vec3 alto = ${vec3("#3c5794")};
  vec3 c = mix(orizz, rosa, smoothstep(0.0, 0.07, h));
  c = mix(c, lilla, smoothstep(0.08, 0.17, h));
  c = mix(c, azzurro, smoothstep(0.15, 0.32, h));
  c = mix(c, alto, smoothstep(0.3, 0.75, h));
  // verso il sole (a sinistra, fuori campo) il cielo si scalda
  c += ${vec3("#ffb070")} * 0.5 * pow(s, 4.0);
  // nuvole basse e lunghe, accese da sotto
  vec2 q = d.xz / max(h + 0.1, 0.04);
  float n = fbm(q * vec2(0.5, 2.2) + vec2(uT * 0.02, 0.0));
  float nuv = smoothstep(0.55, 0.8, n) * smoothstep(0.02, 0.1, h) * (1.0 - smoothstep(0.25, 0.45, h));
  vec3 cn = mix(${vec3("#ffc2a0")}, ${vec3("#9a7aa0")}, smoothstep(0.6, 0.9, n));
  c = mix(c, cn, nuv * 0.6);
  return c;
}
`;

export const CieloRoma: React.FC<{ t: number }> = ({ t }) => {
  const { mesh, u } = useMemo(() => {
    const u = { uT: { value: 0 }, uSole: { value: SOLE.clone() } };
    const m = materialeCielo("ro-cielo", GLSL_CIELO, u);
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1700, 48, 24), m);
    mesh.renderOrder = -10;
    mesh.frustumCulled = false;
    return { mesh, u };
  }, []);
  u.uT.value = t;
  return <primitive object={mesh} />;
};

// ------------------------------------------------------------------------------------------------ sampietrini

const GLSL_BASALTO = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  // grana fine del basalto, qualche poro, il dorso consumato più liscio
  float n = fbm(pm.xz * 9.0 + ci.xz * 3.1);
  float pori = step(0.82, rum(pm.xz * 40.0 + ci.xz));
  float dorso = smoothstep(0.1, 0.22, po.y);
  gRuv = mix(0.9, 0.62, dorso) + 0.08 * n;
  gAlt = 0.012 * n - 0.012 * pori;
  return vec3(1.0) * (0.8 + 0.35 * n) * (1.0 - 0.35 * pori) * mix(0.35, 1.0, smoothstep(-0.2, 0.15, po.y));
}
`;

// la strada lontana: gli stessi sampietrini disegnati (a 45°), che spariscono dolcemente con la distanza
const GLSL_STRADA = /* glsl */ `
vec3 superficie(vec3 po, vec3 pm, vec3 nm, vec3 ci) {
  vec2 q = pm.xz / 1.22;
  q.x += 0.5 * mod(floor(q.y), 2.0);
  vec2 f = fract(q) - 0.5;
  vec2 id = floor(q);
  float j = hh(id);
  float fw = max(fwidth(q.x), fwidth(q.y));
  float vis = 1.0 - smoothstep(0.15, 0.5, fw);
  float fuga = (1.0 - smoothstep(0.38, 0.47, max(abs(f.x), abs(f.y)))) ;
  vec3 pietra = ${vec3("#433f3a")} * (0.75 + 0.5 * j);
  vec3 c = mix(${vec3("#4a4038")}, pietra, mix(0.85, fuga, vis));
  gAlt = 0.06 * fuga * vis;
  gRuv = mix(0.9, 0.7 + 0.25 * (1.0 - fuga), vis);
  return c;
}
`;

/** Un cubetto con il dorso bombato (pochi triangoli: ne servono migliaia). */
const geometriaCubetto = () => {
  const g = new THREE.BoxGeometry(1.1, 0.5, 1.1, 3, 1, 3);
  const p = g.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (y > 0) {
      const r = Math.max(Math.abs(x), Math.abs(z)) / 0.55;
      p.setY(i, y + 0.07 * (1 - r * r) - 0.05 * (r > 0.99 ? 1 : 0));
      // smussa gli spigoli in alto
      if (r > 0.99) {
        p.setX(i, x * 0.92);
        p.setZ(i, z * 0.92);
      }
    }
  }
  g.computeVertexNormals();
  return g;
};

export type Sasso = { i: number; x: number; z: number };

/** I sampietrini veri intorno a Bino. sporge = l'indice del cubetto che sporge; inciampo 0-1 lo fa ballare. */
export const Sampietrini: React.FC<{ urto: number }> = ({ urto }) => {
  const { mesh, dati, sporge } = useMemo(() => {
    const rnd = generatore(2026);
    const p = 1.22;
    const dati: { x: number; z: number; yaw: number; tx: number; tz: number; dy: number; c: THREE.Color }[] = [];
    for (let i = -60; i <= 60; i++)
      for (let j = -60; j <= 60; j++) {
        const z = i * p;
        const x = j * p + (Math.abs(i) % 2 ? p * 0.5 : 0) + (rnd() - 0.5) * 0.12;
        if (x < -46 || x > 46 || z < -64 || z > 38) continue;
        const k = rnd();
        const base = new THREE.Color(k < 0.06 ? "#6e6862" : k < 0.12 ? "#56483f" : "#423e39");
        dati.push({
          x: x + (rnd() - 0.5) * 0.05,
          z: z + (rnd() - 0.5) * 0.05,
          yaw: (rnd() - 0.5) * 0.12,
          tx: (rnd() - 0.5) * 0.06,
          tz: (rnd() - 0.5) * 0.06,
          dy: (rnd() - 0.5) * 0.06,
          c: base.multiplyScalar(0.75 + rnd() * 0.5),
        });
      }
    // il sampietrino che sporge: davanti al piede destro di Bino
    let sporge = 0;
    let best = Infinity;
    dati.forEach((d, i) => {
      const dd = Math.hypot(d.x - 2.7, d.z - 1.45);
      if (dd < best) {
        best = dd;
        sporge = i;
      }
    });
    const mat = materiale({ nome: "ro-basalto", glsl: GLSL_BASALTO, ruvido: 0.8, env: 0.15 });
    const mesh = new THREE.InstancedMesh(geometriaCubetto(), mat, dati.length);
    dati.forEach((d, i) => mesh.setColorAt(i, i === sporge ? new THREE.Color("#9a928a") : d.c));
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    mesh.frustumCulled = false;
    return { mesh, dati, sporge };
  }, []);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    dati.forEach((d, i) => {
      o.position.set(d.x, SUOLO - 0.27 + d.dy, d.z);
      o.rotation.set(d.tx, d.yaw, d.tz);
      o.scale.setScalar(1);
      if (i === sporge) {
        // sporge e pende; quando Bino lo colpisce trema e si inclina di più
        const balla = Math.sin(urto * 30) * Math.exp(-urto * 5) * (urto > 0 ? 1 : 0);
        o.position.y += 0.6 + 0.06 * balla;
        o.rotation.set(0.32 + 0.2 * balla, d.yaw + 0.35, -0.22 - 0.1 * balla);
        o.scale.setScalar(1.35);
      }
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [mesh, dati, sporge, urto]);

  return (
    <>
      <primitive object={mesh} />
      {/* la terra tra i cubetti */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, SUOLO - 0.16, -13]} receiveShadow>
        <planeGeometry args={[100, 106]} />
        <meshStandardMaterial color="#231c17" roughness={1} />
      </mesh>
    </>
  );
};

/** La strada oltre i cubetti veri, fino al Colosseo. */
export const StradaLontana: React.FC = () => {
  const mesh = useMemo(() => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 700), materiale({ nome: "ro-strada", glsl: GLSL_STRADA, ruvido: 0.9, env: 0.12 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(0, SUOLO + 0.02, -64 - 350 + 0.5);
    m.receiveShadow = true;
    return m;
  }, []);
  return <primitive object={mesh} />;
};
