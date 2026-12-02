// © 2026 BinoITA (bino.dev, @bino.devs) — CC BY 4.0: se lo riusi, cita "@bino.devs — github.com/BinoITA/bino-dev-reels"
// "12 città italiane", versione 3: il montaggio. 40 colpi del brano "eye of ra" (16,1 s), poi il loop.
// Prima del drop: lampi con taglio secco sul colpo. Dopo: 12 città, ognuna entra con il suo passaggio, che cambia
// fondo e Bino insieme e finisce SUL colpo. Alla fine i 12 Bino in griglia e l'invito a mandarlo.
import { Audio } from "@remotion/media";
import React from "react";
import { AbsoluteFill, Sequence, staticFile, useCurrentFrame } from "remotion";
import { colpo, inColpi } from "../ancora";
import { CITTA } from "../citta/indice";
import { Palco } from "../citta/Palco";
import { posto } from "../citta/Prova";
import { B_CHIUSURA, B_FINE, B_RICAPITOLO, FINE_LAMPI, LAMPI, SCALETTA, type Passaggio } from "../citta/scaletta";
import { Targhetta } from "../citta/Targhetta";
import { clamp, liscio, momento } from "../citta/tipi";
import { Gancio } from "../Scena";
import { fontTitolo } from "../stile";
import { Derby } from "./Derby";

export const FOTOGRAMMI_EDIT3 = Math.round(colpo(B_FINE) * 30);
// durata dei passaggi (finiscono sul colpo): le diagonali sono più lente, così si vede Bino a metà tra due materiali
const durataPassaggio = (p: Passaggio) => (p === "diagonale" || p === "diagonale2" ? 8 : p === "acqua" || p === "lava" || p === "righe" ? 10 : p === "iride" ? 7 : 5) / 30;
const facile = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

/** Una città intera (scena 3D + targhetta). */
/** Da quando si vede la targhetta di una città: a metà del suo passaggio d'ingresso (così entra con la scena). */
const tTarga = (chiave: string) => {
  const i = SCALETTA.findIndex((s) => s.chiave === chiave);
  const s = SCALETTA[i];
  const D = s.passaggio === "taglio" || s.passaggio === "buio" || s.passaggio === "drop" ? 0 : durataPassaggio(s.passaggio);
  return colpo(s.b) - D * 0.5;
};

/** La targhetta di una città da sola (per i passaggi: cambia a metà, non quando la maschera scopre il fondo). */
const TargaDi: React.FC<{ chiave: string; t: number }> = ({ chiave, t }) => {
  const citta = CITTA[chiave];
  const { numero } = posto(chiave, "dopo");
  return <Targhetta citta={citta} numero={numero} eta={t - tTarga(chiave)} senzaAdesivo />;
};

const Quadro: React.FC<{ chiave: string; modo: "dopo" | "lampo"; f: number; extra?: { zoom?: number; scossa?: [number, number] }; targa?: boolean }> = ({ chiave, modo, f, extra, targa = true }) => {
  const citta = CITTA[chiave];
  const { b0, b1, verso } = posto(chiave, modo);
  const m = momento(f, b0, b1, modo === "lampo");
  return (
    <AbsoluteFill>
      <Palco citta={citta} m={m} verso={verso} extra={extra} />
      {modo === "dopo" && targa ? <TargaDi chiave={chiave} t={m.t} /> : null}
    </AbsoluteFill>
  );
};

/** Una città nel ricapitolo finale: modo "lampo" (subito completa) per mezzo colpo, con la targhetta. */
const QuadroRicapitolo: React.FC<{ chiave: string; numero: number; f: number; b0: number; b1: number; verso: number }> = ({ chiave, numero, f, b0, b1, verso }) => {
  const citta = CITTA[chiave];
  const m = momento(f, b0, b1, true);
  return (
    <AbsoluteFill>
      <Palco citta={citta} m={m} verso={verso} />
      <Targhetta citta={citta} numero={numero} eta={m.t - m.inizio} senzaAdesivo />
    </AbsoluteFill>
  );
};

const fuori = (x: number) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2; // easeOutBack

/** L'invito del finale, sopra il ricapitolo: entra sul mezzo colpo 40,5 ed esce di scatto quando torna il gancio. */
const Invito: React.FC<{ t: number }> = ({ t }) => {
  const t0 = colpo(B_RICAPITOLO + 0.5);
  const t1 = colpo(B_CHIUSURA);
  if (t < t0 - 0.01 || t >= t1 + 2 / 30) return null;
  const entra = fuori(clamp((t - t0 + 0.01) / 0.2));
  const esce = clamp((t - (t1 - 3 / 30)) / (4 / 30));
  const s = entra * (1 - esce);
  const ta = colpo(B_RICAPITOLO + 1.5);
  const adesivo = t < ta - 0.01 ? 0 : fuori(clamp((t - ta + 0.01) / 0.18)) * (1 - esce);
  if (s < 0.05) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingTop: 225, pointerEvents: "none" }}>
      <div
        style={{
          fontFamily: fontTitolo,
          fontWeight: 700,
          fontSize: 62,
          lineHeight: 1.08,
          color: "#141414",
          background: "#FFFFFF",
          border: "5px solid #141414",
          borderRadius: 22,
          boxShadow: "10px 10px 0 #141414",
          padding: "16px 30px 18px",
          transform: `rotate(-2deg) scale(${s})`,
          letterSpacing: -1,
          textAlign: "center",
        }}
      >
        MANDALO A CHI È
        <br />
        <span style={{ background: "#3FE08F", padding: "0 10px", borderRadius: 8 }}>DI UNA DI QUESTE.</span>
      </div>
      {adesivo > 0.05 ? (
        <div
          style={{
            marginTop: 22,
            fontFamily: fontTitolo,
            fontWeight: 700,
            fontSize: 46,
            color: "#141414",
            background: "#FFD93D",
            border: "5px solid #141414",
            borderRadius: 16,
            boxShadow: "8px 8px 0 #141414",
            padding: "8px 22px 12px",
            transform: `rotate(3deg) scale(${adesivo})`,
            whiteSpace: "nowrap",
          }}
        >
          e a chi dice arancin<span style={{ background: "#3FE08F", padding: "0 6px", borderRadius: 6 }}>O</span>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/** La maschera del passaggio (p da 0 a 1): la parte di schermo che mostra già la città nuova, e il bordo che brilla. */
const maschera = (tipo: Passaggio, p: number, t: number): { clip: string; bordo: React.ReactNode } => {
  const e = facile(p);
  if (tipo === "diagonale" || tipo === "diagonale2") {
    // linea inclinata che spazza lo schermo (da sinistra o da destra)
    const s = -40 + 2120 * e;
    const pts = tipo === "diagonale" ? [`0px 0px`, `${s}px 0px`, `${s - 960}px 1920px`, `0px 1920px`] : [`1080px 0px`, `${1080 - s}px 0px`, `${2040 - s}px 1920px`, `1080px 1920px`];
    const [x0, x1] = tipo === "diagonale" ? [s, s - 960] : [1080 - s, 2040 - s];
    return {
      clip: `polygon(${pts.join(", ")})`,
      bordo: (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <line x1={x0} y1={0} x2={x1} y2={1920} stroke="#ffd98a" strokeWidth={34} opacity={0.35} style={{ filter: "blur(10px)" }} />
          <line x1={x0} y1={0} x2={x1} y2={1920} stroke="#fff6dc" strokeWidth={7} />
        </svg>
      ),
    };
  }
  if (tipo === "iride") {
    // cerchio che si apre dallo schermo di Bino
    const R = 130 + 1150 * Math.pow(e, 1.1); // parte già grande: un anellino sulla faccia sembrava un errore
    return {
      clip: `circle(${R}px at 540px 870px)`,
      bordo: (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <circle cx={540} cy={870} r={R} fill="none" stroke="#ffe7b0" strokeWidth={40} opacity={0.45} style={{ filter: "blur(9px)" }} />
          <circle cx={540} cy={870} r={R} fill="none" stroke="#ffffff" strokeWidth={11} />
        </svg>
      ),
    };
  }
  if (tipo === "acqua" || tipo === "lava") {
    // il livello sale dal basso, con le onde (o la lava che ribolle)
    const livello = 1960 - 2080 * e;
    const punti: [number, number][] = [];
    for (let x = 0; x <= 1080; x += 12) {
      const onda = tipo === "acqua" ? 18 * Math.sin(x * 0.011 + t * 7) + 6 * Math.sin(x * 0.027 - t * 5) : 16 * Math.sin(x * 0.03 + t * 4) + 14 * Math.sin(x * 0.011 - t * 3) + 8 * Math.sin(x * 0.09);
      punti.push([x, livello + onda]);
    }
    const poly = [...punti.map(([x, y]) => `${x}px ${y}px`), `1080px 1960px`, `0px 1960px`].join(", ");
    const d = punti.map(([x, y], i) => `${i ? "L" : "M"}${x},${y}`).join(" ");
    const colore = tipo === "acqua" ? "#e8f6ff" : "#ffcf5a";
    const alone = tipo === "acqua" ? "#9fd8ff" : "#ff5a14";
    return {
      clip: `polygon(${poly})`,
      bordo: (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <path d={d} fill="none" stroke={alone} strokeWidth={tipo === "acqua" ? 44 : 60} opacity={0.5} style={{ filter: "blur(12px)" }} />
          {tipo === "acqua" ? <path d={d} transform="translate(0 10)" fill="none" stroke="#ffffff" strokeWidth={26} opacity={0.55} style={{ filter: "blur(5px)" }} /> : null}
          <path d={d} fill="none" stroke={colore} strokeWidth={tipo === "acqua" ? 7 : 12} opacity={tipo === "acqua" ? 0.9 : 1} />
        </svg>
      ),
    };
  }
  if (tipo === "righe") {
    // palette del tabellone: si ribaltano una riga alla volta, dall'alto
    const n = p * 12;
    const h = 160 * (Math.floor(n) + facile(n - Math.floor(n)));
    return {
      clip: `polygon(0px 0px, 1080px 0px, 1080px ${h}px, 0px ${h}px)`,
      bordo: (
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          <rect x={0} y={h} width={1080} height={26} fill="#000" opacity={0.55} />
          <rect x={0} y={h - 3} width={1080} height={5} fill="#f5f5f5" opacity={0.9} />
        </svg>
      ),
    };
  }
  return { clip: "none", bordo: null };
};

/** Prima del drop: la città dei lampi al tempo t. */
const lampoAl = (b: number) => {
  let i = 0;
  for (let k = 0; k < LAMPI.length; k++) if (b >= LAMPI[k].b - 1e-6) i = k;
  return LAMPI[i];
};
const cittaAl = (b: number) => {
  let i = 0;
  for (let k = 0; k < SCALETTA.length; k++) if (b >= SCALETTA[k].b - 1e-6) i = k;
  return i;
};

/** musica: false per la versione da pubblicare con la canzone presa dalla libreria di Instagram (restano solo gli effetti). */
export const Edit3: React.FC<{ musica?: boolean }> = ({ musica = true }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const b = inColpi(t);
  let scena: React.ReactNode;

  if (b < FINE_LAMPI) {
    const l = lampoAl(b);
    // negli ultimi mezzo colpo (Bino in pixel al buio) la camera si stringe e trema
    const tensione = l.chiave === "pixel" ? liscio((b - 7.5) / 0.5) : 0;
    const extra = { zoom: 1 + 0.12 * tensione, scossa: [Math.sin(f * 7.7) * 0.25 * tensione, Math.cos(f * 6.1) * 0.25 * tensione] as [number, number] };
    scena = <Quadro key={`l-${l.chiave}`} chiave={l.chiave} modo="lampo" f={f} extra={extra} />;
  } else if (b < B_RICAPITOLO) {
    const i = cittaAl(b);
    const s = SCALETTA[i];
    const dopo = SCALETTA[i + 1];
    const base = <Quadro key={`d-${s.chiave}`} chiave={s.chiave} modo="dopo" f={f} />;
    const D = dopo ? durataPassaggio(dopo.passaggio) : 0;
    if (dopo && dopo.passaggio !== "taglio" && dopo.passaggio !== "buio" && t >= colpo(dopo.b) - D) {
      // passaggio in corso: la città nuova entra dentro la maschera
      const p = clamp((t - (colpo(dopo.b) - D)) / D);
      const { clip, bordo } = maschera(dopo.passaggio, p, t);
      scena = (
        <>
          <Quadro key={`d-${s.chiave}`} chiave={s.chiave} modo="dopo" f={f} targa={false} />
          <AbsoluteFill style={{ clipPath: clip }}>
            <Quadro key={`d-${dopo.chiave}`} chiave={dopo.chiave} modo="dopo" f={f} targa={false} />
          </AbsoluteFill>
          {bordo}
          {/* la targhetta resta fuori dalla maschera e cambia a metà passaggio */}
          {p < 0.5 ? <TargaDi chiave={s.chiave} t={t} /> : <TargaDi chiave={dopo.chiave} t={t} />}
        </>
      );
    } else if (dopo && dopo.passaggio === "buio" && b >= dopo.b - 0.25) {
      // Napoli si spegne negli ultimi 3 fotogrammi; sul colpo scatta l'interruttore e Lecce si accende subito
      const buio = liscio((b - (dopo.b - 0.25)) / 0.2) * 0.92;
      scena = (
        <>
          {base}
          <AbsoluteFill style={{ background: "#000", opacity: buio }} />
        </>
      );
    } else {
      scena = base;
    }
  } else if (b < B_CHIUSURA) {
    // il ricapitolo sul colpo forte 40: le 12 città di nuovo, mezzo colpo ciascuna, con la targhetta
    const k = Math.min(SCALETTA.length - 1, Math.floor((b - B_RICAPITOLO) / 0.5));
    const b0 = B_RICAPITOLO + k * 0.5;
    scena = <QuadroRicapitolo key={`r-${SCALETTA[k].chiave}`} chiave={SCALETTA[k].chiave} numero={k + 1} f={f} b0={b0} b1={b0 + 0.5} verso={k % 2 ? 1 : -1} />;
  } else {
    // la chiusura: Napoli com'è appena prima del fotogramma 0 (tempo negativo), la camera si avvicina fino a coincidere
    // con il fotogramma 0 e torna il gancio: il loop non ha stacchi
    const e = facile(clamp((b - B_CHIUSURA) / (B_FINE - B_CHIUSURA)));
    scena = <Quadro key="l-napoli-loop" chiave="napoli" modo="lampo" f={f - FOTOGRAMMI_EDIT3} extra={{ zoom: 0.84 + 0.16 * e }} />;
  }

  // il drop non ha più un lampo sopra: l'impatto lo dà la scena di Ravenna (oro che si accende, raffica di tessere)
  const lampo = 0;
  // il gancio esce di scatto sul colpo 5 (si gonfia e sparisce in 5 fotogrammi); torna negli ultimi fotogrammi per il loop
  const kG = clamp((t - (colpo(5) - 2 / 30)) / (5 / 30));
  const scalaGancio = kG < 0.4 ? 1 + 0.08 * (kG / 0.4) : 1.08 * (1 - (kG - 0.4) / 0.6);
  const ritornoGancio = clamp((t - colpo(B_CHIUSURA) + 1 / 30) / (5 / 30));

  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {scena}
      {lampo > 0.01 ? <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, #fff2cc 0%, #ffcf6a 45%, rgba(255,160,40,0) 80%)", opacity: lampo }} /> : null}
      {kG < 1 && scalaGancio > 0.2 ? (
        <AbsoluteFill style={{ transform: `scale(${Math.max(0, scalaGancio)})`, transformOrigin: "540px 290px" }}>
          <Gancio riga1="12 CITTÀ ITALIANE." riga2="C'È LA TUA?" />
        </AbsoluteFill>
      ) : null}
      {ritornoGancio > 0 ? (
        <AbsoluteFill style={{ transform: `scale(${1 + 0.15 * (1 - ritornoGancio)})`, opacity: ritornoGancio, transformOrigin: "540px 290px" }}>
          <Gancio riga1="12 CITTÀ ITALIANE." riga2="C'È LA TUA?" />
        </AbsoluteFill>
      ) : null}
      <Derby t={t} />
      <Invito t={t} />
      <SuoniEdit3 musica={musica} />
    </AbsoluteFill>
  );
};

/** Effetti sonori sotto la musica (i volumi si controllano a orecchio: chi ha montato il reel è un'AI e non sente). */
const SUONO_INGRESSO: Record<Passaggio, [string, number] | null> = {
  taglio: ["suoni/click/click1.wav", 0.14],
  drop: null,
  diagonale: ["suoni/whoosh/whoosh_corto.wav", 0.22],
  diagonale2: ["suoni/whoosh/whoosh_corto.wav", 0.22],
  buio: null,
  acqua: ["suoni/whoosh/whoosh_lungo.wav", 0.2],
  iride: ["suoni/whoosh/whoosh_medio.wav", 0.2],
  righe: ["suoni/contatore/contatore.wav", 0.2],
  lava: ["suoni/impatto/impactSoft_heavy_001.wav", 0.3],
};

const SuoniEdit3: React.FC<{ musica: boolean }> = ({ musica }) => {
  const fr = (b: number) => Math.max(0, Math.round(colpo(b) * 30));
  const fx = (key: string, b: number, file: string, vol: number, anticipo = 0, durata = 40) => (
    <Sequence key={key} from={Math.max(0, Math.round(fr(b) - anticipo))} durationInFrames={durata}>
      <Audio src={staticFile(file)} volume={Math.min(1, vol * (musica ? 1 : 1.8))} />
    </Sequence>
  );
  return (
    <>
      {musica ? <Audio src={staticFile("musica/segmento.wav")} volume={0.56} /> : null}
      {/* lampi: un click a ogni taglio */}
      {LAMPI.slice(1).map((l, i) => fx(`l${i}`, l.b, "suoni/click/click1.wav", 0.08, 0, 10))}
      {fx("riser", 6, "suoni/riser/riser.wav", 0.16, 0, 60)}
      {/* drop */}
      {fx("boom", FINE_LAMPI, "suoni/impatto/boom.wav", 0.45)}
      {fx("sc", FINE_LAMPI + 0.5, "suoni/scintilla/scintilla.wav", 0.14)}
      {fx("v1", FINE_LAMPI + 0.75, "suoni/pop/glass_001.wav", 0.1, 0, 15)}
      {fx("v2", FINE_LAMPI + 1.5, "suoni/pop/glass_002.wav", 0.1, 0, 15)}
      {/* ingressi delle città: il suono parte un po' prima, così il colpo cade sul colpo */}
      {SCALETTA.slice(1).map((s) => {
        const so = SUONO_INGRESSO[s.passaggio];
        return so ? fx(`in-${s.chiave}`, s.b, so[0], so[1], s.passaggio === "taglio" ? 0 : 5, 30) : null;
      })}
      {/* colpi di scena */}
      {fx("napoli", 12, "suoni/whoosh/whoosh_medio.wav", 0.22, 2)}
      {fx("napoli2", 13, "suoni/carta/cloth2.wav", 0.22, 0, 15)}
      {fx("lecce", 14, "suoni/interruttore/switch1.wav", 0.45, 1, 15)}
      {fx("lecce2", 15, "suoni/interruttore/switch10.wav", 0.25, 0, 15)}
      {fx("venezia", 17, "suoni/pop/drop_002.wav", 0.24, 0, 15)}
      {fx("firenze", 21, "suoni/campanella/campanella.wav", 0.12, 0, 45)}
      {fx("roma", 24, "suoni/impatto/impactWood_heavy_002.wav", 0.22, 0, 15)}
      {fx("roma2", 24.3, "suoni/impatto/impactSoft_heavy_001.wav", 0.2, 0, 20)}
      {fx("milano1", 28, "suoni/contatore/contatore.wav", 0.18, 0, 25)}
      {/* il derby dell'arancina: adesivo, riga rossa, secondo adesivo */}
      {fx("derby1", 29, "suoni/pop/pop_bolla.wav", 0.3, 0, 10)}
      {fx("derby2", 31, "suoni/evidenziatore/evidenziatore.wav", 0.3, 2, 20)}
      {fx("derby3", 31, "suoni/pop/pop_bolla.wav", 0.3, -2, 10)}
      {fx("catania", 32, "suoni/impatto/boom.wav", 0.25)}
      {/* il ricapitolo dal colpo forte 40: un click a ogni città, l'invito, poi il gancio che torna */}
      {SCALETTA.slice(1).map((s, k) => fx(`r${k}`, B_RICAPITOLO + (k + 1) * 0.5, "suoni/click/click1.wav", 0.08, 0, 10))}
      {fx("invito", B_RICAPITOLO + 0.5, "suoni/pop/pop_bolla.wav", 0.28, 0, 10)}
      {fx("adesivoFine", B_RICAPITOLO + 1.5, "suoni/pop/pluck_002.wav", 0.2, 0, 10)}
      {fx("gancio", B_CHIUSURA, "suoni/whoosh/whoosh_corto.wav", 0.18, 3, 15)}
    </>
  );
};
