// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { AbsoluteFill, Composition, Sequence, Still, useCurrentFrame } from "remotion";
import { DURATA_PROVE_AURORA, ProveAurora, Scena, type Cam } from "./Aurora";
import { Effetti } from "./effetti";
import { usaTestoTexture } from "./Nome";
import { DURATA, ReelAurora } from "./ReelAurora";
import { fontCodice, fontTitolo } from "./stile";

/** Copertina: il lago con l'aurora e il titolo dentro il ritaglio 3:4 della griglia (y 240-1680). */
const Copertina: React.FC = () => {
  const cam: Cam = { pos: [0, 2.2, 66], guarda: [0, 55, -300], fov: 52 };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} flat shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: cam.fov, near: 0.5, far: 9000, position: cam.pos }}>
        <Scena cam={cam} t={0} fase={0.12} />
        <Effetti tono="agx" fuoco={0} bloom={1.0} sogliaBloom={0.75} grana={0.012} vignetta={0.5} esposizione={1.2} seme={3} />
      </ThreeCanvas>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 85% 26% at 50% 36%, rgba(0,0,0,0.45), transparent 75%)" }} />
      <AbsoluteFill style={{ alignItems: "center", paddingTop: 500 }}>
        <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 132, lineHeight: 0.98, color: "#fff", letterSpacing: -5, textAlign: "center", textShadow: "0 6px 40px rgba(0,0,0,0.9)" }}>
          QUESTO CIELO
          <br />
          NON ESISTE.
        </div>
        <div style={{ marginTop: 34, fontFamily: fontCodice, fontWeight: 700, fontSize: 46, color: "#3FE08F", textShadow: "0 4px 24px rgba(0,0,0,0.9)" }}>È tutto codice.</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const CAM_NOME: Cam = { pos: [0, 2.2, 66], guarda: [0, 140, -300], fov: 55 };

/** Prova: il nome scritto dall'aurora sopra il lago. */
const ProvaNome: React.FC<{ righe: string[] }> = ({ righe }) => {
  const testo = usaTestoTexture(righe);
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} flat shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: CAM_NOME.fov, near: 0.5, far: 9000, position: CAM_NOME.pos }}>
        <Scena cam={CAM_NOME} t={22} testo={testo} forzaTesto={1} centroTesto={[0, 0.48]} forzaAurora={0.35} />
        <Effetti tono="agx" fuoco={0} bloom={1.0} sogliaBloom={0.75} grana={0.012} vignetta={0.5} esposizione={1.2} seme={2} />
      </ThreeCanvas>
    </AbsoluteFill>
  );
};

/** Provini: alcuni fotogrammi chiave del reel, uno per fotogramma, per controllarli senza rendere tutto. */
const CHIAVI = [0, 150, 300, 420, 470, 560, 629, 555];
const ChiaviAurora: React.FC<{ righe: number }> = ({ righe }) => {
  const f = useCurrentFrame();
  return (
    <Sequence key={f} from={-CHIAVI[Math.min(f, CHIAVI.length - 1)]}>
      <ReelAurora righe={righe} />
    </Sequence>
  );
};

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="QuestoCielo" component={ReelAurora} durationInFrames={DURATA} fps={30} width={1080} height={1920} defaultProps={{ righe: 823 }} />
    <Still id="Copertina" component={Copertina} width={1080} height={1920} />
    <Composition id="ChiaviAurora" component={ChiaviAurora} durationInFrames={CHIAVI.length} fps={30} width={1080} height={1920} defaultProps={{ righe: 823 }} />
    <Composition id="ProveAurora" component={ProveAurora} durationInFrames={DURATA_PROVE_AURORA} fps={30} width={1080} height={1920} />
    <Still id="ProvaNome" component={ProvaNome} width={1080} height={1920} defaultProps={{ righe: ["Auguri", "da Marta"] }} />
  </>
);
