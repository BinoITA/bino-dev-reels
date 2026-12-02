// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il derby dell'arancina: a Palermo (colpo 29) arriva in alto l'adesivo "si dice arancinA"; sul colpo 31, quando la lava
// porta Catania, l'adesivo viene sbarrato in rosso e sotto arriva "no, si dice arancinO". Tutto dentro la zona sicura.
import React from "react";
import { AbsoluteFill } from "remotion";
import { colpo } from "../ancora";
import { clamp } from "../citta/tipi";
import { fontTitolo } from "../stile";

const fuori = (x: number) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2; // easeOutBack
const B_PALERMO = 29;
const B_CATANIA = 31;
const B_FINE_DERBY = 33;

const Adesivone: React.FC<{ prima: string; lettera: string; sfondo: string; ruota: number; scala: number; top: number; sbarra?: number; sposta?: number }> = ({ prima, lettera, sfondo, ruota, scala, top, sbarra = 0, sposta = 0 }) => (
  <div style={{ position: "absolute", top, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `translateX(${170 * sposta}px) scale(${1 - 0.22 * sposta})` }}>
    <div
      style={{
        position: "relative",
        fontFamily: fontTitolo,
        fontWeight: 700,
        fontSize: 64,
        lineHeight: 1,
        letterSpacing: -1,
        color: "#141414",
        background: sfondo,
        border: "5px solid #141414",
        borderRadius: 18,
        boxShadow: "9px 9px 0 #141414",
        padding: "12px 26px 16px",
        transform: `rotate(${ruota}deg) scale(${scala})`,
        whiteSpace: "nowrap",
      }}
    >
      {prima}
      <span style={{ background: "#3FE08F", padding: "0 8px", borderRadius: 8, marginLeft: 2 }}>{lettera}</span>
      {sbarra > 0 ? (
        <div style={{ position: "absolute", left: -14, top: "50%", height: 16, width: `calc(${sbarra * 100}% + 28px)`, background: "#FF4D4D", border: "3px solid #141414", borderRadius: 6, transform: "translateY(-50%) rotate(-4deg)" }} />
      ) : null}
    </div>
  </div>
);

export const Derby: React.FC<{ t: number }> = ({ t }) => {
  const t0 = colpo(B_PALERMO);
  const t1 = colpo(B_CATANIA);
  if (t < t0 - 1e-6 || t >= colpo(B_FINE_DERBY) - 1e-6) return null;
  const a = fuori(clamp((t - t0 + 0.01) / 0.18));
  const sbarra = clamp((t - t1 + 2 / 30) / (3 / 30));
  const b = t < t1 - 0.01 ? 0 : fuori(clamp((t - t1 + 0.01) / 0.18));
  // poco prima dell'eruzione (colpo 32) gli adesivi si fanno più piccoli e si spostano a destra: il cratere resta libero
  const x = clamp((t - (colpo(32) - 0.1)) / 0.12);
  const sposta = x * x * (3 - 2 * x);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Adesivone prima="si dice arancin" lettera="A" sfondo="#FFD93D" ruota={-4} scala={a} top={230} sbarra={sbarra} sposta={sposta} />
      {b > 0 ? <Adesivone prima="no, si dice arancin" lettera="O" sfondo="#FFFFFF" ruota={3} scala={b} top={350} sposta={sposta} /> : null}
    </AbsoluteFill>
  );
};
