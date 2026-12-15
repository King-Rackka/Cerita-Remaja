/* =========================================================
   VNAudio — musik latar (BGM) + efek suara (SFX)
   - BGM: crossfade antar lagu, loop, lanjut di posisi yang sama
     saat pindah episode (disimpan di sessionStorage).
   - SFX: dipanggil dari JSON episode lewat field "sfx".
   - Aman dari autoplay-block: canAutoplay() + unlock().
   Ganti/ tambah file suara cukup lewat daftar di bawah.
   ========================================================= */
const VNAudio = (() => {
    const BASE = 'src/audio/';
    const BGM = {
        night:   BASE + 'bgm/night.mp3',
        morning: BASE + 'bgm/morning.mp3',
        calm:    BASE + 'bgm/calm.mp3',
        class:   BASE + 'bgm/class.mp3'
    };
    const SFX = ['click', 'choice', 'ding', 'knock', 'footsteps', 'door', 'bell', 'surprise', 'lamp',
        'sparkle', 'pop', 'think', 'pageflip', 'awkward', 'tick'];
    const SFX_SRC = Object.fromEntries(SFX.map(n => [n, BASE + 'sfx/' + n + '.mp3']));

    const FADE_MS = 1200;
    const MEM_KEY = 'vn_bgm_mem';

    let current = null;       // { name, el, target }
    let fadeTimers = new Map();
    let unlocked = false;
    const sfxCache = new Map();

    function vol(kind) {
        const s = VNSettings.get();
        if (s.muted) return 0;
        return Math.max(0, Math.min(1, s.volMaster * (kind === 'bgm' ? s.volBgm : s.volSfx)));
    }

    function fadeTo(el, target, ms, done) {
        clearInterval(fadeTimers.get(el));
        const start = el.volume, steps = Math.max(1, Math.round(ms / 40));
        let i = 0;
        const id = setInterval(() => {
            i++;
            el.volume = Math.max(0, Math.min(1, start + (target - start) * (i / steps)));
            if (i >= steps) { clearInterval(id); fadeTimers.delete(el); if (done) done(); }
        }, 40);
        fadeTimers.set(el, id);
    }

    // Cek apakah browser mengizinkan suara jalan tanpa klik dulu
    async function canAutoplay() {
        try {
            const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=');
            a.volume = 0;
            await a.play();
            a.pause();
            unlocked = true;
            return true;
        } catch (e) { return false; }
    }

    // Harus dipanggil dari handler klik/tap
    function unlock() {
        unlocked = true;
        try {
            const a = new Audio('data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=');
            a.play().catch(() => {});
        } catch (e) { /* abaikan */ }
        if (current && current.el.paused) current.el.play().catch(() => {});
    }

    function remember() {
        try {
            if (current) sessionStorage.setItem(MEM_KEY, JSON.stringify({ name: current.name, time: current.el.currentTime, at: Date.now() }));
        } catch (e) { /* abaikan */ }
    }

    // name: kunci BGM, atau null/false untuk berhenti
    function playBgm(name, opts = {}) {
        if (!name) return stopBgm();
        if (!BGM[name]) { console.warn('[VNAudio] BGM tidak dikenal:', name); return; }
        if (current && current.name === name) return;   // sudah main

        const old = current;
        if (old) fadeTo(old.el, 0, FADE_MS, () => { old.el.pause(); old.el.src = ''; });

        const el = new Audio(BGM[name]);
        el.loop = true;
        el.preload = 'auto';
        el.volume = 0;

        // lanjutkan dari posisi episode sebelumnya kalau lagu sama
        try {
            const mem = JSON.parse(sessionStorage.getItem(MEM_KEY) || 'null');
            if (mem && mem.name === name && Date.now() - mem.at < 60000 && !opts.fromStart) {
                el.addEventListener('loadedmetadata', () => {
                    try { el.currentTime = (mem.time + (Date.now() - mem.at) / 1000) % (el.duration || 1); } catch (e) { /* abaikan */ }
                }, { once: true });
            }
        } catch (e) { /* abaikan */ }

        current = { name, el };
        const p = el.play();
        if (p && p.catch) p.catch(() => { /* diblok autoplay; akan dicoba lagi saat unlock() */ });
        fadeTo(el, vol('bgm'), opts.instant ? 50 : FADE_MS);
    }

    function stopBgm(ms = FADE_MS) {
        if (!current) return;
        const old = current; current = null;
        fadeTo(old.el, 0, ms, () => { old.el.pause(); old.el.src = ''; });
        try { sessionStorage.removeItem(MEM_KEY); } catch (e) { /* abaikan */ }
    }

    function playSfx(name, opts = {}) {
        if (Array.isArray(name)) { name.forEach((n, i) => setTimeout(() => playSfx(n, opts), i * 250)); return; }
        const src = SFX_SRC[name];
        if (!src) { console.warn('[VNAudio] SFX tidak dikenal:', name); return; }
        const v = vol('sfx') * (opts.gain ?? 1);
        if (v <= 0) return;
        let base = sfxCache.get(name);
        if (!base) { base = new Audio(src); base.preload = 'auto'; sfxCache.set(name, base); }
        const a = base.cloneNode();
        a.volume = Math.min(1, v);
        const p = a.play();
        if (p && p.catch) p.catch(() => {});
    }

    function blip() { playSfx('tick', { gain: 0.35 }); }

    function preload() { SFX.forEach(n => { if (!sfxCache.has(n)) { const a = new Audio(SFX_SRC[n]); a.preload = 'auto'; sfxCache.set(n, a); } }); }

    // volume/mute berubah -> terapkan ke BGM yang sedang main
    VNSettings.onChange(() => { if (current) fadeTo(current.el, vol('bgm'), 150); });

    // tab disembunyikan -> jeda (hemat baterai, tidak berisik di background)
    document.addEventListener('visibilitychange', () => {
        if (!current) return;
        if (document.hidden) current.el.pause();
        else if (unlocked) current.el.play().catch(() => {});
    });
    window.addEventListener('pagehide', remember);

    return { playBgm, stopBgm, playSfx, blip, canAutoplay, unlock, remember, preload, names: { bgm: Object.keys(BGM), sfx: SFX } };
})();
