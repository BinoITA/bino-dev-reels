// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La scena comune: camera ancorata, luci, ambiente per i riflessi, effetti. E le scritte (gancio e contatore).
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import React, { useLayoutEffect } from "react";
import { AbsoluteFill } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CAM } from "./ancora";
import { Effetti } from "./effetti";
import { fontCodice, fontTitolo } from "./stile";

/** Orbita della camera intorno al centro di Bino: giro (radianti, intorno a y), alto (radianti), zoom. */
export type Orbita = { giro?: number; alto?: number; zoom?: number; scossa?: [number, number] };

const Studio: React.FC<Orbita> = ({ giro = 0, alto = 0, zoom = 1, scossa = [0, 0] }) => {
  const { gl, scene, camera } = useThree();
  useLayoutEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.32;
    pm.dispose();
  }, [gl, scene]);
  useLayoutEffect(() => {
    const c = camera as THREE.PerspectiveCamera;
    c.fov = CAM.fov / zoom;
    c.near = 1;
    c.far = 800;
    const centro = new THREE.Vector3(scossa[0], CAM.guardaY + scossa[1], 0);
    const D = CAM.distanza;
    c.position.set(centro.x + Math.sin(giro) * Math.cos(alto) * D, centro.y + Math.sin(alto) * D, Math.cos(giro) * Math.cos(alto) * D);
    c.lookAt(centro);
    c.updateProjectionMatrix();
  }, [camera, giro, alto, zoom, scossa]);
  return null;
};

/** La luce principale fa ombra di Bino sullo sfondo. */
const LuceChiave: React.FC<{ luce: number }> = ({ luce }) => {
  const l = React.useMemo(() => {
    const d = new THREE.DirectionalLight("#fff5ea", 2.6);
    d.position.set(-14, 18, 30);
    d.castShadow = true;
    d.shadow.mapSize.set(2048, 2048);
    d.shadow.camera.left = -22;
    d.shadow.camera.right = 22;
    d.shadow.camera.top = 26;
    d.shadow.camera.bottom = -26;
    d.shadow.camera.near = 1;
    d.shadow.camera.far = 120;
    d.shadow.bias = -0.0005;
    d.shadow.radius = 4;
    return d;
  }, []);
  l.intensity = 2.6 * luce;
  return <primitive object={l} />;
};

export const Scena: React.FC<
  {
    children: React.ReactNode;
    seme: number;
    bloom?: number;
    luce?: number;
    fuoco?: number;
  } & Orbita
> = ({ children, seme, bloom = 0.6, luce = 1, fuoco = 0, ...orbita }) => (
  <ThreeCanvas width={1080} height={1920} dpr={1} shadows gl={{ antialias: true }} camera={{ fov: CAM.fov, near: 1, far: 800 }} style={{ position: "absolute", inset: 0 }}>
    <Studio {...orbita} />
    <LuceChiave luce={luce} />
    <directionalLight position={[16, -4, 20]} intensity={0.45 * luce} color="#dfe6ff" />
    {children}
    <Effetti tono="neutro" fuoco={fuoco} rangeFuoco={12} bokeh={5} bloom={bloom} sogliaBloom={0.92} grana={0.012} vignetta={0.35} seme={seme} />
  </ThreeCanvas>
);

/** Il gancio nello stile della pagina (scheda bianca, bordo nero, ombra piena). */
export const Gancio: React.FC<{ riga1: string; riga2: string; uscita?: number }> = ({ riga1, riga2, uscita = 0 }) => (
  <AbsoluteFill style={{ alignItems: "center", paddingTop: 200, opacity: 1 - uscita, transform: `translateY(${-uscita * 60}px)` }}>
    <div
      style={{
        fontFamily: fontTitolo,
        fontWeight: 700,
        fontSize: 58,
        lineHeight: 1.08,
        color: "#141414",
        background: "#FFFFFF",
        border: "4px solid #141414",
        borderRadius: 22,
        boxShadow: "10px 10px 0 #141414",
        padding: "18px 28px 20px",
        transform: "rotate(-2deg)",
        letterSpacing: -1,
        textAlign: "center",
      }}
    >
      {riga1}
      <br />
      <span style={{ background: "#3FE08F", padding: "0 10px", borderRadius: 8 }}>{riga2}</span>
    </div>
  </AbsoluteFill>
);

/** Il contatore in basso: numero del mondo e luogo. */
export const Contatore: React.FC<{ numero: number; luogo: string; scatto?: number }> = ({ numero, luogo, scatto = 0 }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 410 }}>
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 18,
        background: "#FFFFFF",
        border: "4px solid #141414",
        borderRadius: 18,
        boxShadow: "8px 8px 0 #141414",
        padding: "10px 24px 12px",
        transform: `scale(${1 + 0.08 * scatto}) rotate(${-1.5 + scatto * 2}deg)`,
      }}
    >
      <span style={{ fontFamily: fontCodice, fontWeight: 700, fontSize: 40, color: "#141414" }}>{String(numero).padStart(2, "0")}/12</span>
      <span style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 48, color: "#141414", letterSpacing: 1 }}>{luogo}</span>
    </div>
  </AbsoluteFill>
);
