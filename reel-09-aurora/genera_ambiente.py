# © 2026 BinoITA (bino.dev, @bino.devs) — licenza MIT — https://github.com/BinoITA/bino-dev-reels
"""Suoni del reel dell'aurora, generati con numpy (sono nostri).

Crea in public/suoni/:
  - musica.wav: un tappeto lento e ampio che si apre alla rivelazione e torna come all'inizio (per il loop);
  - vento.wav: vento freddo con qualche scricchiolio del ghiaccio.

    python genera_ambiente.py      (serve numpy e soundfile)
"""
from pathlib import Path

import numpy as np
import soundfile as sf

SR = 44100
DURATA = 21.0
RIVELA = 12.6  # secondi: il cielo si scompone negli strati
QUI = Path(__file__).parent
rng = np.random.default_rng(13)


def filtra(x, basso=None, alto=None, morbido=1.0):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if basso:
        m *= 1 / (1 + (f / basso) ** (4 * morbido))
    if alto:
        m *= 1 / (1 + (alto / np.maximum(f, 1e-3)) ** (4 * morbido))
    return np.fft.irfft(X * m, n=len(x))


def busta(tt, punti):
    xs, ys = zip(*punti)
    v = np.interp(tt, xs, ys)
    k = int(0.15 * SR)
    return np.convolve(v, np.ones(k) / k, mode="same")


def hz(nota):
    return 440 * 2 ** ((nota - 69) / 12)


def pad(freq, tt, armoniche=8, scordo=0.004):
    s = np.zeros_like(tt)
    for d in (-scordo, 0.0, scordo):
        fase = rng.uniform(0, 6.28)
        for n in range(1, armoniche + 1):
            s += np.sin(2 * np.pi * freq * (1 + d) * n * tt + fase * n) / n**1.5
    return s


def musica():
    tt = np.arange(int(DURATA * SR)) / SR
    out = np.zeros_like(tt)
    # Mi minore add9 lungo, poi alla rivelazione Do maj7 (si apre), poi di nuovo Mi minore per chiudere il giro
    a = [40, 47, 54, 59, 66]
    b = [36, 43, 52, 55, 59, 64]
    out += sum(pad(hz(n), tt) * (1.2 if n < 48 else 0.55) for n in a) * busta(tt, [(0, 0.85), (RIVELA - 0.6, 1), (RIVELA + 0.4, 0), (16.8, 0), (18.2, 1), (DURATA, 0.85)])
    out += sum(pad(hz(n), tt) * (1.2 if n < 48 else 0.55) for n in b) * busta(tt, [(0, 0), (RIVELA - 0.4, 0), (RIVELA + 0.6, 1.15), (16.6, 1.1), (18.0, 0), (DURATA, 0)])
    # campanelle lente in alto, come stelle
    for t0 in [1.2, 3.9, 6.1, 8.7, 10.4, 14.0, 15.3, 19.1]:
        n = rng.choice([76, 78, 83, 86, 88])
        env = np.exp(-np.maximum(tt - t0, 0) * 1.6) * (tt >= t0)
        out += np.sin(2 * np.pi * hz(n) * tt) * env * 0.35
    sub = np.sin(2 * np.pi * hz(28) * tt) * 0.8
    out += sub * busta(tt, [(0, 0.6), (RIVELA, 1.0), (DURATA, 0.6)])
    scuro = filtra(out, basso=900)
    chiaro = filtra(out, basso=3200)
    apre = busta(tt, [(0, 0.15), (RIVELA - 0.5, 0.2), (RIVELA + 0.5, 1.0), (16.8, 0.9), (18.5, 0.15), (DURATA, 0.15)])
    out = scuro * (1 - apre) + chiaro * apre
    out = filtra(out, alto=28)
    out /= np.max(np.abs(out)) or 1
    return (out * 0.8).astype("float32")


def vento():
    n = int(DURATA * SR)
    tt = np.arange(n) / SR
    r = rng.standard_normal(n)
    # due bande che respirano piano: fruscio basso e sibilo alto
    basso = filtra(r, basso=500, alto=60, morbido=0.7) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.11 * tt + 0.5))
    alto = filtra(rng.standard_normal(n), basso=2600, alto=900, morbido=0.8) * (0.25 + 0.2 * np.sin(2 * np.pi * 0.07 * tt + 2.0)) ** 2
    s = basso / (np.std(basso) or 1) * 0.3 + alto / (np.std(alto) or 1) * 0.08
    # scricchiolii del ghiaccio: colpi bassi e corti
    for t0 in [2.1, 5.6, 11.3, 15.9, 19.4]:
        k = int(t0 * SR)
        lung = int(0.18 * SR)
        g = rng.standard_normal(lung) * np.exp(-np.arange(lung) / (lung / 7))
        g = filtra(np.concatenate([g, np.zeros(lung)]), basso=700, alto=90)[:lung]
        s[k : k + lung] += g / (np.max(np.abs(g)) or 1) * 0.5
    # inizio e fine uguali, per il loop
    f = int(0.4 * SR)
    s[:f] *= np.linspace(0.6, 1, f)
    s[-f:] *= np.linspace(1, 0.6, f)
    s /= np.max(np.abs(s)) or 1
    return (s * 0.8).astype("float32")


def main():
    c = QUI / "public" / "suoni"
    c.mkdir(parents=True, exist_ok=True)
    sf.write(c / "musica.wav", musica(), SR, subtype="PCM_16")
    sf.write(c / "vento.wav", vento(), SR, subtype="PCM_16")
    print(f"Fatto: {c / 'musica.wav'} e {c / 'vento.wav'} ({DURATA} s)")


if __name__ == "__main__":
    main()
