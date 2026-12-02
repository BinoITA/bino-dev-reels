# bino.dev — il codice dei reel

### 📱 [Apri le app gratis →](https://binoita.github.io/bino-dev-reels/)
QR code che non scade, unisci PDF, dividi le spese: si aprono dal telefono, senza account.

Qui c'è **tutto il codice** dei reel di [@bino.devs](https://www.instagram.com/bino.devs/) su Instagram.
Niente "commenta per ricevere": prendi, usa, modifica.

> **Gratis, ma con i crediti.** Se usi questi reel o il loro codice (anche modificati, anche nei tuoi video)
> **devi citare bino.dev**, per esempio nella didascalia:
> *"Basato sul reel di @bino.devs (bino.dev) — github.com/BinoITA/bino-dev-reels — CC BY 4.0"*.
> Dettagli in [`LICENSE.md`](LICENSE.md).

Ogni reel è fatto interamente con il codice:

- **video**: [Remotion](https://www.remotion.dev) (React), scritto da Claude Code
- **voce**: Gemini TTS (piano gratuito) oppure [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) in locale
- **sottotitoli parola per parola**: [faster-whisper](https://github.com/SYSTRAN/faster-whisper) in locale, allineato al copione
- **musica ed effetti sonori**: generati col codice (numpy), quindi senza problemi di licenza
- **3D** (reel 04): [Three.js](https://threejs.org) dentro Remotion con `@remotion/three`, solo forme base, niente Blender
- **3D "da film"** (reel 08): Three.js con shader scritti a mano e [postprocessing](https://github.com/pmndrs/postprocessing) (profondità di campo, bagliore, tono AgX, grana), niente modelli scaricati
- **Aurora boreale** (reel 09): il cielo è uno shader a 72 strati, il lago uno specchio, le montagne rumore "a creste", con un loop perfetto perché il tempo gira in cerchio nel rumore
- **12 città italiane** (reel 10): una scena Three.js per città, Bino fatto di 178 cubetti che cambiano materiale a ogni colpo del brano; i battiti li trova [`strumenti/suoni/battute.py`](strumenti/suoni/battute.py) (solo numpy)

Strumenti in più: [`strumenti/sicurezza/controlla-segreti.py`](strumenti/sicurezza/controlla-segreti.py) controlla chiavi API, storia dei commit, `.env` e frontend prima del push.

## Reel

| # | Reel | Cartella |
|---|---|---|
| 01 | Claude monta i reel | [`reel-01-claude-monta-i-reel`](reel-01-claude-monta-i-reel) |
| 02 | 10 stili di animazione con Claude | [`reel-02-dieci-stili`](reel-02-dieci-stili) |
| 03 | Cancellare una API key da GitHub non basta | [`reel-03-chiavi-api`](reel-03-chiavi-api) |
| 04 | Cartoni 3D con Claude, senza Blender (la mascotte Bino) | [`reel-04-cartoni-3d`](reel-04-cartoni-3d) |
| 05 | Smetti di pagare queste 3 app: QR code, unisci PDF, dividi spese | [`reel-05-app-gratis`](reel-05-app-gratis) · **[apri le app](https://binoita.github.io/bino-dev-reels/)** |
| 06 | Un ordine nascosto per la tua AI (prompt injection) | [`reel-06-prompt-injection`](reel-06-prompt-injection) · **[prova la tua AI](https://binoita.github.io/bino-dev-reels/reel-06-prompt-injection/app/prova-la-tua-ai.html)** |
| 07 | Le 5 frasi che ti dice l'AI (e il prompt anti-complimenti) | [`reel-07-frasi-ai`](reel-07-frasi-ai) |
| 08 | Non è un film: una città 3D fatta solo di codice | [`reel-08-citta-film`](reel-08-citta-film) |
| 09 | Questo cielo non esiste: un'aurora boreale fatta solo di codice | [`reel-09-aurora`](reel-09-aurora) |
| 10 | 12 città italiane. C'è la tua? Bino cambia mondo a tempo di musica | [`reel-10-dodici-citta`](reel-10-dodici-citta) |

## Come si usa

Ti servono [Node.js](https://nodejs.org) (20 o più) e, per la voce, Python 3.10+.

**1. Il video**

```bash
cd reel-01-claude-monta-i-reel
npm install
npx remotion studio          # anteprima nel browser
npx remotion render ClaudeMontaIReelV2 out/reel.mp4   # crea l'MP4
```

**2. Le skill di Remotion per Claude Code** (consigliate se vuoi far modificare il video a Claude)

```bash
npx skills add remotion-dev/skills
```

**3. Voce, tempi delle parole, musica ed effetti** (solo se cambi il copione)

```bash
cd strumenti/voce-narratore
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
```

Poi vedi [`strumenti/voce-narratore/README.md`](strumenti/voce-narratore/README.md).
Musica ed effetti: [`strumenti/suoni/genera_suoni.py`](strumenti/suoni/genera_suoni.py) (stesso ambiente Python).
Per Gemini serve una chiave gratuita di [Google AI Studio](https://aistudio.google.com) in un file `.env`
nella radice del repository (copia `.env.example`).

## Licenze e crediti

- **Reel** (`reel-*/`: scene, grafica, copioni, voce, musica): **CC BY 4.0**. Puoi usarli anche per guadagnare, ma **devi citare bino.dev** in modo visibile.
- **Strumenti** (`strumenti/`): **MIT**. Va lasciata la nota di copyright in ogni copia del codice.
- Nome **bino.dev** e logo **`<b/>`**: non inclusi nelle licenze.
- Come dare i crediti, con righe pronte da copiare: [`LICENSE.md`](LICENSE.md).
- **Remotion** ha una sua licenza: gratis per singoli e team fino a 3 persone,
  a pagamento per aziende più grandi. Leggila su https://www.remotion.dev/license.
- La voce dei reel è generata con AI.
