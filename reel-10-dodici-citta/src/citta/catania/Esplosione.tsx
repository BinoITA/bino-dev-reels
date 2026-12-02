// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania: l'esplosione del colpo 32, fatta per leggersi sul telefono. Una colonna di lava che sale dal cratere fino in
// cima allo schermo, e le bombe di lava che arrivano da sopra e cadono intorno a Bino: ognuna si schianta, si apre a
// terra con un'onda di luce e spara scintille, poi resta lì accesa a raffreddarsi. ts = secondi dallo sbuffo.
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { CRATERE } from "./dati";
import { RUMORE_CT } from "./shader";

const SU = new THREE.Vector3(0, 1, 0);

/** La colonna di lava: un quadro rivolto alla camera, con un getto che si allarga in alto, filamenti che salgono. */
export const Colonna: React.FC<{ t: number; ts: number }> = ({ t, ts }) => {
  const { mesh, uniforms } = useMemo(() => {
    const uniforms = { uT: { value: 0 }, uForza: { value: 0 }, uMisura: { value: new THREE.Vector2(1, 1) } };
    const mat = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform vec2 uMisura;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 mv = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
          mv.xy += (position.xy + vec2(0.0, 0.5)) * uMisura;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uT; uniform float uForza;
        varying vec2 vUv;
        ${RUMORE_CT}
        void main() {
          float y = vUv.y;
          float lar = 0.07 + 0.36 * y * y;
          float x = (vUv.x - 0.5) / lar;
          float fil = ctF(vec2(x * 1.6, y * 4.0 - uT * 5.0));
          float nucleo = exp(-x * x * 1.6) * (0.55 + 0.9 * fil);
          float bordi = smoothstep(1.2, 0.2, abs(x) + (fil - 0.5) * 0.8);
          float alto = smoothstep(1.0, 0.55, y + (fil - 0.5) * 0.25) * smoothstep(0.0, 0.04, y);
          // spezzata in grumi (gocce di lava), non un raggio liscio
          float grumi = smoothstep(0.45, 0.75, ctN(vec2(x * 3.0, y * 9.0 - uT * 9.0)));
          float k = (nucleo * 0.75 + bordi * 0.25) * mix(0.25, 1.0, grumi) * alto * uForza;
          vec3 c = mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.6, 0.16), clamp(nucleo * (1.0 - y * 0.7), 0.0, 1.0));
          gl_FragColor = vec4(c * k * 2.6, 1.0);
        }`,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.position.copy(CRATERE).add(new THREE.Vector3(0, -1, 4));
    mesh.frustumCulled = false;
    return { mesh, uniforms };
  }, []);
  const su = ts > 0 ? 1 - Math.exp(-ts / 0.06) : 0;
  const forza = ts > 0 ? Math.min(1, ts / 0.02) * (0.35 + 0.65 * Math.exp(-ts / 0.45)) : 0;
  uniforms.uT.value = t;
  uniforms.uForza.value = forza;
  uniforms.uMisura.value.set(22 + 22 * su, 4 + 44 * su);
  mesh.visible = forza > 0.001;
  return <primitive object={mesh} />;
};

/** Dove cadono le bombe vicino a Bino (x, z sul suolo), quando atterrano (s dallo sbuffo), quanto sono grosse. */
export const BOMBE_VICINE: { x: number; z: number; quando: number; r: number }[] = [
  { x: -12.5, z: -6, quando: 0.09, r: 0.85 },
  { x: 6.5, z: -11, quando: 0.12, r: 0.75 },
  { x: 12, z: -3, quando: 0.15, r: 0.95 },
  { x: -4, z: -12, quando: 0.18, r: 0.7 },
  { x: 10.5, z: 4.5, quando: 0.21, r: 0.8 },
  { x: -13.5, z: 3.5, quando: 0.24, r: 0.7 },
  { x: 1.5, z: -16, quando: 0.27, r: 0.9 },
  { x: 15, z: -12, quando: 0.3, r: 0.75 },
];

/** Da dove arrivano: dall'alto a sinistra e da dietro (dalla direzione dell'Etna). */
const VIENE = new THREE.Vector3(-30, 52, -34);

const posizione = (b: (typeof BOMBE_VICINE)[number], a: number, out: THREE.Vector3) => {
  const u = Math.min(1, a / b.quando);
  const terra = new THREE.Vector3(b.x, -8.5 + b.r * 0.6, b.z);
  out.copy(terra).addScaledVector(VIENE, 1 - u);
  out.y += 7 * u * (1 - u);
  return out;
};

const N_SCINTILLE = 12;

export const BombeVicine: React.FC<{ ts: number }> = ({ ts }) => {
  const { sassi, scie, onde, scintille, semi } = useMemo(() => {
    const n = BOMBE_VICINE.length;
    const sassi = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), n);
    const scie = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), n);
    const onde = new THREE.InstancedMesh(
      new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
          varying vec2 vP; varying vec3 vDati;
          void main() { vP = position.xz; vDati = instanceColor; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec2 vP; varying vec3 vDati;
          void main() {
            float r = length(vP);
            float anello = exp(-pow((r - 0.8) / 0.16, 2.0)) * 0.8 + exp(-r * r * 3.0) * 1.2;
            gl_FragColor = vec4(vec3(1.0, 0.3, 0.04) * anello * vDati.x * 2.2, 1.0);
          }`,
      }),
      n,
    );
    const scintille = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), n * N_SCINTILLE);
    for (const m of [sassi, scie, onde, scintille]) {
      m.frustumCulled = false;
      m.setColorAt(0, new THREE.Color());
    }
    const r = generatore(3232);
    const semi = Array.from({ length: n * N_SCINTILLE }, () => {
      const a = r() * Math.PI * 2;
      const su = 0.3 + 0.7 * r();
      const v = 9 + 12 * r();
      return new THREE.Vector3(Math.cos(a) * v * (1 - su * 0.6), v * su * 1.3, Math.sin(a) * v * (1 - su * 0.6));
    });
    return { sassi, scie, onde, scintille, semi };
  }, []);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    const v = new THREE.Vector3();
    const via = (m: THREE.InstancedMesh, i: number) => {
      o.position.set(0, -500, 0);
      o.scale.setScalar(0.0001);
      o.quaternion.identity();
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    };
    const arr = onde.instanceColor!.array as Float32Array;
    BOMBE_VICINE.forEach((b, i) => {
      const a = ts;
      if (ts <= 0) {
        via(sassi, i);
        via(scie, i);
        via(onde, i);
        for (let k = 0; k < N_SCINTILLE; k++) via(scintille, i * N_SCINTILLE + k);
        return;
      }
      const dopo = a - b.quando;
      posizione(b, a, p0);
      // il sasso: in volo bianco-giallo, a terra rimbalza appena e si raffredda (resta acceso)
      const rimbalzo = dopo > 0 ? Math.abs(Math.sin(dopo * 18)) * Math.exp(-dopo / 0.08) * 0.8 : 0;
      o.position.set(p0.x, p0.y + rimbalzo, p0.z);
      o.quaternion.setFromEuler(new THREE.Euler(a * 7 + i, a * 5, 0));
      o.scale.setScalar(b.r * (dopo > 0 ? 1 - 0.15 * Math.exp(-dopo / 0.05) : 1));
      o.updateMatrix();
      sassi.setMatrixAt(i, o.matrix);
      const calore = dopo > 0 ? 0.35 + 0.65 * Math.exp(-dopo / 0.6) : 1;
      sassi.setColorAt(i, c.setRGB(1.0, 0.18 + 0.24 * calore, 0.02 + 0.04 * calore).multiplyScalar(0.8 + 1.5 * calore));
      // la scia mentre vola
      if (dopo < 0) {
        posizione(b, Math.max(0, a - 0.03), p1);
        v.subVectors(p0, p1);
        o.position.copy(p0).add(p1).multiplyScalar(0.5);
        o.quaternion.setFromUnitVectors(SU, v.clone().normalize());
        o.scale.set(b.r * 0.55, v.length(), b.r * 0.55);
        o.updateMatrix();
        scie.setMatrixAt(i, o.matrix);
        scie.setColorAt(i, c.setRGB(1.0, 0.3, 0.05).multiplyScalar(2.2));
      } else via(scie, i);
      // l'onda di luce a terra quando cade
      if (dopo > 0 && dopo < 0.6) {
        o.position.set(b.x, -8.46, b.z);
        o.quaternion.identity();
        o.scale.setScalar(0.8 + 3.4 * (1 - Math.exp(-dopo / 0.08)));
        o.updateMatrix();
        onde.setMatrixAt(i, o.matrix);
        arr[i * 3] = Math.exp(-dopo / 0.18);
      } else {
        via(onde, i);
        arr[i * 3] = 0;
      }
      // le scintille dello schianto
      for (let k = 0; k < N_SCINTILLE; k++) {
        const j = i * N_SCINTILLE + k;
        const e = dopo - k * 0.004;
        if (e <= 0 || e > 0.45) {
          via(scintille, j);
          continue;
        }
        const s = semi[j];
        p1.set(b.x + s.x * e, -8.2 + s.y * e - 0.5 * 30 * e * e, b.z + s.z * e);
        if (p1.y < -8.45) {
          via(scintille, j);
          continue;
        }
        v.set(s.x, s.y - 30 * e, s.z);
        o.position.copy(p1);
        o.quaternion.setFromUnitVectors(SU, v.clone().normalize());
        o.scale.set(0.09, 0.25 + v.length() * 0.035, 0.09);
        o.updateMatrix();
        scintille.setMatrixAt(j, o.matrix);
        const kk = 1 - e / 0.45;
        scintille.setColorAt(j, c.setRGB(1.0, 0.35 + 0.45 * kk, 0.08 + 0.2 * kk).multiplyScalar(1 + 5 * kk));
      }
    });
    for (const m of [sassi, scie, onde, scintille]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [ts, sassi, scie, onde, scintille, semi]);

  return (
    <>
      <primitive object={onde} />
      <primitive object={sassi} />
      <primitive object={scie} />
      <primitive object={scintille} />
    </>
  );
};

/** Quanto trema la terra: la botta dello sbuffo e una scossa a ogni bomba che cade. */
export const scossaCatania = (ts: number) => {
  if (ts <= 0) return 0;
  let k = 1.0 * Math.exp(-ts / 0.14);
  for (const b of BOMBE_VICINE) if (ts > b.quando) k += 0.35 * Math.exp(-(ts - b.quando) / 0.07);
  return k;
};
