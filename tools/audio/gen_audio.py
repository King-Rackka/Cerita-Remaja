#!/usr/bin/env python3
"""
Generator audio placeholder untuk Cerita Remaja.
Semua suara disintesis dari nol (tidak ada sample / lisensi pihak ketiga).
Jalankan:  python3 tools/audio/gen_audio.py
Butuh: numpy, scipy, ffmpeg (untuk encode mp3).
Hasil: src/audio/bgm/*.mp3 dan src/audio/sfx/*.mp3

Mau ganti dengan musik/SFX asli? Cukup timpa file mp3 dengan nama yang sama
(atau daftarkan nama baru di src/js/audio.js).
"""
import os, subprocess, tempfile
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt
from scipy.io import wavfile

SR = 32000
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT_BGM = os.path.join(ROOT, "src", "audio", "bgm")
OUT_SFX = os.path.join(ROOT, "src", "audio", "sfx")
rng = np.random.default_rng(7)

def t_arr(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def env_exp(t, k): return np.exp(-k * t)
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def fade(x, a=0.005, b=0.02):
    n = len(x); fi = min(int(a * SR), n); fo = min(int(b * SR), n)
    x = x.copy(); x[:fi] *= np.linspace(0, 1, fi); x[n - fo:] *= np.linspace(1, 0, fo); return x

# ---------- instrumen ----------
def pluck(f, d=1.2, k=3.0):
    t = t_arr(d); y = np.zeros_like(t)
    for n, a in ((1, 1), (2, .5), (3, .3), (4, .15), (5, .08)):
        y += a * np.sin(2 * np.pi * f * n * t) * env_exp(t, k * (1 + .6 * (n - 1)))
    return fade(y * 0.5, 0.003, 0.05)

def epiano(f, d=1.4, k=2.2):
    t = t_arr(d); e = env_exp(t, k); idx = 1.6 * env_exp(t, 5)
    y = np.sin(2 * np.pi * f * t + idx * np.sin(2 * np.pi * f * t)) * e
    y += .25 * np.sin(2 * np.pi * f * 2 * t) * env_exp(t, 6)
    return fade(y * 0.5, 0.004, 0.06)

def marimba(f, d=0.8):
    t = t_arr(d)
    y = np.sin(2 * np.pi * f * t) * env_exp(t, 7) + .4 * np.sin(2 * np.pi * f * 4 * t) * env_exp(t, 18)
    return fade(y * 0.55, 0.002, 0.04)

def pad(f, d=3.0):
    t = t_arr(d); y = np.zeros_like(t)
    for dt in (-0.004, 0, 0.004):
        for n, a in ((1, 1), (2, .35), (3, .15)):
            y += a * np.sin(2 * np.pi * f * (1 + dt) * n * t)
    a = np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.8)
    return y * a * 0.18

def bass(f, d=0.9):
    t = t_arr(d)
    y = np.sin(2 * np.pi * f * t) + .3 * np.sin(2 * np.pi * f * 2 * t)
    return fade(y * env_exp(t, 3.2) * 0.6, 0.004, 0.05)

def kick(d=0.25):
    t = t_arr(d); fr = 45 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(fr) / SR) * env_exp(t, 14) * 0.7

def hat(d=0.06, v=0.25):
    t = t_arr(d); return hp(rng.standard_normal(len(t)), 7000) * env_exp(t, 60) * v

def shaker(d=0.1, v=0.18):
    t = t_arr(d); return bp(rng.standard_normal(len(t)), 4000, 9000) * env_exp(t, 30) * v

def reverb(x, wet=0.22, tail=1.4):
    n = int(tail * SR); t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-3.2 * t); ir = lp(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    y = fftconvolve(x, ir)[: len(x) + n]
    out = np.zeros(len(y)); out[: len(x)] += x * (1 - wet); out += y * wet
    return out

def place(buf, snd, at):
    i = int(at * SR); e = min(len(buf), i + len(snd))
    if i < len(buf): buf[i:e] += snd[: e - i]

def seamless(x, loop_len):
    """Lipat ekor (reverb/release) ke awal supaya loop mulus."""
    n = int(loop_len * SR); out = x[:n].copy(); tail = x[n:]
    out[: len(tail)] += tail[: n]
    return out

def norm(x, peak=0.85):
    return x / (np.max(np.abs(x)) + 1e-9) * peak

def save_mp3(x, path, kbps="96k", stereo=None):
    x = norm(x) if stereo is None else x
    data = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as f: tmp = f.name
    wavfile.write(tmp, SR, data)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-ac", "1", "-b:a", kbps, path], check=True)
    os.remove(tmp)
    print("ok", os.path.relpath(path, ROOT), f"{os.path.getsize(path)/1024:.0f} KB")

# ---------- musik ----------
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
def midi(name, octv): return 12 * (octv + 1) + NOTE[name[0]] + (1 if "#" in name else 0)

def chord_tones(root, kind):
    iv = {"maj": (0, 4, 7), "min": (0, 3, 7), "maj7": (0, 4, 7, 11), "min7": (0, 3, 7, 10), "sus": (0, 5, 7)}[kind]
    return [root + i for i in iv]

def build_track(bpm, prog, scale, lead, bassline=True, perc=None, lead_prob=.55, seed=1, bars_per_chord=1, voice="pluck"):
    r = np.random.default_rng(seed)
    beat = 60 / bpm; bar = 4 * beat; total_bars = len(prog) * bars_per_chord
    L = total_bars * bar; buf = np.zeros(int((L + 3.5) * SR))
    inst = {"pluck": pluck, "epiano": epiano, "marimba": marimba}[voice]
    for ci, (root, kind) in enumerate(prog):
        for b in range(bars_per_chord):
            t0 = (ci * bars_per_chord + b) * bar
            ch = chord_tones(root, kind)
            if b == 0:
                for m in ch[:3]: place(buf, pad(hz(m + 12), bar * bars_per_chord + 0.8), t0)
            if bassline:
                place(buf, bass(hz(ch[0] - 12), beat * 1.8), t0)
                place(buf, bass(hz(ch[0] - 12 + (7 if kind.startswith("min") or True else 0)), beat * 1.2), t0 + 2 * beat)
            # arpeggio
            arp = ch + [ch[0] + 12]
            for s in range(8):
                m = arp[[0, 1, 2, 3, 2, 1, 2, 1][s]] + 12
                place(buf, inst(hz(m), 1.0) * 0.55, t0 + s * beat / 2)
            # melodi
            for s in range(8):
                if r.random() < lead_prob and s % 2 == 0 or (s in (0, 6) and r.random() < .8):
                    deg = r.choice(lead)
                    m = scale + deg + 12 * r.choice([1, 1, 2])
                    place(buf, inst(hz(m), 1.2, ) * 0.65, t0 + s * beat / 2 + (beat / 4 if r.random() < .3 else 0))
            if perc == "soft":
                for q in range(4): place(buf, hat(), t0 + q * beat + beat / 2)
                place(buf, kick(), t0); place(buf, kick() * 0.7, t0 + 2 * beat)
            elif perc == "shaker":
                for q in range(8): place(buf, shaker(), t0 + q * beat / 2)
                place(buf, kick() * .6, t0); place(buf, kick() * .5, t0 + 2.5 * beat)
    buf = reverb(buf, 0.25)
    buf = seamless(buf, L)
    return buf

def make_music():
    # 1) night: Am - F - C - G, lambat, reflektif
    m = midi("A", 3)
    prog = [(m, "min7"), (m - 4, "maj7"), (m + 3, "maj7"), (m - 2, "sus")] * 4
    x = build_track(66, prog, scale=midi("A", 4), lead=[0, 3, 7, 10, 12], perc=None, lead_prob=.4, seed=3, voice="epiano")
    save_mp3(x, os.path.join(OUT_BGM, "night.mp3"))
    # 2) morning: C - G - Am - F, cerah
    c = midi("C", 3)
    prog = [(c, "maj"), (c + 7, "maj"), (c + 9, "min"), (c + 5, "maj")] * 4
    x = build_track(108, prog, scale=midi("C", 4), lead=[0, 2, 4, 7, 9, 12], perc="shaker", lead_prob=.6, seed=11, voice="pluck")
    save_mp3(x, os.path.join(OUT_BGM, "morning.mp3"))
    # 3) calm: Bm - G - D - A, tenang
    d = midi("B", 2)
    prog = [(d, "min7"), (d - 4, "maj7"), (d + 3, "maj"), (d + 10, "sus")] * 4
    x = build_track(84, prog, scale=midi("D", 4), lead=[0, 2, 4, 7, 9], perc="soft", lead_prob=.45, seed=5, voice="epiano")
    save_mp3(x, os.path.join(OUT_BGM, "calm.mp3"))
    # 4) class: G - Em - C - D, ceria santai
    g = midi("G", 2)
    prog = [(g, "maj"), (g + 9, "min"), (g + 5, "maj"), (g + 7, "maj")] * 4
    x = build_track(98, prog, scale=midi("G", 4), lead=[0, 2, 4, 7, 9, 12], perc="shaker", lead_prob=.65, seed=21, voice="marimba")
    save_mp3(x, os.path.join(OUT_BGM, "class.mp3"))

# ---------- efek suara ----------
def bell(f, d=1.2, k=3.5):
    t = t_arr(d); y = np.zeros_like(t)
    for r_, a, kk in ((1, 1, 1), (2.0, .5, 1.4), (2.76, .35, 1.8), (5.4, .2, 2.4)):
        y += a * np.sin(2 * np.pi * f * r_ * t) * env_exp(t, k * kk)
    return fade(y * .4, .002, .05)

def sfx_click():
    t = t_arr(.05); return fade(np.sin(2*np.pi*1900*t)*env_exp(t, 90)*.6, .001, .01)
def sfx_choice():
    t = t_arr(.14); f = np.where(t < .06, 660, 990)
    return fade(np.sin(2*np.pi*np.cumsum(f)/SR)*env_exp(t, 14)*.5, .002, .03)
def sfx_ding():
    return reverb(np.pad(bell(1318, .8, 5), (0, SR//2)), .2, .6) * 0.8
def sfx_knock():
    out = np.zeros(int(1.0 * SR))
    for i, at in enumerate((0, .22, .44)):
        t = t_arr(.12)
        k = np.sin(2*np.pi*(150 - i*5)*t)*env_exp(t, 38) + lp(rng.standard_normal(len(t)), 900)*env_exp(t, 60)*.8
        place(out, k * .8, at)
    return out
def sfx_footsteps():
    out = np.zeros(int(2.0 * SR))
    for i in range(5):
        t = t_arr(.14)
        s = lp(rng.standard_normal(len(t)), 700 - 60*(i % 2)) * env_exp(t, 28) + np.sin(2*np.pi*95*t)*env_exp(t, 30)*.7
        place(out, s * .7, .1 + i * .36)
    return out
def sfx_door():
    out = np.zeros(int(1.3 * SR))
    t = t_arr(.04); place(out, hp(rng.standard_normal(len(t)), 1500)*env_exp(t, 120)*.8, 0)       # klik handle
    t = t_arr(.7); sw = bp(rng.standard_normal(len(t)), 300, 1400) * np.sin(np.pi * t / .7) ** 2 * .35
    place(out, sw, .08)
    t = t_arr(.2); place(out, (np.sin(2*np.pi*70*t) + lp(rng.standard_normal(len(t)), 400)) * env_exp(t, 22) * .6, .75)  # tutup/thud
    return out
def sfx_bell():
    out = np.zeros(int(4.2 * SR))
    for i, at in enumerate((0, .55, 1.4, 1.95)):
        place(out, bell(784 if i % 2 == 0 else 659, 1.6, 2.6) * .9, at)
    return reverb(out, .25, 1.2)[: len(out)]
def sfx_surprise():
    t = t_arr(.45); f = 380 + 900 * np.minimum(1, t / .12)
    y = np.sin(2*np.pi*np.cumsum(f)/SR) * env_exp(t, 7) * .5
    y += bell(1568, .45, 6) * .5
    return fade(y, .002, .08)
def sfx_lamp():
    out = np.zeros(int(.5 * SR))
    for at in (0, .07):
        t = t_arr(.03); place(out, hp(rng.standard_normal(len(t)), 1200)*env_exp(t, 160), at)
    t = t_arr(.2); place(out, np.sin(2*np.pi*120*t)*env_exp(t, 26)*.5, 0)
    return out * .8
def sfx_sparkle():
    out = np.zeros(int(1.2 * SR))
    for i, f in enumerate((1318, 1568, 1976, 2637)):
        place(out, bell(f, .7, 7) * .45, i * .09)
    return reverb(out, .3, .8)[: len(out)]
def sfx_pop():
    t = t_arr(.16); f = 280 + 650 * np.minimum(1, t / .05)
    return fade(np.sin(2*np.pi*np.cumsum(f)/SR) * env_exp(t, 22) * .6, .002, .03)
def sfx_think():
    t = t_arr(.9); f = np.where(t < .4, 330, 294)
    a = np.minimum(1, t/.08) * np.minimum(1, (0.9 - t)/.25)
    return np.sin(2*np.pi*np.cumsum(f)/SR) * a * .35 * (.7 + .3*np.sin(2*np.pi*5*t))
def sfx_pageflip():
    t = t_arr(.4); n = bp(rng.standard_normal(len(t)), 1800, 7000)
    return fade(n * (np.sin(np.pi * t / .4) ** 2) * .5 + hp(rng.standard_normal(len(t)), 3000) * env_exp(t, 40) * .2, .01, .05)
def sfx_awkward():
    out = np.zeros(int(1.2 * SR))
    for i, (f0, f1) in enumerate(((330, 290), (300, 240))):
        t = t_arr(.5); f = np.linspace(f0, f1, len(t))
        y = np.sin(2*np.pi*np.cumsum(f)/SR) + .4*np.sin(4*np.pi*np.cumsum(f)/SR)
        place(out, fade(y * np.minimum(1, t/.04) * env_exp(t, 3) * .35, .01, .08), i * .55)
    return out
def sfx_tick():          # ketikan teks (opsional)
    t = t_arr(.02); return np.sin(2*np.pi*1100*t)*env_exp(t, 160)*.4

SFX = dict(click=sfx_click, choice=sfx_choice, ding=sfx_ding, knock=sfx_knock, footsteps=sfx_footsteps,
           door=sfx_door, bell=sfx_bell, surprise=sfx_surprise, lamp=sfx_lamp, sparkle=sfx_sparkle,
           pop=sfx_pop, think=sfx_think, pageflip=sfx_pageflip, awkward=sfx_awkward, tick=sfx_tick)

if __name__ == "__main__":
    os.makedirs(OUT_BGM, exist_ok=True); os.makedirs(OUT_SFX, exist_ok=True)
    for name, fn in SFX.items():
        save_mp3(norm(fn(), .8), os.path.join(OUT_SFX, name + ".mp3"), "64k")
    make_music()
