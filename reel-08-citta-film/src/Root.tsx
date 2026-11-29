// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
import { Composition, Still } from "remotion";
import { ProvaCitta, type PropsProva } from "./ProvaCitta";
import { ProvaEffetti } from "./ProvaEffetti";
import { Copertina } from "./Copertina";
import { DURATA, ReelCitta } from "./ReelCitta";
import { ProvaGalassia, ProvaTazzina } from "./Tazzina";

const base: PropsProva = { fase: "accesa", tono: "agx", inquadratura: "larga", seme: 7 };

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="CittaFilm" component={ReelCitta} durationInFrames={DURATA} fps={30} width={1080} height={1920} />
    <Still id="Copertina" component={Copertina} width={1080} height={1920} />
    <Still id="ProvaEffetti" component={ProvaEffetti} width={1080} height={1920} />
    <Still id="CittaAccesa" component={ProvaCitta} width={1080} height={1920} defaultProps={base} />
    <Still id="CittaAccesaAces" component={ProvaCitta} width={1080} height={1920} defaultProps={{ ...base, tono: "aces" }} />
    <Still id="Galassia" component={ProvaGalassia} width={1080} height={1920} />
    <Still id="Tazzina" component={ProvaTazzina} width={1080} height={1920} />
    <Still id="CittaSpenta" component={ProvaCitta} width={1080} height={1920} defaultProps={{ ...base, fase: "spenta", inquadratura: "stretta" }} />
  </>
);
