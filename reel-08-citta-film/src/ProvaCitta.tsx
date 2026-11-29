// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Prova di look: fotogrammi fermi della città, per decidere se è bella prima di fare il reel.
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill } from "remotion";
import { Citta, type OpzioniCitta } from "./Citta";
import { generaCitta, trovaSpeciale } from "./pianta";
import { Effetti } from "./effetti";

export type PropsProva = {
  fase: "accesa" | "spenta";
  tono: "agx" | "aces";
  inquadratura: "larga" | "stretta";
  seme: number;
};

const INQUADRATURE: Record<PropsProva["inquadratura"], OpzioniCitta["camera"]> = {
  larga: { pos: [-80, 560, 700], guarda: [10, 0, -650], fov: 30 },
  stretta: { pos: [-60, 300, 520], guarda: [20, 120, -640], fov: 11 },
};

export const ProvaCitta: React.FC<PropsProva> = ({ fase, tono, inquadratura, seme }) => {
  const camera = useMemo(() => {
    if (inquadratura === "larga") return INQUADRATURE.larga;
    // stessa posizione della ripresa larga, ma la camera stringe sulla finestra rimasta accesa
    const { punto } = trovaSpeciale(generaCitta(seme));
    const da = INQUADRATURE.larga.pos;
    const dir = [da[0] - punto[0], da[1] - punto[1], da[2] - punto[2]];
    const len = Math.hypot(dir[0], dir[1], dir[2]);
    const dist = 420; // sulla stessa linea della ripresa larga, ma più vicino
    const pos: [number, number, number] = [punto[0] + (dir[0] / len) * dist, punto[1] + (dir[1] / len) * dist, punto[2] + (dir[2] / len) * dist];
    return { pos, guarda: punto, fov: 14 } satisfies OpzioniCitta["camera"];
  }, [inquadratura, seme]);
  const distFuoco = Math.hypot(camera.pos[0] - camera.guarda[0], camera.pos[1] - camera.guarda[1], camera.pos[2] - camera.guarda[2]);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas
        width={1080}
        height={1920}
        dpr={1}
        flat
        gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: camera.fov, near: 2, far: 6000, position: camera.pos }}
      >
        <Citta
          seme={seme}
          accese={fase === "accesa" ? 1 : 0}
          lampioni={fase === "accesa" ? 1 : 0.35}
          finestraSpeciale
          camera={camera}
          t={0}
        />
        <Effetti tono={tono} fuoco={distFuoco} rangeFuoco={distFuoco * 3} bokeh={1.5} bloom={1.1} sogliaBloom={0.85} grana={0.022} seme={seme} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
