# © 2026 BinoITA (bino.dev, @bino.devs) — licenza MIT — https://github.com/BinoITA/bino-dev-reels
"""Suoni d'ambiente del reel della città, generati con numpy (sono nostri, niente licenze da rispettare).

Crea in public/suoni/:
  - musica.wav: un tappeto da film che segue la storia (città accesa, mezzanotte, rivelazione, finale);
  - pioggia.wav: pioggia fitta con qualche goccia vicina.

    python genera_ambiente.py            (con l'ambiente di strumenti/voce-narratore: numpy e soundfile)
"""
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
DURATA = 27.0
QUI = Path(__file__).parent
rng = np.random.default_rng(10)

# tempi della storia in secondi (dalla voce: tempi.json)
MEZZANOTTE = 11.2
RIVELA = 16.1
SEMI = 19.4


def filtra(x, basso=None, alto=None, morbido=1.0):
    """Filtro nel dominio della frequenza: tiene la banda tra 'alto' e 'basso' (Hz), con bordi morbidi."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if basso:
        m *= 1 / (1 + (f / basso) ** (4 * morbido))
    if alto:
        m *= 1 / (1 + (alto / np.maximum(f, 1e-3)) ** (4 * morbido))
    return np.fft.irfft(X * m, n=len(x))


def busta(tt, punti):
    """Inviluppo a tratti: punti = [(secondo, valore), ...] con passaggi morbidi."""
    xs, ys = zip(*punti)
    v = np.interp(tt, xs, ys)
    k = int(0.12 * SR)
    return np.convolve(v, np.ones(k) / k, mode="same")


def voce_pad(freq, tt, armoniche=10, scordo=0.003):
    """Un suono di pad: dente di sega morbido con due voci un po' scordate."""
    s = np.zeros_like(tt)
    for d in (-scordo, scordo):
        fase = rng.uniform(0, 6.28)
        for n in range(1, armoniche + 1):
            s += np.sin(2 * np.pi * freq * (1 + d) * n * tt + fase * n) / n**1.3
    return s


def hz(nota):
    return 440 * 2 ** ((nota - 69) / 12)


def musica():
    tt = np.arange(int(DURATA * SR)) / SR
    out = np.zeros_like(tt)
    # accordi: Re minore 9 (città accesa), solo il basso e una nota sottile (mezzanotte), Si bemolle maj7 (rivelazione), Re add9 (finale)
    sezioni = [
        ([38, 45, 53, 60, 64], [(0, 0), (1.2, 1), (MEZZANOTTE - 0.3, 1), (MEZZANOTTE + 1.2, 0), (DURATA, 0)]),
        ([38], [(0, 0), (MEZZANOTTE - 0.5, 0), (MEZZANOTTE + 0.8, 0.9), (RIVELA - 0.2, 0.9), (RIVELA + 0.8, 0), (DURATA, 0)]),
        ([46, 53, 57, 62, 65], [(0, 0), (RIVELA - 0.4, 0), (RIVELA + 0.6, 1.15), (SEMI - 0.2, 1.1), (SEMI + 1.0, 0), (DURATA, 0)]),
        ([38, 45, 50, 54, 64], [(0, 0), (SEMI - 0.5, 0), (SEMI + 1.0, 1), (DURATA - 1.5, 1), (DURATA, 0)]),
    ]
    for note, punti in sezioni:
        acc = sum(voce_pad(hz(n), tt) * (1.3 if n < 48 else 0.6) for n in note)
        out += acc * busta(tt, punti)
    # tensione di mezzanotte: una nota alta e sottile che trema
    alta = np.sin(2 * np.pi * hz(81) * tt) * (1 + 0.3 * np.sin(2 * np.pi * 5.5 * tt))
    out += alta * 0.25 * busta(tt, [(0, 0), (MEZZANOTTE + 0.5, 0), (MEZZANOTTE + 2.0, 1), (RIVELA - 0.3, 1), (RIVELA + 0.3, 0), (DURATA, 0)])
    # sub che pulsa lento sotto tutto
    sub = np.sin(2 * np.pi * hz(26) * tt) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.25 * tt))
    out += sub * 0.9 * busta(tt, [(0, 0), (1.5, 1), (DURATA - 1.5, 1), (DURATA, 0)])
    # filtro che si apre alla rivelazione (più brillante), più chiuso a mezzanotte
    scuro = filtra(out, basso=700)
    chiaro = filtra(out, basso=2600)
    apre = busta(tt, [(0, 0.3), (MEZZANOTTE, 0.3), (MEZZANOTTE + 1, 0.0), (RIVELA - 0.2, 0.0), (RIVELA + 0.4, 1.0), (SEMI + 2, 0.6), (DURATA, 0.4)])
    out = scuro * (1 - apre) + chiaro * apre
    out = filtra(out, alto=30)
    out /= np.max(np.abs(out)) or 1
    return (out * 0.8).astype("float32")


def pioggia():
    n = int(DURATA * SR)
    tt = np.arange(n) / SR
    rumore = rng.standard_normal(n)
    # pioggia fitta: rumore rosa-ish in banda media, con un respiro lento
    rosa = filtra(rumore, basso=5200, alto=350, morbido=0.6)
    rosa *= 0.85 + 0.15 * np.sin(2 * np.pi * 0.13 * tt + 1.0)
    # gocce vicine: piccoli colpi filtrati, a caso
    gocce = np.zeros(n)
    for _ in range(int(DURATA * 26)):
        k = rng.integers(0, n - 2000)
        lung = rng.integers(200, 900)
        g = rng.standard_normal(lung) * np.exp(-np.arange(lung) / (lung / 6))
        gocce[k : k + lung] += g * rng.uniform(0.2, 1.0)
    gocce = filtra(gocce, basso=7000, alto=1500)
    s = rosa / (np.std(rosa) or 1) * 0.25 + gocce / (np.max(np.abs(gocce)) or 1) * 0.35
    f = int(1.0 * SR)
    s[:f] *= np.linspace(0, 1, f)
    s[-f:] *= np.linspace(1, 0, f)
    s /= np.max(np.abs(s)) or 1
    return (s * 0.8).astype("float32")


def main():
    cartella = QUI / "public" / "suoni"
    cartella.mkdir(parents=True, exist_ok=True)
    sf.write(cartella / "musica.wav", musica(), SR, subtype="PCM_16")
    sf.write(cartella / "pioggia.wav", pioggia(), SR, subtype="PCM_16")
    print(f"Fatto: {cartella / 'musica.wav'} e {cartella / 'pioggia.wav'} ({DURATA} s)")


if __name__ == "__main__":
    main()
