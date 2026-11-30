// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il reel "Questo cielo non esiste": aurora boreale sopra un lago ghiacciato, tutta codice. Versione muta (musica e suoni).
// Il cielo fa un giro completo nel rumore e la camera torna al punto di partenza: l'ultimo fotogramma è uguale al primo.
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Scena, type Cam } from "./Aurora";
import { Effetti } from "./effetti";
import { Entra, Viva } from "./movimento";
import { C, fontCodice, fontTitolo } from "./stile";

export const DURATA = 630; // 21 secondi
const s = (x: number) => Math.round(x * 30);

export const F = {
  titoloEsce: [s(2.3), s(2.8)],
  titoloTorna: [s(20.2), s(20.95)],
  destinatario: [s(9), s(11.6)],
  strati: [s(12.6), s(13.6), s(16.2), s(17.2)],
  rivela: [s(13.0), s(16.6)],
  invito: [s(17.0), s(20.0)],
};

// camera: lago, piccolo avanzamento, salita verso il cielo, deriva lenta, ritorno al lago (uguale all'inizio)
const K: { t: number; cam: Cam }[] = [
  { t: 0, cam: { pos: [0, 2.2, 66], guarda: [0, 55, -300], fov: 52 } },
  { t: s(2.4), cam: { pos: [0, 2.3, 61], guarda: [0, 75, -300], fov: 53 } },
  { t: s(8.0), cam: { pos: [2, 2.0, 54], guarda: [-10, 210, -260], fov: 60 } },
  { t: s(16.8), cam: { pos: [-2, 2.0, 52], guarda: [10, 220, -260], fov: 61 } },
  { t: s(19.8), cam: { pos: [0, 2.2, 66], guarda: [0, 55, -300], fov: 52 } },
  { t: DURATA, cam: { pos: [0, 2.2, 66], guarda: [0, 55, -300], fov: 52 } },
];
const mescola = (a: number[], b: number[], p: number) => a.map((v, i) => v + (b[i] - v) * p) as [number, number, number];
const cameraA = (f: number): Cam => {
  let i = 0;
  while (i < K.length - 2 && f > K[i + 1].t) i++;
  const a = K[i];
  const b = K[i + 1];
  const p = Easing.inOut(Easing.cubic)(Math.min(1, Math.max(0, (f - a.t) / (b.t - a.t))));
  return { pos: mescola(a.cam.pos, b.cam.pos, p), guarda: mescola(a.cam.guarda, b.cam.guarda, p), fov: a.cam.fov + (b.cam.fov - a.cam.fov) * p };
};

const ombra = "0 6px 40px rgba(0,0,0,0.85)";

export const ReelAurora: React.FC<{ righe: number }> = ({ righe }) => {
  const f = useCurrentFrame();
  const cam = cameraA(f);
  const fase = f / DURATA;
  const strati = interpolate(f, F.strati, [0, 1, 1, 0], { ...C, easing: Easing.inOut(Easing.cubic) });
  // il titolo c'è al primo fotogramma, esce, e torna alla fine per chiudere il giro
  const titolo = f < F.titoloEsce[1] ? interpolate(f, F.titoloEsce, [1, 0], C) : interpolate(f, F.titoloTorna, [0, 1], C);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} flat shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 52, near: 0.5, far: 9000, position: [0, 2.2, 66] }}>
        <Scena cam={cam} t={f / 30} fase={fase} strati={strati} />
        <Effetti tono="agx" fuoco={0} bloom={1.0} sogliaBloom={0.75} grana={0.012} vignetta={0.5} esposizione={1.2} seme={f % 7} />
      </ThreeCanvas>

      {/* gancio: già pieno al primo fotogramma */}
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: titolo }}>
        <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 104, lineHeight: 1.0, color: "#fff", letterSpacing: -4, textAlign: "center", textShadow: ombra }}>
          QUESTO CIELO
          <br />
          NON ESISTE.
        </div>
      </AbsoluteFill>

      {/* a chi mandarlo, a metà video */}
      <Sequence from={F.destinatario[0]} durationInFrames={F.destinatario[1] - F.destinatario[0]} layout="none">
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 520, opacity: interpolate(f, [F.destinatario[1] - 8, F.destinatario[1]], [1, 0], C) }}>
          <Entra vf={f} da={F.destinatario[0]} modo="leggero" dove="basso">
            <Viva vf={f} seme={2}>
              <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 52, color: "#141414", background: "#3FE08F", padding: "14px 30px", borderRadius: 16, rotate: "-2deg", boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}>
                Mandalo a chi fa video o grafica
              </div>
            </Viva>
          </Entra>
        </AbsoluteFill>
      </Sequence>

      {/* la rivelazione: il cielo si scompone nei suoi strati */}
      <Sequence from={F.rivela[0]} durationInFrames={F.rivela[1] - F.rivela[0]} layout="none">
        <AbsoluteFill style={{ alignItems: "center", paddingTop: 280, opacity: interpolate(f, [F.rivela[1] - 10, F.rivela[1]], [1, 0], C) }}>
          <Entra vf={f} da={F.rivela[0]}>
            <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 96, lineHeight: 1.02, color: "#fff", letterSpacing: -3, textAlign: "center", textShadow: ombra }}>
              ZERO RIPRESE.
            </div>
          </Entra>
          <Entra vf={f} da={F.rivela[0] + 14}>
            <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 96, lineHeight: 1.02, color: "#3FE08F", letterSpacing: -3, textAlign: "center", textShadow: ombra }}>
              È TUTTO CODICE.
            </div>
          </Entra>
          <Entra vf={f} da={F.rivela[0] + 30}>
            <div style={{ marginTop: 30, fontFamily: fontCodice, fontWeight: 700, fontSize: 40, color: "#fff", opacity: 0.92, textShadow: ombra }}>
              72 strati di luce · {righe} righe
            </div>
          </Entra>
        </AbsoluteFill>
      </Sequence>

      {/* alla fine: dove trovare il prompt, e il follow */}
      <Sequence from={F.invito[0]} durationInFrames={F.invito[1] - F.invito[0]} layout="none">
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 560, opacity: interpolate(f, [F.invito[1] - 10, F.invito[1]], [1, 0], C) }}>
          <Entra vf={f} da={F.invito[0]} modo="leggero" dove="basso">
            <Viva vf={f} seme={5}>
              <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 54, color: "#141414", background: "#3FE08F", padding: "14px 30px", borderRadius: 16, rotate: "1.5deg", boxShadow: "0 10px 30px rgba(0,0,0,0.45)" }}>
                Il prompt è nella descrizione
              </div>
            </Viva>
          </Entra>
          <Entra vf={f} da={F.invito[0] + 12}>
            <div style={{ marginTop: 26, fontFamily: fontTitolo, fontWeight: 700, fontSize: 42, color: "#fff", textShadow: ombra, textAlign: "center" }}>
              Segui per altri video fatti di codice
            </div>
          </Entra>
        </AbsoluteFill>
      </Sequence>

      {/* suoni: tappeto, vento, colpi morbidi */}
      <Audio src={staticFile("suoni/musica.wav")} volume={0.55} />
      <Audio src={staticFile("suoni/vento.wav")} volume={0.35} />
      <Sequence from={0} layout="none">
        <Audio src={staticFile("suoni/impatto/impactSoft_heavy_000.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={s(2.6)} layout="none">
        <Audio src={staticFile("suoni/whoosh/whoosh_lungo.wav")} volume={0.18} />
      </Sequence>
      <Sequence from={F.destinatario[0]} layout="none">
        <Audio src={staticFile("suoni/scintilla/scintilla.wav")} volume={0.2} />
      </Sequence>
      <Sequence from={F.strati[0] - 41} layout="none">
        <Audio src={staticFile("suoni/riser/riser.wav")} volume={0.3} />
      </Sequence>
      <Sequence from={F.strati[0]} layout="none">
        <Audio src={staticFile("suoni/impatto/boom.wav")} volume={0.35} />
      </Sequence>
      <Sequence from={s(17.4)} layout="none">
        <Audio src={staticFile("suoni/whoosh/whoosh_lungo.wav")} volume={0.16} />
      </Sequence>
      <Sequence from={F.invito[0]} layout="none">
        <Audio src={staticFile("suoni/scintilla/scintilla.wav")} volume={0.15} />
      </Sequence>
    </AbsoluteFill>
  );
};
