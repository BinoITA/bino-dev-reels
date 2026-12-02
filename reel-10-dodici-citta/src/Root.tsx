// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Le composizioni del reel "12 città italiane":
//   Edit3             il reel con la musica (serve un brano in public/musica/segmento.wav, vedi README)
//   Edit3SenzaMusica  il reel con i soli effetti: la canzone si aggiunge nell'app di Instagram
//   Copertina         la copertina con i 12 Bino
//   ProvaCitta, ProvaCittaClip  una città da sola, per provarla (vedi src/citta/Prova.tsx)
import React from "react";
import { Composition } from "remotion";
import { metaProvaCitta, metaProvaCittaClip, ProvaCitta, ProvaCittaClip, type PropsProva } from "./citta/Prova";
import { Copertina } from "./v3/Copertina";
import { Edit3, FOTOGRAMMI_EDIT3 } from "./v3/Edit3";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Edit3SenzaMusica" component={Edit3} durationInFrames={FOTOGRAMMI_EDIT3} fps={30} width={1080} height={1920} defaultProps={{ musica: false }} />
    <Composition id="Edit3" component={Edit3} durationInFrames={FOTOGRAMMI_EDIT3} fps={30} width={1080} height={1920} />
    <Composition id="Copertina" component={Copertina} durationInFrames={1} fps={30} width={1080} height={1920} />
    <Composition
      id="ProvaCitta"
      component={ProvaCitta}
      durationInFrames={1}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ chiave: "napoli", modo: "dopo", tempi: [0, 0.5, 1.0], guide: false } as PropsProva}
      calculateMetadata={metaProvaCitta}
    />
    <Composition
      id="ProvaCittaClip"
      component={ProvaCittaClip}
      durationInFrames={1}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ chiave: "napoli", modo: "dopo", tempi: [], guide: false } as PropsProva}
      calculateMetadata={metaProvaCittaClip}
    />
  </>
);
