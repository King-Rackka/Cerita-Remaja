#!/usr/bin/env python3
"""
gen_audio.py — sintesis BGM & SFX original (tanpa sample / bebas hak cipta).
Jalankan: python3 tools/gen_audio.py   (butuh numpy, scipy, ffmpeg)
Hasil: src/audio/bgm/*.mp3 dan src/audio/sfx/*.mp3
Mau ganti musik? Cukup timpa file mp3 dengan nama yang sama.
"""
import numpy as np, subprocess, os, tempfile
from scipy.io import wavfile
from scipy.signal import lfilter

SR = 22050
ROOT = os.path.join(os.path.dirname(__file__), '..', 'src', 'audio')
rng = np.random.default_rng(7)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

def tt(d): return np.arange(int(SR * d)) / SR

def pluck(f, d, vel=1.0):
    t = tt(d)
    s = sum((1 / k ** 1.3) * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (2.5 + k * 1.6)) for k in range(1, 6))
    s *= np.minimum(1, t / 0.006)
    return s * vel

def pad(f, d):
    t = tt(d)
    s = np.sin(2*np.pi*f*t) + .7*np.sin(2*np.pi*f*1.004*t) + .3*np.sin(2*np.pi*f*2*t)
    e = np.minimum(1, t / (d * .35)) * np.minimum(1, (d - t) / (d * .35))
    return s * e * .5

def put(buf, sig, start):
    idx = (start + np.arange(len(sig))) % len(buf)   # wrap -> loop mulus
    np.add.at(buf, idx, sig)

def reverb(x, secs=.9, mix=.25):
    n = len(x); t = np.arange(int(SR * secs)) / SR
    ir = rng.standard_normal(len(t)) * np.exp(-t * 5)
    ir = np.pad(ir, (0, max(0, n - len(ir))))[:n]
    wet = np.fft.irfft(np.fft.rfft(x) * np.fft.rfft(ir), n)
    wet *= np.abs(x).max() / (np.abs(wet).max() + 1e-9)
    return x * (1 - mix) + wet * mix

def save(path, x, bitrate='64k', peak=.55):
    x = x / (np.abs(x).max() + 1e-9) * peak
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        wavfile.write(tmp.name, SR, (x * 32767).astype(np.int16))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-b:a', bitrate, path], check=True)
    os.unlink(tmp.name)

# ---------- BGM ----------
def bgm(name, chords, bpm, arp, bass=True, padvol=1.0, arpvol=.5, rev=.3):
    beat = 60 / bpm; chord_d = beat * 4
    N = int(SR * chord_d * len(chords)); buf = np.zeros(N)
    for ci, ch in enumerate(chords):
        c0 = int(SR * chord_d * ci)
        for m in ch: put(buf, pad(hz(m), chord_d * 1.25) * padvol * .35, c0)
        if bass: put(buf, pluck(hz(ch[0] - 12), beat * 3, 1.0) * .9, c0)
        for i, step in enumerate(arp):
            if step is None: continue
            put(buf, pluck(hz(ch[step % len(ch)] + 12 * (step // len(ch))), beat * 1.5, arpvol),
                c0 + int(SR * beat * .5 * i))
    save(f'{ROOT}/bgm/{name}.mp3', reverb(buf, mix=rev))

def tense():
    d = 60 / 64 * 4 * 8; N = int(SR * d); buf = np.zeros(N); t = np.arange(N) / SR
    buf += np.sin(2*np.pi*hz(33)*t) * .5 + np.sin(2*np.pi*hz(33)*1.5*t) * .2
    buf += np.sin(2*np.pi*hz(57)*t) * .12 * (.6 + .4*np.sin(2*np.pi*t/ (d/2)))
    buf += np.sin(2*np.pi*hz(58)*t) * .10 * (.6 + .4*np.cos(2*np.pi*t/ (d/2)))
    for b in range(int(d * 64 / 60)):   # detak jantung
        s = int(SR * b * 60 / 64); th = np.sin(2*np.pi*55*tt(.25)) * np.exp(-tt(.25)*18)
        put(buf, th * .9, s); put(buf, th * .5, s + int(SR * .22))
    save(f'{ROOT}/bgm/bgm-tegang.mp3', reverb(buf, 1.2, .3))

M = lambda *a: list(a)
bgm('bgm-malam',  [M(57,60,64), M(53,57,60), M(48,55,60,64), M(55,59,62)] * 2, 66, [0,1,2,1,None,2,1,None], arpvol=.45, rev=.4)
bgm('bgm-pagi',   [M(60,64,67), M(55,59,62), M(57,60,64), M(53,57,60)] * 2, 104, [0,2,1,2,0,2,1,None], arpvol=.5)
bgm('bgm-santai', [M(53,57,60), M(48,52,55), M(50,53,57), M(58,62,65)] * 2, 84, [0,1,2,None,1,2,1,None], arpvol=.42, rev=.35)
bgm('bgm-menu',   [M(62,65,69), M(58,62,65), M(60,64,67), M(57,60,64)] * 2, 76, [0,2,1,None,2,1,0,None], arpvol=.48, rev=.45)
tense()

# ---------- SFX ----------
def sfx(name, x, peak=.6): save(f'{ROOT}/sfx/{name}.mp3', x, '48k', peak)
def chime(f, d=.5): t = tt(d); return (np.sin(2*np.pi*f*t) + .35*np.sin(2*np.pi*f*2.01*t)) * np.exp(-t*7)
def seq(notes, gap, d):
    out = np.zeros(int(SR * (gap * len(notes) + d)))
    for i, f in enumerate(notes): put(out, chime(f, d), int(SR * gap * i));
    return out

n = rng.standard_normal(int(SR*.03)) * np.exp(-tt(.03)*160)
sfx('click', n * .6 + np.sin(2*np.pi*1900*tt(.03)) * np.exp(-tt(.03)*150) * .5, .35)
sfx('select', seq([660, 990], .07, .3))
sfx('choice', seq([523, 659, 784], .09, .45), .5)
sfx('save', seq([587, 740, 880, 1175], .07, .35), .5)
sfx('error', np.sin(2*np.pi*180*tt(.25)) * np.exp(-tt(.25)*9), .5)
w = lfilter([.06], [1, -.94], rng.standard_normal(int(SR*.8)))
e = np.sin(np.pi * np.linspace(0, 1, len(w))) ** 2
sfx('whoosh', w * e, .55)
t = tt(2.4); gate = (np.sin(2*np.pi*13*t) > -.2).astype(float); gate = lfilter([1],[1,-.995],gate)*.005
bell = (np.sin(2*np.pi*1250*t) + .6*np.sin(2*np.pi*1880*t) + .4*np.sin(2*np.pi*2480*t)) * np.exp(-t*1.6) * (.5 + .5*gate/gate.max())
sfx('bell', bell, .55)
t = tt(1.8); sw = (np.sin(2*np.pi*hz(48)*t)+np.sin(2*np.pi*hz(55)*t)+np.sin(2*np.pi*hz(64)*t)) * np.sin(np.pi*t/1.8)**2
x = sw * .5; put(x, chime(hz(84), .9) * .8, int(SR*.5)); sfx('chapter', x, .55)
print('selesai:', sorted(os.listdir(f'{ROOT}/bgm')), sorted(os.listdir(f'{ROOT}/sfx')))
