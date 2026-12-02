// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Catania: tutto quello che vola. Fontane di lava dal cratere (scie), le bombe dello sbuffo sul colpo 32, il pennacchio
// di cenere (sbuffi di fumo rivolti alla camera, illuminati da sotto), le scintille che salgono intorno a Bino e la
// cenere che gli cade addosso dopo lo sbuffo. Tutto è una funzione del tempo: niente stato, niente Math.random().
// ts = secondi dallo sbuffo (negativo se non c'è): lo decide il mondo (dopo il drop, nei lampi, nel ricapitolo).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { generatore } from "../../caso";
import { CRATERE } from "./dati";
import { RUMORE_CT } from "./shader";

const SU = new THREE.Vector3(0, 1, 0);

type Scia = { periodo: number; fase: number; v: THREE.Vector3; vita: number; caldo: number };

/** Scie di lava (fontane e bombe): box allungati nel verso della velocità, colore HDR per il bagliore. */
const creaScie = (n: number, goccia = false) => {
  // le bombe sono gocce allungate (estremi tondi), le fontane piccole bastano dei box
  const g = goccia ? new THREE.SphereGeometry(0.5, 10, 7) : new THREE.BoxGeometry(1, 1, 1);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ toneMapped: true }), n);
  mesh.frustumCulled = false;
  mesh.setColorAt(0, new THREE.Color(0, 0, 0));
  return mesh;
};

const caldoLava = (k: number, c: THREE.Color) => {
  // k: 1 appena uscita (bianco-giallo), 0 fredda (rosso scuro)
  return c.setRGB(1.0, 0.18 + 0.7 * k * k, 0.02 + 0.45 * k * k * k).multiplyScalar(0.7 + 3.6 * k * k);
};

const G = 34; // gravità del vulcano (unità/s²)

/** Le bombe dello sbuffo partono a 110-270 unità/s e frenano nell'aria (cartone animato: in 0,2 s riempiono il cielo). */
const FRENO = 0.26;
const posBomba = (s: Scia, a: number, out: THREE.Vector3) => {
  const d = FRENO * (1 - Math.exp(-a / FRENO));
  return out.set(CRATERE.x + s.v.x * d, CRATERE.y + s.v.y * d - 0.5 * 26 * a * a, CRATERE.z + 10 + s.v.z * d);
};

export const Fontane: React.FC<{ t: number; ts: number }> = ({ t, ts }) => {
  const { mesh, dati, bombe, datiB } = useMemo(() => {
    const r = generatore(931);
    const dati: Scia[] = Array.from({ length: 320 }, () => {
      const forte = r();
      return {
        periodo: 1.1 + 0.9 * r(),
        fase: r(),
        v: new THREE.Vector3((r() - 0.5) * 10 * (1 - 0.6 * forte), 15 + 24 * forte * forte + 4 * r(), (r() - 0.5) * 7),
        vita: 0.7 + 0.3 * r(),
        caldo: 0.6 + 0.4 * r(),
      };
    });
    const rb = generatore(77);
    const datiB: Scia[] = Array.from({ length: 520 }, () => {
      // a ventaglio verso l'alto, più verso destra (il centro dello schermo) e alto sopra gli adesivi del derby
      const th = -0.75 + 2.25 * Math.pow(rb(), 0.8);
      const vel = 140 + 170 * rb();
      return {
        periodo: 0,
        fase: rb() * 0.05,
        // verso la camera (z positivo): le scie passano davanti alla nuvola di cenere e non spariscono dentro
        v: new THREE.Vector3(Math.sin(th) * vel * 1.1, Math.cos(th) * vel * (1.0 + 0.4 * rb()), 30 + 60 * rb()),
        vita: 1.0 + 0.6 * rb(),
        caldo: 0.75 + 0.25 * rb(),
      };
    });
    return { mesh: creaScie(dati.length), dati, bombe: creaScie(datiB.length, true), datiB };
  }, []);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const v = new THREE.Vector3();
    const metti = (m: THREE.InstancedMesh, i: number, a: number, s: Scia, larg: number) => {
      v.set(s.v.x, s.v.y - G * a, s.v.z);
      const vel = v.length();
      o.position.set(CRATERE.x + s.v.x * a, CRATERE.y + s.v.y * a - 0.5 * G * a * a, CRATERE.z + s.v.z * a);
      o.quaternion.setFromUnitVectors(SU, v.normalize());
      o.scale.set(larg, 0.35 + vel * 0.045, larg);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, caldoLava(Math.max(0, 1 - a / (s.periodo * s.vita + 0.6)) * s.caldo, c));
    };
    const nascondi = (m: THREE.InstancedMesh, i: number) => {
      o.position.set(0, -500, 0);
      o.scale.setScalar(0.0001);
      o.quaternion.identity();
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    };
    // dopo lo sbuffo la fontana è più alta per un attimo
    const spinta = ts > 0 ? 1 + 0.9 * Math.exp(-ts / 0.5) : 1;
    dati.forEach((s, i) => {
      const a = (((t / s.periodo + s.fase) % 1) + 1) % 1 * s.periodo;
      const sc = { ...s, v: s.v.clone().multiplyScalar(spinta) };
      const y = sc.v.y * a - 0.5 * G * a * a;
      if (a > s.periodo * s.vita || y < -7) nascondi(mesh, i);
      else metti(mesh, i, a, sc, 0.34);
    });
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    datiB.forEach((s, i) => {
      const a = ts - s.fase;
      if (ts <= 0 || a <= 0 || a > s.vita) return nascondi(bombe, i);
      posBomba(s, a, p0);
      if (p0.y < CRATERE.y - 40) return nascondi(bombe, i);
      // la scia va dal punto di un attimo fa a quello di adesso (lunga quando è veloce)
      posBomba(s, Math.max(0, a - 0.035), p1);
      v.subVectors(p0, p1);
      const lung = Math.max(0.6, v.length());
      o.position.copy(p0).add(p1).multiplyScalar(0.5);
      o.quaternion.setFromUnitVectors(SU, v.normalize());
      o.scale.set(1.15, lung + 1.0, 1.15);
      o.updateMatrix();
      bombe.setMatrixAt(i, o.matrix);
      // gialle all'uscita, arancioni e poi rosse mentre volano
      const k = Math.max(0, 1 - a / (0.55 * s.vita)) * s.caldo;
      bombe.setColorAt(i, c.setRGB(1.0, 0.14 + 0.42 * k, 0.015 + 0.05 * k).multiplyScalar(1.1 + 1.9 * k));
    });
    for (const m of [mesh, bombe]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [t, ts, mesh, dati, bombe, datiB]);

  return (
    <>
      <primitive object={mesh} />
      <primitive object={bombe} />
    </>
  );
};

/** Sbuffi di fumo: quadrati rivolti alla camera, nuvola con i bordi a rumore, luce arancione da sotto e luna da sopra. */
const creaSbuffi = (n: number, chiaro: boolean) => {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    transparent: true,
    depthWrite: false,
    premultipliedAlpha: true,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vDati;
      void main() {
        vUv = uv;
        vec4 centro = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length(instanceMatrix[0].xyz);
        vec4 mv = viewMatrix * centro;
        mv.xy += position.xy * s;
        vDati = instanceColor;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uT;
      varying vec2 vUv; varying vec3 vDati;
      ${RUMORE_CT}
      void main() {
        vec2 d = vUv - 0.5;
        float r = length(d) * 2.0;
        float seme = vDati.x, caldo = vDati.y, alfa = vDati.z;
        float n = ctF(d * 2.6 + seme * 17.0 + vec2(0.0, -uT * 0.12));
        float dens = smoothstep(1.0, 0.45, r + (n - 0.5) * 0.85);
        if (dens * alfa < 0.004) discard;
        vec3 nn = normalize(vec3(d * 2.2 + (n - 0.5) * 0.6, sqrt(max(0.0, 1.0 - r * r)) + 0.25));
        float sotto = max(0.0, dot(nn, normalize(vec3(0.1, -1.0, 0.45))));
        float sopra = max(0.0, dot(nn, normalize(vec3(-0.4, 0.85, 0.4))));
        ${
          chiaro
            ? "vec3 c = vec3(0.55, 0.52, 0.5) * (0.5 + 0.6 * sopra) + vec3(1.0, 0.45, 0.15) * caldo * (0.3 + sotto);"
            : "vec3 cen = vec3(0.05, 0.043, 0.042) * (0.65 + 0.7 * n); vec3 c = cen * (0.4 + 1.1 * sopra) + vec3(1.0, 0.3, 0.06) * caldo * (0.12 + 1.5 * sotto) * (0.55 + 0.9 * n);"
        }
        float a = dens * alfa;
        gl_FragColor = vec4(c * a, a);
      }`,
  });
  const g = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(g, mat, n);
  mesh.frustumCulled = false;
  mesh.setColorAt(0, new THREE.Color(0, 0, 0));
  return { mesh, mat };
};

type Sbuffo = { pos: THREE.Vector3; raggio: number; seme: number; caldo: number; alfa: number; eta: number };

/** Il pennacchio: un'emissione continua che sale e piega col vento; sul colpo 32 una nuvola che si gonfia di colpo. */
export const Pennacchio: React.FC<{ t: number; ts: number }> = ({ t, ts }) => {
  const N = 150;
  const NS = 60;
  const { mesh, mat, semi } = useMemo(() => {
    const r = generatore(5150);
    const semi = Array.from({ length: N + NS }, () => [r(), r(), r(), r()]);
    const { mesh, mat } = creaSbuffi(N + NS, false);
    return { mesh, mat, semi };
  }, []);

  useLayoutEffect(() => {
    mat.uniforms.uT.value = t;
    const TP = 10; // secondi di vita di uno sbuffo del pennacchio
    const lista: Sbuffo[] = [];
    for (let i = 0; i < N; i++) {
      const [a1, a2, a3, a4] = semi[i];
      const eta = ((((t + (i / N) * TP) / TP) % 1) + 1) % 1 * TP;
      const sale = 15 * Math.pow(eta, 0.72);
      const vento = 1.8 * Math.pow(eta, 1.45);
      const pos = new THREE.Vector3(
        CRATERE.x + vento + (a1 - 0.5) * (1.5 + eta * 1.2),
        CRATERE.y + 1 + sale + (a2 - 0.5) * 2,
        CRATERE.z + (a3 - 0.5) * 6 - eta * 0.8,
      );
      const raggio = 3.2 + 2.6 * eta + a4 * 2.2;
      const alfa = Math.min(1, eta / 0.25) * (1 - Math.pow(eta / TP, 3)) * 0.9;
      lista.push({ pos, raggio, seme: a1 * 10 + a2, caldo: 0.15 + 1.3 * Math.exp(-eta / 1.1), alfa, eta });
    }
    // lo sbuffo del colpo 32: una palla di fuoco e cenere che esce di colpo e riempie il cielo in alto
    for (let i = 0; i < NS; i++) {
      const [a1, a2, a3, a4] = semi[N + i];
      if (ts <= 0) {
        lista.push({ pos: new THREE.Vector3(0, -500, 0), raggio: 0.001, seme: 0, caldo: 0, alfa: 0, eta: 99 });
        continue;
      }
      const ang = -0.6 + a1 * 2.4;
      const apri = 1 - Math.exp(-ts / 0.13);
      const dir = new THREE.Vector3(Math.sin(ang) * (0.5 + 0.7 * a2), 0.35 + 1.1 * a3, (a4 - 0.5) * 0.4);
      const pos = new THREE.Vector3(CRATERE.x, CRATERE.y + 3, CRATERE.z + 6).addScaledVector(dir, 46 * apri + 14 * ts);
      pos.y += 16 * ts;
      lista.push({
        pos,
        raggio: (6 + 21 * apri + 6 * ts) * (0.65 + 0.7 * a4),
        seme: a3 * 10 + a4,
        caldo: 0.12 + 2.2 * Math.exp(-ts / 0.09) * (1 - 0.6 * a3),
        alfa: Math.min(1, ts / 0.025) * 0.96,
        eta: -ts,
      });
    }
    // dal più vecchio (dietro) al più nuovo; lo sbuffo davanti
    lista.sort((a, b) => b.eta - a.eta);
    const o = new THREE.Object3D();
    const arr = mesh.instanceColor!.array as Float32Array;
    lista.forEach((s, i) => {
      o.position.copy(s.pos);
      o.scale.setScalar(s.raggio * 2);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      arr[i * 3] = s.seme;
      arr[i * 3 + 1] = s.caldo;
      arr[i * 3 + 2] = s.alfa;
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }, [t, ts, mesh, mat, semi]);

  return <primitive object={mesh} />;
};

/** Scintille e lapilli che salgono intorno a Bino (alcune davanti, sfocate), e la cenere che cade dopo lo sbuffo. */
export const Scintille: React.FC<{ t: number; ts: number }> = ({ t, ts }) => {
  const { mesh, dati, cenere, datiC } = useMemo(() => {
    const r = generatore(4242);
    const dati = Array.from({ length: 230 }, () => ({
      x: (r() - 0.5) * 56,
      z: -38 + r() * 62,
      v: 2.5 + 6 * r(),
      fase: r(),
      vita: 2.2 + 2 * r(),
      onda: r() * 6.28,
      dim: 0.07 + 0.09 * r(),
      caldo: r(),
    }));
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ toneMapped: true }), dati.length);
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new THREE.Color());
    const rc = generatore(808);
    const datiC = Array.from({ length: 260 }, () => ({
      x: (rc() - 0.5) * 30,
      z: -8 + rc() * 14,
      y0: 4 + rc() * 22,
      v: 7 + 7 * rc(),
      ritardo: 0.06 + rc() * 0.22,
      giro: new THREE.Vector3(rc(), rc(), rc()).multiplyScalar(12),
      dim: 0.14 + 0.2 * rc(),
      brace: rc() < 0.14,
    }));
    const cenere = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 0.7),
      new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0.2 }),
      datiC.length,
    );
    cenere.frustumCulled = false;
    cenere.setColorAt(0, new THREE.Color());
    return { mesh, dati, cenere, datiC };
  }, []);

  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    const v = new THREE.Vector3();
    dati.forEach((s, i) => {
      const eta = ((((t / s.vita + s.fase) % 1) + 1) % 1) * s.vita;
      const y = -8.3 + s.v * eta;
      const ox = Math.sin(t * 2.3 + s.onda) * 0.9 + Math.sin(t * 5.1 + s.onda * 2) * 0.3;
      o.position.set(s.x + ox * Math.min(1, eta), y, s.z);
      v.set(Math.cos(t * 2.3 + s.onda) * 2.1 + Math.cos(t * 5.1 + s.onda * 2) * 1.5, s.v, 0).normalize();
      o.quaternion.setFromUnitVectors(SU, v);
      o.scale.set(s.dim, s.dim * (2.5 + s.v * 0.25), s.dim);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      const k = Math.max(0, 1 - eta / s.vita);
      const lampeggia = 0.7 + 0.3 * Math.sin(t * 31 + s.onda * 5);
      mesh.setColorAt(i, c.setRGB(1, 0.25 + 0.45 * s.caldo * k, 0.04 + 0.15 * s.caldo * k).multiplyScalar((0.9 + 3.2 * k * k) * lampeggia * Math.min(1, eta / 0.15)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    datiC.forEach((s, i) => {
      const a = ts - s.ritardo;
      // la cenere c'è solo nei secondi dopo lo sbuffo (nel ricapitolo niente cenere per terra)
      if (ts <= 0 || a <= 0 || ts > 1.2) {
        o.position.set(0, -500, 0);
        o.scale.setScalar(0.0001);
        o.updateMatrix();
        cenere.setMatrixAt(i, o.matrix);
        return;
      }
      const y = Math.max(-8.42, s.y0 - s.v * a);
      o.position.set(s.x + Math.sin(a * 4 + s.giro.x) * 0.5 + a * 1.5, y, s.z);
      if (y <= -8.42) o.rotation.set(-Math.PI / 2, 0, s.giro.z);
      else o.rotation.set(s.giro.x + a * s.giro.y, s.giro.y + a * s.giro.z, s.giro.z);
      o.scale.setScalar(s.dim * Math.min(1, a / 0.05));
      o.updateMatrix();
      cenere.setMatrixAt(i, o.matrix);
      if (s.brace) cenere.setColorAt(i, c.setRGB(1, 0.35, 0.08).multiplyScalar(6 * Math.exp(-a / 0.5)));
      else cenere.setColorAt(i, c.setRGB(0.32, 0.3, 0.29));
    });
    cenere.instanceMatrix.needsUpdate = true;
    if (cenere.instanceColor) cenere.instanceColor.needsUpdate = true;
  }, [t, ts, mesh, dati, cenere, datiC]);

  return (
    <>
      <primitive object={mesh} />
      <primitive object={cenere} />
    </>
  );
};
