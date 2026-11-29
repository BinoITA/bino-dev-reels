# Reel 08: "Non è un film". Una città 3D fatta solo di codice

Reel verticale (1080×1920, 30 fps, 27 s): una città di notte sotto la pioggia, ripresa dall'alto come da un elicottero.
- **Mezzanotte:** la città si spegne e resta accesa una sola finestra.
- **Rivelazione:** da quella finestra parte un cerchio verde e si vede cos'è davvero, cioè forme e luci scritte da Claude.
- **Finale:** cambiando un numero (il "seme") nasce un'altra città.

**Niente Blender, niente modelli 3D, foto o HDRI scaricati, niente riprese.** È tutto codice, compresi musica e pioggia.

## I numeri (seme 7)

- **Palazzi:** 3.938, fatti da 4.118 blocchi: base, gradoni e antenne.
- **Finestre:** circa 1 milione, contate come piani × colonne.
- **Lampioni:** 12.885.
- **Auto:** circa 1.700 luci di auto che si muovono.
- **Codice della città:** circa 1.000 righe non vuote (`pianta.ts`, `Citta.tsx`, `effetti.tsx`, `caso.ts`).

## Il prompt per partire

Incollalo in Claude (o in un'altra AI che scrive codice). Non esce identico al primo colpo: la città del reel è nata da tante prove, guardando un fotogramma fermo alla volta.

```text
Crea un progetto Remotion con Three.js che genera una città di notte sotto la pioggia partendo da un numero (seme).
Strade a griglia di larghezze diverse, un fiume a curva con tre ponti, palazzi a blocchi più alti verso il centro,
con gradoni e antenne. Finestre fatte con uno shader: piani accesi a caso, luce ambrata e, in lontananza, la media
dei colori per evitare il moiré. Lampioni e auto come punti luminosi, il fiume come uno specchio (Reflector) con
increspature, nebbia e pioggia. Poi dai il look da film con la libreria postprocessing: profondità di campo,
bagliore solo sulle luci, tono AgX, vignetta e un filo di grana. Niente modelli 3D o immagini scaricate: tutto
codice. Prima di animare, fammi vedere un fotogramma fermo.
```

## Come è fatto

- **`src/pianta.ts`, il generatore.** Da un seme escono:
  - strade e fiume, che cambiano con il seme, e un centro con i grattacieli;
  - lampioni, lungofiume, ponti, auto con la loro direzione.

  `trovaSpeciale()` sceglie la finestra che resta accesa a mezzanotte, controllando che dalla camera non sia nascosta da un altro palazzo.
- **`src/Citta.tsx`, la scena.**
  - **Palazzi:** un solo `InstancedMesh` di cubi.
  - **Shader aggiunto al materiale standard (`onBeforeCompile`):**
    - finestre a griglia con piani interi accesi come negli uffici;
    - media in lontananza contro il moiré;
    - finestre "incassate", meno luminose viste di taglio;
    - luce dei lampioni che sale sulle facciate;
    - salita dei palazzi dalla nebbia;
    - spegnimento a zone a mezzanotte.
  - **Fiume:** il `Reflector` di three.js, con increspature e riflessi allungati come sull'acqua mossa.
  - **Luci aggiornate a ogni fotogramma:** accensione con i quartieri, mezzanotte, auto in movimento.
  - **Pioggia e cielo:** la pioggia cade davvero; cielo e illuminazione d'ambiente sono fatti con codice (niente HDRI).
- **`src/effetti.tsx`, il look da film.** Usa la libreria [postprocessing](https://github.com/pmndrs/postprocessing) dentro Remotion.
  - **Effetti:** profondità di campo, bagliore solo sulle luci, tono AgX, colore, vignetta, grana.
  - Il composer si crea una volta sola; fuoco e grana cambiano a ogni fotogramma.
- **`src/CittaLinee.tsx`:** la stessa città fatta solo di spigoli verdi, per la rivelazione. Le due scene 3D sono sovrapposte e un cerchio (maschera CSS) passa dall'una all'altra.
- **`src/ReelCitta.tsx`, il montaggio.**
  - Camera, tempi presi dalla voce (`src/tempi.json`), testi, sottotitoli parola per parola.
  - Audio: voce, musica e pioggia (generate da `genera_ambiente.py`) ed effetti.
- **`prova-look/`:** i fotogrammi della prova di look fatta prima del reel.
  - Città accesa, città spenta, tono ACES, tazzina, galassia.
  - L'idea della tazzina è stata scartata perché il caffè sembrava plastica.

## I file

| File | Cosa contiene |
|---|---|
| `copione.txt` | Il testo del narratore |
| `public/voce.wav` | La voce (Gemini TTS `it-it-podcaster-1`) |
| `public/suoni/` | Musica e pioggia (`genera_ambiente.py`) ed effetti, con i crediti in `CREDITI.md` |
| `src/` | Scena, generatore, effetti, montaggio, copertina e le prove di look |
| `didascalia.txt` | La didascalia del reel |

## Anteprima e render

```bash
npm install
npx remotion studio
npx remotion still CittaFilm out/f0.png --frame=0
npx remotion render CittaFilm out/citta-film.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=128k
npx remotion still Copertina out/copertina.png
```

**Serve una scheda video:** il render usa WebGL (`angle` in `remotion.config.ts`) e su un PC con una scheda recente dura circa un quarto d'ora.

**Il file è pesante:** pioggia e grana cambiano a ogni fotogramma, quindi a CRF 18 supera i 300 MB. Per caricarlo conviene ricomprimerlo con un tetto di bitrate (`-maxrate 18M`).

Per rigenerare musica e pioggia (Python con numpy e soundfile):

```bash
python genera_ambiente.py
```

## Licenze

- **Reel:** CC BY 4.0 (vedi [`LICENSE.md`](LICENSE.md)).
- **MIT:** `src/movimento.tsx` e `genera_ambiente.py`.
- **Suoni:** i crediti sono in [`public/suoni/CREDITI.md`](public/suoni/CREDITI.md).
- **Librerie usate:**
  - [Three.js](https://threejs.org): MIT;
  - [postprocessing](https://github.com/pmndrs/postprocessing): Zlib;
  - [Remotion](https://www.remotion.dev/license): licenza propria, gratis per singoli e piccoli team.
