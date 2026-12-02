// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il palco della versione 3: una città intera in un ThreeCanvas. Camera vera (30°) che gira intorno a Bino e si
// avvicina durante la città, luce principale con ombra, controluce per il bordo, effetti da film. Bino si schiaccia
// su ogni colpo e salta sui colpi forti di basso (dopo il drop). La città aggiunge il suo mondo e la sua posa.
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CAM, colpo, DROP, FORTI, P } from "../ancora";
import type { Cambio } from "../Cubetti";
import { Effetti } from "../effetti";
import { Bino3 } from "./Bino3";
import { dalColpo, liscio, type Citta, type Momento, type Posa } from "./tipi";

/** Camera della versione 3: campo visivo 30°; sul piano di Bino (z = 0) un'unità è P px con zoom 1. */
export const CAM3 = {
  fov: 30,
  distanza: 1920 / P / (2 * Math.tan((15 * Math.PI) / 180)), // circa 64
  guardaY: CAM.guardaY, // il centro di Bino resta a circa 946 px
};

type Vista = { giro: number; alto: number; zoom: number; centro: [number, number, number]; scossa: [number, number] };

const Studio: React.FC<{ vista: Vista; ambiente: number }> = ({ vista, ambiente }) => {
  const { gl, scene, camera } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  }, [gl, scene]);
  scene.environmentIntensity = ambiente;
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    const { giro, alto, zoom, centro, scossa } = vista;
    c.fov = CAM3.fov / zoom;
    c.near = 0.5;
    c.far = 2000;
    const C = new THREE.Vector3(centro[0] + scossa[0], centro[1] + scossa[1], centro[2]);
    const D = CAM3.distanza;
    c.position.set(C.x + Math.sin(giro) * Math.cos(alto) * D, C.y + Math.sin(alto) * D, C.z + Math.cos(giro) * Math.cos(alto) * D);
    c.lookAt(C);
    c.updateProjectionMatrix();
  }, [camera, vista]);
  return null;
};

const LuceChiave: React.FC<{ intensita: number; colore: string; pos: [number, number, number] }> = ({ intensita, colore, pos }) => {
  const l = useMemo(() => {
    const d = new THREE.DirectionalLight("#fff5ea", 2.4);
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    d.shadow.camera.left = -24;
    d.shadow.camera.right = 24;
    d.shadow.camera.top = 26;
    d.shadow.camera.bottom = -26;
    d.shadow.camera.near = 1;
    d.shadow.camera.far = 160;
    d.shadow.bias = -0.0005;
    d.shadow.radius = 3;
    return d;
  }, []);
  l.intensity = intensita;
  l.color.set(colore);
  l.position.set(...pos);
  return <primitive object={l} />;
};

/** Il battito di Bino: schiacciata su ogni colpo (0,94 → 1,02 in 3 fotogrammi), salto sui colpi forti dopo il drop. */
export const posaDelColpo = (t: number, b: number): Posa => {
  const { b: bc, dt } = dalColpo(t);
  if (bc < 0) return {};
  const dopo = b >= DROP;
  const amp = dopo ? 0.06 : 0.03;
  const sq = 1 - amp * Math.cos((dt * Math.PI) / 0.1) * Math.exp(-dt / 0.1);
  const salto = dopo && FORTI.includes(bc) && dt < 0.34 ? Math.sin((Math.PI * dt) / 0.34) : 0;
  return { y: 0.9 * salto, schiaccia: sq * (1 + 0.05 * salto) };
};

const unisci = (a: Posa, b: Posa): Posa => ({
  ...b,
  y: (a.y ?? 0) + (b.y ?? 0),
  schiaccia: (a.schiaccia ?? 1) * (b.schiaccia ?? 1),
});

export const Palco: React.FC<{
  citta: Citta;
  m: Momento;
  verso?: number; // 1 o -1: da che lato gira la camera (si alterna tra le città)
  extra?: { zoom?: number; scossa?: [number, number] };
  cambi?: Cambio[]; // cubetti che girano (facoltativo)
  cittaExtra?: Citta[]; // altre città che i cubetti devono conoscere per i cambi
  seme?: number;
}> = ({ citta, m, verso = 1, extra = {}, cambi, cittaExtra = [], seme }) => {
  const st = citta.stile ?? {};

  // camera: gira da un lato all'altro e si avvicina mentre la città resta sullo schermo
  const e = 0.5 * m.avanti + 0.5 * liscio(m.avanti);
  const [z0, z1] = st.zoom ?? [0.8, 0.88];
  // nelle città corte (0,4-0,8 s) un giro pieno farebbe scivolare il fondo di centinaia di px: si riduce con la durata
  const giroBase = st.giro ?? 0.12 * Math.min(1, 0.35 + (0.65 * m.durata) / 1.6);
  let giro = verso * giroBase * (1 - 2 * e) * (m.lampo ? 0.4 : 1);
  let alto = st.alto ?? 0.05;
  // nei lampi (6-12 fotogrammi) l'avvicinamento è più corto, se no sembra un salto
  let zoom = z0 + (z1 - z0) * e * (m.lampo ? 0.35 : 1);
  let centro: [number, number, number] = [0, CAM3.guardaY, 0];
  if (st.camera) {
    const c = st.camera(m);
    giro = c.giro ?? giro;
    alto = c.alto ?? alto;
    zoom = c.zoom ?? zoom;
    centro = c.centro ?? centro;
  }
  // colpo forte di basso: un pugno di zoom e una scossa
  const forte = FORTI.filter((i) => i >= DROP && colpo(i) <= m.t).pop();
  const botta = forte === undefined ? 0 : Math.exp(-(m.t - colpo(forte)) / 0.1);
  zoom *= (1 + 0.035 * botta) * (extra.zoom ?? 1);
  const scossa: [number, number] = [
    Math.sin(m.f * 2.3) * 0.08 * botta + (extra.scossa?.[0] ?? 0),
    Math.cos(m.f * 3.1) * 0.08 * botta + (extra.scossa?.[1] ?? 0),
  ];
  const vista = useMemo<Vista>(() => ({ giro, alto, zoom, centro, scossa }), [giro, alto, zoom, centro[0], centro[1], centro[2], scossa[0], scossa[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  // posa di Bino: il battito più quella della città
  const posaCitta = citta.posa?.(m) ?? {};
  const posa = posaCitta.battito === false ? posaCitta : unisci(posaDelColpo(m.t, m.b), posaCitta);

  return (
    <ThreeCanvas width={1080} height={1920} dpr={1} shadows gl={{ antialias: true }} camera={{ fov: CAM3.fov, near: 0.5, far: 2000 }} style={{ position: "absolute", inset: 0 }}>
      <color attach="background" args={[st.sfondo ?? "#000000"]} />
      <Studio vista={vista} ambiente={st.ambiente ?? 0.32} />
      {(st.luce ?? 2.4) > 0 ? <LuceChiave intensita={st.luce ?? 2.4} colore={st.coloreLuce ?? "#fff5ea"} pos={st.posLuce ?? [-14, 18, 30]} /> : null}
      {(st.controluce ?? 1.6) > 0 ? <directionalLight position={[2, 16, -40]} intensity={st.controluce ?? 1.6} color={st.coloreControluce ?? "#d6e4ff"} /> : null}
      {(st.riempimento ?? 0.3) > 0 ? <directionalLight position={[16, -4, 20]} intensity={st.riempimento ?? 0.3} color="#dfe6ff" /> : null}
      <citta.Mondo m={m} />
      {citta.binoProprio ? null : <Bino3 citta={[citta, ...cittaExtra]} t={m.t} posa={posa} cambi={cambi} vetro={st.vetro ?? 0} />}
      <Effetti
        tono={st.tono ?? "neutro"}
        esposizione={st.esposizione ?? 1}
        fuoco={CAM3.distanza}
        rangeFuoco={st.rangeFuoco ?? 14}
        bokeh={st.bokeh ?? 3.5}
        bloom={st.bloom ?? 0.6}
        sogliaBloom={st.sogliaBloom ?? 0.92}
        grana={st.grana ?? 0.012}
        vignetta={st.vignetta ?? 0.4}
        seme={seme ?? m.f % 9}
      />
    </ThreeCanvas>
  );
};
