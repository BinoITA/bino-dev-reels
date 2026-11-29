// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Copertina: la città accesa e il titolo dentro il ritaglio 3:4 della griglia (y 240-1680).
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill } from "remotion";
import { Citta } from "./Citta";
import { Effetti } from "./effetti";
import { fontCodice, fontTitolo } from "./stile";

const CAMERA = { pos: [-80, 560, 700] as [number, number, number], guarda: [10, 0, -650] as [number, number, number], fov: 30 };

export const Copertina: React.FC = () => (
  <AbsoluteFill style={{ background: "#000" }}>
    <ThreeCanvas width={1080} height={1920} dpr={1} flat gl={{ antialias: false, stencil: false }} camera={{ fov: 30, near: 2, far: 6000, position: CAMERA.pos }}>
      <Citta seme={7} accese={1} lampioni={1} finestraSpeciale camera={CAMERA} t={3} />
      <Effetti tono="agx" fuoco={1500} rangeFuoco={4500} bokeh={1.5} bloom={1.1} sogliaBloom={0.85} grana={0.012} seme={3} />
    </ThreeCanvas>
    {/* velo scuro dietro il titolo, per leggerlo anche in miniatura */}
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 30% at 50% 47%, rgba(0,0,0,0.6), transparent 75%)" }} />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center", paddingBottom: 60 }}>
      <div style={{ fontFamily: fontTitolo, fontSize: 150, fontWeight: 700, color: "#fff", letterSpacing: -5, lineHeight: 0.95, textShadow: "0 6px 40px rgba(0,0,0,0.9)" }}>
        Non è
        <br />
        un film.
      </div>
      <div style={{ marginTop: 34, fontFamily: fontCodice, fontSize: 76, fontWeight: 700, color: "#3FE08F", textShadow: "0 4px 24px rgba(0,0,0,0.9)" }}>È codice.</div>
      <div style={{ marginTop: 28, fontFamily: fontCodice, fontSize: 40, color: "#fff", opacity: 0.85, textShadow: "0 3px 16px rgba(0,0,0,0.9)" }}>1.000 righe · 3.938 palazzi</div>
    </AbsoluteFill>
  </AbsoluteFill>
);
