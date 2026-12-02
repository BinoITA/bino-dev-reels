# Reel 10: "12 città italiane. C'è la tua?" Bino cambia mondo a tempo di musica

Reel verticale (1080×1920, 30 fps, 19,3 s, in loop). Bino, la mascotte della pagina (un robottino-TV in pixel fatto di 178 cubetti 3D), attraversa 12 città italiane a tempo di un brano phonk. In ogni città diventa del materiale del posto e ha dietro il suo monumento: mosaico d'oro a Ravenna, pizza davanti al forno a legna a Napoli, luminarie a Lecce, vetro di Murano a Venezia, marmi del Duomo a Firenze, travertino con SPQR davanti al Colosseo, tabellone delle partenze a Milano, arancina a Palermo, lava dell'Etna a Catania, cioccolato davanti alla Mole, mortadella sotto le Due Torri, marmo con le loggette a Pisa.

**Niente foto, niente modelli 3D scaricati, niente immagini generate dall'AI.** Ogni città è una scena Three.js scritta riga per riga, dentro Remotion.

## Il prompt per partire

Incollalo in Claude (o in un'altra AI che scrive codice). Non esce identico al primo colpo: il reel è nato da tante prove, guardando un fotogramma fermo alla volta.

```text
Crea un unico file HTML con Three.js. Costruisci un robottino-TV in pixel art fatto di cubetti 3D (16 colonne
per 17 righe: cornice dello schermo, schermo scuro, occhi e sorriso chiari, guance rosse, antenna con la
lampadina, corpo, braccia e gambe). Poi trasformalo nel materiale tipico della mia città, [SCRIVI LA TUA CITTÀ]:
scegli tu il materiale (un cibo, una pietra, un vetro...), con colore, lucentezza e rilievo veri, e tieni la
faccia sempre leggibile. Dietro metti il monumento più riconoscibile della città, un po' sfocato, con la luce
dell'ora d'oro e il suolo che riceve la sua ombra. Fai girare piano la camera intorno a lui e fallo saltellare
a tempo. Niente immagini o modelli scaricati: tutto codice. Prima di animare, fammi vedere un fotogramma fermo.
```

## Come è fatto

- **`src/citta/`: una città per file**, con la sua cartella di pezzi. Ogni città esporta un oggetto `Citta` (vedi `tipi.ts`) con:
  - **il materiale di Bino:** una funzione GLSL `faccia_<città>` che colora ogni faccia dei cubetti e dà lucentezza, luce propria e rilievo;
  - **il mondo 3D:** suolo, monumento, luci, particelle, oggetti in primo piano;
  - **la posa:** cosa fa Bino (la pizza lanciata a Napoli, l'inciampo a Roma, il tabellone che scatta a Milano, la torre che pende a Pisa…);
  - **lo stile:** camera, luci, effetti, carattere del nome.
- **`Palco.tsx`, il palco comune:**
  - camera a 30° che gira intorno a Bino e si avvicina mentre la città resta sullo schermo;
  - luce principale con ombra e controluce per il bordo;
  - il "battito" di Bino: si schiaccia su ogni colpo e salta sui colpi forti di basso.
- **`Bino3.tsx`:** i 178 cubetti in un `InstancedMesh`. Lo shader contiene solo le città che servono in quel momento.
- **`effetti.tsx`, il look da film:** profondità di campo, bagliore, tono, vignetta e grana, con la libreria [postprocessing](https://github.com/pmndrs/postprocessing).
- **`src/v3/Edit3.tsx`, il montaggio:**
  - lampi prima del drop, con taglio secco sul colpo;
  - 12 città, ognuna con il suo passaggio, che cambia fondo e Bino insieme: diagonale con il bordo d'oro, buio e interruttore, acqua che sale, iride dallo schermo, palette del tabellone, lava che sale;
  - il ricapitolo finale e la chiusura identica al primo fotogramma, per il loop.
- **`src/v3/Derby.tsx`:** gli adesivi "si dice arancinA" / "no, si dice arancinO".
- **`src/citta/scaletta.ts`:** su che colpo entra ogni città e su che colpo cade ogni battuta.
- **`src/v3/Copertina.tsx`:** la copertina con i 12 Bino (anche in `copertina.png`).

## La musica (non inclusa)

Il reel è montato su "eye of ra" di purc, un brano commerciale: **non è in questa cartella.**

- **Su Instagram:**
  - carica la versione con i soli effetti (`Edit3SenzaMusica`) e aggiungi il brano dalla libreria dell'app, con partenza a **0:48**;
  - il drop deve cadere insieme al boom del mosaico di Ravenna (3,2 s).
- **Con un tuo brano:**
  1. metti un pezzo di almeno 20 s in `public/musica/segmento.wav`;
  2. ricalcola i battiti con [`../strumenti/suoni/battute.py`](../strumenti/suoni/battute.py) (solo numpy):

     ```bash
     python ../strumenti/suoni/battute.py tuo-brano.wav --da 48.3 --durata 27 -o src/musica.json
     ```
  3. in `src/musica.json` aggiungi a mano `"da"` (dove parte il pezzo) e `"indiceDrop"` (il numero del colpo su cui entra il basso: qui è l'8).

  Tutti i tempi del montaggio sono in colpi, quindi si spostano da soli sul nuovo brano.

## Anteprima e render

```bash
npm install
npx remotion studio
npx remotion render Edit3SenzaMusica out/12-citta.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=128k --timeout=120000
npx remotion still Copertina out/copertina.png --frame=0
```

**Provare una città da sola:**
1. scrivi un file `p.json`, per esempio `{"chiave":"roma","modo":"dopo","tempi":[0,0.4,0.8],"guide":true}`;
2. lancia:

   ```bash
   npx remotion still ProvaCitta out/roma.png --props=p.json --frame=0
   ```
- `tempi` sono i secondi dall'inizio della città.
- `guide` disegna la zona sicura di Instagram.
- `ProvaCittaClip` fa la città intera, per vedere il movimento.

**Cosa serve:**
- **una scheda video:** il render usa WebGL (`angle` in `remotion.config.ts`);
- **pazienza al primo fotogramma di ogni città:** lo shader si compila ed è lento, per questo c'è `--timeout=120000`.

## I numeri

- **12 città**, ognuna con il suo monumento fatto di forme base e shader.
- **178 cubetti** per Bino; nel ricapitolo 12 Bino diversi.
- **Circa 15.600 righe non vuote** di TypeScript e GLSL in `src/`.

## Licenze

- **Reel:** CC BY 4.0 (vedi [`LICENSE.md`](LICENSE.md)).
- **Suoni:** i crediti sono in [`public/suoni/CREDITI.md`](public/suoni/CREDITI.md): CC0 di Kenney o generati da noi (MIT).
- **`battute.py`:** MIT, come tutta la cartella `strumenti/`.
- **Librerie usate:**
  - [Three.js](https://threejs.org): MIT;
  - [postprocessing](https://github.com/pmndrs/postprocessing): Zlib;
  - [Remotion](https://www.remotion.dev/license): licenza propria, gratis per singoli e piccoli team.
