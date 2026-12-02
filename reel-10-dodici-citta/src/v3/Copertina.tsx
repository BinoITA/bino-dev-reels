// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// La copertina del reel 15: i 12 Bino sulla carta della pagina, ognuno nel materiale della sua città, con il gancio.
// Tutto tra y 240 e 1680, così regge anche il ritaglio 3:4 della griglia del profilo.
import React from "react";
import { AbsoluteFill } from "remotion";
import { colpo } from "../ancora";
import { Griglia } from "../citta/Griglia";
import { fontTitolo } from "../stile";

export const Copertina: React.FC = () => (
  <AbsoluteFill>
    <Griglia t={colpo(40) + 1.2} invito={false} fermo />
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 250 }}>
      <div
        style={{
          fontFamily: fontTitolo,
          fontWeight: 700,
          fontSize: 68,
          lineHeight: 1.06,
          color: "#141414",
          background: "#FFFFFF",
          border: "5px solid #141414",
          borderRadius: 24,
          boxShadow: "11px 11px 0 #141414",
          padding: "12px 30px 16px",
          transform: "rotate(-2deg)",
          letterSpacing: -1.5,
          textAlign: "center",
        }}
      >
        12 CITTÀ ITALIANE.
        <br />
        <span style={{ background: "#3FE08F", padding: "0 12px", borderRadius: 10 }}>C'È LA TUA?</span>
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);
