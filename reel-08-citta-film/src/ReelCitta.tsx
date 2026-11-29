// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// Il reel: "Non è un film". Una città sotto la pioggia, la mezzanotte, una finestra, la rivelazione, tre semi.
import { createTikTokStyleCaptions, type Caption } from "@remotion/captions";
import { Audio } from "@remotion/media";
import { ThreeCanvas } from "@remotion/three";
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, Sequence, staticFile, Track, useCurrentFrame } from "remotion";
import { Citta, type OpzioniCitta } from "./Citta";
import { CittaLinee } from "./CittaLinee";
import { Effetti } from "./effetti";
import { Entra, Esce, mollaLeggera, Viva } from "./movimento";
import { generaCitta, trovaSpeciale } from "./pianta";
import { fontCodice, fontTitolo } from "./stile";
import tempi from "./tempi.json";

// ---------------------------------------------------------------- tempi (fotogrammi a 30 fps, dalle parole della voce in tempi.json)

export const DURATA = 810;
const F = {
  salita: [70, 250], // "Quasi quattromila palazzi…": i quartieri lontani salgono dalla nebbia
  orologio: [336, 372], // "Poi arriva mezzanotte": 23:59, poi 00:00
  spegni: [372, 440], // "…e la città si spegne"
  stringe: [350, 480], // "Tutta, tranne una finestra": la camera stringe
  linee: [470, 584],
  cerchio: [486, 530], // "Ecco cos'è davvero"
  indietro: [520, 584],
  numeri: 520, // "forme e luci, scritte da Claude"
  semi: [584, 614, 644, 674], // "Cambi un numero, e nasce un'altra città"
  ritorno: 674,
  finale: 702, // "Mandalo a chi…"
  gancioFinale: 778,
  sottotitoli: [26, 700],
} as const;
const SEMI = [12, 31, 54];

type Cam = OpzioniCitta["camera"];
const C = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SPOSTA = Easing.inOut(Easing.cubic);
const LENTO = Easing.inOut(Easing.sin);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: readonly number[], b: readonly number[], t: number): [number, number, number] => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

// la gru iniziale: da A0 (primo fotogramma) ad A1 (ripresa larga)
const A0: Cam = { pos: [-105, 625, 800], guarda: [10, 0, -665], fov: 30 };
const A1: Cam = { pos: [-80, 560, 700], guarda: [10, 0, -650], fov: 30 };
// prima del primo fotogramma (per il ritorno del loop: la gru riparte da qui e arriva ad A0)
const A_PRIMA: Cam = { pos: [-118, 655, 850], guarda: [10, 0, -672], fov: 30 };

/** Punto sulla linea tra la finestra e la ripresa larga, a una certa distanza dalla finestra. */
const versoFinestra = (punto: [number, number, number], dist: number): [number, number, number] => {
  const d = [A1.pos[0] - punto[0], A1.pos[1] - punto[1], A1.pos[2] - punto[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  return [punto[0] + (d[0] / l) * dist, punto[1] + (d[1] / l) * dist, punto[2] + (d[2] / l) * dist];
};

// ---------------------------------------------------------------- testi

const ombra = "0 4px 30px rgba(0,0,0,0.85), 0 2px 6px rgba(0,0,0,0.9)";

const TestoGancio: React.FC<{ vf: number; da: number }> = ({ vf, da }) => (
  <Viva vf={vf} seme={2}>
    <div style={{ textAlign: "center", fontFamily: fontTitolo, color: "#fff", textShadow: ombra }}>
      <Entra vf={vf} da={da}>
        <div style={{ fontSize: 112, fontWeight: 700, letterSpacing: -3, lineHeight: 1 }}>Non è un film.</div>
      </Entra>
      <Entra vf={vf} da={da + 34} modo="leggero" dove="basso" px={30}>
        <div style={{ marginTop: 26, fontFamily: fontCodice, fontSize: 64, fontWeight: 700, color: "#3FE08F" }}>È codice.</div>
      </Entra>
    </div>
  </Viva>
);
const Gancio: React.FC<{ vf: number; da: number; finoA?: number }> = ({ vf, da, finoA }) => (
  <AbsoluteFill style={{ alignItems: "center", paddingTop: 330 }}>
    {finoA !== undefined && vf >= finoA ? (
      <Esce vf={vf} da={finoA} durata={8} dove="alto" px={40}>
        <TestoGancio vf={vf} da={da} />
      </Esce>
    ) : (
      <TestoGancio vf={vf} da={da} />
    )}
  </AbsoluteFill>
);

const Orologio: React.FC<{ vf: number }> = ({ vf }) => {
  const ora = vf < F.orologio[1] ? "23:59" : "00:00";
  const opacita = interpolate(vf, [F.orologio[0], F.orologio[0] + 6, F.linee[0] - 10, F.linee[0]], [0, 1, 1, 0], C);
  const scatto = vf >= F.orologio[1] ? mollaLeggera(vf, F.orologio[1]) : 1;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 300, opacity: opacita }}>
      <div style={{ fontFamily: fontCodice, fontSize: 84, fontWeight: 700, color: "#fff", textShadow: ombra, letterSpacing: 2, scale: String(0.9 + 0.1 * scatto) }}>{ora}</div>
    </AbsoluteFill>
  );
};

const NUMERI = ["3.938 palazzi", "1 milione di finestre", "12.885 lampioni", "0 modelli 3D, 0 riprese"];
const Numeri: React.FC<{ vf: number }> = ({ vf }) => {
  const esci = F.semi[0] - 8;
  const pannello = (
    <div style={{ background: "rgba(2,8,5,0.72)", border: "2px solid #3FE08F", borderRadius: 18, padding: "26px 34px", boxShadow: "0 0 40px rgba(63,224,143,0.25)" }}>
      {NUMERI.map((n, i) => (
        <Entra key={n} vf={vf} da={F.numeri + i * 9 + (i === 3 ? 6 : 0)}>
          <div style={{ fontFamily: fontCodice, fontSize: 50, fontWeight: 700, color: i === 3 ? "#fff" : "#3FE08F", lineHeight: 1.45 }}>{n}</div>
        </Entra>
      ))}
    </div>
  );
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 260 }}>
      {vf >= esci ? <Esce vf={vf} da={esci} durata={7} dove="alto" px={40}>{pannello}</Esce> : pannello}
    </AbsoluteFill>
  );
};

const Seme: React.FC<{ vf: number; valore: number; da: number }> = ({ vf, valore, da }) => (
  <AbsoluteFill style={{ alignItems: "center", paddingTop: 320 }}>
    <Entra vf={vf} da={da} modo="leggero" px={20}>
      <div style={{ fontFamily: fontCodice, fontSize: 86, fontWeight: 700, color: "#fff", textShadow: ombra }}>
        seme = <span style={{ color: "#3FE08F" }}>{valore}</span>
      </div>
    </Entra>
  </AbsoluteFill>
);

const TestoFinale = (
  <div style={{ textAlign: "center", fontFamily: fontTitolo, fontSize: 76, fontWeight: 700, color: "#fff", lineHeight: 1.12, textShadow: ombra }}>
    Mandalo a chi pensa che l&apos;AI scriva <span style={{ color: "#3FE08F" }}>solo testi</span>.
  </div>
);
const Finale: React.FC<{ vf: number }> = ({ vf }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "0 90px" }}>
    {vf < F.gancioFinale - 8 ? (
      <Entra vf={vf} da={F.finale} modo="pesante" dove="basso" px={60}>
        {TestoFinale}
      </Entra>
    ) : (
      <Esce vf={vf} da={F.gancioFinale - 8} durata={7} dove="alto" px={50}>
        {TestoFinale}
      </Esce>
    )}
  </AbsoluteFill>
);

// sottotitoli: poche parole per volta, la parola detta in verde
const Sottotitoli: React.FC<{ captions: Caption[] }> = ({ captions }) => {
  const vf = useCurrentFrame();
  const { pages } = useMemo(() => createTikTokStyleCaptions({ captions, combineTokensWithinMilliseconds: 700, breakOnSilenceAfterMilliseconds: 250 }), [captions]);
  if (vf < F.sottotitoli[0] || vf >= F.sottotitoli[1]) return null;
  const ms = (vf / 30) * 1000;
  const i = pages.findIndex((p, k) => ms >= p.startMs && ms < Math.min(p.startMs + p.durationMs, pages[k + 1]?.startMs ?? Infinity));
  if (i === -1) return null;
  const pagina = pages[i];
  if (ms > pagina.tokens[pagina.tokens.length - 1].toMs + 350) return null;
  const pop = mollaLeggera(vf, Math.round((pagina.startMs / 1000) * 30));
  return (
    <div style={{ position: "absolute", left: 70, right: 130, top: 1370, display: "flex", justifyContent: "center", textAlign: "center", scale: String(0.9 + 0.1 * pop) }}>
      <div style={{ fontFamily: fontTitolo, fontWeight: 700, fontSize: 58, lineHeight: 1.15, color: "#fff", textShadow: ombra }}>
        {pagina.tokens.map((t, k) => {
          const attiva = ms >= t.fromMs && ms < t.toMs + 60;
          return (
            <span key={k} style={{ whiteSpace: "pre-wrap", color: attiva ? "#3FE08F" : "#fff" }}>
              {t.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};

// ---------------------------------------------------------------- il reel

const s = (nome: string) => staticFile(`suoni/${nome}.wav`);

export const ReelCitta: React.FC = () => {
  const vf = useCurrentFrame();
  const t = vf / 30;
  const finestra = useMemo(() => trovaSpeciale(generaCitta(7)).punto, []);

  // seme e stato della città
  const inSemi = vf >= F.semi[0] && vf < F.ritorno;
  const seme = inSemi ? SEMI[Math.min(2, Math.floor((vf - F.semi[0]) / 30))] : 7;
  const ritorno = vf >= F.ritorno;

  const fronte = ritorno
    ? -1750
    : vf < F.salita[1]
      ? interpolate(vf, [0, F.salita[0], F.salita[1]], [-1750, -1750, -3300], { ...C, easing: LENTO })
      : -1e6;
  const spegni = !inSemi && !ritorno ? interpolate(vf, F.spegni, [0, 1], { ...C, easing: LENTO }) : 0;

  // camera
  const camera: Cam = (() => {
    if (ritorno) {
      const p = interpolate(vf, [F.ritorno, DURATA], [0, 1], C);
      return { pos: mix3(A_PRIMA.pos, A0.pos, p), guarda: mix3(A_PRIMA.guarda, A0.guarda, p), fov: 30 };
    }
    if (inSemi) {
      const p = interpolate(vf, [F.semi[0], F.ritorno], [0, 1], C);
      return { pos: mix3(A1.pos, [A1.pos[0] + 30, A1.pos[1] - 15, A1.pos[2] - 40], p), guarda: A1.guarda, fov: 30 };
    }
    if (vf < F.stringe[0]) {
      const p = interpolate(vf, [0, F.stringe[0]], [0, 1], { ...C, easing: LENTO });
      return { pos: mix3(A0.pos, A1.pos, p), guarda: mix3(A0.guarda, A1.guarda, p), fov: 30 };
    }
    const vicino = versoFinestra(finestra, 420);
    if (vf < F.indietro[0]) {
      const p = interpolate(vf, F.stringe, [0, 1], { ...C, easing: SPOSTA });
      // un respiro minimo, come una camera vera
      const r = 0.6 * Math.sin(t * 1.3);
      return { pos: mix3(A1.pos, [vicino[0] + r, vicino[1] + r * 0.5, vicino[2]], p), guarda: mix3(A1.guarda, finestra, p), fov: mix(30, 14, p) };
    }
    // dopo la rivelazione la camera torna indietro piano: la città a linee riempie lo schermo
    const p = interpolate(vf, F.indietro, [0, 1], { ...C, easing: SPOSTA });
    return { pos: mix3(vicino, versoFinestra(finestra, 1100), p), guarda: finestra, fov: mix(14, 24, p) };
  })();

  const distFuoco = Math.hypot(camera.pos[0] - camera.guarda[0], camera.pos[1] - camera.guarda[1], camera.pos[2] - camera.guarda[2]);

  // cerchio della rivelazione: parte dalla finestra (al centro dello schermo) e si mangia la città
  const raggio = interpolate(vf, F.cerchio, [0, 2400], { ...C, easing: Easing.in(Easing.quad) });
  const maschera = `radial-gradient(circle at 540px 960px, #000 ${raggio}px, transparent ${raggio + 3}px)`;
  const lineeVisibili = vf >= F.linee[0] && vf < F.linee[1];

  // volumi: la pioggia si abbassa sotto la voce e quasi sparisce nella città a linee
  const volPioggia = (f: number) => interpolate(f, [0, 20, F.cerchio[0], F.cerchio[0] + 10, F.semi[0], F.semi[0] + 10, DURATA - 15, DURATA], [0.16, 0.09, 0.09, 0.02, 0.02, 0.08, 0.08, 0.14], C);

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <ThreeCanvas width={1080} height={1920} dpr={1} flat gl={{ antialias: false, stencil: false, powerPreference: "high-performance" }} camera={{ fov: 30, near: 2, far: 6000, position: A0.pos }}>
        <Citta seme={seme} accese={1} lampioni={1} finestraSpeciale={!inSemi} camera={camera} t={t} fronte={fronte} spegni={spegni} />
        <Effetti tono="agx" fuoco={distFuoco} rangeFuoco={distFuoco * 3} bokeh={1.5} bloom={1.1} sogliaBloom={0.85} grana={0.012} seme={vf} />
      </ThreeCanvas>

      {lineeVisibili ? (
        <AbsoluteFill style={{ WebkitMaskImage: maschera, maskImage: maschera }}>
          <ThreeCanvas width={1080} height={1920} dpr={1} flat gl={{ antialias: false, stencil: false }} camera={{ fov: 14, near: 2, far: 6000, position: camera.pos }}>
            <CittaLinee seme={7} camera={camera} />
            <Effetti tono="agx" fuoco={0} bloom={1.4} sogliaBloom={0.5} grana={0.012} colore={0} seme={vf} />
          </ThreeCanvas>
        </AbsoluteFill>
      ) : null}
      {lineeVisibili && raggio > 0 && raggio < 2300 ? (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div style={{ position: "absolute", left: 540 - raggio, top: 960 - raggio, width: raggio * 2, height: raggio * 2, borderRadius: "50%", border: "4px solid #3FE08F", boxShadow: "0 0 40px #3FE08F, inset 0 0 40px rgba(63,224,143,0.5)" }} />
        </AbsoluteFill>
      ) : null}

      {/* testi */}
      <Sequence name="Gancio" from={0} durationInFrames={110}>
        <Gancio vf={vf} da={-40} finoA={100} />
      </Sequence>
      <Sequence name="Mezzanotte" from={F.orologio[0]} durationInFrames={F.linee[0] - F.orologio[0]}>
        <Orologio vf={vf} />
      </Sequence>
      <Sequence name="Numeri" from={F.numeri} durationInFrames={F.semi[0] - F.numeri}>
        <Numeri vf={vf} />
      </Sequence>
      {SEMI.map((v, i) => (
        <Sequence key={v} name={`Seme ${v}`} from={F.semi[i]} durationInFrames={30}>
          <Seme vf={vf} valore={v} da={F.semi[i]} />
        </Sequence>
      ))}
      <Sequence name="Mandalo a chi" from={F.finale} durationInFrames={F.gancioFinale - F.finale}>
        <Finale vf={vf} />
      </Sequence>
      <Sequence name="Gancio (loop)" from={F.gancioFinale} durationInFrames={DURATA - F.gancioFinale}>
        <Gancio vf={vf - F.gancioFinale} da={-60} />
      </Sequence>
      <Sequence name="Sottotitoli" from={0} durationInFrames={DURATA}>
        <Sottotitoli captions={tempi.captions as Caption[]} />
      </Sequence>

      {/* audio */}
      <Audio name="Voce" src={staticFile("voce.wav")} />
      <Audio name="Musica (generata)" src={s("musica")} volume={0.045} />
      <Audio name="Pioggia (generata)" src={s("pioggia")} volume={volPioggia} />
      <Track name="Effetti">
        <Audio name="click orologio" src={s("click/click1")} from={F.orologio[1]} volume={0.35} />
        <Audio name="whoosh verso la finestra" src={s("whoosh/whoosh_lungo")} from={F.stringe[0] + 8} volume={0.22} />
        <Audio name="riser rivelazione" src={s("riser/riser")} from={F.cerchio[0] - 41} volume={0.3} />
        <Audio name="boom rivelazione" src={s("impatto/boom")} from={F.cerchio[0]} volume={0.33} />
        {NUMERI.map((n, i) => (
          <Audio key={n} name={`tick ${n}`} src={s("click/tick")} from={F.numeri + i * 9 + (i === 3 ? 6 : 0)} volume={0.3} />
        ))}
        {SEMI.map((v, i) => (
          <Audio key={v} name={`glitch seme ${v}`} src={s("glitch/glitch")} from={F.semi[i]} volume={0.25} />
        ))}
        <Audio name="whoosh ritorno" src={s("whoosh/whoosh_medio")} from={F.ritorno - 3} volume={0.25} />
      </Track>
    </AbsoluteFill>
  );
};
