# © 2026 BinoITA (bino.dev, @bino.devs) — licenza MIT — https://github.com/BinoITA/bino-dev-reels
"""Trova i battiti di un brano, per montare un video "sul battito" senza ascoltarlo.

Cosa fa (solo numpy, niente download):
  1. inviluppo dei colpi: quanto cambia lo spettro da un istante all'altro;
  2. tempo: autocorrelazione dell'inviluppo, con una preferenza morbida intorno ai 110 BPM;
  3. battiti: programmazione dinamica (metodo di Ellis, 2007), ogni battito cade su un colpo
     ma la distanza tra due battiti resta vicina al periodo;
  4. misure: in 4/4, la fase con più energia dei bassi sul primo battito;
  5. sezioni: energia per battuta e il "drop", il salto più forte dei bassi dopo una salita.

Uso:
    python battute.py brano.mp3 -o battute.json            (mp3 e altri formati: serve ffmpeg o un .wav)
    python battute.py brano.wav -o battute.json --da 12.5 --durata 32   (solo un pezzo del brano)

Uscita (JSON): bpm, battute [s], misure [s], drop [s o null], energia [per battuta, 0-1], bassi [per battuta, 0-1]
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np


def leggi_audio(percorso: str, sr: int = 22050):
    p = Path(percorso)
    if p.suffix.lower() != ".wav":
        ff = shutil.which("ffmpeg")
        if not ff:
            sys.exit("Per i file non .wav serve ffmpeg (oppure: npx remotion ffmpeg -i brano.mp3 -ac 1 -ar 22050 brano.wav)")
        tmp = Path(tempfile.mkdtemp()) / "a.wav"
        subprocess.run([ff, "-loglevel", "error", "-y", "-i", str(p), "-ac", "1", "-ar", str(sr), str(tmp)], check=True)
        p = tmp
    w = wave.open(str(p))
    canali = w.getnchannels()
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if canali > 1:
        x = x.reshape(-1, canali).mean(1)
    sr0 = w.getframerate()
    if sr0 != sr:
        t = np.arange(int(len(x) * sr / sr0)) / sr
        x = np.interp(t, np.arange(len(x)) / sr0, x).astype(np.float32)
    return x, sr


def inviluppo(x, sr, hop=256, n=2048):
    fr = np.lib.stride_tricks.sliding_window_view(x, n)[::hop]
    sp = np.log1p(10 * np.abs(np.fft.rfft(fr * np.hanning(n), axis=1)))
    frq = np.fft.rfftfreq(n, 1 / sr)
    flux = np.maximum(0, np.diff(sp, axis=0))
    env = flux.sum(1)
    bassi = flux[:, frq < 150].sum(1)
    rms_bassi = np.sqrt((np.abs(np.fft.rfft(fr * np.hanning(n), axis=1))[:, frq < 150] ** 2).mean(1))[1:]
    env = env - np.convolve(env, np.ones(16) / 16, "same")  # toglie l'andamento lento
    env = np.maximum(env, 0)
    env /= env.std() + 1e-9
    return env, bassi, rms_bassi, hop / sr


def stima_periodo(env, dt, centro=110.0):
    ac = np.correlate(env, env, "full")[len(env) - 1 :]
    lag = np.arange(len(ac)) * dt
    ok = (lag > 60 / 200) & (lag < 60 / 60)
    bpm = 60 / lag[ok]
    peso = np.exp(-0.5 * (np.log2(bpm / centro) / 0.9) ** 2)
    i = np.argmax(ac[ok] * peso)
    return lag[ok][i]


def traccia(env, dt, periodo, rigidita=100.0):
    p = periodo / dt
    n = len(env)
    score = env.copy()
    prima = np.full(n, -1)
    lo, hi = int(round(p / 2)), int(round(p * 2))
    for t in range(n):
        a, b = max(0, t - hi), t - lo
        if b <= a:
            continue
        cand = np.arange(a, b)
        pen = -rigidita * np.log((t - cand) / p) ** 2
        v = score[cand] + pen
        k = np.argmax(v)
        if v[k] > 0:
            score[t] += v[k]
            prima[t] = cand[k]
    t = int(np.argmax(score[-int(p * 2) :])) + n - int(p * 2)
    out = []
    while t >= 0:
        out.append(t)
        t = prima[t]
    return np.array(out[::-1]) * dt


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(description="Battiti, misure e drop di un brano")
    ap.add_argument("audio")
    ap.add_argument("-o", "--out", default="battute.json")
    ap.add_argument("--da", type=float, default=0.0, help="inizio del pezzo in secondi")
    ap.add_argument("--durata", type=float, default=0.0, help="durata del pezzo (0 = fino alla fine)")
    ap.add_argument("--bpm", type=float, default=0.0, help="forza un tempo (se la stima prende il doppio o la metà)")
    a = ap.parse_args()

    x, sr = leggi_audio(a.audio)
    x = x[int(a.da * sr) : int((a.da + a.durata) * sr) if a.durata else None]
    env, bassi, rms_bassi, dt = inviluppo(x, sr)
    periodo = 60 / a.bpm if a.bpm else stima_periodo(env, dt)
    battute = traccia(env, dt, periodo)
    # misure: la fase (0-3) con più bassi sul primo battito
    idx = np.clip((battute / dt).astype(int), 0, len(bassi) - 1)
    fasi = [bassi[idx[f::4]].mean() if len(idx[f::4]) else 0 for f in range(4)]
    fase = int(np.argmax(fasi))
    misure = battute[fase::4]
    # energia e bassi per battuta
    rms = np.sqrt(np.convolve(x**2, np.ones(int(0.05 * sr)) / int(0.05 * sr), "same"))
    e = []
    b = []
    for i, t in enumerate(battute):
        t2 = battute[i + 1] if i + 1 < len(battute) else t + periodo
        e.append(float(rms[int(t * sr) : int(t2 * sr)].mean()) if int(t2 * sr) > int(t * sr) else 0.0)
        j1, j2 = int(t / dt), max(int(t / dt) + 1, int(t2 / dt))
        b.append(float(rms_bassi[j1:j2].mean()) if j1 < len(rms_bassi) else 0.0)
    e = np.array(e) / (max(e) or 1)
    b = np.array(b) / (max(b) or 1)
    # drop: il salto più forte dei bassi (media di 4 battute dopo contro le 4 prima)
    drop = None
    if len(b) > 12:
        salti = [(b[i : i + 4].mean() - b[i - 4 : i].mean(), i) for i in range(4, len(b) - 4)]
        s, i = max(salti)
        if s > 0.15:
            drop = float(battute[i])
    out = {
        "bpm": round(60 / periodo, 2),
        "battute": [round(float(t + a.da), 3) for t in battute],
        "misure": [round(float(t + a.da), 3) for t in misure],
        "drop": round(drop + a.da, 3) if drop is not None else None,
        "energia": [round(float(v), 3) for v in e],
        "bassi": [round(float(v), 3) for v in b],
    }
    Path(a.out).write_text(json.dumps(out, indent=1), encoding="utf-8")
    print(f"Fatto: {a.out} | {out['bpm']} BPM | {len(battute)} battute | {len(misure)} misure | drop: {out['drop']}")


if __name__ == "__main__":
    main()
