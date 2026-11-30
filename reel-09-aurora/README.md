# Reel 09: "Questo cielo non esiste". Un'aurora boreale fatta solo di codice

Reel verticale (1080×1920, 30 fps, 21 s, senza voce): un'aurora boreale sopra un lago ghiacciato, con montagne innevate, pini e una baita accesa.
- **Rivelazione:** a metà il cielo si scompone nei suoi 72 strati di luce, poi si ricompone.
- **Loop:** l'ultimo fotogramma è uguale al primo.

**Niente riprese, niente modelli 3D, foto o HDRI scaricati.** È tutto codice, compresi musica e vento.

## Il prompt per partire

Incollalo in Claude (o in un'altra AI che scrive codice). Non esce identico al primo colpo: la scena del reel è nata da tante prove, guardando un fotogramma fermo alla volta.

```text
Crea in Three.js, dentro Remotion, un'aurora boreale sopra un lago ghiacciato, senza immagini né modelli
scaricati. L'aurora è uno shader nel cielo: 72 piani a quote diverse, su ognuno un velo sottile che ondeggia,
netto in basso e sfumato in alto, con raggi verticali fini, verde in basso e viola in cima. Il lago è uno
specchio (Reflector) con un po' di brina; montagne fatte di rumore, con neve dove il terreno è dolce e roccia
dove è ripido; pini fatti di coni e una baita con le finestre calde. Look da film con la libreria
postprocessing: bagliore sulle luci, tono AgX, vignetta, grana leggera. Per un loop perfetto fai girare il
tempo in cerchio dentro il rumore. Prima di animare, fammi vedere un fotogramma fermo.
```

## Come è fatto

- **`src/Aurora.tsx`, la scena.**
  - **Il cielo** è uno shader su una sfera:
    - per ogni direzione si guardano 72 piani a quote diverse;
    - su ogni piano passano due veli che ondeggiano, netti in basso e sfumati in alto, con raggi verticali fini, verdi in basso e viola in cima;
    - le stelle sono punti tondi di grandezze e colori diversi, con una Via Lattea leggera.
  - **La rivelazione:** con `strati = 1` ogni piano diventa una linea sottile e i piani si allargano, così si vedono i 72 strati.
  - **Loop perfetto:** il tempo non va avanti in linea retta ma "gira in cerchio" dentro il rumore (`fase` da 0 a 1). Alla fine il cielo è identico all'inizio.
  - **Le montagne:**
    - sono rumore "a creste" (multifrattale) con un po' di distorsione;
    - neve dove il terreno è dolce, roccia sui pendii ripidi e nei canaloni;
    - la luna fa ombra.
  - **Il lago:** è uno specchio (`Reflector`) con riflesso sfocato, crepe nel ghiaccio e neve portata dal vento lontano dalla riva.
  - **Pini e baita:** circa 900 pini fatti di coni e una baita con le finestre calde e la sua luce.
- **`src/effetti.tsx`, il look da film:** bagliore, tono AgX, vignetta e grana, con la libreria [postprocessing](https://github.com/pmndrs/postprocessing).
- **`src/ReelAurora.tsx`, il montaggio:** movimento di camera, scritte, strati, invito finale e suoni.
- **`genera_ambiente.py`, i suoni nostri:**
  - musica lenta che si apre alla rivelazione e torna come all'inizio;
  - vento con gli scricchiolii del ghiaccio.
- **`src/Nome.tsx` e `ProvaNome`:** una prova rimasta fuori dal reel, in cui l'aurora scrive un nome nel cielo.
- **`prova-look/`:** i fotogrammi della prova di look fatta prima del reel.

## I numeri

- **72 strati di luce** nello shader del cielo, ciascuno con due veli.
- **823 righe non vuote** in `Aurora.tsx`, `ReelAurora.tsx`, `effetti.tsx` e `caso.ts`, comprese le prove.

## Anteprima e render

```bash
npm install
npx remotion studio
npx remotion still QuestoCielo out/f0.png --frame=0
npx remotion render QuestoCielo out/questo-cielo.mp4 --codec=h264 --crf=18 --pixel-format=yuv420p --audio-codec=aac --audio-bitrate=128k --concurrency=2
npx remotion still Copertina out/copertina.png
```

**Serve una scheda video:** il render usa WebGL (`angle` in `remotion.config.ts`).

**Il file è pesante:** a CRF 18 supera i 150 MB. Per caricarlo conviene ricomprimerlo con un tetto di bitrate (`-maxrate 18M`).

Per rigenerare musica e vento (Python con numpy e soundfile):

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
