// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La targhetta della versione 3: sotto i piedi di Bino, il numero (01/12) e il nome della città nel suo stile.
// Entra di scatto (scala 1,2 → 1,0 in 4 fotogrammi), senza dissolvenza, con un fondo scuro che la rende leggibile.
import React from "react";
import { AbsoluteFill } from "remotion";
import { fontCodice, fontTitolo } from "../stile";
import type { Citta } from "./tipi";

/** Milano: ogni lettera è una paletta nera del tabellone. */
const Palette: React.FC<{ testo: string }> = ({ testo }) => (
  <div style={{ display: "flex", gap: 8 }}>
    {[...testo].map((c, i) => (
      <div key={i} style={{ position: "relative", width: 78, height: 110, background: "#0b0b0b", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 6px 0 #000" }}>
        <span style={{ fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 700, fontSize: 78, color: "#f5f5f5" }}>{c}</span>
        <div style={{ position: "absolute", left: 0, right: 0, top: 54, height: 3, background: "#000" }} />
      </div>
    ))}
  </div>
);

/** Un adesivo nello stile della pagina (scheda bianca, bordo nero, ombra piena), inclinato. */
export const Adesivo: React.FC<{ testo: string; ruota?: number; style?: React.CSSProperties }> = ({ testo, ruota = 4, style }) => (
  <div
    style={{
      fontFamily: fontTitolo,
      fontWeight: 700,
      fontSize: 40,
      color: "#141414",
      background: "#FFD93D",
      border: "4px solid #141414",
      borderRadius: 14,
      boxShadow: "7px 7px 0 #141414",
      padding: "6px 18px 8px",
      transform: `rotate(${ruota}deg)`,
      whiteSpace: "nowrap",
      ...style,
    }}
  >
    {testo}
  </div>
);

export const Targhetta: React.FC<{ citta: Citta; numero: number; eta: number; senzaAdesivo?: boolean }> = ({ citta, numero, eta, senzaAdesivo }) => {
  const k = Math.min(1, Math.max(0, eta / (4 / 30)));
  const scala = 1.2 - 0.2 * (1 - (1 - k) * (1 - k));
  const s = citta.titolo ?? { fontFamily: fontTitolo, fontWeight: 700, fontSize: 100, color: "#fff" };
  const { transform: inclina, ...resto } = s;
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 398 }}>
      {/* fondo scuro morbido dietro la scritta */}
      <div style={{ position: "absolute", bottom: 330, left: 90, right: 90, height: 300, background: "radial-gradient(ellipse at center, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.35) 45%, rgba(0,0,0,0) 72%)" }} />
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", transform: `scale(${scala})`, transformOrigin: "50% 100%" }}>
        {numero > 0 ? (
          <div
            style={{
              fontFamily: fontCodice,
              fontWeight: 700,
              fontSize: 44,
              color: "#141414",
              background: "#ffffff",
              border: "4px solid #141414",
              borderRadius: 14,
              padding: "2px 18px",
              marginBottom: 6,
              boxShadow: "7px 7px 0 #141414",
              transform: "rotate(-2deg)",
            }}
          >
            {String(numero).padStart(2, "0")}/12
          </div>
        ) : null}
        <div style={{ transform: inclina, lineHeight: 1, filter: "drop-shadow(0 6px 0 rgba(0,0,0,0.55))" }}>
          {citta.chiave === "milano" ? <Palette testo={citta.luogo} /> : <div style={{ ...resto, whiteSpace: "pre", textAlign: "center" }}>{citta.luogo}</div>}
        </div>
      </div>
      {citta.adesivo && !senzaAdesivo ? (
        <div style={{ position: "absolute", bottom: 650, right: 96, ...citta.adesivoStile }}>
          <Adesivo testo={citta.adesivo} ruota={6} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
