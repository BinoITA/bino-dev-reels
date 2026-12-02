// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Prove di una città da sola, nel punto esatto della scaletta (stessi colpi, stessa camera, stessa targhetta del video).
//   ProvaCitta:      un fotogramma per ogni tempo in "tempi" (secondi dall'inizio della città)
//   ProvaCittaClip:  la città intera, fotogramma per fotogramma, da 0,2 s prima a 0,1 s dopo
// Esempio: npx remotion still ProvaCitta out/prova.png --props=props.json --frame=0
//   con props.json = {"chiave":"roma","modo":"dopo","tempi":[0,0.4,0.8],"guide":true}
import React from "react";
import { AbsoluteFill, type CalculateMetadataFunction, useCurrentFrame } from "remotion";
import { colpo } from "../ancora";
import { CITTA } from "./indice";
import { Palco } from "./Palco";
import { FINE_LAMPI, LAMPI, SCALETTA } from "./scaletta";
import { Targhetta } from "./Targhetta";
import { momento } from "./tipi";

export type PropsProva = { chiave: string; modo: "dopo" | "lampo"; tempi: number[]; guide?: boolean };

/** Dove sta la città nella scaletta: colpo d'inizio e di fine, numero, verso della camera. */
export const posto = (chiave: string, modo: "dopo" | "lampo") => {
  if (modo === "lampo") {
    const i = LAMPI.findIndex((l) => l.chiave === chiave);
    if (i < 0) throw new Error(`${chiave} non è nei lampi`);
    return { b0: LAMPI[i].b, b1: LAMPI[i + 1]?.b ?? FINE_LAMPI, numero: 0, verso: i % 2 ? 1 : -1 };
  }
  const i = SCALETTA.findIndex((s) => s.chiave === chiave);
  if (i < 0) throw new Error(`${chiave} non è nella scaletta dopo il drop`);
  return { b0: SCALETTA[i].b, b1: SCALETTA[i].b + SCALETTA[i].n, numero: i + 1, verso: i % 2 ? 1 : -1 };
};

/** Le linee della zona sicura di Instagram: niente oltre x 960 sotto y 1100, contenuti sopra y 1550. */
export const Guide: React.FC = () => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 1550, height: 3, background: "#ff00ff" }} />
    <div style={{ position: "absolute", left: 960, top: 1100, bottom: 0, width: 3, background: "#ff00ff" }} />
  </AbsoluteFill>
);

const UnaCitta: React.FC<{ chiave: string; modo: "dopo" | "lampo"; tf: number; guide?: boolean }> = ({ chiave, modo, tf, guide }) => {
  const citta = CITTA[chiave];
  const { b0, b1, numero, verso } = posto(chiave, modo);
  const m = momento(tf * 30, b0, b1, modo === "lampo");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Palco citta={citta} m={m} verso={verso} />
      {modo === "dopo" ? <Targhetta citta={citta} numero={numero} eta={m.t - m.inizio} /> : null}
      {guide ? <Guide /> : null}
    </AbsoluteFill>
  );
};

export const ProvaCitta: React.FC<PropsProva> = ({ chiave, modo, tempi, guide }) => {
  const f = useCurrentFrame();
  const { b0 } = posto(chiave, modo);
  return <UnaCitta chiave={chiave} modo={modo} tf={colpo(b0) + tempi[Math.min(f, tempi.length - 1)]} guide={guide} />;
};
export const metaProvaCitta: CalculateMetadataFunction<PropsProva> = ({ props }) => ({ durationInFrames: Math.max(1, props.tempi.length) });

export const ProvaCittaClip: React.FC<PropsProva> = ({ chiave, modo, guide }) => {
  const f = useCurrentFrame();
  const { b0 } = posto(chiave, modo);
  return <UnaCitta chiave={chiave} modo={modo} tf={colpo(b0) - 0.2 + f / 30} guide={guide} />;
};
export const metaProvaCittaClip: CalculateMetadataFunction<PropsProva> = ({ props }) => {
  const { b0, b1 } = posto(props.chiave, props.modo);
  return { durationInFrames: Math.round((colpo(b1) - colpo(b0) + 0.3) * 30) };
};
